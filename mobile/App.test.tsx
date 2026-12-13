import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';
import App from './App';
import type { Chamado } from './src/api/tipos';

let mockRede = { isConnected: true };
let mockToken: string | null = null;
let mockBanco: unknown;
let mockPonto = { latitude: -31.77, longitude: -52.34 };

jest.mock('expo-sqlite', () => {
  const React = jest.requireActual('react');
  const { abrir } = jest.requireActual('./src/offline/bancoDeTeste');
  return {
    SQLiteProvider: ({ children, onInit }: { children: ReactNode; onInit: (db: unknown) => Promise<void> }) => {
      const [pronto, setPronto] = React.useState(false);
      React.useEffect(() => {
        mockBanco ??= abrir();
        void onInit(mockBanco).then(() => setPronto(true));
      }, [onInit]);
      return pronto ? children : null;
    },
    useSQLiteContext: () => mockBanco,
  };
});
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-secure-store', () => ({
  getItemAsync: async () => mockToken,
  setItemAsync: async (_: string, t: string) => {
    mockToken = t;
  },
  deleteItemAsync: async () => {
    mockToken = null;
  },
}));
jest.mock('expo-network', () => ({ useNetworkState: () => mockRede }));
jest.mock('expo-crypto', () => ({ randomUUID: () => jest.requireActual('node:crypto').randomUUID() }));
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: async () => ({ granted: true }),
  getCurrentPositionAsync: async () => ({ coords: mockPonto }),
}));
jest.mock('react-native-webview', () => ({ WebView: () => null }));
jest.mock('expo-video', () => ({ useVideoPlayer: () => ({}), VideoView: () => null }));
jest.mock('expo-camera', () => ({
  CameraView: () => null,
  useCameraPermissions: () => [{ granted: true }, jest.fn()],
  useMicrophonePermissions: () => [{ granted: true }, jest.fn()],
}));
jest.mock('./src/offline/arquivos', () => ({ apagarVideo: jest.fn(), apagarTodosOsVideos: jest.fn() }));

const EU = {
  id: 1,
  nome: 'Ana',
  contato: '(53) 9XXXX-0001',
  zona_nome: 'Laranjal',
  status: 'aprovado',
  motivo_rejeicao: null,
  termos_aceitos_em: '2026-12-12T10:00:00.000Z',
};
const BUSCA: Chamado = {
  id: 7,
  origem: 'busca_ativa',
  categoria: 'sem_luz',
  titulo: 'Busca ativa: Maria',
  descricao: '',
  acao: 'checagem_pos_evento',
  endereco: 'Rua X, 123',
  lat: -31.77,
  lon: -52.34,
  zona_nome: 'Laranjal',
  liberado_em: null,
  status: 'aguardando_atendimento',
  chamado_origem_titulo: 'Sem luz depois do temporal',
  vulneravel: {
    nome: 'Maria',
    idade: 82,
    endereco: 'Rua X, 123, portão azul',
    lat: -31.77,
    lon: -52.34,
    mora_sozinho: true,
    acamado: null,
    mobilidade_reduzida: true,
    deficiencia: false,
    observacao: 'Bata forte na porta',
    apoio_nome: 'Carla (filha)',
    apoio_contato: '(53) 90000-0002',
  },
  interessados: 0,
  eu_tenho_interesse: false,
};

