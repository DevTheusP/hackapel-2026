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

describe('IaService.sugerirDecisao', () => {
  const ia = new IaService();
  const resumo = {
    situacao: 'ok' as const,
    pessoas_no_local: 1,
    necessidades: [],
    urgencia_mencionada: false,
    resumo: 'Bem.',
  };

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function ollamaResponde(conteudo: object) {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({ message: { content: JSON.stringify(conteudo) } }),
      }),
    );
  }

  it('usa a regra com AI_MODE=fallback', async () => {
    vi.stubEnv('AI_MODE', 'fallback');
    await expect(ia.sugerirDecisao('Ela está bem', resumo)).resolves.toEqual({
      sugestao: {
        decisao: 'concluido_sucesso',
        motivo: 'A pessoa foi encontrada e não precisa de nada.',
      },
      origem: 'fallback',
    });
  });

  it('usa a sugestão do Ollama quando é válida', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    const doModelo = {
      decisao: 'concluido_inconclusivo',
      motivo: 'Vizinho não soube dizer.',
    };
    ollamaResponde(doModelo);
    await expect(
      ia.sugerirDecisao('...', { ...resumo, situacao: null }),
    ).resolves.toEqual({ sugestao: doModelo, origem: 'ia' });
  });

  it('pessoa bem e sem necessidade nunca vira inconclusivo, mesmo se o modelo disser', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    ollamaResponde({
      decisao: 'concluido_inconclusivo',
      motivo: 'Endereço não existe: não dá para confirmar como ela está.',
    });
    await expect(ia.sugerirDecisao('Ela está bem', resumo)).resolves.toEqual({
      sugestao: {
        decisao: 'concluido_sucesso',
        motivo: 'A pessoa foi encontrada e não precisa de nada.',
      },
      // Quem decidiu foi a regra: não conta como acerto da IA na concordância
      origem: 'fallback',
    });
  });

  it('com urgência nunca sugere concluir, mesmo se o modelo disser', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    ollamaResponde({ decisao: 'concluido_sucesso', motivo: 'Tudo certo.' });
    const { sugestao, origem } = await ia.sugerirDecisao('Ela desmaiou', {
      ...resumo,
      urgencia_mencionada: true,
    });
    expect(sugestao.decisao).toBe('manter_em_andamento');
    expect(origem).toBe('fallback');
  });

  it('cai na regra quando o Ollama devolve algo fora do formato', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    ollamaResponde({ decisao: 'talvez' });
    const { origem } = await ia.sugerirDecisao('...', resumo);
    expect(origem).toBe('fallback');
  });
});
