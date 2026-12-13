import { contarOcorrencias, prepararBanco, salvarOcorrencias, type BancoOffline } from './banco';

function bancoFalso(total = 0) {
  return {
    execAsync: jest.fn().mockResolvedValue(undefined),
    runAsync: jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 }),
    getFirstAsync: jest.fn().mockResolvedValue({ total }),
    withTransactionAsync: jest.fn(async (tarefa: () => Promise<void>) => tarefa()),
  } as unknown as jest.Mocked<BancoOffline>;
}

describe('banco offline', () => {
  it('cria as tabelas de ocorrências e da fila de relatos', async () => {
    const db = bancoFalso();
    await prepararBanco(db);
    const sql = db.execAsync.mock.calls[0][0];
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS ocorrencia');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS fila_relato');
  });

  it('troca a lista inteira de ocorrências numa transação', async () => {
    const db = bancoFalso();
    await salvarOcorrencias(db, [{ id: 1 }, { id: 2 }], '2026-12-13T10:00:00-03:00');

    expect(db.withTransactionAsync).toHaveBeenCalledTimes(1);
    expect(db.runAsync).toHaveBeenNthCalledWith(1, 'DELETE FROM ocorrencia');
    expect(db.runAsync).toHaveBeenNthCalledWith(
      3,
      'INSERT INTO ocorrencia (id, dados, baixado_em) VALUES (?, ?, ?)',
      2,
      '{"id":2}',
      '2026-12-13T10:00:00-03:00',
    );
  });

  it('conta as ocorrências salvas', async () => {
    await expect(contarOcorrencias(bancoFalso(7))).resolves.toBe(7);
  });
});
