import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';

export type TipoDeBanco = 'postgres' | 'sqlite';

export function tipoDeBanco(env: NodeJS.ProcessEnv = process.env): TipoDeBanco {
  return env.DB_TYPE === 'postgres' ? 'postgres' : 'sqlite';
}

/**
 * Postgres (DB_TYPE=postgres, DATABASE_URL) ou SQLite em arquivo, o modo
 * offline que roda sem Docker (DB_TYPE=sqlite, DB_FILE).
 * DB_SYNC=true cria as tabelas pelas entidades: só para banco descartável.
 */
export function opcoesDoBanco(
  env: NodeJS.ProcessEnv = process.env,
): TypeOrmModuleOptions {
  const synchronize = env.DB_SYNC !== 'false';

  if (tipoDeBanco(env) === 'postgres') {
    return {
      type: 'postgres',
      url: env.DATABASE_URL,
      autoLoadEntities: true,
      synchronize,
    };
  }

  const database = env.DB_FILE ?? 'data/nupdec.db';
  if (database !== ':memory:')
    mkdirSync(dirname(database), { recursive: true });
  return {
    type: 'better-sqlite3',
    database,
    autoLoadEntities: true,
    synchronize,
  };
}
