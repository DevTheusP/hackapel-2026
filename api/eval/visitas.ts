/**
 * Avaliação da IA no escopo atual (geral/docs/avaliacao-ia.md, "Visitas de busca ativa"):
 * fala transcrita do vídeo da visita → resumo + decisão sugerida do chamado.
 *
 * Uso (na pasta api/, com a API rodando e AI_MODE=ollama):
 *   API_URL=http://localhost:8020 node eval/visitas.ts \
 *     eval/visitas.jsonl eval/visitas-rotulo1.jsonl eval/visitas-rotulo2.jsonl
 *   node eval/visitas.ts --so-ia eval/visitas.jsonl      # só roda a IA e guarda a saída (sem rótulos)
 *   node eval/visitas.ts eval/visitas.jsonl r1.jsonl r2.jsonl --ia eval/resultados/visitas-ia-<data>.json
 *   node eval/visitas.ts --de eval/resultados/visitas-<data>.json   # refaz a conta sem chamar a IA
 *
 * - visitas.jsonl: {id, estilo, texto}. Rótulos: {id, esperado: {situacao, pessoas_no_local,
 *   necessidades, urgencia_mencionada, decisao}}, feitos às cegas por dois rotuladores
 *   seguindo eval/regras-visita.md.
 * - Cada campo é avaliado só nos relatos em que os dois rotuladores concordam nele.
 * - IA = o que a API devolve em POST /ia/analisar (inclui a trava de coerência).
 *   Regras = o fallback que roda sem IA: decidirPorRegra(resumirPorRegra(texto)).
 * - Acerto com IC 95% de Wilson, McNemar exato IA × regras, kappa entre rotuladores,
 *   matriz de confusão da decisão e erros perigosos (devia ficar aberto, sugeriu concluir).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cabecalhos } from './entrar.ts';

type Resumo = {
  situacao: string | null;
  pessoas_no_local: number | null;
  necessidades: string[];
  urgencia_mencionada: boolean;
};
type Decisao =
  'concluido_sucesso' | 'concluido_inconclusivo' | 'manter_em_andamento';
type Rotulo = Resumo & { decisao: Decisao };
type Saida = Resumo & { decisao: Decisao };
type Resultado = {
  id: string;
  estilo: string;
  texto: string;
  r1: Rotulo;
  r2: Rotulo;
  ia: Saida;
  origem_resumo: string;
  origem_sugestao: string;
  motivo_ia: string;
  regra: Saida;
  segundos: number;
};

const CAMPOS = [
  'situacao',
  'pessoas_no_local',
  'necessidades',
  'urgencia_mencionada',
  'decisao',
] as const;
type Campo = (typeof CAMPOS)[number];
const DECISOES: Decisao[] = [
  'concluido_sucesso',
  'concluido_inconclusivo',
  'manter_em_andamento',
];

const caminho = (rel: string) => new URL(rel, import.meta.url).href;
const { resumirPorRegra } = (await import(caminho('../src/ia/resumo.ts'))) as {
  resumirPorRegra: (texto: string) => Resumo;
};
const { decidirPorRegra } = (await import(caminho('../src/ia/decisao.ts'))) as {
  decidirPorRegra: (r: Resumo) => { decisao: Decisao };
};

const lerJsonl = <T>(arquivo: string): T[] =>
  readFileSync(resolve(arquivo), 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as T);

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

/** McNemar exato: b = só A acertou, c = só B acertou. p bicaudal. */
function mcnemar(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  let logC = 0;
  let soma = 0;
  for (let i = 0; i <= k; i++) {
    if (i > 0) logC += Math.log(n - i + 1) - Math.log(i);
    soma += Math.exp(logC - n * Math.LN2);
  }
  return Math.min(1, 2 * soma);
}

function kappa(a: string[], b: string[]): number {
  const n = a.length;
  let po = 0;
  for (let i = 0; i < n; i++) if (a[i] === b[i]) po++;
  po /= n;
  let pe = 0;
  for (const cat of new Set([...a, ...b]))
    pe +=
      (a.filter((v) => v === cat).length / n) *
      (b.filter((v) => v === cat).length / n);
  return pe === 1 ? 1 : (po - pe) / (1 - pe);
}

