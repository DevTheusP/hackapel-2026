import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes } from 'react-router'
import simbolo from './comum/defesa-civil.svg'
import { api, sessao } from './api/cliente.ts'
import type { Voluntario } from './api/tipos.ts'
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
        <Route path="/como-funciona" element={<Publica />} />
        <Route path="/participar" element={<Publica />} />
        <Route path="/transparencia" element={<Publica />} />
        <Route path="/termos" element={<Termos />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Painel />}>
          <Route index element={<Navigate to="chamados" replace />} />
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
  ['voluntarios', 'Voluntários'],
  ['alertas', 'Alertas'],
  ['chamados', 'Chamados'],
] as const

function Painel() {
  const [logado, setLogado] = useState(() => Boolean(sessao.token()))
  useEffect(() => {
    const sair = () => setLogado(false)
    window.addEventListener('sessao-encerrada', sair)
    return () => window.removeEventListener('sessao-encerrada', sair)
  }, [])
  const { dados: pendentes } = useDados<Voluntario[]>(
    logado ? '/voluntarios?status=pendente' : null,
    5000,
  )
  if (!logado) return <Navigate to="/login" replace />

  return (
    <div className="painel">
      <nav aria-label="Painel">
        <details className="menu-painel" onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
        }} onKeyDown={e => {
          if (e.key === 'Escape') e.currentTarget.open = false
        }}>
          <summary title="Mais opções do painel">
            <img src={simbolo} alt="" width="50" height="46" />
            <span>Defesa Civil<small>Pelotas &nbsp;/&nbsp; RS</small></span>
          </summary>
          <div onClick={e => e.currentTarget.closest('details')?.removeAttribute('open')}>
            <Link to="mapa">Mapa</Link>
            <Link to="pessoas">Pessoas vulneráveis</Link>
            <Link to="integracoes">Integrações</Link>
            <Link to="configuracoes">Configurações</Link>
            <button type="button" onClick={() => {
              api('/auth/sair', 'POST').catch(() => undefined).finally(sessao.sair)
            }}>Sair</button>
          </div>
        </details>
        {MENU.map(([rota, texto]) => (
          <NavLink key={rota} to={rota}>
            {texto}
            {rota === 'voluntarios' && pendentes?.length ? (
              <span className="oculto" aria-label={`${pendentes.length} aguardando`}>{pendentes.length}</span>
            ) : null}
          </NavLink>
        ))}
        <Link className="fim" to="/">Página pública</Link>
      </nav>
      <main>
        <Outlet />
      </main>
      <footer>Ambiente de demonstração <span>•</span> Dados fictícios</footer>
    </div>
  )
}
