import { act, fireEvent, render, screen } from '@testing-library/react-native';
import App from './App';
import type { Chamado } from './src/api/tipos';
import { esquecerTermosLidos } from './src/termosLidos';
import { cpfDeTeste, mascaraCpf } from './src/telas/cpf';

// CPF gerado na hora: nenhum número fica escrito no repo
const CPF = cpfDeTeste('100200300');
const CPF_ERRADO = CPF.slice(0, 10) + ((Number(CPF[10]) + 1) % 10);

let mockRede = { isConnected: true };
let mockToken: string | null = null;
let mockBanco: unknown;
let mockPonto = { latitude: -31.77, longitude: -52.34 };

jest.mock('expo-sqlite', () => {
  const { abrirCru } = jest.requireActual('./src/offline/bancoDeTeste');
  return { openDatabaseAsync: async () => (mockBanco ??= abrirCru()) };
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
  hasServicesEnabledAsync: async () => true,
  getLastKnownPositionAsync: async () => null,
  watchPositionAsync: async (_: unknown, receber: (p: unknown) => void) => {
    receber({ coords: mockPonto });
    return { remove: () => undefined };
  },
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
    esquecerTermosLidos();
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
      'GET /zonas/de': { zona: { id: 1, nome: 'Laranjal' }, rua: 'Rua X', bairro: 'Laranjal' },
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
    await tocar('Cadastrar morador fora do digital');
    await tocar('Enviar cadastro');
    // Confere tudo de uma vez: cada campo com o seu erro, e o rodapé diz quais são
    expect(screen.getByText('Escreva o nome do morador.')).toBeOnTheScreen();
    expect(screen.getByText('Escreva o CPF do morador.')).toBeOnTheScreen();
    expect(screen.getByText(/^Corrija 8 campos:/)).toBeOnTheScreen();
    expect(screen.getByText(/• CEP: escreva os 8 números do CEP\./)).toBeOnTheScreen();
    expect(screen.getByText(/• CPF: escreva o CPF do morador\./)).toBeOnTheScreen();

    await escrever('Nome do morador', 'Maria');
    expect(screen.queryByText('Escreva o nome do morador.')).toBeNull();
    await escrever('Idade', '82');
    await escrever('CPF', CPF_ERRADO);
    await tocar('Enviar cadastro');
    expect(screen.getByText('Os números não batem. Confira os 11 dígitos.')).toBeOnTheScreen();
    expect(screen.getByText(/• CPF: os números não batem/)).toBeOnTheScreen();
    await escrever('CPF', CPF);
    expect(screen.getByLabelText('CPF').props.value).toBe(mascaraCpf(CPF));
    // GPS primeiro: marca o ponto e preenche rua e bairro (sem internet para o CEP, ele é digitado)
    await tocar('Usar minha localização atual');
    expect(await screen.findByText(/Zona: Laranjal/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Rua')).toHaveDisplayValue('Rua X');
    expect(screen.getByLabelText('Bairro')).toHaveDisplayValue('Laranjal');
    await escrever('CEP', '12345678');
    await escrever('Número', '123');
    await tocar('Enviar cadastro');
    expect(screen.getByText('Este CEP não é de Pelotas.')).toBeOnTheScreen();
    await escrever('CEP', '96010000');
    expect(screen.getByLabelText('CEP').props.value).toBe('96010-000');
    await escrever('Nome do apoio', 'Rosa');
    await escrever('Telefone do apoio', '53900000104');
    for (const opcao of ['Mora sozinha? Sim', 'Fica acamada? Não sei'])
      await act(async () => {
        fireEvent.press(screen.getByRole('radio', { name: opcao }));
      });
    // Sem ler os termos até o fim, o aceite não marca
    await act(async () => {
      fireEvent.press(screen.getByRole('checkbox'));
    });
    expect(screen.getByText('Abra os termos, leia até o fim e toque em "Li os termos".')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    // Abre os termos e confirma no fim do texto: o cadastro continua preenchido
    await tocar('Ler os termos (obrigatório)');
    await tocar('Li os termos');
    expect(screen.getByLabelText('Nome do morador')).toHaveDisplayValue('Maria');
    await act(async () => {
      fireEvent.press(screen.getByRole('checkbox'));
    });
    await tocar('Enviar cadastro');

    expect(await screen.findByText('ABC123')).toBeOnTheScreen();
    expect(pedidos.find((p) => p.rota === 'POST /vulneraveis')?.corpo).toMatchObject({
      nome: 'Maria',
      cpf: mascaraCpf(CPF),
      idade: 82,
      endereco: 'Rua X, 123 - Laranjal - CEP 96010-000',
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

  it('mostra a rota até a casa sem internet, calculada no celular', async () => {
    mockToken = 't';
    respostas['GET /chamados/voluntario'] = [
      // Rua das Hortênsias (dados do seed); o voluntário está a alguns quarteirões
      { ...BUSCA, vulneravel: { ...BUSCA.vulneravel!, lat: -31.7601, lon: -52.3012 } },
    ];
    mockPonto = { latitude: -31.7585, longitude: -52.3085 };
    const app = await render(<App />);
    await tocar(/Maria, 82 anos/);
    expect(screen.queryByText('Ninguém atendeu')).not.toBeOnTheScreen();
    mockRede = { isConnected: false };
    await app.rerender(<App />);
    const antes = pedidos.length;
    await tocar('Ver a rota até a casa');
    expect(await screen.findByText(/^Faltam .* min a pé$/)).toBeOnTheScreen();
    expect(screen.getByText(/^Caminho: /)).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('radio', { name: 'Como você vai De carro' }));
    });
    expect(screen.getByText(/^Faltam [^·]*$/)).toBeOnTheScreen();
    expect(pedidos).toHaveLength(antes);
    await tocar('Voltar');
    expect(await screen.findByText('Maria, 82 anos')).toBeOnTheScreen();
  });

  it('ler os termos no meio do cadastro não apaga o que foi escrito', async () => {
    await render(<App />);
    await tocar('Cadastrar morador fora do digital');
    await escrever('Nome do morador', 'Maria');
    await tocar('Ler os termos (obrigatório)');
    expect(screen.getByText('Termos de uso')).toBeOnTheScreen();
    await tocar('Voltar');
    expect(screen.getByLabelText('Nome do morador')).toHaveDisplayValue('Maria');
  });

  it('toque duplo em "Salvar relato" guarda um relato só', async () => {
    mockToken = 't';
    const app = await render(<App />);
    await tocar(/Maria, 82 anos/);
    mockRede = { isConnected: false };
    await app.rerender(<App />);
    await tocar('Eu vou');
    await tocar('Cheguei: registrar a visita');
    await tocar('Escrever em vez de gravar');
    await escrever('O que você viu', 'Está bem');
    await act(async () => {
      fireEvent.press(screen.getByRole('radio', { name: 'Resolvido' }));
    });
    const salvar = screen.getByRole('button', { name: 'Salvar relato' });
    await act(async () => {
      fireEvent.press(salvar);
      fireEvent.press(salvar);
    });
    expect(await screen.findByText('Relato de Maria salvo')).toBeOnTheScreen();
    expect(screen.getByText('Sem sinal · 2 itens guardados')).toBeOnTheScreen();
  });

  it('diz no cartão quantos voluntários já vão', async () => {
    mockToken = 't';
    respostas['GET /chamados/voluntario'] = [
      { ...BUSCA, interessados: 1 },
      { ...BUSCA, id: 8, interessados: 2 },
    ];
    await render(<App />);
    expect(await screen.findByText('1 voluntário vai')).toBeOnTheScreen();
    expect(screen.getByText('2 voluntários vão')).toBeOnTheScreen();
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
    // Cartão igual ao painel: nível, situação grave e as 4 condições fixas
    expect(await screen.findByText('PRIORIDADE MÁXIMA')).toBeOnTheScreen();
    expect(screen.getByText('Ninguém atendeu há 2 horas')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sozinha: sim')).toBeOnTheScreen();
    expect(screen.getByLabelText('Acamada: não')).toBeOnTheScreen();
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
