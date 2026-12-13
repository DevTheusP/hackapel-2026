import { Column, Entity, PrimaryColumn } from 'typeorm';

export const ACOES = ['retirada_antecipada', 'checagem_pos_evento'] as const;
export type Acao = (typeof ACOES)[number];
export type Categoria = { nome: string; acao: Acao };

/** Uma linha só (id = 1), editada pela Defesa Civil no painel. */
@Entity('configuracao')
export class Configuracao {
  @PrimaryColumn({ type: 'integer' }) id: number;
  @Column({ type: 'integer' }) busca_ativa_raio_m: number;
  @Column({ type: 'boolean' }) busca_ativa_automatica: boolean;
  @Column({ type: 'simple-json' }) categorias: Categoria[];
}

export const CONFIGURACAO_PADRAO: Configuracao = {
  id: 1,
  busca_ativa_raio_m: 300,
  busca_ativa_automatica: true,
  categorias: [
    { nome: 'alagamento', acao: 'retirada_antecipada' },
    { nome: 'enchente', acao: 'retirada_antecipada' },
    { nome: 'deslizamento', acao: 'retirada_antecipada' },
    { nome: 'vendaval', acao: 'checagem_pos_evento' },
    { nome: 'queda de árvore', acao: 'checagem_pos_evento' },
    { nome: 'falta de luz', acao: 'checagem_pos_evento' },
    { nome: 'outro', acao: 'checagem_pos_evento' },
  ],
};
