import { TurboModuleRegistry } from 'react-native';
import { comprimir, LIMITE_BYTES } from './comprimir';

jest.mock('../offline/arquivos', () => ({ tamanho: jest.fn(() => 1000) }));
const mockCompress = jest.fn(async (uri: string) => `${uri}.comprimido`);
jest.mock('react-native-compressor', () => ({ Video: { compress: (uri: string) => mockCompress(uri) } }), {
  virtual: true,
});
const { tamanho } = jest.requireMock('../offline/arquivos') as { tamanho: jest.Mock };

describe('comprimir', () => {
  beforeEach(() => jest.clearAllMocks());

  it('no Expo Go (sem NitroModules) nem carrega o compressor: o vídeo segue como a câmera gravou', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockReturnValue(null);
    await expect(comprimir('file:///v.mp4')).resolves.toBe('file:///v.mp4');
    expect(mockCompress).not.toHaveBeenCalled();
  });

  it('no build local comprime', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockReturnValue({} as never);
    await expect(comprimir('file:///v.mp4')).resolves.toBe('file:///v.mp4.comprimido');
  });

  it('recusa vídeo acima de 10 MB', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockReturnValue(null);
    tamanho.mockReturnValue(LIMITE_BYTES + 1);
    await expect(comprimir('file:///v.mp4')).rejects.toThrow('grande demais');
  });
});
