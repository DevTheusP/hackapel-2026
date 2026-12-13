import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

type Transcritor = (
  audio: Float32Array,
  opcoes: object,
) => Promise<{ text: string } | { text: string }[]>;

type Transformers = {
  env: { cacheDir: string };
  pipeline: (tarefa: string, modelo: string, opcoes: object) => Promise<unknown>;
};

const TAXA = 16_000;

/**
 * TRANSCRICAO=whisper transcreve a fala do vídeo na própria máquina:
 * ffmpeg tira o áudio e o Whisper small (Apache-2.0) roda com transformers.js (Apache-2.0).
 * Sem isso, a Defesa Civil assiste ao vídeo. Nunca lança exceção.
 */
@Injectable()
export class TranscricaoService implements OnApplicationBootstrap {
  private readonly logger = new Logger(TranscricaoService.name);
  private transcritor?: Promise<Transcritor>;
  private pronta = false;

  onApplicationBootstrap() {
    if (process.env.TRANSCRICAO !== 'whisper') return;
    Promise.all([this.carregar(), rodarFfmpeg(['-version'])]).then(
      () => {
        this.pronta = true;
        this.logger.log('Whisper e ffmpeg prontos');
      },
      (erro: unknown) =>
        this.logger.warn(`Transcrição indisponível: ${String(erro)}`),
    );
  }

  estado(): 'whisper' | 'indisponivel' {
    return this.pronta ? 'whisper' : 'indisponivel';
  }

  async transcrever(
    video: string,
  ): Promise<{ texto: string | null; origem: 'whisper' | 'falhou' }> {
    if (process.env.TRANSCRICAO !== 'whisper')
      return { texto: null, origem: 'falhou' };
    try {
      const transcritor = await this.carregar();
      const bruto = await rodarFfmpeg([
        ...['-v', 'error', '-i', video, '-vn', '-ac', '1'],
        ...['-ar', String(TAXA), '-f', 'f32le', 'pipe:1'],
      ]);
      const audio = new Float32Array(
        new Uint8Array(bruto).buffer,
        0,
        Math.floor(bruto.length / 4),
      );
      // Em silêncio o Whisper inventa frases: melhor não transcrever
      if (volume(audio) < 0.002) return { texto: null, origem: 'whisper' };
      const saida = await transcritor(audio, {
        language: 'portuguese',
        task: 'transcribe',
        chunk_length_s: 30,
        stride_length_s: 5,
      });
      const texto = [saida].flat().map((s) => s.text.trim());
      return { texto: texto.join(' ').trim() || null, origem: 'whisper' };
    } catch (erro) {
      this.logger.warn(`Transcrição falhou: ${String(erro)}`);
      return { texto: null, origem: 'falhou' };
    }
  }

  private carregar(): Promise<Transcritor> {
    this.transcritor ??= (async () => {
      // Pacote opcional: o nome numa variável deixa o typecheck passar sem ele instalado
      const pacote = '@huggingface/transformers';
      const { env, pipeline } = (await import(pacote)) as Transformers;
      // Pesos fora do git; baixados uma vez e depois lidos do disco
      env.cacheDir = resolve(process.env.WHISPER_DIR || '../models/whisper');
      const modelo =
        process.env.WHISPER_MODEL || 'onnx-community/whisper-small';
      const p = await pipeline('automatic-speech-recognition', modelo, {
        dtype: 'q8',
      });
      return p as unknown as Transcritor;
    })().catch((erro: unknown) => {
      this.transcritor = undefined;
      throw erro;
    });
    return this.transcritor;
  }
}

function volume(audio: Float32Array): number {
  let soma = 0;
  for (const x of audio) soma += x * x;
  return audio.length ? Math.sqrt(soma / audio.length) : 0;
}

function rodarFfmpeg(args: string[]): Promise<Buffer> {
  return new Promise((ok, falha) => {
    const p = spawn(process.env.FFMPEG_PATH || 'ffmpeg', args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });
    const saida: Buffer[] = [];
    let erro = '';
    p.stdout.on('data', (d: Buffer) => saida.push(d));
    p.stderr.on('data', (d: Buffer) => (erro += d.toString()));
    p.on('error', falha);
    p.on('close', (codigo) =>
      codigo === 0
        ? ok(Buffer.concat(saida))
        : falha(new Error(`ffmpeg saiu com ${codigo}: ${erro.slice(0, 300)}`)),
    );
  });
}
