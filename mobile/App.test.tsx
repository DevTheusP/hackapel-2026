import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import App from './App';

jest.mock('expo-sqlite', () => {
  const db = {
    execAsync: jest.fn(),
    runAsync: jest.fn(),
    getFirstAsync: jest.fn().mockResolvedValue({ total: 3 }),
    withTransactionAsync: jest.fn(),
  };
  return {
    SQLiteProvider: ({ children }: { children: ReactNode }) => children,
    useSQLiteContext: () => db,
  };
});

describe('App', () => {
  const fetchOriginal = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = fetchOriginal;
  });

  it('mostra a API e as ocorrências salvas offline', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ ok: true, ia: 'fallback', transcricao: 'indisponivel', stub: false }),
    }) as unknown as typeof fetch;

    await render(<App />);

    expect(await screen.findByText('API ok · IA fallback')).toBeOnTheScreen();
    expect(await screen.findByText('3 ocorrências salvas offline')).toBeOnTheScreen();
  });

  it('continua funcionando sem a API', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('Network request failed')) as unknown as typeof fetch;

    await render(<App />);

    expect(await screen.findByText('Sem conexão com a API')).toBeOnTheScreen();
  });
});
