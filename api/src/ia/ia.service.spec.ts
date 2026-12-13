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

  it.each(['nao_encontrado', null])(
    'descarta ausência inventada na leitura com situação %s',
    async (situacao) => {
      vi.stubEnv('AI_MODE', 'ollama');
      const texto = 'A Wikipédia é uma enciclopédia colaborativa multilíngue.';
      ollamaResponde({
        situacao,
        pessoas_no_local: situacao ? 0 : null,
        necessidades: [],
        urgencia_mencionada: false,
        resumo: 'Não foi possível encontrar ninguém.',
      });
      const resultado = await ia.resumir(texto);
      expect(resultado.origem).toBe('fallback');
      expect(resultado.resumo).toMatchObject({
        situacao: null,
        pessoas_no_local: null,
        necessidades: [],
        urgencia_mencionada: false,
      });
      expect(resultado.resumo.resumo).not.toMatch(/ninguém/i);
    },
  );

  it('mantém a necessidade e o risco identificados ao descartar ausência inventada', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    ollamaResponde({
      situacao: 'nao_encontrado',
      pessoas_no_local: 0,
      necessidades: ['remocao'],
      urgencia_mencionada: true,
      resumo: 'Ninguém atendeu.',
    });
    const { resumo } = await ia.resumir(
      'Pessoa ilhada, precisa sair imediatamente.',
    );
    expect(resumo).toMatchObject({
      situacao: 'precisa_ajuda',
      necessidades: ['remocao'],
      urgencia_mencionada: true,
    });
  });

  it('não atribui a uma fala vaga a falta de resposta da visita anterior', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    ollamaResponde({
      decisao: 'concluido_inconclusivo',
      motivo: 'Ninguém atendeu.',
    });
    const vago = {
      ...resumo,
      situacao: null,
      pessoas_no_local: null,
      resumo: 'Sem detalhes.',
    };
    const resultado = await ia.sugerirDecisao(
      'Voltei lá.',
      vago,
      [],
      ['Ninguém atendeu.'],
    );
    expect(resultado.origem).toBe('fallback');
    expect(resultado.sugestao.decisao).toBe('concluido_inconclusivo');
    expect(resultado.sugestao.motivo).toMatch(/relato não permite confirmar/i);
  });

  it('preserva a tentativa de contato explícita e a urgência na mesma fala', async () => {
    vi.stubEnv('AI_MODE', 'ollama');
    ollamaResponde({
      situacao: 'nao_encontrado',
      pessoas_no_local: null,
      necessidades: [],
      urgencia_mencionada: false,
      resumo: 'Ninguém abriu a porta.',
    });
    const texto = 'Bati, ninguém abriu, mas ouvi alguém pedindo socorro.';
    const resultado = await ia.resumir(texto);
    expect(resultado.origem).toBe('ia');
    expect(resultado.resumo.situacao).toBe('nao_encontrado');
    expect(resultado.resumo.urgencia_mencionada).toBe(true);
    ollamaResponde({
      decisao: 'concluido_inconclusivo',
      motivo: 'Ninguém abriu.',
    });
    const { sugestao } = await ia.sugerirDecisao(texto, resultado.resumo);
    expect(sugestao.decisao).toBe('manter_em_andamento');
  });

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
