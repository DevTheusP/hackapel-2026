import { EventEmitter } from 'node:events';
import { TranscricaoService } from './transcricao.service.js';

// Exercita o canal entre threads sem instalar o ffmpeg nem baixar o modelo no CI.
vi.mock('node:child_process', async (original) => ({
  ...(await original<typeof import('node:child_process')>()),
  spawn: vi.fn((_cmd: string, args: string[]) => {
    const processo = Object.assign(new EventEmitter(), {
      stdout: new EventEmitter(),
      stderr: new EventEmitter(),
    });
    queueMicrotask(() => {
      const amostras: Record<string, number> = {
        'silencio.mp4': 0,
        'queda.mp4': -1,
        'erro.mp4': -0.5,
        'sem-resposta.mp4': 1,
      };
      const amostra = amostras[args[args.indexOf('-i') + 1]] ?? 0.5;
      processo.stdout.emit(
        'data',
        Buffer.from(new Float32Array([amostra]).buffer),
      );
      processo.emit('close', 0);
    });
    return processo;
  }),
}));

const iniciar = vi.hoisted(() => vi.fn());
vi.mock('node:worker_threads', async (original) => {
  const threads = await original<typeof import('node:worker_threads')>();
  return {
    ...threads,
    Worker: class extends threads.Worker {
      constructor(url: URL) {
        iniciar(url.pathname);
        super(
          `
          const { parentPort } = require('node:worker_threads');
          parentPort.on('message', ({ audio, resposta }) => {
            if (audio?.[0] === -1) process.exit(1);
            if (audio?.[0] === 1) return resposta.close();
            if (audio?.[0] === -0.5) return resposta.postMessage({ erro: 'Falha no modelo' });
            resposta.postMessage({ texto: audio ? String(audio[0]) : null });
            resposta.close();
          });
        `,
          { eval: true },
        );
      }
    },
  };
});

describe('TranscricaoService', () => {
  let servico: TranscricaoService;

  beforeEach(() => {
    iniciar.mockClear();
    vi.stubEnv('TRANSCRICAO', 'whisper');
    servico = new TranscricaoService();
  });

  afterEach(async () => {
    await servico.onModuleDestroy();
    vi.unstubAllEnvs();
  });

  it('desligada, não inicia o worker', async () => {
    vi.stubEnv('TRANSCRICAO', '');
    servico.onApplicationBootstrap();
    expect(await servico.transcrever('fala.mp4')).toEqual({
      texto: null,
      origem: 'falhou',
    });
    expect(iniciar).not.toHaveBeenCalled();
    expect(servico.estado()).toBe('indisponivel');
  });

  it('aquece uma vez, ignora silêncio e usa o mesmo worker nos relatos', async () => {
    servico.onApplicationBootstrap();
    await vi.waitFor(() => expect(servico.estado()).toBe('whisper'), {
      timeout: 5000,
    });
    expect(await servico.transcrever('silencio.mp4')).toEqual({
      texto: null,
      origem: 'whisper',
    });
    for (const video of ['primeiro.mp4', 'segundo.mp4'])
      expect(await servico.transcrever(video)).toEqual({
        texto: '0.5',
        origem: 'whisper',
      });
    expect(iniciar).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/whisper\.worker\.js$/),
    );
  });

  it.each(['queda.mp4', 'sem-resposta.mp4'])(
    'reinicia o worker após perder o canal em %s',
    async (video) => {
      expect(await servico.transcrever(video)).toEqual({
        texto: null,
        origem: 'falhou',
      });
      expect(servico.estado()).toBe('indisponivel');
      expect(await servico.transcrever('segundo.mp4')).toEqual({
        texto: '0.5',
        origem: 'whisper',
      });
      expect(servico.estado()).toBe('whisper');
      expect(iniciar).toHaveBeenCalledTimes(2);
    },
  );

  it('libera a fila após erro do modelo e reaproveita o worker ainda ativo', async () => {
    expect(await servico.transcrever('erro.mp4')).toEqual({
      texto: null,
      origem: 'falhou',
    });
    expect(await servico.transcrever('fala.mp4')).toEqual({
      texto: '0.5',
      origem: 'whisper',
    });
    expect(iniciar).toHaveBeenCalledTimes(1);
  });
});
