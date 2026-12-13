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
});
