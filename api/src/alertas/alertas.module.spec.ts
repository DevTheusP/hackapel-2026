import { Test } from '@nestjs/testing';
import { GeoService } from '../geo/geo.service.js';
import { IntegracoesService } from '../integracoes/integracoes.service.js';
import { AlertasService } from './alertas.module.js';

const avisos = {
  hoje: [{ codigo: 'a1', descricao: 'Aviso de teste', geocodes: ['4314407'] }],
};
const canal = { dado: { valor: 126, data_hora: '2026-12-13T05:00:00Z' } };

async function simular(
  inmet: () => Promise<Response>,
  nivel: () => Promise<Response>,
) {
  const receberInterno = vi.fn();
  vi.stubGlobal('fetch', (url: string) =>
    url.includes('inmet.gov.br') ? inmet() : nivel(),
  );
  const modulo = await Test.createTestingModule({
    providers: [
      AlertasService,
      { provide: GeoService, useValue: { nomeDaZona: () => 'Centro' } },
      { provide: IntegracoesService, useValue: { receberInterno } },
    ],
  }).compile();
  onTestFinished(() => modulo.close());
  return { servico: modulo.get(AlertasService), receberInterno };
}

describe('AlertasService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('responde em 2 s, compartilha a consulta e aproveita o aviso que chega depois', async () => {
    const inmet = vi.fn(
      () =>
        new Promise<Response>((ok) => {
          setTimeout(() => ok(Response.json(avisos)), 3500);
        }),
    );
    const nivel = vi.fn(async () => Response.json(canal));
    const { servico, receberInterno } = await simular(inmet, nivel);
    const recebeu = vi.fn();
    const leituras = Promise.all([servico.ler(), servico.ler()]);
    void leituras.then(recebeu);
    await vi.advanceTimersByTimeAsync(2000);
    expect(recebeu).toHaveBeenCalledOnce();
    for (const leitura of await leituras) {
      expect(leitura).toMatchObject({
        fonte: 'indisponivel',
        avisos: [],
        nivel_canal: { nivel_m: 1.26 },
      });
    }
    await expect(servico.criarChamado('a1', 1)).rejects.toMatchObject({
      status: 502,
    });
    expect(receberInterno).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1500);
    expect(await servico.ler()).toMatchObject({
      fonte: 'inmet',
      avisos: [{ codigo: 'a1' }],
    });
    expect(inmet).toHaveBeenCalledOnce();
    expect(nivel).toHaveBeenCalledOnce();
  });

  it('após falha tenta só a fonte afetada em 30 s e distingue ausência de avisos', async () => {
    const inmet = vi
      .fn(async () => Response.json({ hoje: [] }))
      .mockRejectedValueOnce(new Error('Sem conexão'));
    const nivel = vi.fn(async () => Response.json(canal));
    const { servico } = await simular(inmet, nivel);

    expect((await servico.ler()).fonte).toBe('indisponivel');
    await vi.advanceTimersByTimeAsync(29_999);
    expect((await servico.ler()).fonte).toBe('indisponivel');
    expect(inmet).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(await servico.ler()).toMatchObject({ fonte: 'inmet', avisos: [] });
    expect(inmet).toHaveBeenCalledTimes(2);
    expect(nivel).toHaveBeenCalledOnce();
  });

  it('a falha do canal não apaga avisos nem força outra consulta ao INMET', async () => {
    const inmet = vi.fn(async () => Response.json(avisos));
    const nivel = vi
      .fn(async () => Response.json(canal))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    const { servico } = await simular(inmet, nivel);
    const antes = await servico.ler();
    expect(antes).toMatchObject({
      fonte: 'inmet',
      avisos: [{ codigo: 'a1' }],
      nivel_canal: null,
    });
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await servico.ler()).toMatchObject({
      atualizado_em: antes.atualizado_em,
      nivel_canal: { nivel_m: 1.26 },
    });
    expect(inmet).toHaveBeenCalledOnce();
    expect(nivel).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(270_000);
    await servico.ler();
    expect(inmet).toHaveBeenCalledTimes(2);
    expect(nivel).toHaveBeenCalledTimes(2);
  });
});
