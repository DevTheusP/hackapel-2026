import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, encerrarSessao, sessao } from '../api/cliente.ts'
import { Campo, Erro } from '../comum/ui.tsx'
import { useAcao } from '../comum/useDados.ts'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const navegar = useNavigate()
  const { enviando, erro, executar } = useAcao()
  useEffect(encerrarSessao, [])

  return (
    <main className="estreito">
      <form
        className="bloco"
        onSubmit={(e) => {
          e.preventDefault()
          void executar(async () => {
            const { token } = await api<{ token: string }>('/auth/admin', 'POST', { email, senha })
            sessao.entrar(token)
            void navegar('/admin/chamados', { replace: true })
          })
        }}
      >
        <h1>Painel da Defesa Civil</h1>
        <Campo rotulo="E-mail">
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Campo>
        <Campo rotulo="Senha">
          <input
            type="password"
            required
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </Campo>
        <Erro>{erro}</Erro>
        <button className="bt" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <Link to="/">Ver a página pública</Link>
      </form>
    </main>
  )
}
