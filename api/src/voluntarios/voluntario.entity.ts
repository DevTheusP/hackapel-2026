import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const STATUS_VOLUNTARIO = ['pendente', 'aprovado', 'rejeitado'] as const;
export type StatusVoluntario = (typeof STATUS_VOLUNTARIO)[number];

/** Tabela `voluntario` do docs/contract.md. Tipos explícitos: rodam em Postgres e SQLite. */
@Entity('voluntario')
export class Voluntario {
  @PrimaryGeneratedColumn() id: number;

  @Column({ type: 'varchar' }) nome: string;

  @Column({ type: 'varchar', nullable: true }) contato: string | null;

  @Column({ type: 'double precision', nullable: true }) lat: number | null;

  @Column({ type: 'double precision', nullable: true }) lon: number | null;

  @Column({ type: 'integer', nullable: true }) zona_id: number | null;

  @Column({ type: 'varchar', default: 'pendente' }) status: StatusVoluntario;

  @Column({ type: 'varchar', nullable: true }) motivo_rejeicao: string | null;

  @Column({ type: 'varchar' }) criado_em: string;

  @Column({ type: 'varchar', nullable: true }) decidido_em: string | null;
}
