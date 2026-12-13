import type { SQLiteDatabase } from 'expo-sqlite';
import type { Chamado, Resultado } from '../api/tipos';

/**
 * Banco SQLite do celular: chamados baixados e fila do que foi feito sem sinal.
 * Uma fila só, para tudo ser enviado na ordem em que aconteceu.
 */
export type BancoOffline = Pick<
  SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getFirstAsync' | 'getAllAsync' | 'withTransactionAsync'
>;

export type DadosDoRelato = {
  texto: string | null;
  lat: number | null;
  lon: number | null;
  video_local: string | null;
  video_segundos: number | null;
  bytes: number;
  /** Chave no storage depois que o vídeo subiu: se cair, o envio continua daqui. */
  video_chave: string | null;
  /** Vezes que o vídeo subiu e o servidor não achou: no limite, vira erro em vez de laço. */
  reenvios?: number;
  /**
   * Como foi a visita. Fica no JSON de `dados` (sem coluna nova): item antigo da fila,
   * salvo antes desta versão, não tem o campo e vai sem resultado.
   */
  resultado?: Resultado | null;
};
type Base = {
  id: string;
  chamado_id: number;
  titulo: string;
  criado_em: string;
  /** Recusado pelo servidor: não é reenviado sozinho. */
  erro: string | null;
};
export type ItemRelato = Base & { tipo: 'relato'; dados: DadosDoRelato };
export type ItemDaFila =
  | ItemRelato
  | (Base & { tipo: 'interesse'; dados: { interesse: boolean } })
  | (Base & { tipo: 'ninguem_atendeu'; dados: null });
type Linha = Omit<Base, 'erro'> & { tipo: string; dados: string; erro: string | null };

export async function prepararBanco(db: BancoOffline): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    DROP TABLE IF EXISTS ocorrencia;
    DROP TABLE IF EXISTS fila_relato;
    CREATE TABLE IF NOT EXISTS chamado (
      id INTEGER PRIMARY KEY NOT NULL,
      ordem INTEGER NOT NULL,
      dados TEXT NOT NULL,
      baixado_em TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fila (
      ordem INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT UNIQUE NOT NULL,
      tipo TEXT NOT NULL,
      chamado_id INTEGER NOT NULL,
      titulo TEXT NOT NULL,
      dados TEXT NOT NULL,
      criado_em TEXT NOT NULL,
      erro TEXT
    );
    CREATE TABLE IF NOT EXISTS guardado (chave TEXT PRIMARY KEY NOT NULL, valor TEXT NOT NULL);
  `);
}

/** Troca a lista inteira pela que veio da API: chamado concluído some do celular. */
export async function salvarChamados(
  db: BancoOffline,
  chamados: Chamado[],
  agora: string = new Date().toISOString(),
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM chamado');
    for (const [ordem, chamado] of chamados.entries()) {
      await db.runAsync(
        'INSERT INTO chamado (id, ordem, dados, baixado_em) VALUES (?, ?, ?, ?)',
        chamado.id,
        ordem,
        JSON.stringify(chamado),
        agora,
      );
    }
  });
  await guardar(db, 'baixado_em', agora);
}

export async function lerChamados(db: BancoOffline): Promise<Chamado[]> {
  const linhas = await db.getAllAsync<{ dados: string }>('SELECT dados FROM chamado ORDER BY ordem');
  return linhas.map((l) => JSON.parse(l.dados) as Chamado);
}

export async function lerFila(db: BancoOffline): Promise<ItemDaFila[]> {
  const linhas = await db.getAllAsync<Linha>('SELECT * FROM fila ORDER BY ordem');
  return linhas.map((l) => ({ ...l, dados: JSON.parse(l.dados) }) as ItemDaFila);
}

export async function porNaFila(
  db: BancoOffline,
  item: Omit<ItemDaFila, 'erro'>,
): Promise<void> {
  // Marcou e desmarcou sem sinal: só vale a última escolha
  if (item.tipo === 'interesse')
    await db.runAsync(
      "DELETE FROM fila WHERE tipo = 'interesse' AND chamado_id = ?",
      item.chamado_id,
    );
  await db.runAsync(
    'INSERT INTO fila (id, tipo, chamado_id, titulo, dados, criado_em) VALUES (?, ?, ?, ?, ?, ?)',
    item.id,
    item.tipo,
    item.chamado_id,
    item.titulo,
    JSON.stringify(item.dados),
    item.criado_em,
  );
}

export async function atualizarDados(
  db: BancoOffline,
  id: string,
  dados: DadosDoRelato,
): Promise<void> {
  await db.runAsync('UPDATE fila SET dados = ? WHERE id = ?', JSON.stringify(dados), id);
}

export async function marcarErro(db: BancoOffline, id: string, erro: string | null): Promise<void> {
  await db.runAsync('UPDATE fila SET erro = ? WHERE id = ?', erro, id);
}

export async function tirarDaFila(db: BancoOffline, id: string): Promise<void> {
  await db.runAsync('DELETE FROM fila WHERE id = ?', id);
}

export async function guardar(db: BancoOffline, chave: string, valor: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO guardado (chave, valor) VALUES (?, ?)', chave, valor);
}

export async function lerGuardado(db: BancoOffline, chave: string): Promise<string | null> {
  const linha = await db.getFirstAsync<{ valor: string }>(
    'SELECT valor FROM guardado WHERE chave = ?',
    chave,
  );
  return linha?.valor ?? null;
}

/** Ao sair da conta: não sobra dado de ninguém no celular. */
export async function apagarTudo(db: BancoOffline): Promise<void> {
  await db.execAsync('DELETE FROM chamado; DELETE FROM fila; DELETE FROM guardado;');
}

/** A visita já tem resultado guardado: o chamado sai da lista, mesmo antes de enviar. */
export function visitaEncerrada(item: ItemDaFila): boolean {
  if (item.erro) return false;
  if (item.tipo === 'ninguem_atendeu') return true;
  return item.tipo === 'relato' && !!item.dados.resultado;
}

/** Mostra na lista o que o voluntário já fez e ainda não foi enviado. */
export function aplicarFila(chamados: Chamado[], fila: ItemDaFila[]): Chamado[] {
  const encerrados = new Set(fila.filter(visitaEncerrada).map((i) => i.chamado_id));
  const interesses = fila.filter((i) => i.tipo === 'interesse' && !i.erro);
  return chamados.filter((c) => !encerrados.has(c.id)).map((c) => {
    const i = interesses.find((x) => x.chamado_id === c.id);
    if (i?.tipo !== 'interesse' || i.dados.interesse === c.eu_tenho_interesse) return c;
    const { interesse } = i.dados;
    return {
      ...c,
      eu_tenho_interesse: interesse,
      interessados: Math.max(0, c.interessados + (interesse ? 1 : -1)),
    };
  });
}
