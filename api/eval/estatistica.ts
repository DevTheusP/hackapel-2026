/**
 * Avaliação estatística da IA do resumo (documentada em geral/docs/avaliacao-ia.md).
 *
 * Uso (na pasta api/, com a API rodando e AI_MODE=ollama):
 *   node eval/estatistica.ts --rotulos2 eval/reais-rotulo2.jsonl eval/reais-a.jsonl eval/reais-b.jsonl eval/reais-c.jsonl
 *
 * - Cada arquivo de entrada é um lote ({texto, esperado} por linha).
 * - --rotulos2: segunda rotulagem independente dos mesmos textos. Mede a concordância
 *   entre rotuladores (kappa de Cohen) e avalia a IA só nos casos em que os dois concordam.
 * - Acerto por campo com IC 95% de Wilson; acerto do relato inteiro; teste exato de
 *   McNemar (IA × fallback, mesmos casos); precisão/recall das necessidades e da urgência.
 * - Grava os resultados brutos em eval/resultados/<data>.json.
 */
import { cabecalhos } from './entrar.ts';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

type Resumo = {
  situacao: string | null;
  pessoas_no_local: number | null;
  necessidades: string[];
  urgencia_mencionada: boolean;
};
type Caso = { texto: string; esperado: Resumo; lote: string };

const CAMPOS = [
  'situacao',
  'pessoas_no_local',
  'necessidades',
  'urgencia_mencionada',
] as const;
type Campo = (typeof CAMPOS)[number];
const NECESSIDADES = [
  'remocao',
  'remedio',
  'agua',
  'alimento',
  'energia',
  'abrigo',
  'atendimento_saude',
  'outro',
];

const API_URL = process.env.API_URL ?? 'http://localhost:8000';
const CABECALHOS = await cabecalhos(API_URL);
const args = process.argv.slice(2);
const iRotulos2 = args.indexOf('--rotulos2');
const arquivoRotulos2 = iRotulos2 >= 0 ? args[iRotulos2 + 1] : undefined;
const arquivos = args.filter(
  (a, i) => !a.startsWith('--') && !(iRotulos2 >= 0 && i === iRotulos2 + 1),
);
if (arquivos.length === 0) {
  console.error('Informe pelo menos um arquivo .jsonl de relatos.');
  process.exit(1);
}

const caminhoResumo = new URL('../src/ia/resumo.ts', import.meta.url).href;
const { resumirPorRegra } = (await import(caminhoResumo)) as {
  resumirPorRegra: (texto: string) => Resumo;
};

const lerJsonl = (arquivo: string) =>
  readFileSync(resolve(arquivo), 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as { texto: string; esperado: Resumo });

