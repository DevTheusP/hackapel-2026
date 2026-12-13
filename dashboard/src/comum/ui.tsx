import type { ReactNode } from 'react'
import { useEffect, useRef, isValidElement } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { StatusChamado } from '../api/tipos.ts'
import { STATUS } from './textos.ts'

const orientacoes: Record<string, string> = {
  '/admin/chamados': 'Acompanhe os chamados da equipe por zona.',
  '/admin/voluntarios': 'Revise as inscrições e acompanhe a situação de cada voluntário.',
  '/admin/alertas': 'Consulte os avisos para Pelotas e o nível do canal.',
}

/** Para onde o "voltar" leva quando a tela foi aberta direto (sem histórico no painel). */
type Voltar = { para: string; rotulo: string }

export function Topo({
  titulo,
  voltar,
  children,
}: {
  titulo: string
  voltar?: Voltar
  children?: ReactNode
}) {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const orientacao = orientacoes[pathname]
  useEffect(() => {
    document.title = `${titulo} · FarolPel`
  }, [titulo])
  return (
    <header className="topo">
      {voltar ? (
        <button
          type="button"
          className="voltar"
          onClick={() => {
            // Volta pelo histórico (mantém aba e filtros da lista); aberto direto, vai para a lista
            const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
            if (idx > 0) navegar(-1)
            else navegar(voltar.para)
          }}
        >
          <span aria-hidden="true" className="seta" />
          {voltar.rotulo}
        </button>
      ) : (
        <p className="contexto">Painel interno <span>/</span> Pelotas</p>
      )}
      <div className="lin entre">
        <h1>{titulo}</h1>
        {children && <div className="lin">{children}</div>}
      </div>
      {orientacao && <p className="orientacao">{orientacao}</p>}
    </header>
  )
}

export function Erro({ children }: { children?: ReactNode }) {
  return children ? (
    <p role="alert" className="erro">
      {children}
    </p>
  ) : null
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="vazio">{children}</p>
}

/** Mostra "Carregando…" ou o erro enquanto não há dado. */
export function Espera({ erro }: { erro?: string }) {
  return erro ? <Erro>{erro}</Erro> : <p className="sec">Carregando…</p>
}

const COR: Record<StatusChamado, string> = {
  aguardando_atendimento: 'laranja',
  em_andamento: 'azul',
  encaminhado: 'laranja',
  concluido_sucesso: 'verde',
  concluido_inconclusivo: '',
}
export const SeloStatus = ({ status }: { status: StatusChamado }) => (
  <span className={`selo ${COR[status]}`}>{STATUS[status]}</span>
)

export function Campo({
  rotulo,
  ajuda,
  children,
}: {
  rotulo: string
  ajuda?: string
  children: ReactNode
}) {
  return (
    <label className="campo">
      {/* Asterisco (pelo CSS) em todo campo com `required`; o leitor de tela já ouve "obrigatório" */}
      <span
        className={
          isValidElement<{ required?: boolean }>(children) && children.props.required ? 'rot obrigatorio' : 'rot'
        }
      >
        {rotulo}
      </span>
      {children}
      {ajuda && <span className="sec">{ajuda}</span>}
    </label>
  )
}

export function Modal({
  titulo,
  aoFechar,
  children,
}: {
  titulo: string
  aoFechar: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    // jsdom não tem showModal
    if (d?.showModal) d.showModal()
    else d?.setAttribute('open', '')
  }, [])
  return (
    <dialog ref={ref} onClose={aoFechar} aria-label={titulo}>
      <h2>{titulo}</h2>
      {children}
    </dialog>
  )
}

export function Abas<T extends string>({
  opcoes,
  atual,
  aoMudar,
}: {
  opcoes: [T, string][]
  atual: T
  aoMudar: (v: T) => void
}) {
  return (
    <div className="abas" role="group">
      {opcoes.map(([valor, texto]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={valor === atual}
          onClick={() => aoMudar(valor)}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}
