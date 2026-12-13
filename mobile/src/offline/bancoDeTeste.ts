/// <reference types="node" />
import { DatabaseSync } from 'node:sqlite';
import { umaPorVez } from './banco';

type Cru = Parameters<typeof umaPorVez>[0];

/** O banco como o app usa: uma operação por vez. */
export const abrir = () => umaPorVez(abrirCru());

/** SQLite de verdade, em memória, com a mesma interface do expo-sqlite. */
export function abrirCru(): Cru {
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
  } as unknown as Cru;
}