// ---------- estatística ----------
function wilson(acertos: number, n: number): [number, number] {
  if (n === 0) return [0, 0];
  const z = 1.96;
  const p = acertos / n;
  const den = 1 + (z * z) / n;
  const centro = (p + (z * z) / (2 * n)) / den;
  const margem =
    (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return [Math.max(0, centro - margem), Math.min(1, centro + margem)];
}

/** Teste exato de McNemar: b = só A acertou, c = só B acertou. p bicaudal. */
function mcnemar(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  let logC = 0; // log C(n, 0)
  let soma = 0;
  for (let i = 0; i <= k; i++) {
    if (i > 0) logC += Math.log(n - i + 1) - Math.log(i);
    soma += Math.exp(logC - n * Math.LN2);
  }
  return Math.min(1, 2 * soma);
}

function kappa<T>(a: T[], b: T[]): number {
  const n = a.length;
  const chave = (v: T) => JSON.stringify(v);
  const categorias = [...new Set([...a, ...b].map(chave))];
  let concordam = 0;
  for (let i = 0; i < n; i++) if (chave(a[i]) === chave(b[i])) concordam++;
  const po = concordam / n;
  let pe = 0;
  for (const cat of categorias) {
    const pa = a.filter((v) => chave(v) === cat).length / n;
    const pb = b.filter((v) => chave(v) === cat).length / n;
    pe += pa * pb;
  }
  return pe === 1 ? 1 : (po - pe) / (1 - pe);
}

const mesmoConjunto = (x: string[], y: string[]) =>
  [...x].sort().join(',') === [...y].sort().join(',');

function igual(campo: Campo, obtido: Resumo, esperado: Resumo): boolean {
  if (campo === 'necessidades')
    return mesmoConjunto(obtido.necessidades, esperado.necessidades);
  return obtido[campo] === esperado[campo];
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const ic = (a: number, n: number) => {
  const [lo, hi] = wilson(a, n);
  return `${pct(a / n).padStart(6)} [${pct(lo)}–${pct(hi)}]`;
};
const fmtP = (p: number) => (p < 0.001 ? '< 0,001' : p.toFixed(3));

// ---------- dados ----------
let casos: Caso[] = arquivos.flatMap((arquivo) =>
  lerJsonl(arquivo).map((c) => ({ ...c, lote: basename(arquivo, '.jsonl') })),
);
const totalBruto = casos.length;

const relatorio: string[] = [];
const log = (linha = '') => {
  relatorio.push(linha);
  console.log(linha);
};

log(
  `Lotes: ${arquivos.map((a) => basename(a)).join(', ')} · ${totalBruto} relatos`,
);

if (arquivoRotulos2) {
  const segundo = new Map(
    lerJsonl(arquivoRotulos2).map((c) => [c.texto.trim(), c.esperado]),
  );
  const pares = casos
    .map((c) => ({ c, r2: segundo.get(c.texto.trim()) }))
    .filter((p): p is { c: Caso; r2: Resumo } => p.r2 !== undefined);
  log(
    `\nConcordância entre rotuladores (${pares.length} relatos rotulados duas vezes)`,
  );
  for (const campo of CAMPOS) {
    const iguais = pares.filter(({ c, r2 }) =>
      igual(campo, r2, c.esperado),
    ).length;
    const k =
      campo === 'necessidades'
        ? kappa(
            pares.map(({ c }) => [...c.esperado.necessidades].sort().join(',')),
            pares.map(({ r2 }) => [...r2.necessidades].sort().join(',')),
          )
        : kappa(
            pares.map(({ c }) => c.esperado[campo]),
            pares.map(({ r2 }) => r2[campo]),
          );
    log(
      `  ${campo.padEnd(20)} concordância ${pct(iguais / pares.length).padStart(6)} · kappa ${k.toFixed(2)}`,
    );
  }
  const consenso = pares.filter(({ c, r2 }) =>
    CAMPOS.every((campo) => igual(campo, r2, c.esperado)),
  );
  log(
    `  Relatos em que os dois rotuladores concordam em tudo: ${consenso.length}/${pares.length} → usados na avaliação`,
  );
  casos = consenso.map(({ c }) => c);
}

// ---------- execução ----------
type Resultado = {
  caso: Caso;
  ia: Resumo;
  origem: string;
  regra: Resumo;
  segundos: number;
};
const resultados: Resultado[] = [];
for (const caso of casos) {
  const inicio = Date.now();
  const resposta = await fetch(`${API_URL}/api/ia/resumir`, {
    method: 'POST',
    headers: CABECALHOS,
    body: JSON.stringify({ texto: caso.texto }),
  });
  if (!resposta.ok) throw new Error(`API respondeu ${resposta.status}`);
  const { resumo, origem } = (await resposta.json()) as {
    resumo: Resumo;
    origem: string;
  };
  resultados.push({
    caso,
    ia: resumo,
    origem,
    regra: resumirPorRegra(caso.texto),
    segundos: (Date.now() - inicio) / 1000,
  });
  process.stdout.write('.');
}
process.stdout.write('\n');

const n = resultados.length;
const daIa = resultados.filter((r) => r.origem === 'ia').length;
const tempos = resultados.map((r) => r.segundos).sort((a, b) => a - b);
log(
  `\nAvaliados: ${n} relatos · respostas vindas da IA: ${daIa}/${n} · tempo mediano ${tempos[Math.floor(n / 2)]?.toFixed(1)} s, p95 ${tempos[Math.floor(n * 0.95)]?.toFixed(1)} s`,
);

log('\nAcerto por campo (IC 95% de Wilson) e McNemar IA × fallback');
log(
  `  ${'campo'.padEnd(20)} ${'IA'.padEnd(24)} ${'fallback'.padEnd(24)} p (McNemar)`,
);
const linhaCampo = (
  nome: string,
  acertouIa: (r: Resultado) => boolean,
  acertouRegra: (r: Resultado) => boolean,
) => {
  const a = resultados.filter(acertouIa).length;
  const f = resultados.filter(acertouRegra).length;
  const b = resultados.filter((r) => acertouIa(r) && !acertouRegra(r)).length;
  const c = resultados.filter((r) => !acertouIa(r) && acertouRegra(r)).length;
  log(
    `  ${nome.padEnd(20)} ${ic(a, n).padEnd(24)} ${ic(f, n).padEnd(24)} ${fmtP(mcnemar(b, c))}`,
  );
};
for (const campo of CAMPOS)
  linhaCampo(
    campo,
    (r) => igual(campo, r.ia, r.caso.esperado),
    (r) => igual(campo, r.regra, r.caso.esperado),
  );
const tudoCerto = (x: Resumo, e: Resumo) =>
  CAMPOS.every((campo) => igual(campo, x, e));
linhaCampo(
  'RELATO INTEIRO',
  (r) => tudoCerto(r.ia, r.caso.esperado),
  (r) => tudoCerto(r.regra, r.caso.esperado),
);

log('\nNecessidades (cada item; micro precisão / recall / F1)');
for (const [nome, chave] of [
  ['IA', 'ia'],
  ['fallback', 'regra'],
] as const) {
  let vp = 0;
  let fp = 0;
  let fn = 0;
  for (const r of resultados)
    for (const item of NECESSIDADES) {
      const previu = r[chave].necessidades.includes(item);
      const real = r.caso.esperado.necessidades.includes(item);
      if (previu && real) vp++;
      else if (previu) fp++;
      else if (real) fn++;
    }
  const p = vp / (vp + fp || 1);
  const rc = vp / (vp + fn || 1);
  log(
    `  ${nome.padEnd(9)} precisão ${pct(p)} · recall ${pct(rc)} · F1 ${pct((2 * p * rc) / (p + rc || 1))}`,
  );
}

log('\nUrgência (o erro que mais importa é deixar passar uma urgência)');
for (const [nome, chave] of [
  ['IA', 'ia'],
  ['fallback', 'regra'],
] as const) {
  const reais = resultados.filter((r) => r.caso.esperado.urgencia_mencionada);
  const pegou = reais.filter((r) => r[chave].urgencia_mencionada).length;
  const alarmes = resultados.filter(
    (r) => r[chave].urgencia_mencionada && !r.caso.esperado.urgencia_mencionada,
  ).length;
  log(
    `  ${nome.padEnd(9)} detectou ${pegou}/${reais.length} urgências (sensibilidade ${ic(pegou, reais.length || 1).trim()}) · ${alarmes} alarmes falsos`,
  );
}

log('\nPor lote (acerto do relato inteiro)');
for (const lote of [...new Set(resultados.map((r) => r.caso.lote))]) {
  const doLote = resultados.filter((r) => r.caso.lote === lote);
  const a = doLote.filter((r) => tudoCerto(r.ia, r.caso.esperado)).length;
  const f = doLote.filter((r) => tudoCerto(r.regra, r.caso.esperado)).length;
  log(
    `  ${lote.padEnd(14)} n=${String(doLote.length).padEnd(4)} IA ${ic(a, doLote.length)} · fallback ${ic(f, doLote.length)}`,
  );
}

const erros = resultados
  .filter((r) => !tudoCerto(r.ia, r.caso.esperado))
  .map((r) => ({
    lote: r.caso.lote,
    texto: r.caso.texto,
    esperado: r.caso.esperado,
    ia: {
      situacao: r.ia.situacao,
      pessoas_no_local: r.ia.pessoas_no_local,
      necessidades: r.ia.necessidades,
      urgencia_mencionada: r.ia.urgencia_mencionada,
    },
  }));

const pasta = new URL('resultados/', import.meta.url);
mkdirSync(pasta, { recursive: true });
const arquivoSaida = new URL(
  `${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
  pasta,
);
writeFileSync(
  arquivoSaida,
  JSON.stringify(
    {
      modelo: process.env.OLLAMA_MODEL ?? '(definido no .env da API)',
      arquivos,
      rotulos2: arquivoRotulos2 ?? null,
      relatorio,
      erros_da_ia: erros,
    },
    null,
    1,
  ),
);
log(`\nResultados gravados em ${arquivoSaida.pathname}`);
