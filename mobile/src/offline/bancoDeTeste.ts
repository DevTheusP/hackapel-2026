/// <reference types="node" />
import { DatabaseSync } from 'node:sqlite';
import type { BancoOffline } from './banco';

/** SQLite de verdade, em memória, com a mesma interface do expo-sqlite. */
export function abrir(): BancoOffline {
  const db = new DatabaseSync(':memory:');
  const com = (sql: string) => db.prepare(sql);
  return {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...p: never[]) => com(sql).run(...p),
    getFirstAsync: async (sql: string, ...p: never[]) => com(sql).get(...p) ?? null,
    getAllAsync: async (sql: string, ...p: never[]) => com(sql).all(...p),
    withTransactionAsync: async (tarefa: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await tarefa();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as BancoOffline;
}
