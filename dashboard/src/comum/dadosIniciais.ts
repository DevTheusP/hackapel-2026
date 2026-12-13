import { createContext, useContext } from 'react'

/**
 * Dados que o servidor já buscou para a página pública (SSR). No servidor vêm do
 * Provider; no navegador, do `window.__NUPDEC__` que o servidor escreveu no HTML.
 * Assim o primeiro render do navegador é igual ao HTML e a hidratação não pisca.
 */
export type DadosIniciais = Record<string, unknown>

const doNavegador = (): DadosIniciais =>
  (typeof window !== 'undefined' &&
    (window as unknown as { __NUPDEC__?: DadosIniciais }).__NUPDEC__) ||
  {}

export const DadosIniciaisContexto = createContext<DadosIniciais>(doNavegador())

export function useDadoInicial<T>(rota: string | null): T | undefined {
  const dados = useContext(DadosIniciaisContexto)
  return rota ? (dados[rota] as T | undefined) : undefined
}
