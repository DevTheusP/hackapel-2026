import {
  Column,
  Entity,
  Index,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Sugestao } from '../ia/decisao.js';
import type { Resumo } from '../ia/resumo.js';

@Entity('relato')
@Index(['chamado_id'])
export class Relato {
  /** UUID gerado no celular: reenviar o mesmo relato não duplica. */
  @PrimaryColumn({ type: 'varchar' }) id: string;
  @Column({ type: 'integer' }) chamado_id: number;
  @Column({ type: 'integer' }) voluntario_id: number;
  @Column({ type: 'double precision', nullable: true }) lat: number | null;
  @Column({ type: 'double precision', nullable: true }) lon: number | null;
  @Column({ type: 'text', nullable: true }) texto: string | null;
  @Column({ type: 'text', nullable: true }) transcricao: string | null;
  @Column({ type: 'varchar', nullable: true })
  origem_transcricao: 'whisper' | 'sem_video' | 'falhou' | null;
  @Column({ type: 'simple-json', nullable: true }) resumo: Resumo | null;
  @Column({ type: 'varchar', nullable: true })
  origem_resumo: 'ia' | 'fallback' | null;
  /** Decisão sugerida depois deste vídeo (a Defesa Civil confirma ou troca). */
  @Column({ type: 'simple-json', nullable: true }) sugestao: Sugestao | null;
  @Column({ type: 'varchar', nullable: true })
  origem_sugestao: 'ia' | 'fallback' | null;
  /** pendente = a IA ainda não terminou. */
  @Column({ type: 'varchar' }) status: 'pendente' | 'processado';
  @Column({ type: 'varchar' }) criado_em: string;
  @Column({ type: 'varchar' }) sincronizado_em: string;
}

/** Metadados do vídeo. O arquivo fica no storage, nunca no banco. */
@Entity('arquivo')
export class Arquivo {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', unique: true }) relato_id: string;
  @Column({ type: 'varchar' }) chave: string;
  @Column({ type: 'varchar' }) content_type: string;
  @Column({ type: 'integer' }) bytes: number;
  @Column({ type: 'integer' }) segundos: number;
  @Column({ type: 'varchar' }) criado_em: string;
}
