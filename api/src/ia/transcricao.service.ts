import { spawn } from 'node:child_process';
import { MessageChannel, Worker } from 'node:worker_threads';
import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import type { PedidoWhisper, RespostaWhisper } from './whisper.worker.js';

const TAXA = 16_000;

/**
 * TRANSCRICAO=whisper transcreve a fala do vídeo na própria máquina:
 * ffmpeg tira o áudio e o Whisper small (Apache-2.0) roda com transformers.js (Apache-2.0).
 * Sem isso, a Defesa Civil assiste ao vídeo. Nunca lança exceção.
 */
@Injectable()
export class TranscricaoService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(TranscricaoService.name);
  private worker?: Worker;
  private pronta = false;

  onApplicationBootstrap() {
    if (process.env.TRANSCRICAO !== 'whisper') return;
    Promise.all([this.whisper(null), rodarFfmpeg(['-version'])]).then(
      () => {
        this.pronta = true;
        this.logger.log('Whisper e ffmpeg prontos');
      },
      (erro: unknown) =>
        this.logger.warn(`Transcrição indisponível: ${String(erro)}`),
    );
  }

  async onModuleDestroy() {
    await this.worker?.terminate();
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
      const bruto = await rodarFfmpeg([
        '-v',
        'error',
        '-i',
        video,
        '-vn',
        '-ac',
        '1',
        '-ar',
        String(TAXA),
        '-f',
        'f32le',
        'pipe:1',
      ]);
      const audio = new Float32Array(
        new Uint8Array(bruto).buffer,
        0,
        Math.floor(bruto.length / 4),
      );
      // Em silêncio o Whisper inventa frases: melhor não transcrever
      if (volume(audio) < 0.002) return { texto: null, origem: 'whisper' };
      const texto = await this.whisper(audio);
      this.pronta = true;
      return { texto, origem: 'whisper' };
    } catch (erro) {
      this.logger.warn(`Transcrição falhou: ${String(erro)}`);
      return { texto: null, origem: 'falhou' };
    }
  }

  // O ONNX executa a inferência de forma síncrona. Um worker mantém o modelo
  // em memória sem bloquear as consultas do app e do painel. null só aquece.
  private async whisper(
    audio: Float32Array<ArrayBuffer> | null,
  ): Promise<string | null> {
    if (!this.worker) {
      this.worker = new Worker(new URL('./whisper.worker.js', import.meta.url));
      this.worker.on('error', (erro) =>
        this.logger.warn(`Whisper: ${String(erro)}`),
      );
      this.worker.once('exit', () => {
        this.pronta = false;
        this.worker = undefined;
      });
    }
    const worker = this.worker;
    const { port1, port2 } = new MessageChannel();
    const pedido: PedidoWhisper = { audio, resposta: port2 };
    const fechar = () => port1.close();
    worker.once('exit', fechar);
    let resposta: RespostaWhisper;
    try {
      resposta = await new Promise<RespostaWhisper>((ok, falha) => {
        port1.once('messageerror', falha);
        port1.once('close', () =>
          falha(new Error('Whisper encerrado antes da resposta')),
        );
        port1.once('message', ok);
        worker.postMessage(pedido, audio ? [port2, audio.buffer] : [port2]);
      });
    } catch (erro) {
      // O canal pode fechar antes do evento exit. Não passe a próxima visita
      // para uma thread que ainda está encerrando.
      await worker.terminate();
      throw erro;
    } finally {
      worker.off('exit', fechar);
      port1.removeAllListeners('close');
      port1.close();
    }
    if ('erro' in resposta) throw new Error(resposta.erro);
    return resposta.texto;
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
