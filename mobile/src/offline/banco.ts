import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Banco SQLite do celular: guarda as ocorrências baixadas e a fila de relatos
 * para o voluntário trabalhar sem sinal.
 */
export type BancoOffline = Pick<
  SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getFirstAsync' | 'withTransactionAsync'
>;

export async function prepararBanco(db: BancoOffline): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS ocorrencia (
      id INTEGER PRIMARY KEY NOT NULL,
      dados TEXT NOT NULL,
      baixado_em TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fila_relato (
      id TEXT PRIMARY KEY NOT NULL,
      dados TEXT NOT NULL,
      criado_em TEXT NOT NULL
    );
  `);
}

/** Troca a lista inteira de ocorrências pela que veio da API. */
export async function salvarOcorrencias(
  db: BancoOffline,
  ocorrencias: { id: number }[],
  agora: string = new Date().toISOString(),
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM ocorrencia');
    for (const ocorrencia of ocorrencias) {
      await db.runAsync(
        'INSERT INTO ocorrencia (id, dados, baixado_em) VALUES (?, ?, ?)',
        ocorrencia.id,
        JSON.stringify(ocorrencia),
        agora,
      );
    }
  });
}

export async function contarOcorrencias(db: BancoOffline): Promise<number> {
  const linha = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM ocorrencia',
  );
  return linha?.total ?? 0;
}
