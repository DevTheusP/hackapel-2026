import { z } from 'zod';
import type { Resumo } from './resumo.js';

/**
 * Sugestão de decisão do chamado, depois de cada vídeo processado
 * (geral/docs/pitch/ia-decisao-e-busca-ativa.md). Só sugere: quem conclui é a Defesa Civil.
 */
export const DECISOES = [
  'concluido_sucesso',
  'concluido_inconclusivo',
  'manter_em_andamento',
] as const;
export type Decisao = (typeof DECISOES)[number];

export const sugestaoSchema = z.object({
  decisao: z.enum(DECISOES),
  motivo: z.string().min(1).max(300),
});
export type Sugestao = z.infer<typeof sugestaoSchema>;

/** Decisão da Defesa Civil que corrigiu a IA. As últimas entram no prompt como exemplo. */
export const correcaoSchema = z.object({
  texto: z.string().min(1).max(5000),
  decisao: z.enum(DECISOES),
  motivo: z.string().max(300).optional(),
});
export type Correcao = z.infer<typeof correcaoSchema>;

/** Quantas correções da Defesa Civil vão no prompt (as mais recentes). */
export const MAX_CORRECOES = 5;

/**
 * Fallback por regra a partir do resumo: roda sem IA e nunca lança.
 * Urgência ou algo faltando mantém o chamado aberto; ninguém encontrado é inconclusivo.
 */
export function decidirPorRegra(resumo: Resumo): Sugestao {
  if (resumo.urgencia_mencionada)
    return {
      decisao: 'manter_em_andamento',
      motivo: 'Relato menciona urgência.',
    };
  if (resumo.situacao === 'removido')
    return {
      decisao: 'concluido_sucesso',
      motivo: 'A pessoa já saiu do local para um lugar seguro.',
    };
  if (resumo.situacao === 'precisa_ajuda' || resumo.necessidades.length > 0)
    return {
      decisao: 'manter_em_andamento',
      motivo: `Ainda falta: ${resumo.necessidades.join(', ') || 'ajuda'}.`,
    };
  if (resumo.situacao === 'ok')
    return {
      decisao: 'concluido_sucesso',
      motivo: 'A pessoa foi encontrada e não precisa de nada.',
    };
  if (resumo.situacao === 'nao_encontrado')
    return {
      decisao: 'concluido_inconclusivo',
      motivo: 'Ninguém foi encontrado: pedir nova visita.',
    };
  return {
    decisao: 'concluido_inconclusivo',
    motivo: 'O relato não permite confirmar a situação da pessoa.',
  };
}

/**
 * Rede de segurança depois do modelo: a sugestão não pode contradizer o resumo.
 * Urgência nunca conclui; pessoa bem (ou removida), sem nada faltando, nunca é inconclusivo;
 * e não conclui com sucesso se falta algo que o resumo da IA **e** as palavras-chave do
 * relato apontam juntos (avaliação de 13/12, caso v057: o modelo copiou o exemplo do prompt).
 * Só a IA apontando a falta não basta: muitas vezes é o que já foi resolvido na visita.
 */
export function contradizResumo(
  resumo: Resumo,
  sugestao: Sugestao,
  /** Necessidades que as palavras-chave acham no relato (`resumirPorRegra(texto).necessidades`). */
  confirmadas: readonly string[] = [],
): boolean {
  if (resumo.urgencia_mencionada)
    return sugestao.decisao !== 'manter_em_andamento';
  if (
    sugestao.decisao === 'concluido_sucesso' &&
    resumo.situacao !== 'removido' &&
    resumo.necessidades.length > 0
  ) {
    if (resumo.necessidades.some((n) => confirmadas.includes(n))) return true;
  }
  const bem =
    (resumo.situacao === 'ok' || resumo.situacao === 'removido') &&
    resumo.necessidades.length === 0;
  return bem && sugestao.decisao === 'concluido_inconclusivo';
}

export const PROMPT_DECISAO = `Você ajuda a Defesa Civil de Pelotas a decidir o que fazer com um chamado de checagem de uma pessoa vulnerável, depois da visita de um voluntário.
Você recebe o relato do voluntário e o resumo já organizado. Responda só com o JSON pedido. Você só sugere: quem decide é a Defesa Civil.

decisao:
- concluido_sucesso: a pessoa está bem, foi levada para um lugar seguro (abrigo, hospital, casa de parente), ou o que faltava já foi resolvido na visita.
- concluido_inconclusivo: não dá para confirmar a situação da pessoa (ninguém atendeu, endereço não existe, relato vago). A Defesa Civil vai pedir nova visita.
- manter_em_andamento: ainda falta algo que precisa de outra ação (remédio, remoção, atendimento de saúde, água, comida) ou há risco imediato.

Histórico: se houver visitas anteriores, o relato atual vale mais. Uma visita nova pode confirmar o que a anterior não conseguiu; nunca repita o motivo de uma visita antiga.

motivo: uma frase curta em português explicando a sugestão, sem inventar. Ela vira o comentário do chamado para o próximo voluntário.
- Em concluido_inconclusivo, diga o que impediu a confirmação e o que alguém informou (vizinho, parente), se o relato disser.`;

const EXEMPLOS_DECISAO: [string, Sugestao][] = [
  [
    'A dona Cida já foi pra casa da filha ontem, a casa tá fechada.',
    {
      decisao: 'concluido_sucesso',
      motivo: 'Dona Cida está em segurança na casa da filha.',
    },
  ],
  [
    'Faltava o remédio da pressão do seu Jorge, a gente trouxe da UBS e ele já tomou. Tá tudo certo agora.',
    {
      decisao: 'concluido_sucesso',
      motivo: 'O remédio que faltava foi entregue na visita.',
    },
  ],
  [
    'Bati na casa do seu Roberto, ninguém respondeu, a porta tá trancada.',
    {
      decisao: 'concluido_inconclusivo',
      motivo: 'Ninguém atendeu: não dá para confirmar como ele está.',
    },
  ],
  [
    'A dona Neusa está sem luz e o concentrador de oxigênio dela não liga.',
    {
      decisao: 'manter_em_andamento',
      motivo: 'Precisa de energia para o aparelho de oxigênio.',
    },
  ],
];

/**
 * Mensagens do chat: sistema, exemplos fixos, correções da Defesa Civil e o relato.
 * `historico` é a memória do chamado: comentários e relatos anteriores, do mais antigo ao mais novo.
 */
export function mensagensDecisao(
  texto: string,
  resumo: Resumo,
  correcoes: Correcao[] = [],
  historico: string[] = [],
) {
  const exemplos: [string, Sugestao][] = [
    ...EXEMPLOS_DECISAO,
    ...correcoes.slice(-MAX_CORRECOES).map((c): [string, Sugestao] => [
      c.texto,
      {
        decisao: c.decisao,
        motivo: c.motivo || 'Decisão corrigida pela Defesa Civil.',
      },
    ]),
  ];
  return [
    { role: 'system', content: PROMPT_DECISAO },
    ...exemplos.flatMap(([relato, sugestao]) => [
      { role: 'user', content: `Relato: ${relato}` },
      { role: 'assistant', content: JSON.stringify(sugestao) },
    ]),
    {
      role: 'user',
      content: [
        historico.length
          ? `Histórico deste chamado (visitas anteriores):\n${historico.map((h) => `- ${h}`).join('\n')}`
          : '',
        `Relato: ${texto}`,
        `Resumo organizado: ${JSON.stringify(resumo)}`,
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];
}
