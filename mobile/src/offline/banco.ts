import type { SQLiteDatabase } from 'expo-sqlite';
import type { Chamado, Eu, Resultado } from '../api/tipos';

/**
 * Banco SQLite do celular: chamados baixados e fila do que foi feito sem sinal.
 * Uma fila só, para tudo ser enviado na ordem em que aconteceu.
 */
export type Executor = Pick<
  SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getFirstAsync' | 'getAllAsync'
>;
export type BancoOffline = Executor & {
  /** Tudo ou nada. Dentro dela, use só o `tx` recebido. */
  transacao: (tarefa: (tx: Executor) => Promise<void>) => Promise<void>;
};

/**
 * Uma operação por vez. Sem isso, uma gravação feita durante uma transação de outra tela
 * entra nela e some se ela for desfeita.
 */
export function umaPorVez(db: Executor & Pick<SQLiteDatabase, 'withTransactionAsync'>): BancoOffline {
  let ultima: Promise<unknown> = Promise.resolve();
  const naVez = <T>(fazer: () => Promise<T>): Promise<T> => {
    const esta = ultima.then(fazer);
    ultima = esta.catch(() => undefined);
    return esta;
  };
  return {
    execAsync: (...a: Parameters<Executor['execAsync']>) => naVez(() => db.execAsync(...a)),
    runAsync: (...a: never[]) => naVez(() => (db.runAsync as (...x: never[]) => Promise<never>)(...a)),
    getFirstAsync: (...a: never[]) =>
      naVez(() => (db.getFirstAsync as (...x: never[]) => Promise<never>)(...a)),
    getAllAsync: (...a: never[]) =>
      naVez(() => (db.getAllAsync as (...x: never[]) => Promise<never>)(...a)),
    transacao: (tarefa) => naVez(() => db.withTransactionAsync(() => tarefa(db))),
  } as BancoOffline;
}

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

export async function prepararBanco(db: Executor): Promise<void> {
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

/**
 * Troca a lista inteira pela que veio da API: chamado concluído some do celular.
 * `aindaVale` é conferido na hora de gravar: quem saiu da conta durante o download não deixa dados.
 */
export async function salvarChamados(
  db: BancoOffline,
  chamados: Chamado[],
  agora: string = new Date().toISOString(),
  eu?: Eu,
  aindaVale: () => boolean = () => true,
): Promise<void> {
  await db.transacao(async (tx) => {
    if (!aindaVale()) return;
    await tx.runAsync('DELETE FROM chamado');
    for (const [ordem, chamado] of chamados.entries()) {
      await tx.runAsync(
        'INSERT INTO chamado (id, ordem, dados, baixado_em) VALUES (?, ?, ?, ?)',
        chamado.id,
        ordem,
        JSON.stringify(chamado),
        agora,
      );
    }
    if (eu) await guardar(tx, 'eu', JSON.stringify(eu));
    await guardar(tx, 'baixado_em', agora);
  });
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
  await db.transacao(async (tx) => {
    // Marcou e desmarcou sem sinal: só vale a última escolha
    if (item.tipo === 'interesse')
      await tx.runAsync(
        "DELETE FROM fila WHERE tipo = 'interesse' AND chamado_id = ?",
        item.chamado_id,
      );
    await tx.runAsync(
      'INSERT INTO fila (id, tipo, chamado_id, titulo, dados, criado_em) VALUES (?, ?, ?, ?, ?, ?)',
      item.id,
      item.tipo,
      item.chamado_id,
      item.titulo,
      JSON.stringify(item.dados),
      item.criado_em,
    );
  });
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

export async function tirarDaFila(db: Executor, id: string): Promise<void> {
  await db.runAsync('DELETE FROM fila WHERE id = ?', id);
}

/**
 * O servidor aceitou: sai da fila e já vale na lista guardada. Se o sinal cair antes de baixar a
 * lista nova, a visita feita não volta a aparecer e o "Eu vou" não se desfaz.
 */
export async function concluirEnvio(db: BancoOffline, item: ItemDaFila): Promise<void> {
  await db.transacao(async (tx) => {
    await tirarDaFila(tx, item.id);
    if (visitaEncerrada(item)) {
      await tx.runAsync('DELETE FROM chamado WHERE id = ?', item.chamado_id);
    } else if (item.tipo === 'interesse') {
      const linha = await tx.getFirstAsync<{ dados: string }>(
        'SELECT dados FROM chamado WHERE id = ?',
        item.chamado_id,
      );
      if (!linha) return;
      const [novo] = aplicarFila([JSON.parse(linha.dados) as Chamado], [item]);
      await tx.runAsync('UPDATE chamado SET dados = ? WHERE id = ?', JSON.stringify(novo), item.chamado_id);
    }
  });
}

export async function guardar(db: Executor, chave: string, valor: string): Promise<void> {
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
