const CHAVE = 'nupdec.token'

export const sessao = {
  token: () => sessionStorage.getItem(CHAVE),
  entrar: (token: string) => sessionStorage.setItem(CHAVE, token),
  sair() {
    // Descarta também o token persistente das versões anteriores.
    localStorage.removeItem(CHAVE)
    sessionStorage.removeItem(CHAVE)
    window.dispatchEvent(new Event('sessao-encerrada'))
  },
}

export function encerrarSessao() {
  if (sessao.token()) void api('/auth/sair', 'POST').catch(() => undefined)
  sessao.sair()
}

export class ErroDaApi extends Error {
  readonly status: number
  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.status = status
  }
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export async function api<T>(rota: string, metodo: Metodo = 'GET', corpo?: unknown): Promise<T> {
  const token = sessao.token()
  let res: Response
  try {
    res = await fetch(`/api${rota}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroDaApi(0, 'Sem conexão com a API')
  }
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T

  const { detail } = (await res.json().catch(() => ({}))) as { detail?: string }
  // Sessão vencida: volta para o login. No próprio login, 401 é senha errada.
  if (res.status === 401 && token && token === sessao.token()) sessao.sair()
  throw new ErroDaApi(res.status, detail ?? `A API respondeu ${res.status}`)
}
