import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const STATUS_VOLUNTARIO = [
  'pendente',
  'aprovado',
  'rejeitado',
  'inativo',
] as const;
export type StatusVoluntario = (typeof STATUS_VOLUNTARIO)[number];

/** Telefone sem espaço e sem pontuação: é o login do voluntário. */
export const chaveDeContato = (contato: string) =>
  contato.toUpperCase().replace(/[^0-9A-Z]/g, '');

/** Tipos explícitos: rodam em Postgres e SQLite. */
@Entity('voluntario')
export class Voluntario {
  @PrimaryGeneratedColumn() id: number;

  /** Nulo quando a pessoa sai da plataforma (conta inativa). */
  @Column({ type: 'varchar', nullable: true }) nome: string | null;

  @Column({ type: 'varchar', nullable: true }) contato: string | null;

  @Column({ type: 'varchar', nullable: true, unique: true })
  contato_chave: string | null;

  /** Só os 11 dígitos. Nulo quando a pessoa sai da plataforma (LGPD). */
  @Column({ type: 'varchar', nullable: true, unique: true }) cpf: string | null;
  /** Endereço digitado no cadastro (rua, número, bairro, CEP). Só o painel vê. */
  @Column({ type: 'varchar', nullable: true }) endereco: string | null;

  @Column({ type: 'varchar', nullable: true }) senha_hash: string | null;

  @Column({ type: 'double precision', nullable: true }) lat: number | null;

  @Column({ type: 'double precision', nullable: true }) lon: number | null;

  @Column({ type: 'integer', nullable: true }) zona_id: number | null;

  @Column({ type: 'varchar', default: 'pendente' }) status: StatusVoluntario;

  @Column({ type: 'varchar', nullable: true }) motivo_rejeicao: string | null;

  @Column({ type: 'varchar' }) termos_versao: string;

  @Column({ type: 'varchar' }) termos_aceitos_em: string;

  @Column({ type: 'varchar' }) criado_em: string;

  @Column({ type: 'varchar', nullable: true }) decidido_em: string | null;
}
