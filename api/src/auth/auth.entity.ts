import { Column, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';

/** Pessoa da Defesa Civil que usa o painel. */
@Entity('administrador')
export class Administrador {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar' }) nome: string;
  @Column({ type: 'varchar', unique: true }) email: string;
  @Column({ type: 'varchar' }) senha_hash: string;
}

export type Papel = 'admin' | 'voluntario';

/** Sessão de login. Guarda só o hash do token; apagar a linha encerra a sessão. */
@Entity('sessao')
export class Sessao {
  @PrimaryColumn({ type: 'varchar' }) token_hash: string;
  @Column({ type: 'varchar' }) papel: Papel;
  @Column({ type: 'integer' }) usuario_id: number;
  @Column({ type: 'varchar' }) expira_em: string;
}
