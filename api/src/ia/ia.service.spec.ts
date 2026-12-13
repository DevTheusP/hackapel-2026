import { calcularInsights } from '../transparencia/insights.js';
import { IaService } from './ia.service.js';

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
