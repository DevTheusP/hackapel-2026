import { resolve } from 'node:path';
import { parentPort, type MessagePort } from 'node:worker_threads';

type Transcritor = (
  audio: Float32Array,
  opcoes: object,
) => Promise<{ text: string } | { text: string }[]>;

type Transformers = {
  env: { cacheDir: string };
  pipeline: (
    tarefa: string,
    modelo: string,
    opcoes: object,
  ) => Promise<unknown>;
};

export type PedidoWhisper = {
  audio: Float32Array | null;
  resposta: MessagePort;
};
export type RespostaWhisper = { texto: string | null } | { erro: string };

// Pacote opcional. Sem ele o worker encerra e a API continua sem transcrição.
const pacote = '@huggingface/transformers';
const { env, pipeline } = (await import(pacote)) as Transformers;
env.cacheDir = resolve(process.env.WHISPER_DIR || '../models/whisper');
const modelo = process.env.WHISPER_MODEL || 'onnx-community/whisper-small';
const transcrever = (await pipeline('automatic-speech-recognition', modelo, {
  dtype: 'q8',
})) as Transcritor;

async function processar(audio: Float32Array | null): Promise<RespostaWhisper> {
  if (!audio) return { texto: null };
  try {
    const saida = await transcrever(audio, {
      language: 'portuguese',
      task: 'transcribe',
      chunk_length_s: 30,
      stride_length_s: 5,
    });
    const texto = [saida]
      .flat()
      .map((s) => s.text.trim())
      .join(' ')
      .trim();
    return { texto: texto || null };
  } catch (erro) {
    return { erro: String(erro) };
  }
}

parentPort?.on('message', async ({ audio, resposta }: PedidoWhisper) => {
  resposta.postMessage(await processar(audio));
  resposta.close();
});
