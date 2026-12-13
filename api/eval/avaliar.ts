/**
 * Avaliação da IA do resumo: compara IA (via API) e fallback (regras) com o esperado.
 *
 * Uso (na pasta api/, com a API rodando e AI_MODE=ollama):
 *   node eval/avaliar.ts            # tabela de acerto
 *   node eval/avaliar.ts --erros    # também lista onde cada um errou
 *   node eval/avaliar.ts eval/relatos-novos.jsonl   # outro arquivo de relatos
 *
 * Campos avaliados: situacao, pessoas_no_local, necessidades (como conjunto), urgencia_mencionada.
 * O texto livre do resumo não entra na nota.
 */
import { cabecalhos } from './entrar.ts';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Resumo = {
  situacao: string | null;
  pessoas_no_local: number | null;
  necessidades: string[];
  urgencia_mencionada: boolean;
};
type Caso = { texto: string; esperado: Resumo };

const CAMPOS = [
  'situacao',
  'pessoas_no_local',
  'necessidades',
  'urgencia_mencionada',
] as const;
type Campo = (typeof CAMPOS)[number];

const API_URL = process.env.API_URL ?? 'http://localhost:8000';
const CABECALHOS = await cabecalhos(API_URL);
const mostrarErros = process.argv.includes('--erros');

// Import dinâmico: o tsc do projeto não aceita importar com extensão .ts,
// e o Node só roda TypeScript direto com a extensão .ts.
const caminhoResumo = new URL('../src/ia/resumo.ts', import.meta.url).href;
const { resumirPorRegra } = (await import(caminhoResumo)) as {
  resumirPorRegra: (texto: string) => Resumo;
};

const arquivo =
  process.argv.slice(2).find((arg) => !arg.startsWith('--')) ??
  new URL('relatos.jsonl', import.meta.url).pathname;
const casos: Caso[] = readFileSync(resolve(arquivo), 'utf8')
  .split('\n')
  .filter((linha) => linha.trim())
  .map((linha) => JSON.parse(linha) as Caso);

function igual(campo: Campo, obtido: Resumo, esperado: Resumo): boolean {
  if (campo === 'necessidades') {
    const a = [...obtido.necessidades].sort().join(',');
    const b = [...esperado.necessidades].sort().join(',');
    return a === b;
  }
  return obtido[campo] === esperado[campo];
}

async function resumirPelaIa(
  texto: string,
): Promise<{ resumo: Resumo; origem: string }> {
  const resposta = await fetch(`${API_URL}/api/ia/resumir`, {
    method: 'POST',
    headers: CABECALHOS,
    body: JSON.stringify({ texto }),
  });
  if (!resposta.ok) throw new Error(`API respondeu ${resposta.status}`);
  return (await resposta.json()) as { resumo: Resumo; origem: string };
}

const acertos = {
  ia: Object.fromEntries(CAMPOS.map((c) => [c, 0])) as Record<Campo, number>,
  fallback: Object.fromEntries(CAMPOS.map((c) => [c, 0])) as Record<
    Campo,
    number
  >,
};
let respostasDaIa = 0;
const tempos: number[] = [];
const erros: string[] = [];

for (const [i, caso] of casos.entries()) {
  const inicio = Date.now();
  const { resumo: daIa, origem } = await resumirPelaIa(caso.texto);
  tempos.push((Date.now() - inicio) / 1000);
  if (origem === 'ia') respostasDaIa++;
  const daRegra = resumirPorRegra(caso.texto);

  for (const campo of CAMPOS) {
    if (igual(campo, daIa, caso.esperado)) acertos.ia[campo]++;
    else
      erros.push(
        `#${i + 1} IA ${campo}: ${JSON.stringify(daIa[campo])} (esperado ${JSON.stringify(caso.esperado[campo])}) | ${caso.texto}`,
      );
    if (igual(campo, daRegra, caso.esperado)) acertos.fallback[campo]++;
  }
  process.stdout.write('.');
}
process.stdout.write('\n\n');

const pct = (n: number, total: number) =>
  `${((100 * n) / total).toFixed(0)}%`.padStart(5);
const total = casos.length;
console.log(`Arquivo: ${arquivo}`);
console.log(
  `Casos: ${total} · respostas vindas da IA: ${respostasDaIa}/${total}`,
);
console.log(
  `Tempo por relato (IA): mediana ${tempos.sort((a, b) => a - b)[Math.floor(tempos.length / 2)]?.toFixed(1)} s, máx ${Math.max(...tempos).toFixed(1)} s\n`,
);
console.log('campo                  IA  fallback');
for (const campo of CAMPOS)
  console.log(
    `${campo.padEnd(20)} ${pct(acertos.ia[campo], total)}   ${pct(acertos.fallback[campo], total)}`,
  );
const soma = (r: Record<Campo, number>) => CAMPOS.reduce((s, c) => s + r[c], 0);
console.log(
  `${'GERAL'.padEnd(20)} ${pct(soma(acertos.ia), total * CAMPOS.length)}   ${pct(soma(acertos.fallback), total * CAMPOS.length)}`,
);
if (respostasDaIa < total)
  console.log(
    `\nAtenção: ${total - respostasDaIa} respostas vieram do fallback (IA fora do ar ou timeout).`,
  );
if (mostrarErros) console.log(`\nErros da IA:\n${erros.join('\n')}`);
