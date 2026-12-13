import { Platform } from 'react-native';

// No emulador Android, 10.0.2.2 aponta para o computador que roda a API.
const hostLocal = __DEV__ && Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${hostLocal}:8000`;

/** status 0 = não chegou ao servidor. */
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
    /** A resposta veio da nossa API (JSON com `detail`), e não de um túnel ou proxy no meio. */
    readonly daApi = false,
  ) {
    super(mensagem);
  }
}

type Opcoes = {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  corpo?: unknown;
  token?: string | null;
};

export async function api<T>(
  rota: string,
  { metodo = 'GET', corpo, token }: Opcoes = {},
): Promise<T> {
  const desistir = new AbortController();
  const timer = setTimeout(() => desistir.abort(), 20_000);
  try {
    const res = await fetch(`${API_URL}/api${rota}`, {
      method: metodo,
      signal: desistir.signal,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;
    const { detail } = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new ErroDaApi(res.status, detail ?? `O servidor respondeu ${res.status}`, detail !== undefined);
  } catch (erro) {
    if (erro instanceof ErroDaApi) throw erro;
    throw new ErroDaApi(0, 'Sem conexão com o servidor. Tente de novo.');
  } finally {
    clearTimeout(timer);
  }
}