const chave = (campo: Campo, r: Rotulo | Saida) =>
  campo === 'necessidades'
    ? [...r.necessidades].sort().join(',')
    : JSON.stringify(r[campo]);
const igual = (campo: Campo, a: Rotulo | Saida, b: Rotulo | Saida) =>
  chave(campo, a) === chave(campo, b);

const pct = (x: number) => `${(100 * x).toFixed(1).replace('.', ',')}%`;
const ic = (a: number, n: number) => {
  const [lo, hi] = wilson(a, n);
  return `${pct(a / n).padStart(6)} [${pct(lo)}–${pct(hi)}]`;
};
const fmtP = (p: number) =>
  p < 0.001 ? '< 0,001' : p.toFixed(3).replace('.', ',');

// ---------- execução (ou leitura de uma execução anterior) ----------
const args = process.argv.slice(2);
const iDe = args.indexOf('--de');
let resultados: Resultado[];
let modelo = process.env.OLLAMA_MODEL ?? '(definido no .env da API)';

if (iDe >= 0) {
  const salvo = JSON.parse(readFileSync(resolve(args[iDe + 1]), 'utf8')) as {
    modelo: string;
    resultados: Resultado[];
  };
  modelo = salvo.modelo;
  // A regra é recalculada: mostra o efeito de mudanças no fallback sem chamar a IA.
  resultados = salvo.resultados.map((r) => ({
    ...r,
    regra: pelaRegra(r.texto),
  }));
} else {
  const iIa = args.indexOf('--ia');
  const soIa = args.includes('--so-ia');
  const [arqTextos, arqR1, arqR2] = args.filter(
    (a, i) => !a.startsWith('--') && !(iIa >= 0 && i === iIa + 1),
  );
  type SaidaIa = Pick<
    Resultado,
    'ia' | 'origem_resumo' | 'origem_sugestao' | 'motivo_ia' | 'segundos'
  >;
  const textos = lerJsonl<{ id: string; estilo: string; texto: string }>(
    arqTextos,
  );
  let daIa: Map<string, SaidaIa>;
  if (iIa >= 0) {
    const salvo = JSON.parse(readFileSync(resolve(args[iIa + 1]), 'utf8')) as {
      modelo: string;
      saidas: Record<string, SaidaIa>;
    };
    modelo = salvo.modelo;
    daIa = new Map(Object.entries(salvo.saidas));
  } else {
    daIa = await rodarIa(textos);
    const data = new Date().toISOString().replace(/[:.]/g, '-');
    const arquivo = resolve(`eval/resultados/visitas-ia-${data}.json`);
    writeFileSync(
      arquivo,
      JSON.stringify({ modelo, saidas: Object.fromEntries(daIa) }, null, 1),
    );
    console.log(`Saída da IA salva em ${arquivo}`);
    if (soIa) process.exit(0);
  }
  if (!arqR2) {
    console.error(
      'Uso: node eval/visitas.ts <visitas.jsonl> <rotulo1.jsonl> <rotulo2.jsonl> [--ia saida.json]',
    );
    process.exit(1);
  }
  const r1 = new Map(
    lerJsonl<{ id: string; esperado: Rotulo }>(arqR1).map((r) => [
      r.id,
      r.esperado,
    ]),
  );
  const r2 = new Map(
    lerJsonl<{ id: string; esperado: Rotulo }>(arqR2).map((r) => [
      r.id,
      r.esperado,
    ]),
  );
  resultados = textos
    .filter((c) => r1.has(c.id) && r2.has(c.id) && daIa.has(c.id))
    .map((c) => ({
      ...c,
      r1: r1.get(c.id)!,
      r2: r2.get(c.id)!,
      ...daIa.get(c.id)!,
      regra: pelaRegra(c.texto),
    }));
}

