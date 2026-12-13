import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes } from 'react-router'
import simbolo from './comum/defesa-civil.svg'
import { encerrarSessao, sessao } from './api/cliente.ts'
import type { Voluntario, Vulneravel } from './api/tipos.ts'
import { useDados } from './comum/useDados.ts'
import Alertas from './paginas/Alertas.tsx'
import Chamados from './paginas/Chamados.tsx'
import Configuracoes from './paginas/Configuracoes.tsx'
import Integracoes from './paginas/Integracoes.tsx'
import Login from './paginas/Login.tsx'
import Publica from './paginas/Publica.tsx'
import Termos from './paginas/Termos.tsx'
import Voluntarios from './paginas/Voluntarios.tsx'
import Vulneraveis from './paginas/Vulneraveis.tsx'
import VulneravelDetalhe from './paginas/VulneravelDetalhe.tsx'

// Páginas com mapa: o Leaflet só é baixado por quem entra no painel
const ChamadoDetalhe = lazy(() => import('./paginas/ChamadoDetalhe.tsx'))
const NovoChamado = lazy(() => import('./paginas/NovoChamado.tsx'))
const MapaGeral = lazy(() => import('./paginas/MapaGeral.tsx'))

export function Rotas() {
  return (
    <Suspense fallback={<p className="sec">Carregando…</p>}>
      <Routes>
        <Route path="/" element={<Publica />} />
        {/* A antiga página "Como funciona" virou a seção #como da página inicial */}
        <Route path="/como-funciona" element={<Navigate to={{ pathname: '/', hash: '#como' }} replace />} />
        <Route path="/participar" element={<Publica />} />
        <Route path="/transparencia" element={<Publica />} />
        <Route path="/termos" element={<Termos />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin">
          <Route index element={<Navigate to="/login" replace />} />
          <Route element={<Painel />}>
            <Route path="chamados" element={<Chamados />} />
            <Route path="chamados/novo" element={<NovoChamado />} />
            <Route path="chamados/:id" element={<ChamadoDetalhe />} />
            <Route path="mapa" element={<MapaGeral />} />
            <Route path="voluntarios" element={<Voluntarios />} />
            <Route path="pessoas" element={<Vulneraveis />} />
            <Route path="pessoas/:id" element={<VulneravelDetalhe />} />
            <Route path="alertas" element={<Alertas />} />
            <Route path="integracoes" element={<Integracoes />} />
            <Route path="configuracoes" element={<Configuracoes />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Rotas />
    </BrowserRouter>
  )
}

const MENU = [
  ['chamados', 'Chamados'],
  ['voluntarios', 'Voluntários'],
  ['pessoas', 'Moradores'],
  ['mapa', 'Mapa'],
  ['alertas', 'Alertas'],
] as const

function Painel() {
  const [logado, setLogado] = useState(() => Boolean(sessao.token()))
  useEffect(() => {
    const sair = () => setLogado(false)
    window.addEventListener('sessao-encerrada', sair)
    return () => window.removeEventListener('sessao-encerrada', sair)
  }, [])
  const { dados: pendentes, recarregar: recarregarPendentes } = useDados<Voluntario[]>(
    logado ? '/voluntarios?status=pendente' : null,
    5000,
  )
  useEffect(() => {
    if (!logado) return
    const atualizar = () => void recarregarPendentes()
    window.addEventListener('voluntarios-atualizados', atualizar)
    return () => window.removeEventListener('voluntarios-atualizados', atualizar)
  }, [logado, recarregarPendentes])
  // Cadastros de pessoas feitos por vizinhos e familiares, esperando a Defesa Civil
  const { dados: pessoasPendentes, recarregar: recarregarPessoas } = useDados<Vulneravel[]>(
    logado ? '/vulneraveis?status=pendente' : null,
    5000,
  )
  useEffect(() => {
    if (!logado) return
    const atualizar = () => void recarregarPessoas()
    window.addEventListener('pessoas-atualizadas', atualizar)
    return () => window.removeEventListener('pessoas-atualizadas', atualizar)
  }, [logado, recarregarPessoas])
  if (!logado) return <Navigate to="/login" replace />

  return (
    <div className="painel">
      <nav
        aria-label="Painel"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '4px 26px',
        }}
      >
        <details
          className="menu-painel"
          style={{ marginRight: 10, paddingBlock: 12 }}
          onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
          }}
          onKeyDown={e => {
            if (e.key === 'Escape') e.currentTarget.open = false
          }}
        >
          <summary title="Mais opções do painel">
            <img src={simbolo} alt="" width="50" height="46" />
            <span>Defesa Civil<small>Pelotas &nbsp;/&nbsp; RS</small></span>
          </summary>
          <div onClick={e => e.currentTarget.closest('details')?.removeAttribute('open')}>
            <Link to="integracoes">Integrações</Link>
            <Link to="configuracoes">Configurações</Link>
            <button type="button" onClick={encerrarSessao}>Sair</button>
          </div>
        </details>
        {MENU.map(([rota, texto]) => (
          <NavLink
            key={rota}
            to={rota}
            style={{ alignSelf: 'stretch', minHeight: 54, whiteSpace: 'nowrap' }}
          >
            {texto}
            {rota === 'pessoas' && pessoasPendentes?.length ? (
              <span
                className="contador"
                aria-label={`${pessoasPendentes.length} aguardando`}
                title={`${pessoasPendentes.length} cadastro(s) aguardando aprovação`}
              >
                {pessoasPendentes.length}
              </span>
            ) : null}
            {rota === 'voluntarios' && pendentes?.length ? (
              <span
                aria-label={`${pendentes.length} aguardando`}
                title={`${pendentes.length} aguardando aprovação`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 22,
                  height: 22,
                  padding: '0 7px',
                  marginLeft: 8,
                  borderRadius: 99,
                  background: '#ff7f00',
                  color: '#19011a',
                  fontSize: 13,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {pendentes.length}
              </span>
            ) : null}
          </NavLink>
        ))}
        <Link
          className="fim"
          to="/"
          style={{ marginLeft: 'auto', marginRight: 0, alignSelf: 'stretch', minHeight: 54, whiteSpace: 'nowrap' }}
        >
          Página pública
        </Link>
      </nav>
      <main>
        <Outlet />
      </main>
      <footer>Ambiente de demonstração <span>•</span> Dados fictícios</footer>
    </div>
  )
}
