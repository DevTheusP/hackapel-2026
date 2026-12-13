import { z } from 'zod';

/** Resumo do relato (docs/contract.md, "Resumo do relato"). */
export const NECESSIDADES = [
  'remocao',
  'remedio',
  'agua',
  'alimento',
  'energia',
  'abrigo',
  'atendimento_saude',
  'outro',
] as const;

export const resumoSchema = z.object({
  situacao: z
    .enum(['ok', 'precisa_ajuda', 'removido', 'nao_encontrado'])
    .nullable(),
  pessoas_no_local: z.number().int().min(0).nullable(),
  necessidades: z.array(z.enum(NECESSIDADES)),
  urgencia_mencionada: z.boolean(),
  resumo: z.string(),
});
export type Resumo = z.infer<typeof resumoSchema>;
export type Necessidade = (typeof NECESSIDADES)[number];

const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const REGRAS_NECESSIDADE: [Necessidade, RegExp][] = [
  ['remocao', /tirar de casa|remover/],
  ['remedio', /remedio/],
  ['agua', /\bagua\b/],
  ['alimento', /comida|alimento/],
  ['energia', /sem luz|sem energia/],
  ['abrigo', /abrigo|desabrigad/],
  ['atendimento_saude', /ambulancia|samu|medico/],
];

/** Necessidades que a pessoa pode já ter ("tem água", "trouxe comida"): aí não é falta. */
const PODE_TER: ReadonlySet<Necessidade> = new Set(['remedio', 'agua', 'alimento']);
const TEM =
  /\b(?:tem|tinha|tava com|esta com|ta com|com|recebeu|ganhou|trouxe|trouxeram|trouxemos|levei|levamos|deixei|deixamos|entreguei|entregamos|tomou|comprou|comprei)\b/g;
const FALTA =
  /\b(?:nao tem|nao tinha|nem|sem|falta|faltando|faltou|precisa|precisando|acabou|acabando|pediu)\b/g;

/** Fim da última ocorrência de `re` em `texto` (-1 se não houver). */
function ultimoFim(re: RegExp, texto: string): number {
  let fim = -1;
  for (const m of texto.matchAll(re)) fim = m.index + m[0].length;
  return fim;
}

/**
 * A palavra só conta como falta se, na mesma oração, o último marcador antes dela não for
 * de posse. "Tem água e remédio" não é falta; "não tem remédio", "sem água" e "o remédio
 * acabou" são. Sem marcador nenhum, vale como antes: a palavra conta.
 */
function falta(n: Necessidade, re: RegExp, t: string): boolean {
  const global = new RegExp(re.source, 'g');
  for (const m of t.matchAll(global)) {
    if (!PODE_TER.has(n)) return true;
    const antes = t.slice(0, m.index);
    const inicio = Math.max(
      ...[/[.;!?]/g, /\b(?:mas|porem|so que)\b/g].map((r) => ultimoFim(r, antes)),
      antes.length - 60,
      0,
    );
    const oracao = antes.slice(inicio);
    if (ultimoFim(FALTA, oracao) >= ultimoFim(TEM, oracao)) return true;
  }
  return false;
}

/** Palavras de risco imediato (urgência na prioridade da busca ativa). Regra, sem IA. */
export const URGENCIA =
  /passando mal|passou mal|desmai|sangr|falta de ar|sem ar\b|dor no peito|inconsciente|convuls|urgente|socorro/;

const SEM_CONTATO = [
  /\bninguem (?:me )?(?:atendeu|respondeu|abriu|em casa|no local)\b/,
  /\bnao (?:achei|encontrei|localizei) (?:ninguem|ele|ela)\b/,
  /\bnao (?:achei|encontrei|localizei) (?:[oa] )?(?:endereco|casa|pessoa|moradora?|dona|seu|senhora?)\b/,
  /\bnao foi possivel (?:encontrar|localizar) ninguem\b/,
  /\b(?:casa|porta|portao) (?:ta |esta )?(?:fechad[oa]|trancad[oa]|vazia)\b/,
  /\bendereco (?:errado|inexistente|nao existe)\b/,
  /\bnao consegui (?:chegar|localizar|contato)\b/,
  /\b(?:bati|chamei).*sem resposta\b/,
];

/** A ausência pode aparecer só na frase do modelo, mesmo com situação nula. */
export function indicaAusencia(resumo: Resumo): boolean {
  if (resumo.situacao !== null) return resumo.situacao === 'nao_encontrado';
  const frase = semAcento(resumo.resumo);
  return (
    resumo.pessoas_no_local === 0 || SEM_CONTATO.some((re) => re.test(frase))
  );
}

/**
 * Fallback por palavras-chave: roda sem IA, nunca lança exceção.
 * Também é a linha de base da avaliação da IA.
 */
export function resumirPorRegra(texto: string): Resumo {
  const t = semAcento(texto);
  const necessidades = REGRAS_NECESSIDADE.filter(([n, re]) =>
    falta(n, re, t),
  ).map(([n]) => n);
  const urgencia_mencionada = URGENCIA.test(t);
  const naoEncontrado = SEM_CONTATO.some((re) => re.test(t));

  let situacao: Resumo['situacao'] = null;
  if (naoEncontrado) situacao = 'nao_encontrado';
  else if (necessidades.length > 0 || urgencia_mencionada)
    situacao = 'precisa_ajuda';
  else if (/esta bem|tudo certo/.test(t)) situacao = 'ok';

  let pessoas_no_local: number | null = null;
  if (naoEncontrado) {
    if (/ninguem em casa|casa vazia|nao encontrei ninguem/.test(t))
      pessoas_no_local = 0;
  } else if (/\b(ela|ele|dona|seu|senhora|senhor)\b/.test(t))
    pessoas_no_local = 1;

  const primeiraFrase = texto.split(/[.!?]/)[0]?.trim() ?? '';
  return {
    situacao,
    pessoas_no_local,
    necessidades,
    urgencia_mencionada,
    resumo: primeiraFrase.slice(0, 160),
  };
}