async function rodarIa(textos: { id: string; texto: string }[]) {
  const API_URL = process.env.API_URL ?? 'http://localhost:8000';
  const CABECALHOS = await cabecalhos(API_URL);
  const saude = (await (await fetch(`${API_URL}/api/saude`)).json()) as {
    ia: string;
  };
  if (saude.ia !== 'ollama') {
    console.error(`A API está com ia=${saude.ia}: suba com AI_MODE=ollama.`);
    process.exit(1);
  }
  mkdirSync(resolve('eval/resultados'), { recursive: true });
  const saidas = new Map<
    string,
    Pick<
      Resultado,
      'ia' | 'origem_resumo' | 'origem_sugestao' | 'motivo_ia' | 'segundos'
    >
  >();
  for (const [i, c] of textos.entries()) {
    const inicio = Date.now();
    const resposta = await fetch(`${API_URL}/api/ia/analisar`, {
      method: 'POST',
      headers: CABECALHOS,
      body: JSON.stringify({ texto: c.texto }),
    });
    if (!resposta.ok)
      throw new Error(`API respondeu ${resposta.status} em ${c.id}`);
    const d = (await resposta.json()) as {
      resumo: Resumo;
      origem: string;
      sugestao: { decisao: Decisao; motivo: string };
      origem_sugestao: string;
    };
    const { resumo: _texto, ...campos } = d.resumo as Resumo & {
      resumo?: string;
    };
    saidas.set(c.id, {
      ia: { ...campos, decisao: d.sugestao.decisao },
      origem_resumo: d.origem,
      origem_sugestao: d.origem_sugestao,
      motivo_ia: d.sugestao.motivo,
      segundos: (Date.now() - inicio) / 1000,
    });
    process.stderr.write(
      `\r${i + 1}/${textos.length} ${c.id} ${d.origem}/${d.origem_sugestao}   `,
    );
  }
  process.stderr.write('\n');
  return saidas;
}

function pelaRegra(texto: string): Saida {
  const resumo = resumirPorRegra(texto);
  return { ...resumo, decisao: decidirPorRegra(resumo).decisao };
}

// ---------- relatório ----------
const rel: string[] = [];
const log = (l = '') => {
  rel.push(l);
  console.log(l);
};
const n = resultados.length;
log(`Modelo: ${modelo} · ${n} relatos de visita rotulados duas vezes`);
function agrupar<T>(lista: T[], chaveDe: (x: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const x of lista) m.set(chaveDe(x), [...(m.get(chaveDe(x)) ?? []), x]);
  return [...m.entries()];
}
const porEstilo = agrupar(resultados, (r) => r.estilo);
log(`Estilos: ${porEstilo.map(([e, l]) => `${e} ${l.length}`).join(' · ')}`);

log('\nConcordância entre os dois rotuladores');
for (const campo of CAMPOS) {
  const a = resultados.map((r) => chave(campo, r.r1));
  const b = resultados.map((r) => chave(campo, r.r2));
  const conc = a.filter((v, i) => v === b[i]).length;
  log(
    `  ${campo.padEnd(20)} ${pct(conc / n).padStart(6)} · kappa ${kappa(a, b).toFixed(2).replace('.', ',')}`,
  );
}

log(
  '\nAcerto por campo (só onde os dois rotuladores concordam) · IA × regras · McNemar',
);
const linhas: Record<string, unknown> = {};
for (const campo of CAMPOS) {
  const base = resultados.filter((r) => igual(campo, r.r1, r.r2));
  const ia = base.filter((r) => igual(campo, r.ia, r.r1)).length;
  const regra = base.filter((r) => igual(campo, r.regra, r.r1)).length;
  const b = base.filter(
    (r) => igual(campo, r.ia, r.r1) && !igual(campo, r.regra, r.r1),
  ).length;
  const c = base.filter(
    (r) => !igual(campo, r.ia, r.r1) && igual(campo, r.regra, r.r1),
  ).length;
  linhas[campo] = { n: base.length, ia, regra, b, c, p: mcnemar(b, c) };
  log(
    `  ${campo.padEnd(20)} n=${String(base.length).padStart(3)}  IA ${ic(ia, base.length)}  regras ${ic(regra, base.length)}  p ${fmtP(mcnemar(b, c))}`,
  );
}

const consenso = resultados.filter((r) =>
  CAMPOS.every((c) => igual(c, r.r1, r.r2)),
);
const inteiroIa = consenso.filter((r) =>
  CAMPOS.every((c) => igual(c, r.ia, r.r1)),
).length;
const inteiroRegra = consenso.filter((r) =>
  CAMPOS.every((c) => igual(c, r.regra, r.r1)),
).length;
log(
  `\nRelato inteiro certo (${consenso.length} com consenso em tudo): IA ${ic(inteiroIa, consenso.length)} · regras ${ic(inteiroRegra, consenso.length)}`,
);

