import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, encerrarSessao, sessao } from '../api/cliente.ts'
import { MarcaFarolPel } from '../comum/Farol.tsx'
import { Campo, Erro } from '../comum/ui.tsx'
import { useAcao } from '../comum/useDados.ts'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const navegar = useNavigate()
  const { enviando, erro, executar } = useAcao()
  useEffect(encerrarSessao, [])

  return (
    <main className="login">
      <section className="login-lado" aria-label="FarolPel">
        <div className="login-marca">
          <MarcaFarolPel />
        </div>
        <p className="login-frase">
          Quando o alerta não chega pelo celular, o <strong>FarolPel</strong> chega na porta.
        </p>
        <p className="login-rodape">Defesa Civil · Pelotas, RS</p>
      </section>
      <section className="login-form">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void executar(async () => {
              const { token } = await api<{ token: string }>('/auth/admin', 'POST', { email, senha })
              sessao.entrar(token)
              void navegar('/admin/chamados', { replace: true })
            })
          }}
        >
          <p className="rotulo-pequeno">Painel interno</p>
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
      </section>
    </main>
  )
}
