import { tamanho } from '../offline/arquivos';

export const LIMITE_BYTES = 10 * 1024 * 1024;

/**
 * Alvo: 480p, H.264 ~800 kbps (≈ 6,5 MB por minuto). Se ainda passar de 10 MB, comprime de novo.
 * O react-native-compressor tem código nativo: no Expo Go ele não existe, e o vídeo segue
 * como a câmera gravou (já em 480p).
 */
export async function comprimir(uri: string): Promise<string> {
  let resultado = uri;
  try {
    // require aqui dentro: no Expo Go, importar no topo derrubaria o app
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Video } = require('react-native-compressor') as typeof import('react-native-compressor');
    for (const bitrate of [800_000, 450_000]) {
      resultado = await Video.compress(resultado, {
        compressionMethod: 'manual',
        maxSize: 854,
        bitrate,
        minimumFileSizeForCompress: 0,
        preserveMetadata: false, // não leva a localização escondida no arquivo
      });
      if (tamanho(resultado) <= LIMITE_BYTES) break;
    }
  } catch (erro) {
    console.warn('Vídeo sem compressão extra:', String(erro));
  }
  if (tamanho(resultado) > LIMITE_BYTES)
    throw new Error('O vídeo ficou grande demais. Grave um mais curto.');
  return resultado;
}