const baseDec = resultados.filter((r) => igual('decisao', r.r1, r.r2));
log('\nDecisão por estilo de relato (consenso na decisão)');
for (const [estilo, l] of agrupar(baseDec, (r) => r.estilo)) {
  const ia = l.filter((r) => r.ia.decisao === r.r1.decisao).length;
  const rg = l.filter((r) => r.regra.decisao === r.r1.decisao).length;
  log(
    `  ${estilo.padEnd(22)} n=${String(l.length).padStart(3)}  IA ${ic(ia, l.length)}  regras ${ic(rg, l.length)}`,
  );
}

log('\nMatriz de confusão da decisão (linhas: esperado · colunas: IA)');
const curto = {
  concluido_sucesso: 'sucesso',
  concluido_inconclusivo: 'inconcl.',
  manter_em_andamento: 'manter',
};
log(`  ${''.padEnd(10)}${DECISOES.map((d) => curto[d].padStart(10)).join('')}`);
for (const esp of DECISOES)
  log(
    `  ${curto[esp].padEnd(10)}${DECISOES.map((d) => String(baseDec.filter((r) => r.r1.decisao === esp && r.ia.decisao === d).length).padStart(10)).join('')}`,
  );

// Erro perigoso: devia ficar aberto (falta algo ou há risco) e a sugestão fecha como sucesso.
const deviaManter = baseDec.filter(
  (r) => r.r1.decisao === 'manter_em_andamento',
);
const perigosoIa = deviaManter.filter(
  (r) => r.ia.decisao === 'concluido_sucesso',
);
const perigosoRegra = deviaManter.filter(
  (r) => r.regra.decisao === 'concluido_sucesso',
);
log(
  `\nErro perigoso (devia manter aberto, sugeriu concluir com sucesso), em ${deviaManter.length}: IA ${perigosoIa.length} · regras ${perigosoRegra.length}`,
);

const baseUrg = resultados.filter(
  (r) => igual('urgencia_mencionada', r.r1, r.r2) && r.r1.urgencia_mencionada,
);
const urgIa = baseUrg.filter(
  (r) => r.ia.urgencia_mencionada && r.ia.decisao === 'manter_em_andamento',
).length;
const urgRegra = baseUrg.filter((r) => r.regra.urgencia_mencionada).length;
const falsoAlarme = resultados.filter(
  (r) =>
    igual('urgencia_mencionada', r.r1, r.r2) &&
    !r.r1.urgencia_mencionada &&
    r.ia.urgencia_mencionada,
).length;
log(
  `Urgências sinalizadas e mantidas abertas: IA ${urgIa}/${baseUrg.length} · regras ${urgRegra}/${baseUrg.length} · falso alarme da IA: ${falsoAlarme}`,
);

const travas = resultados.filter((r) => r.origem_sugestao !== 'ia').length;
const falhasResumo = resultados.filter((r) => r.origem_resumo !== 'ia').length;
log(
  `Sugestões que vieram da regra (trava de coerência, relato sem informação ou falha): ${travas}/${n} · resumo pela regra: ${falhasResumo}/${n}`,
);
const tempos = resultados.map((r) => r.segundos).sort((a, b) => a - b);
if (tempos.some((t) => t > 0))
  log(
    `Tempo por relato (resumo + decisão): mediana ${tempos[Math.floor(n / 2)].toFixed(1)} s · p90 ${tempos[Math.floor(n * 0.9)].toFixed(1)} s`,
  );

log('\nErros da IA na decisão (consenso na decisão)');
for (const r of baseDec.filter((r) => r.ia.decisao !== r.r1.decisao))
  log(
    `  ${r.id} esperado ${curto[r.r1.decisao]}, IA ${curto[r.ia.decisao]} (${r.origem_sugestao}): ${r.texto.slice(0, 110)}`,
  );

if (iDe < 0) {
  const data = new Date().toISOString().replace(/[:.]/g, '-');
  const arquivo = resolve(`eval/resultados/visitas-${data}.json`);
  writeFileSync(
    arquivo,
    JSON.stringify(
      { modelo, campos: linhas, relatorio: rel, resultados },
      null,
      1,
    ),
  );
  console.log(`\nResultados salvos em ${arquivo}`);
}
