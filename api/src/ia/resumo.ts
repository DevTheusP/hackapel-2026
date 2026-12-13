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

/** Palavras de risco imediato. Também é a rede de segurança da IA (ia.service.ts). */
export const URGENCIA =
  /passando mal|passou mal|desmai|sangr|falta de ar|sem ar\b|dor no peito|inconsciente|convuls|urgente|socorro/;

/**
 * Fallback por palavras-chave: roda sem IA, nunca lança exceção.
 * Também é a linha de base da avaliação da IA.
 */
export function resumirPorRegra(texto: string): Resumo {
  const t = semAcento(texto);
  const necessidades = REGRAS_NECESSIDADE.filter(([, re]) => re.test(t)).map(
    ([n]) => n,
  );
  const urgencia_mencionada = URGENCIA.test(t);
  const naoEncontrado = /nao encontrei|ninguem em casa/.test(t);

  let situacao: Resumo['situacao'] = null;
  if (naoEncontrado) situacao = 'nao_encontrado';
  else if (necessidades.length > 0 || urgencia_mencionada)
    situacao = 'precisa_ajuda';
  else if (/esta bem|tudo certo/.test(t)) situacao = 'ok';

  let pessoas_no_local: number | null = null;
  if (naoEncontrado) pessoas_no_local = 0;
  else if (/\b(ela|ele|dona|seu|senhora|senhor)\b/.test(t))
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
