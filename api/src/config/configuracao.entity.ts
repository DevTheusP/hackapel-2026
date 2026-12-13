import { Column, Entity, PrimaryColumn } from 'typeorm';

export const ACOES = ['retirada_antecipada', 'checagem_pos_evento'] as const;
export type Acao = (typeof ACOES)[number];
/** `raio_m`: raio da busca ativa desta categoria (ponto ou rua). Sem ele, vale o raio geral. */
export type Categoria = { nome: string; acao: Acao; raio_m?: number | null };

/** Uma linha só (id = 1), editada pela Defesa Civil no painel. */
@Entity('configuracao')
export class Configuracao {
  @PrimaryColumn({ type: 'integer' }) id: number;
  @Column({ type: 'integer' }) busca_ativa_raio_m: number;
  @Column({ type: 'boolean' }) busca_ativa_automatica: boolean;
  /** Pessoa vista há menos que estes dias não ganha outra busca ativa (0 = sempre ganha). */
  @Column({ type: 'integer', default: 7 }) reatendimento_dias: number;
  @Column({ type: 'simple-json' }) categorias: Categoria[];
}

export const CONFIGURACAO_PADRAO: Configuracao = {
  id: 1,
  busca_ativa_raio_m: 300,
  busca_ativa_automatica: true,
  // [estimativa] validar com a Defesa Civil
  reatendimento_dias: 7,
  // Raios por categoria [estimativa] (geral/docs/pitch/prioridade.md); a Defesa Civil muda em Configurações
  categorias: [
    { nome: 'alagamento', acao: 'retirada_antecipada', raio_m: 300 },
    { nome: 'enchente', acao: 'retirada_antecipada', raio_m: null },
    { nome: 'deslizamento', acao: 'retirada_antecipada', raio_m: null },
    { nome: 'vendaval', acao: 'checagem_pos_evento', raio_m: 500 },
    { nome: 'queda de árvore', acao: 'checagem_pos_evento', raio_m: 100 },
    { nome: 'falta de luz', acao: 'checagem_pos_evento', raio_m: 1000 },
    { nome: 'outro', acao: 'checagem_pos_evento', raio_m: null },
  ],
};
