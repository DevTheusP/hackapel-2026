import { Directory, File, Paths, UploadType } from 'expo-file-system';

const pasta = () => new Directory(Paths.document, 'relatos');

/**
 * Copia o vídeo para a pasta do app: a pasta temporária pode ser limpa pelo sistema.
 * O original fica: só é apagado depois que o relato entra na fila.
 */
export async function guardarVideo(uri: string, id: string): Promise<{ uri: string; bytes: number }> {
  pasta().create({ idempotent: true, intermediates: true });
  const destino = new File(pasta(), `${id}.mp4`);
  const origem = new File(uri);
  await origem.copy(destino);
  return { uri: destino.uri, bytes: destino.size ?? 0 };
}

export function existeVideo(uri: string): boolean {
  return new File(uri).exists;
}

export function tamanho(uri: string): number {
  return new File(uri).size ?? 0;
}

export function apagarVideo(uri: string | null): void {
  try {
    if (uri && new File(uri).exists) new File(uri).delete();
  } catch {
    // Arquivo já apagado pelo sistema
  }
}

export function apagarTodosOsVideos(): void {
  try {
    if (pasta().exists) pasta().delete();
  } catch {
    // Nada para apagar
  }
}

/** Sobe o arquivo em partes pelo sistema, sem carregar o vídeo na memória. Devolve o status HTTP. */
export async function subirVideo(uri: string, url: string): Promise<number> {
  const desistir = new AbortController();
  const timer = setTimeout(() => desistir.abort(), 300_000);
  try {
    const { status } = await new File(uri).upload(url, {
      httpMethod: 'PUT',
      uploadType: UploadType.BINARY_CONTENT,
      headers: { 'Content-Type': 'video/mp4' },
      signal: desistir.signal,
    });
    return status;
  } finally {
    clearTimeout(timer);
  }
}
