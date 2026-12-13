import {
  Column,
  Entity,
  Index,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  IsNull,
  Not,
  type FindOptionsWhere,
} from 'typeorm';
import type { Acao } from '../config/configuracao.entity.js';
import type { TipoDeLocal } from '../geo/geo.service.js';
import type { Area } from '../geo/geometria.js';
import type { Decisao } from '../ia/decisao.js';

/** Última sugestão da IA (ou da regra) esperando a Defesa Civil. */
export type SugestaoIa = {
  decisao: Decisao;
  motivo: string;
  origem: 'ia' | 'fallback';
  relato_id: string | null;
  criado_em: string;
};

export const ORIGENS = ['integracao', 'manual', 'busca_ativa'] as const;
export type Origem = (typeof ORIGENS)[number];
export const STATUS_CHAMADO = [
  'aguardando_atendimento',
  'em_andamento',
  'concluido_sucesso',
  'concluido_inconclusivo',
] as const;
export type StatusChamado = (typeof STATUS_CHAMADO)[number];
export const ABERTOS: StatusChamado[] = [
  'aguardando_atendimento',
  'em_andamento',
];

/**
 * Painel, app e página pública só mostram chamados de uma pessoa vulnerável:
 * a busca ativa ou o chamado aberto já ligado a alguém. O chamado de fora
 * (falta de luz, árvore caída...) só serve de entrada para gerar as buscas.
 */
export const dePessoa = (
  where: FindOptionsWhere<Chamado> = {},
): FindOptionsWhere<Chamado>[] => [
  { ...where, origem: 'busca_ativa' },
  { ...where, origem: Not('busca_ativa'), vulneravel_id: Not(IsNull()) },
];

@Entity('chamado')
// Mesmo id_externo da mesma fonte não duplica
@Index(['fonte_id', 'id_externo'], { unique: true })
@Index(['status'])
@Index(['vulneravel_id'])
export class Chamado {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar' }) origem: Origem;
  @Column({ type: 'varchar' }) categoria: string;
  @Column({ type: 'varchar' }) titulo: string;
  @Column({ type: 'text' }) descricao: string;
  @Column({ type: 'varchar' }) acao: Acao;
  @Column({ type: 'varchar', default: 'aguardando_atendimento' })
  status: StatusChamado;

  @Column({ type: 'varchar', nullable: true }) endereco: string | null;
  @Column({ type: 'double precision', nullable: true }) lat: number | null;
  @Column({ type: 'double precision', nullable: true }) lon: number | null;
  @Column({ type: 'varchar', nullable: true }) rua: string | null;
  @Column({ type: 'varchar', nullable: true }) numero: string | null;
  @Column({ type: 'varchar', nullable: true }) bairro: string | null;
  @Column({ type: 'integer', nullable: true }) zona_id: number | null;
  /** Como o local foi achado: ponto, rua, bairro ou zona. */
  @Column({ type: 'varchar', nullable: true }) local_tipo: TipoDeLocal | null;
  @Column({ type: 'integer', nullable: true }) raio_m: number | null;
  @Column({ type: 'simple-json', nullable: true }) area_geojson: Area | null;

  @Column({ type: 'integer', nullable: true }) vulneravel_id: number | null;
  /** Chamado que gerou esta busca ativa. Os demais ficam em `busca_origem`. */
  @Column({ type: 'integer', nullable: true }) chamado_origem_id: number | null;
  @Column({ type: 'integer', nullable: true }) fonte_id: number | null;
  @Column({ type: 'varchar', nullable: true }) fonte_nome: string | null;
  @Column({ type: 'varchar', nullable: true }) id_externo: string | null;

  @Column({ type: 'varchar', nullable: true }) liberado_em: string | null;
  /** false = busca ativa esperando a aprovação da Defesa Civil; o app não vê. */
  @Column({ type: 'boolean', default: true }) enviado: boolean;
  @Column({ type: 'varchar', nullable: true }) aprovado_em: string | null;
  @Column({ type: 'varchar', nullable: true }) aprovado_por: string | null;
  @Column({ type: 'boolean', default: false }) sem_atendimento: boolean;
  @Column({ type: 'varchar', nullable: true })
  conclusao_observacao: string | null;
  @Column({ type: 'varchar', nullable: true }) concluido_em: string | null;
  @Column({ type: 'simple-json', nullable: true })
  sugestao_ia: SugestaoIa | null;
  @Column({ type: 'varchar' }) criado_em: string;
}

/** Histórico do chamado: "último atendimento inconclusivo porque...", "ninguém atendeu"... */
@Entity('comentario')
@Index(['chamado_id'])
export class Comentario {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'integer' }) chamado_id: number;
  @Column({ type: 'varchar' }) autor: 'defesa_civil' | 'sistema';
  @Column({ type: 'text' }) texto: string;
  @Column({ type: 'varchar' }) criado_em: string;
}

export const DECISOES_FINAIS = [
  'concluido_sucesso',
  'concluido_inconclusivo',
  'manter_ativo',
] as const;
export type DecisaoFinal = (typeof DECISOES_FINAIS)[number];

/**
 * Retroalimentação: a sugestão da IA ao lado do que a Defesa Civil decidiu.
 * As correções mais recentes voltam ao prompt; o total dá a concordância.
 */
@Entity('decisao_ia')
@Index(['concordou'])
export class DecisaoIa {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'integer' }) chamado_id: number;
  @Column({ type: 'varchar', nullable: true }) relato_id: string | null;
  /** Texto que a IA leu (transcrição + texto do relato). */
  @Column({ type: 'text', nullable: true }) texto: string | null;
  @Column({ type: 'varchar' }) sugestao_decisao: Decisao;
  @Column({ type: 'text' }) sugestao_motivo: string;
  @Column({ type: 'varchar' }) origem: 'ia' | 'fallback';
  @Column({ type: 'varchar' }) decisao_final: DecisaoFinal;
  @Column({ type: 'text', nullable: true }) motivo_final: string | null;
  /** Concluir com sucesso × manter aberto: a IA e a Defesa Civil foram para o mesmo lado? */
  @Column({ type: 'boolean' }) concordou: boolean;
  @Column({ type: 'boolean' }) motivo_editado: boolean;
  @Column({ type: 'varchar' }) criado_em: string;
}

/** Liga cada busca ativa a todos os chamados que acharam a mesma pessoa. */
@Entity('busca_origem')
export class BuscaOrigem {
  @PrimaryColumn({ type: 'integer' }) origem_id: number;
  @PrimaryColumn({ type: 'integer' }) busca_id: number;
}

@Entity('interesse')
export class Interesse {
  @PrimaryColumn({ type: 'integer' }) chamado_id: number;
  @PrimaryColumn({ type: 'integer' }) voluntario_id: number;
  @Column({ type: 'varchar' }) criado_em: string;
}

/** "Ninguém atendeu". O id vem do celular, então reenviar não repete. */
@Entity('sem_atendimento')
export class SemAtendimento {
  @PrimaryColumn({ type: 'varchar' }) id: string;
  @Column({ type: 'integer' }) chamado_id: number;
  @Column({ type: 'integer' }) voluntario_id: number;
  @Column({ type: 'varchar' }) criado_em: string;
}
