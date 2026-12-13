import type { Resumo } from './resumo.js';

/**
 * Prompt do resumo do relato. As definições abaixo são as mesmas usadas para
 * rotular eval/relatos.jsonl: mudou uma, mude a outra e rode `node eval/avaliar.ts`.
 */
export const PROMPT = `Você organiza relatos de voluntários da Defesa Civil de Pelotas sobre a visita a uma casa.
Responda só com o JSON pedido. Não invente nada que o relato não diga.

situacao:
- ok: a pessoa foi encontrada e não precisa de nada.
- precisa_ajuda: a pessoa está no local e precisa de pelo menos uma coisa.
- removido: a pessoa já saiu do local (levada pela equipe, para abrigo, hospital ou casa de parente). Continua removido mesmo se precisar de algo.
- nao_encontrado: o relato descreve uma tentativa de visita sem contato, como porta fechada, ninguém atendeu ou endereço não localizado.
- null: relato vago, incompleto ou sobre outro assunto. Sem informação da visita, use também pessoas_no_local null. Não suponha que alguém tentou contato ou que a casa estava vazia.

pessoas_no_local: quantas pessoas estão na casa agora.
- Uma pessoa citada (dona, seu, ela, ele, a senhora) conta 1; "o casal" ou "ela e o marido" contam 2.
- removido ou ninguém em casa: 0.
- null só se for impossível saber (endereço não existe, ouviu barulho mas ninguém atendeu).

necessidades: só o que falta AGORA. Ignore o que o relato diz que já tem ou que não falta.
- remocao: a pessoa precisa ser tirada de casa (água entrando, ilhada, não consegue sair sozinha).
- remedio: falta remédio.
- agua: falta água para beber ou usar. Água de enchente entrando na casa NÃO é necessidade de água.
- alimento: falta comida ou leite.
- energia: sem luz ou sem energia para aparelho.
- abrigo: precisa de um lugar para ficar.
- atendimento_saude: está doente, machucado, passando mal, ou precisa de médico/posto/ambulância.
- outro: qualquer outra coisa (fralda, gás, cadeira de rodas, roupa).

urgencia_mencionada: true só se o relato fala em risco imediato à vida ou à saúde (sangramento, desmaio, falta de ar, dor no peito, passando mal, pessoa ilhada com a água subindo) ou usa "urgente", "agora", "rápido". Faltar remédio, comida ou luz, sozinho, é false.

resumo: uma frase curta em português, sem inventar.`;

/** Exemplos (few-shot). Não repetem os relatos de eval/relatos.jsonl. */
export const EXEMPLOS: [string, Resumo][] = [
  [
    'Seu Antônio tá bem, mas a água chegou no portão e ele não anda sozinho, tem que levar ele pro abrigo.',
    {
      situacao: 'precisa_ajuda',
      pessoas_no_local: 1,
      necessidades: ['remocao', 'abrigo'],
      urgencia_mencionada: false,
      resumo: 'Seu Antônio não anda sozinho e precisa ser levado ao abrigo.',
    },
  ],
  [
    'Visitei a família da dona Sônia, os quatro estão bem, já têm comida e água, só falta luz.',
    {
      situacao: 'precisa_ajuda',
      pessoas_no_local: 4,
      necessidades: ['energia'],
      urgencia_mencionada: false,
      resumo: 'Família de quatro pessoas bem, só sem luz.',
    },
  ],
  [
    'A Lua é o único satélite natural da Terra.',
    {
      situacao: null,
      pessoas_no_local: null,
      necessidades: [],
      urgencia_mencionada: false,
      resumo: 'A fala não informa a situação da pessoa.',
    },
  ],
  [
    'Bati na casa do seu Roberto, ninguém respondeu, a porta tá trancada.',
    {
      situacao: 'nao_encontrado',
      pessoas_no_local: 0,
      necessidades: [],
      urgencia_mencionada: false,
      resumo: 'Ninguém atendeu na casa do seu Roberto.',
    },
  ],
  [
    'A dona Cida já foi pra casa da filha ontem, a casa tá fechada.',
    {
      situacao: 'removido',
      pessoas_no_local: 0,
      necessidades: [],
      urgencia_mencionada: false,
      resumo: 'Dona Cida saiu e está na casa da filha.',
    },
  ],
  [
    'O seu Lucas tá com dor no peito e a rua tá alagada, precisa de ambulância urgente.',
    {
      situacao: 'precisa_ajuda',
      pessoas_no_local: 1,
      necessidades: ['atendimento_saude'],
      urgencia_mencionada: true,
      resumo: 'Seu Lucas com dor no peito precisa de ambulância urgente.',
    },
  ],
];

/** Mensagens do chat: sistema, exemplos (usuário → resposta) e o relato. */
export function mensagens(texto: string) {
  return [
    { role: 'system', content: PROMPT },
    ...EXEMPLOS.flatMap(([relato, resumo]) => [
      { role: 'user', content: relato },
      { role: 'assistant', content: JSON.stringify(resumo) },
    ]),
    { role: 'user', content: texto },
  ];
}
