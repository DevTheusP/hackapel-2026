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

export const ORIGENS = ['integracao', 'manual', 'busca_ativa'] as const;
export type Origem = (typeof ORIGENS)[number];
export const STATUS_CHAMADO = [
  'aguardando_atendimento',
  'em_andamento',
  // O voluntário foi, não resolveu e passou para a Defesa Civil. Sai do app.
  'encaminhado',
  'concluido_sucesso',
  'concluido_inconclusivo',
] as const;
export type StatusChamado = (typeof STATUS_CHAMADO)[number];
/** Abertos para os voluntários (aparecem no app). */
export const ABERTOS: StatusChamado[] = [
  'aguardando_atendimento',
  'em_andamento',
];
/** Ainda não encerrados: os abertos e os encaminhados à Defesa Civil. */
export const NAO_ENCERRADOS: StatusChamado[] = [...ABERTOS, 'encaminhado'];

/**
 * O que o voluntário diz da visita. Resolvido encerra; não resolvido encaminha à
 * Defesa Civil; inconclusivo (ninguém atendeu, não deu para ver) encerra sem encaminhar.
 */
export const RESULTADOS = [
  'resolvido',
  'nao_resolvido',
  'inconclusivo',
] as const;
export type Resultado = (typeof RESULTADOS)[number];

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
  /** Último resultado dado pelo voluntário. */
  @Column({ type: 'varchar', nullable: true }) resultado: Resultado | null;
  /**
   * Quando a pessoa foi vista (resolvido ou não resolvido). Dentro do período das
   * Configurações (`reatendimento_dias`), ela não ganha outra busca ativa.
   */
  @Column({ type: 'varchar', nullable: true }) atendido_em: string | null;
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
