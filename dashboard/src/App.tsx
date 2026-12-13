import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes } from 'react-router'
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
  ['chamados', 'Chamados'],
  ['mapa', 'Mapa'],
  ['voluntarios', 'Voluntários'],
  ['pessoas', 'Pessoas vulneráveis'],
  ['alertas', 'Alertas'],
  ['integracoes', 'Integrações'],
  ['configuracoes', 'Configurações'],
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
        <strong className="logo">NUPDEC Pelotas</strong>
        {MENU.map(([rota, texto]) => (
          <NavLink key={rota} to={rota}>
            {texto}
            {rota === 'voluntarios' && pendentes?.length ? (
              <em aria-label={`${pendentes.length} aguardando`}>{pendentes.length}</em>
            ) : null}
          </NavLink>
        ))}
        <button
          type="button"
          className="fim"
          onClick={() => {
            api('/auth/sair', 'POST')
              .catch(() => undefined)
              .finally(sessao.sair)
          }}
        >
          Sair
        </button>
      </nav>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
