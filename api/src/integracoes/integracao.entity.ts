import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('fonte_integracao')
export class FonteIntegracao {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar' }) nome: string;
  @Column({ type: 'varchar', unique: true }) token_hash: string;
  @Column({ type: 'boolean', default: true }) ativa: boolean;
  @Column({ type: 'varchar' }) criado_em: string;
}

/** Registro de cada chamada ao webhook, com ou sem sucesso. */
@Entity('recebimento')
@Index(['fonte_id'])
export class Recebimento {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'integer' }) fonte_id: number;
  @Column({ type: 'varchar' }) recebido_em: string;
  @Column({ type: 'varchar', nullable: true }) id_externo: string | null;
  @Column({ type: 'varchar' }) status_processamento: 'ok' | 'erro';
  @Column({ type: 'text', nullable: true }) erro: string | null;
  @Column({ type: 'integer', nullable: true }) chamado_id: number | null;
  @Column({ type: 'integer', default: 0 }) busca_ativa_criados: number;
  @Column({ type: 'integer', default: 0 }) busca_ativa_existentes: number;
}