describe('App', () => {
  let pedidos: { rota: string; corpo: unknown }[];
  let respostas: Record<string, unknown>;

  beforeEach(() => {
    mockRede = { isConnected: true };
    mockToken = null;
    mockBanco = undefined;
    mockPonto = { latitude: -31.77, longitude: -52.34 };
    pedidos = [];
    respostas = {
      'GET /voluntarios/eu': EU,
      'GET /chamados/voluntario': [BUSCA],
      'POST /auth/voluntario': { token: 't', voluntario_id: 1 },
      'POST /vulneraveis': { id: 1, protocolo: 'ABC123', zona_id: 1, zona_nome: 'Laranjal' },
      'GET /zonas/de': { zona: { id: 1, nome: 'Laranjal' } },
    };
    globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
      if (!mockRede.isConnected) throw new TypeError('Network request failed');
      const rota = `${init.method} ${url.split('/api')[1].split('?')[0]}`;
      pedidos.push({ rota, corpo: init.body ? JSON.parse(init.body as string) : undefined });
      return { ok: true, status: 200, json: async () => respostas[rota] ?? {} };
    }) as unknown as typeof fetch;
  });

  const tocar = async (nome: string | RegExp) =>
    act(async () => {
      fireEvent.press(await screen.findByRole('button', { name: nome }));
    });
  const escrever = async (rotulo: string, texto: string) =>
    act(async () => {
      fireEvent.changeText(screen.getByLabelText(rotulo), texto);
    });

  it('cadastra uma pessoa sem login e mostra o protocolo', async () => {
    await render(<App />);
    await tocar('Cadastrar alguém que precisa de ajuda');
    await tocar('Enviar cadastro');
    expect(screen.getByText('Escreva o nome da pessoa.')).toBeOnTheScreen();
    expect(screen.getByText('Confira o campo marcado acima.')).toBeOnTheScreen();

    await escrever('Nome da pessoa', 'Maria');
    expect(screen.queryByText('Escreva o nome da pessoa.')).toBeNull();
    await escrever('Idade', '82');
    await escrever('Endereço ou referência', 'Rua X, 123');
    await tocar('Usar minha localização');
    expect(await screen.findByText(/Zona: Laranjal/)).toBeOnTheScreen();
    await escrever('Nome do apoio', 'Rosa');
    await escrever('Telefone do apoio', '53900000104');
    for (const opcao of ['Mora sozinha? Sim', 'Fica acamada? Não sei'])
      await act(async () => {
        fireEvent.press(screen.getByRole('radio', { name: opcao }));
      });
    await act(async () => {
      fireEvent.press(screen.getByRole('checkbox'));
    });
    await tocar('Enviar cadastro');

    expect(await screen.findByText('ABC123')).toBeOnTheScreen();
    expect(pedidos.find((p) => p.rota === 'POST /vulneraveis')?.corpo).toMatchObject({
      nome: 'Maria',
      idade: 82,
      lat: -31.77,
      lon: -52.34,
      mora_sozinho: true,
      acamado: null,
      apoio_nome: 'Rosa',
      apoio_contato: '(53) 90000-0104',
      aceite_termos: true,
    });
  });

  it('entra, vê a busca ativa e, sem sinal, guarda o que fez e envia quando volta', async () => {
    const app = await render(<App />);
    await tocar('Já sou voluntário');
    await escrever('Seu telefone', '(53) 9XXXX-0001');
    await escrever('Senha', 'uma-senha-boa');
    await tocar('Entrar');
    expect(await screen.findByText('Buscas ativas')).toBeOnTheScreen();
    expect(screen.getByText('Ninguém vai ainda')).toBeOnTheScreen();

    // cai o sinal
    mockRede = { isConnected: false };
    await app.rerender(<App />);
    await tocar(/Maria, 82 anos/);
    expect(screen.getByText('Bata forte na porta')).toBeOnTheScreen();
    // Com apoio: liga antes de ir; o app só abre o discador
    expect(
      screen.getByText('Ligue para o apoio antes de ir. Se ninguém atender, vá até a casa.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ligar para o apoio' })).toBeOnTheScreen();
    await tocar('Eu vou');
    expect(await screen.findByText('Você vai')).toBeOnTheScreen();
    expect(screen.getByText('Sem sinal · 1 item guardado')).toBeOnTheScreen();

    // abre direto na câmera; dá para escrever em vez de gravar
    await tocar('Cheguei: registrar a visita');
    expect(screen.getByRole('button', { name: 'Gravar' })).toBeOnTheScreen();
    await tocar('Escrever em vez de gravar');
    await escrever('O que você viu', 'Precisa de remédio hoje');
    // Sem escolher como foi a visita, não dá para salvar
    expect(screen.getByText('Escolha como foi a visita para salvar.')).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('radio', { name: 'Não resolvido: encaminhar à Defesa Civil' }));
    });
    await tocar('Salvar relato');
    expect(await screen.findByText('Relato de Maria salvo')).toBeOnTheScreen();
    expect(screen.getByText(/guardado no celular e vai sozinho/)).toBeOnTheScreen();
    expect(screen.getByText('Sem sinal · 2 itens guardados')).toBeOnTheScreen();
    expect(pedidos.some((p) => p.rota === 'POST /relatos')).toBe(false);

    // volta o sinal: envia sozinho, na ordem, e a tela mostra ao vivo
    mockRede = { isConnected: true };
    await app.rerender(<App />);
    expect(await screen.findByText('Encaminhado à Defesa Civil, que assume daqui.')).toBeOnTheScreen();
    await tocar('Voltar aos chamados');
    expect(await screen.findByText('Buscas ativas')).toBeOnTheScreen();
    const envios = pedidos.filter((p) => /interesse|relatos/.test(p.rota));
    expect(envios.map((p) => p.rota)).toEqual(['PUT /chamados/7/interesse', 'POST /relatos']);
    expect(envios[1].corpo).toMatchObject({
      chamado_id: 7,
      texto: 'Precisa de remédio hoje',
      lat: -31.77,
      video_chave: null,
      resultado: 'nao_resolvido',
    });
  });

  it('visita sem resposta encerra como inconclusiva e envia ao reconectar', async () => {
    mockToken = 't';
    const alerta = jest.spyOn(Alert, 'alert').mockImplementation();
    const app = await render(<App />);
    await tocar(/Maria, 82 anos/);
    mockRede = { isConnected: false };
    await app.rerender(<App />);
    await tocar('Ninguém atendeu');
    expect(alerta.mock.calls[0][1]).toMatch(/inconclusiva e não vai para a Defesa Civil/);
    expect(pedidos.some((p) => p.rota.includes('ninguem'))).toBe(false);
    await act(async () => alerta.mock.calls[0][2]![1].onPress!());
    expect(await screen.findByText('Sem sinal · 1 item guardado')).toBeOnTheScreen();
    // A visita tem resultado: sai da lista antes mesmo de enviar
    expect(screen.queryByText('Maria, 82 anos')).not.toBeOnTheScreen();
    mockRede = { isConnected: true };
    await app.rerender(<App />);
    await waitFor(() =>
      expect(pedidos.map((p) => p.rota)).toContain('POST /chamados/7/ninguem-atendeu'),
    );
    alerta.mockRestore();
  });

  it('mostra a prioridade e o motivo no cartão e na ficha', async () => {
    mockToken = 't';
    respostas['GET /chamados/voluntario'] = [
      {
        ...BUSCA,
        prioridade: {
          pontos: 160,
          nivel: 'vida',
          motivos: ['Ninguém atendeu há 2 horas', 'Mora sozinha', '82 anos'],
        },
      },
    ];
    await render(<App />);
    expect(await screen.findByText('Prioridade máxima')).toBeOnTheScreen();
    expect(screen.getByText('Ninguém atendeu há 2 horas · Mora sozinha')).toBeOnTheScreen();
    await tocar(/Maria, 82 anos/);
    expect(screen.getAllByText('Ninguém atendeu há 2 horas · Mora sozinha')).toHaveLength(1);
    expect(screen.getByText('Prioridade máxima')).toBeOnTheScreen();
  });

  it('cadastro pendente não vê chamados e lê os termos sem sinal', async () => {
    mockToken = 't';
    respostas['GET /voluntarios/eu'] = { ...EU, status: 'pendente' };
    await render(<App />);
    expect(await screen.findByText('Aguardando a Defesa Civil')).toBeOnTheScreen();
    expect(pedidos.some((p) => p.rota === 'GET /chamados/voluntario')).toBe(false);
    await tocar('Termos de uso e privacidade');
    expect(screen.getByText('Termos de uso')).toBeOnTheScreen();
  });
});
