import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/cliente.ts'
import { useDadoInicial } from './dadosIniciais.ts'

/**
 * Lê uma rota e, com `aCada`, atualiza sozinho. Em caso de erro mantém o último dado na tela.
 * `rota` nula não busca nada.
 */
export function useDados<T>(rota: string | null, aCada?: number) {
  // Página pública renderizada no servidor: começa com o dado que veio no HTML
  const inicial = useDadoInicial<T>(rota)
  const [estado, setEstado] = useState<{ rota: string | null; dados?: T; erro?: string }>({
    rota,
    dados: inicial,
  })
  const rotaAtual = useRef(rota)

  const recarregar = useCallback(async () => {
    if (!rota) return
    try {
      const dados = await api<T>(rota)
      if (rotaAtual.current === rota) setEstado({ rota, dados })
    } catch (e) {
      if (rotaAtual.current === rota)
        setEstado((antes) => ({
          rota,
          dados: antes.rota === rota ? antes.dados : undefined,
          erro: (e as Error).message,
        }))
    }
  }, [rota])

  useEffect(() => {
    rotaAtual.current = rota
    void recarregar()
    if (!aCada) return
    const timer = setInterval(() => {
      if (!document.hidden) void recarregar()
    }, aCada)
    return () => clearInterval(timer)
  }, [rota, aCada, recarregar])

  const valido = estado.rota === rota
  return {
    dados: valido ? estado.dados : undefined,
    erro: valido ? estado.erro : undefined,
    recarregar,
  }
}

/** Executa uma ação do usuário guardando "enviando" e a mensagem de erro. */
export function useAcao() {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const emCurso = useRef(false)
  const executar = async (acao: () => Promise<unknown>) => {
    // Dois envios podem chegar antes de o React desabilitar o botão.
    if (emCurso.current) return false
    emCurso.current = true
    setEnviando(true)
    setErro(null)
    try {
      await acao()
      return true
    } catch (e) {
      setErro((e as Error).message)
      return false
    } finally {
      emCurso.current = false
      setEnviando(false)
    }
  }
  return { enviando, erro, executar }
}
