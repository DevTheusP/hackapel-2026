import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Eu } from '../api/tipos';
import { ContextoNavegacao } from '../navegacao';
import type { ItemDaFila } from '../offline/banco';
import { Conta } from './Conta';
import { Fila } from './Fila';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const mockApp = {
  carregando: false,
  logado: true,
  eu: null as Eu | null,
  online: true,
  chamados: [],
  baixado_em: null,
  fila: [] as ItemDaFila[],
  sincronizando: false,
  avisos: [],
  limparAvisos: jest.fn(),
  entrar: jest.fn(async () => undefined),
  sair: jest.fn(async () => undefined),
  sairDaPlataforma: jest.fn(async () => undefined),
  sincronizar: jest.fn(async () => undefined),
  registrar: jest.fn(async () => undefined),
  tentarDeNovo: jest.fn(async () => undefined),
  descartar: jest.fn(async () => undefined),
};

jest.mock('../Contexto', () => ({ useApp: () => mockApp }));

const mockNav = {
  ir: jest.fn(),
  voltar: jest.fn(),
  recomecar: jest.fn(),
};

async function renderizar(elemento: React.ReactElement) {
  return render(
    <SafeAreaProvider>
      <ContextoNavegacao value={mockNav}>{elemento}</ContextoNavegacao>
    </SafeAreaProvider>,
  );
}

const ITEM_SEM_SINAL: ItemDaFila = {
  id: 'item-1',
  tipo: 'relato',
  chamado_id: 7,
  titulo: 'Busca ativa: Maria de Lourdes',
  criado_em: '2026-12-13T04:15:00.000Z',
  erro: null,
  dados: {
    texto: null,
    lat: -31.77,
    lon: -52.23,
    video_local: 'file:///tmp/relato.mp4',
    video_segundos: 24,
    bytes: 2_621_440,
    video_chave: null,
  },
};

const ITEM_RECUSADO: ItemDaFila = {
  id: 'item-2',
  tipo: 'relato',
  chamado_id: 8,
  titulo: 'Busca ativa: Osvaldo Pereira',
  criado_em: '2026-12-13T04:10:00.000Z',
  erro: 'o vídeo passa de 10 MB',
  dados: {
    texto: null,
    lat: null,
    lon: null,
    video_local: 'file:///tmp/grande.mp4',
    video_segundos: 58,
    bytes: 11_534_336,
    video_chave: null,
  },
};

const VOLUNTARIA: Eu = {
  id: 1,
  nome: 'Ana Souza',
  contato: '(53) 9XXXX-0001',
  zona_nome: 'Laranjal',
  status: 'aprovado',
  motivo_rejeicao: null,
  termos_aceitos_em: '2026-12-12T10:00:00.000Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApp.online = true;
  mockApp.sincronizando = false;
  mockApp.fila = [];
  mockApp.eu = VOLUNTARIA;
});

describe('Fila', () => {
  it('mostra estado vazio claro com "Tudo enviado"', async () => {
    await renderizar(<Fila />);
    expect(screen.getByText('Tudo enviado')).toBeOnTheScreen();
    expect(
      screen.getByText('Todos os seus relatos e registros já chegaram à Defesa Civil.'),
    ).toBeOnTheScreen();
  });

  it('mostra selos de estado, erro em frase clara e ações lado a lado', async () => {
    mockApp.online = false;
    mockApp.fila = [ITEM_SEM_SINAL, ITEM_RECUSADO];
    const alerta = jest.spyOn(Alert, 'alert').mockImplementation();

    await renderizar(<Fila />);

    expect(screen.getByText('O que falta enviar')).toBeOnTheScreen();
    expect(screen.getByText('Não aceito')).toBeOnTheScreen();
    expect(screen.getAllByText('Esperando sinal').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(/vídeo passou do limite de 10 MB\. Apague este item e grave um vídeo mais curto/),
    ).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    });
    expect(mockApp.tentarDeNovo).toHaveBeenCalledWith(ITEM_RECUSADO);

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Apagar' }));
    });
    expect(alerta).toHaveBeenCalledWith(
      'Apagar este item?',
      expect.stringMatching(/será perdido/),
      expect.any(Array),
    );
    await act(async () => alerta.mock.calls[0][2]![1].onPress!());
    expect(mockApp.descartar).toHaveBeenCalledWith(ITEM_RECUSADO);

    alerta.mockRestore();
  });

  it('mostra selo "Enviando" enquanto sincroniza online', async () => {
    mockApp.online = true;
    mockApp.sincronizando = true;
    mockApp.fila = [ITEM_SEM_SINAL];

    await renderizar(<Fila />);

    expect(screen.getByText('Enviando')).toBeOnTheScreen();
    expect(screen.getByText('Enviando…')).toBeOnTheScreen();
  });
});

describe('Conta', () => {
  it('exibe dados em lista com situação em selo e ações separadas', async () => {
    const alerta = jest.spyOn(Alert, 'alert').mockImplementation();
    await renderizar(<Conta />);

    expect(screen.getByText('Seus dados')).toBeOnTheScreen();
    expect(screen.getByText('Situação do cadastro')).toBeOnTheScreen();
    expect(screen.getByText('Cadastro aprovado')).toBeOnTheScreen();
    expect(screen.getByText('Ana Souza')).toBeOnTheScreen();
    expect(screen.getByText('(53) 9XXXX-0001')).toBeOnTheScreen();
    expect(screen.getByText('Laranjal')).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Sair da conta' }));
    });
    expect(alerta).toHaveBeenCalledWith('Sair da conta?', expect.any(String), expect.any(Array));
    await act(async () => alerta.mock.calls[0][2]![1].onPress!());
    expect(mockApp.sair).toHaveBeenCalledTimes(1);
    expect(mockNav.voltar).toHaveBeenCalledTimes(1);
    expect(mockNav.recomecar).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Sair da plataforma' }));
    });
    expect(alerta).toHaveBeenCalledWith(
      'Sair da plataforma?',
      expect.stringMatching(/Não dá para desfazer/),
      expect.any(Array),
    );
    alerta.mockRestore();
  });

  it('exibe motivo da recusa quando cadastro não aprovado', async () => {
    mockApp.eu = {
      ...VOLUNTARIA,
      status: 'rejeitado',
      motivo_rejeicao: 'Telefone não pertence ao cadastro informado.',
    };

    await renderizar(<Conta />);

    expect(screen.getByText('Cadastro não aprovado')).toBeOnTheScreen();
    expect(screen.getByText('Telefone não pertence ao cadastro informado.')).toBeOnTheScreen();
  });
});
