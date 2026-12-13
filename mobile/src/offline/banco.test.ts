import type { Chamado } from '../api/tipos';
import * as arquivos from './arquivos';
import {
  apagarTudo,
  aplicarFila,
  lerChamados,
  lerFila,
  porNaFila,
  prepararBanco,
  salvarChamados,
  type BancoOffline,
  type DadosDoRelato,
} from './banco';
import { abrir } from './bancoDeTeste';
import { enviarFila } from './sincronizar';

jest.mock('./arquivos', () => ({
  existeVideo: jest.fn(() => true),
  apagarVideo: jest.fn(),
  subirVideo: jest.fn(async () => 200),
}));
const { existeVideo, apagarVideo, subirVideo } = jest.mocked(arquivos);

const chamado = (id: number, extra: Partial<Chamado> = {}) =>
  ({ id, titulo: `Chamado ${id}`, interessados: 1, eu_tenho_interesse: false, ...extra }) as Chamado;

const relato = (extra: Partial<DadosDoRelato> = {}): DadosDoRelato => ({
  texto: null,
  lat: -31.77,
  lon: -52.34,
  video_local: 'file:///v.mp4',
  video_segundos: 20,
  bytes: 1000,
  video_chave: null,
  ...extra,
});
const base = { titulo: 'Maria', criado_em: '2026-12-13T10:00:00.000Z' };

