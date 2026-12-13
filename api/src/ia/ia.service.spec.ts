import { calcularInsights } from '../transparencia/insights.js';
import { IaService } from './ia.service.js';

describe('IaService', () => {
  const ia = new IaService();

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('usa só as regras com AI_MODE=fallback', async () => {
    vi.stubEnv('AI_MODE', 'fallback');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const { origem, resumo } = await ia.resumir('Ela está sem remédio');

    expect(origem).toBe('fallback');
    expect(resumo.necessidades).toEqual(['remedio']);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('tenta de novo uma vez quando a conexão cai antes da resposta', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    const doModelo = {
      situacao: 'ok',
      pessoas_no_local: 1,
      necessidades: [],
      urgencia_mencionada: false,
      resumo: 'Bem.',
    };
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({ message: { content: JSON.stringify(doModelo) } }),
      });
    vi.stubGlobal('fetch', fetch);

    const { origem } = await ia.resumir('Ela está bem');

    expect(origem).toBe('ia');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('usa a resposta do Ollama quando ela é válida', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    const doModelo = {
      situacao: 'ok',
      pessoas_no_local: 2,
      necessidades: [],
      urgencia_mencionada: false,
      resumo: 'Casal bem.',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({ message: { content: JSON.stringify(doModelo) } }),
      }),
    );

    await expect(ia.resumir('Os dois estão bem')).resolves.toEqual({
      resumo: doModelo,
      origem: 'ia',
    });
  });

  it('cai no fallback quando o Ollama está fora do ar', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('ECONNREFUSED')),
    );

    const { origem } = await ia.resumir('Ela está sem remédio');

    expect(origem).toBe('fallback');
  });

  it('cai no fallback quando o Ollama devolve JSON fora do formato', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({ message: { content: '{"situacao":"talvez"}' } }),
      }),
    );

    const { origem } = await ia.resumir('Ela está sem remédio');

    expect(origem).toBe('fallback');
  });
  it('aquece o Ollama ao subir sem lançar, e só no modo ollama', async () => {
    const fetch = vi.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    vi.stubGlobal('fetch', fetch);

    vi.stubEnv('AI_MODE', 'fallback');
    ia.onApplicationBootstrap();
    expect(fetch).not.toHaveBeenCalled();

    vi.stubEnv('AI_MODE', 'ollama');
    expect(() => ia.onApplicationBootstrap()).not.toThrow();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce());
  });

  it('limita o tamanho da resposta do modelo', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    const fetch = vi.fn().mockRejectedValue(new Error('x'));
    vi.stubGlobal('fetch', fetch);

    await ia.resumir('Ela está sem remédio');

    const corpo = JSON.parse(fetch.mock.calls[0][1].body as string);
    expect(corpo.options.num_predict).toBe(300);
  });
  it('marca urgência quando a IA deixa passar e a palavra-chave pega', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    const doModelo = {
      situacao: 'precisa_ajuda',
      pessoas_no_local: 1,
      necessidades: ['energia'],
      urgencia_mencionada: false,
      resumo: 'Sem luz para o concentrador de oxigênio.',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({ message: { content: JSON.stringify(doModelo) } }),
      }),
    );

    const { resumo, origem } = await ia.resumir(
      'Sem luz, a bateria do oxigênio tá acabando e ele tá com falta de ar',
    );

    expect(origem).toBe('ia');
    expect(resumo.urgencia_mencionada).toBe(true);
  });
});

describe('IaService.escreverBoletim', () => {
  const ia = new IaService();
  const estatisticas = calcularInsights(
    [
      {
        id: 1,
        status: 'concluido_sucesso',
        resultado: 'resolvido',
        zona: 'Centro',
        categoria: 'vendaval',
        criado_em: '2026-12-13T06:00:00.000Z',
        concluido_em: null,
        atendido_em: '2026-12-13T08:00:00.000Z',
      },
    ],
    [],
  );
  const modeloEscreve = (texto: string) => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({ message: { content: JSON.stringify({ texto }) } }),
    });
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('aceita o texto do modelo local quando os números conferem', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    vi.stubEnv('OLLAMA_MODELO_BOLETIM', 'qwen3:1.7b');
    const fetch = modeloEscreve(
      'Os voluntários visitaram 1 pessoa no Centro e o caso foi resolvido.',
    );
    await expect(ia.escreverBoletim(estatisticas)).resolves.toEqual({
      texto:
        'Os voluntários visitaram 1 pessoa no Centro e o caso foi resolvido.',
      origem: 'ia',
      modelo: 'qwen3:1.7b',
    });
    expect(JSON.parse(fetch.mock.calls[0][1].body).model).toBe('qwen3:1.7b');
  });

  it('descarta o texto que inventa número e usa a regra', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    modeloEscreve('Foram 40 visitas e 90% das pessoas estavam bem em casa.');
    const boletim = await ia.escreverBoletim(estatisticas);
    expect(boletim.origem).toBe('regra');
    expect(boletim.texto).toContain('1 pessoa que não usa celular');
  });
});
