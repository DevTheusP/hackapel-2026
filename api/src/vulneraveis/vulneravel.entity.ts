import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const CADASTRADO_POR = ['familia', 'vizinho', 'voluntario'] as const;
export const STATUS_VULNERAVEL = ['ativo', 'visitado_inativo'] as const;
export type StatusVulneravel = (typeof STATUS_VULNERAVEL)[number];

@Entity('vulneravel')
export class Vulneravel {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar' }) nome: string;
  @Column({ type: 'integer', nullable: true }) idade: number | null;
  @Column({ type: 'varchar' }) endereco: string;
  @Column({ type: 'double precision' }) lat: number;
  @Column({ type: 'double precision' }) lon: number;
  @Column({ type: 'integer', nullable: true }) zona_id: number | null;
  /** Condições: true, false ou null ("não sei"). */
  @Column({ type: 'boolean', nullable: true }) mora_sozinho: boolean | null;
  @Column({ type: 'boolean', nullable: true }) acamado: boolean | null;
  @Column({ type: 'boolean', nullable: true })
  mobilidade_reduzida: boolean | null;
  @Column({ type: 'boolean', nullable: true }) deficiencia: boolean | null;
  @Column({ type: 'varchar', nullable: true }) observacao: string | null;
  @Column({ type: 'varchar', nullable: true })
  contato_referencia: string | null;
  @Column({ type: 'varchar' })
  cadastrado_por: (typeof CADASTRADO_POR)[number];
  @Column({ type: 'varchar', unique: true }) protocolo: string;
  @Column({ type: 'varchar' }) termos_versao: string;
  @Column({ type: 'varchar' }) criado_em: string;
  @Column({ type: 'varchar', default: 'ativo' }) status: StatusVulneravel;
  @Column({ type: 'varchar', nullable: true })
  visitado_inativo_em: string | null;
  @Column({ type: 'integer', nullable: true })
  visitado_inativo_por: number | null;
}