describe('offline', () => {
  let db: BancoOffline;
  let pedidos: string[];
  /** Resposta por "METODO /rota"; sem entrada, 200 com a URL de upload. */
  let respostas: Record<string, number | 'sem-rede' | { status: number; detail?: string }>;

  beforeEach(async () => {
    jest.clearAllMocks();
    existeVideo.mockReturnValue(true);
    subirVideo.mockResolvedValue(200);
    db = abrir();
    await prepararBanco(db);
    pedidos = [];
    respostas = {};
    globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
      const pedido = `${init.method} ${url.split('/api')[1]}`;
      pedidos.push(pedido);
      const resposta = respostas[pedido] ?? 200;
      if (resposta === 'sem-rede') throw new TypeError('Network request failed');
      // Objeto sem detail = resposta que não é da API (túnel ou proxy): corpo não é JSON
      const { status, detail } = typeof resposta === 'number' ? { status: resposta, detail: 'recusado' } : resposta;
      return {
        ok: status < 400,
        status,
        json: async () => {
          if (status < 400) return { url: '/api/arquivos/x', chave: 'relatos/r1/video.mp4' };
          if (detail === undefined) throw new SyntaxError('Unexpected token <');
          return { detail };
        },
      };
    }) as unknown as typeof fetch;
  });

  const enfileirarTres = async () => {
    await porNaFila(db, { ...base, id: 'i1', tipo: 'interesse', chamado_id: 1, dados: { interesse: true } });
    await porNaFila(db, { ...base, id: 'r1', tipo: 'relato', chamado_id: 1, dados: relato() });
    await porNaFila(db, { ...base, id: 'n1', tipo: 'ninguem_atendeu', chamado_id: 2, dados: null });
  };
  const naFila = async () => (await lerFila(db)).map((i) => i.id);

  it('troca a lista inteira e mantém a ordem da API', async () => {
    await salvarChamados(db, [chamado(1), chamado(2)]);
    await salvarChamados(db, [chamado(3), chamado(2)]);
    expect((await lerChamados(db)).map((c) => c.id)).toEqual([3, 2]);
  });

  it('mostra na lista o que ainda está na fila e tira a visita que já tem resultado', async () => {
    await porNaFila(db, { ...base, id: 'a', tipo: 'interesse', chamado_id: 1, dados: { interesse: true } });
    await porNaFila(db, { ...base, id: 'b', tipo: 'ninguem_atendeu', chamado_id: 2, dados: null });
    await porNaFila(db, { ...base, id: 'c', tipo: 'relato', chamado_id: 3, dados: relato({ resultado: 'resolvido' }) });
    // Item antigo da fila, sem resultado: o chamado continua na lista
    await porNaFila(db, { ...base, id: 'd', tipo: 'relato', chamado_id: 4, dados: relato() });
    expect(
      aplicarFila([chamado(1), chamado(2), chamado(3), chamado(4)], await lerFila(db)),
    ).toEqual([chamado(1, { eu_tenho_interesse: true, interessados: 2 }), chamado(4)]);
  });

  it('envia o resultado escolhido junto com o relato; item antigo vai sem resultado', async () => {
    const corpos: unknown[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/relatos')) corpos.push(JSON.parse(String(init.body)));
      return original(url, init);
    }) as unknown as typeof fetch;
    await porNaFila(db, { ...base, id: 'r1', tipo: 'relato', chamado_id: 1, dados: relato({ resultado: 'nao_resolvido' }) });
    await porNaFila(db, { ...base, id: 'r2', tipo: 'relato', chamado_id: 2, dados: relato() });
    const r = await enviarFila(db, 'token');
    expect(corpos).toMatchObject([{ resultado: 'nao_resolvido' }, { resultado: null }]);
    expect(r.avisos[0]).toBe('Relato de "Maria": Enviado e encaminhado à Defesa Civil.');
  });

  it('o que foi enviado já vale na lista guardada, mesmo sem baixar a lista nova', async () => {
    await salvarChamados(db, [chamado(1), chamado(2)]);
    await porNaFila(db, { ...base, id: 'a', tipo: 'interesse', chamado_id: 1, dados: { interesse: true } });
    await porNaFila(db, { ...base, id: 'b', tipo: 'relato', chamado_id: 2, dados: relato({ resultado: 'resolvido' }) });
    await enviarFila(db, 'token');
    expect(await naFila()).toEqual([]);
    expect(await lerChamados(db)).toEqual([chamado(1, { eu_tenho_interesse: true, interessados: 2 })]);
  });

  it('gravação feita durante uma transação desfeita não se perde', async () => {
    const falha = db.transacao(async (tx) => {
      await tx.runAsync('DELETE FROM fila');
      await new Promise((ok) => setTimeout(ok, 20));
      throw new Error('desfaz');
    });
    const gravar = porNaFila(db, { ...base, id: 'a', tipo: 'interesse', chamado_id: 1, dados: { interesse: true } });
    await expect(falha).rejects.toThrow('desfaz');
    await gravar;
    expect(await naFila()).toEqual(['a']);
  });

  it('quem saiu da conta durante o download não deixa dados no celular', async () => {
    await salvarChamados(db, [chamado(1)], undefined, undefined, () => false);
    expect(await lerChamados(db)).toEqual([]);
  });

  it('marcar e desmarcar sem sinal guarda só a última escolha', async () => {
    await porNaFila(db, { ...base, id: 'a', tipo: 'interesse', chamado_id: 1, dados: { interesse: true } });
    await porNaFila(db, { ...base, id: 'b', tipo: 'interesse', chamado_id: 1, dados: { interesse: false } });
    expect(await naFila()).toEqual(['b']);
  });

  it('envia na ordem, com o vídeo em 3 passos, e apaga o vídeo local', async () => {
    await enfileirarTres();
    const r = await enviarFila(db, 'token');
    expect(pedidos).toEqual([
      'PUT /chamados/1/interesse',
      'POST /relatos/r1/upload',
      'POST /relatos',
      'POST /chamados/2/ninguem-atendeu',
    ]);
    expect(subirVideo).toHaveBeenCalledWith('file:///v.mp4', 'http://localhost:8000/api/arquivos/x');
    expect(apagarVideo).toHaveBeenCalledWith('file:///v.mp4');
    expect(r.avisos).toEqual(['Relato de "Maria": Enviado.']);
    expect(await naFila()).toEqual([]);
  });

  it('se cair depois do upload, recomeça do passo que falhou', async () => {
    await enfileirarTres();
    respostas['POST /relatos'] = 'sem-rede';
    expect((await enviarFila(db, 'token')).parou?.status).toBe(0);
    expect(await naFila()).toEqual(['r1', 'n1']);
    expect(apagarVideo).not.toHaveBeenCalled();

    respostas = {};
    pedidos = [];
    await enviarFila(db, 'token');
    expect(pedidos[0]).toBe('POST /relatos');
    expect(subirVideo).toHaveBeenCalledTimes(1);
    expect(await naFila()).toEqual([]);
  });

  it('409: o storage perdeu o vídeo, então sobe de novo', async () => {
    await porNaFila(db, { ...base, id: 'r1', tipo: 'relato', chamado_id: 1, dados: relato() });
    respostas['POST /relatos'] = { status: 409, detail: 'O vídeo ainda não chegou. Envie de novo.' };
    await enviarFila(db, 'token');
    respostas = {};
    await enviarFila(db, 'token');
    expect(subirVideo).toHaveBeenCalledTimes(2);
    expect(await naFila()).toEqual([]);
  });

  it('vídeo que nunca chega: depois de 3 tentativas vira erro e libera a fila', async () => {
    await enfileirarTres();
    respostas['POST /relatos'] = { status: 409, detail: 'O vídeo ainda não chegou. Envie de novo.' };
    for (let i = 0; i < 3; i++) await enviarFila(db, 'token');
    expect(subirVideo).toHaveBeenCalledTimes(3);
    expect(await lerFila(db)).toMatchObject([{ id: 'r1', erro: expect.stringContaining('Tentar de novo') }]);
    expect(apagarVideo).not.toHaveBeenCalled();
    // O item com erro não trava o próximo
    expect(pedidos).toContain('POST /chamados/2/ninguem-atendeu');
  });

  it('409 de relato de outra pessoa não sobe o vídeo de novo: vira erro', async () => {
    await enfileirarTres();
    respostas['POST /relatos'] = { status: 409, detail: 'Este relato é de outra pessoa' };
    await enviarFila(db, 'token');
    expect(subirVideo).toHaveBeenCalledTimes(1);
    expect(await lerFila(db)).toMatchObject([{ id: 'r1', erro: 'Este relato é de outra pessoa' }]);
  });

  it('404 que não veio da API (túnel ou proxy fora do ar): guarda tudo e para', async () => {
    await enfileirarTres();
    respostas['PUT /chamados/1/interesse'] = { status: 404 };
    expect((await enviarFila(db, 'token')).parou?.status).toBe(404);
    expect(await naFila()).toEqual(['i1', 'r1', 'n1']);
    expect(apagarVideo).not.toHaveBeenCalled();
  });

  it('chamado excluído (404): tira da fila, apaga o vídeo, avisa e continua', async () => {
    await enfileirarTres();
    respostas['POST /relatos/r1/upload'] = 404;
    const r = await enviarFila(db, 'token');
    expect(await naFila()).toEqual([]);
    expect(apagarVideo).toHaveBeenCalledWith('file:///v.mp4');
    expect(r.avisos[0]).toContain('não existe mais');
  });

  it('sessão vencida ou servidor fora: guarda tudo e para', async () => {
    for (const status of [401, 500]) {
      db = abrir();
      await prepararBanco(db);
      await enfileirarTres();
      respostas['PUT /chamados/1/interesse'] = status;
      expect((await enviarFila(db, 'token')).parou?.status).toBe(status);
      expect(await naFila()).toEqual(['i1', 'r1', 'n1']);
    }
  });

  it('recusado pelo servidor: marca o erro, não trava a fila e não reenvia sozinho', async () => {
    await enfileirarTres();
    respostas['POST /relatos/r1/upload'] = 422;
    await enviarFila(db, 'token');
    expect(await lerFila(db)).toMatchObject([{ id: 'r1', erro: 'recusado' }]);
    pedidos = [];
    await enviarFila(db, 'token');
    expect(pedidos).toEqual([]);
  });

  it('ao sair, não sobra nada no celular', async () => {
    await salvarChamados(db, [chamado(1)]);
    await enfileirarTres();
    await apagarTudo(db);
    expect([await lerChamados(db), await lerFila(db)]).toEqual([[], []]);
  });
});
