import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** `pendente`: cadastrado por vizinho ou familiar, aguarda a Defesa Civil (fora do mapa e da busca). */
export const STATUS_VULNERAVEL = [
  'pendente',
  'ativo',
  'visitado_inativo',
] as const;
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
  /** Apoio: vizinho, familiar ou conhecido que a Defesa Civil pode procurar. Opcional. */
  @Column({ type: 'varchar', nullable: true }) apoio_nome: string | null;
  @Column({ type: 'varchar', nullable: true }) apoio_contato: string | null;

  /** Só os 11 dígitos. Só a Defesa Civil vê: nunca vai para o app do voluntário nem para a página pública. */
  @Column({ type: 'varchar', unique: true, nullable: true }) cpf: string | null;
  @Column({ type: 'varchar', unique: true }) protocolo: string;
  @Column({ type: 'varchar' }) termos_versao: string;
  @Column({ type: 'varchar' }) criado_em: string;
  @Column({ type: 'varchar', default: 'pendente' }) status: StatusVulneravel;
  @Column({ type: 'varchar', nullable: true })
  visitado_inativo_em: string | null;
  @Column({ type: 'integer', nullable: true })
  visitado_inativo_por: number | null;
}
