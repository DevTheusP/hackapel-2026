import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Rotas } from '../App.tsx'
import { sessao } from '../api/cliente.ts'
import type { Voluntario } from '../api/tipos.ts'

vi.mock('../comum/Mapa.tsx', () => ({ default: () => <div>mapa</div> }))

type Resposta = { status?: number; corpo?: unknown }
type Pedido = { metodo: string; rota: string; corpo?: unknown }

function simularApi(respostas: Record<string, Resposta | ((p: Pedido) => Resposta)>) {
  const pedidos: Pedido[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      const rota = url.replace('/api', '')
      const p: Pedido = {
        metodo: init?.method ?? 'GET',
        rota,
        corpo: init?.body ? JSON.parse(init.body as string) : undefined,
      }
      pedidos.push(p)
      const achada = respostas[`${p.metodo} ${rota}`] ?? respostas[`${p.metodo} ${rota.split('?')[0]}`]
      const r = typeof achada === 'function' ? achada(p) : (achada ?? { corpo: [] })
      return Promise.resolve(new Response(JSON.stringify(r.corpo ?? {}), { status: r.status ?? 200 }))
    }),
  )
  return pedidos
}

function abrir(rota = '/admin/voluntarios') {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <Rotas />
    </MemoryRouter>,
  )
}

const BASE: Voluntario[] = [
  {
    id: 1,
    nome: 'Ana Paula Ferreira',
    contato: '(53) 9XXXX-0001',
    zona_nome: 'Laranjal',
    status: 'aprovado',
    motivo_rejeicao: null,
    criado_em: '2026-12-12T10:00:00.000Z',
    decidido_em: '2026-12-12T10:10:00.000Z',
  },
  {
    id: 2,
    nome: 'Bruno Dias',
    contato: '(53) 9XXXX-0002',
    zona_nome: 'Areal',
    status: 'rejeitado',
    motivo_rejeicao: 'Dados incompletos.',
    criado_em: '2026-12-12T11:00:00.000Z',
    decidido_em: '2026-12-12T11:20:00.000Z',
  },
  {
    id: 5,
    nome: 'Luísa Farias',
    contato: '(53) 9XXXX-0005',
    zona_nome: 'Laranjal',
    status: 'pendente',
    motivo_rejeicao: null,
    criado_em: '2026-12-13T01:00:00.000Z',
    decidido_em: null,
  },
]

describe('Voluntários e menu do painel (U7)', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    sessao.entrar('t1')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('mostra contador visível de pendentes e links diretos para Pessoas e Mapa no menu', async () => {
    simularApi({
      'GET /voluntarios': { corpo: BASE },
      'GET /voluntarios?status=pendente': { corpo: [BASE[2]] },
    })
    abrir()
    const nav = await screen.findByRole('navigation', { name: 'Painel' })
    const linkVoluntarios = within(nav).getByRole('link', { name: /Voluntários/ })
    const contador = await within(linkVoluntarios).findByLabelText('1 aguardando')
    expect(contador).toHaveTextContent('1')
    expect(contador).not.toHaveClass('oculto')
    expect(within(nav).getByRole('link', { name: 'Moradores' })).toHaveAttribute('href', '/admin/pessoas')
    expect(within(nav).getByRole('link', { name: 'Mapa' })).toHaveAttribute('href', '/admin/mapa')
    expect(within(nav).getByRole('link', { name: 'Chamados' })).toHaveAttribute('href', '/admin/chamados')
    expect(within(nav).getByRole('link', { name: 'Alertas' })).toHaveAttribute('href', '/admin/alertas')
  })

  it('coloca pendentes no topo e aprova em 1 clique na linha sem abrir modal, atualizando o menu', async () => {
    let lista = BASE.map((v) => ({ ...v }))
    const pedidos = simularApi({
      'GET /voluntarios': () => ({ corpo: lista }),
      'GET /voluntarios?status=pendente': () => ({ corpo: lista.filter((v) => v.status === 'pendente') }),
      'PATCH /voluntarios/5': (p) => {
        lista = lista.map((v) => (v.id === 5 ? { ...v, status: 'aprovado' } : v))
        return { corpo: p.corpo }
      },
    })
    abrir()

    const linhas = await screen.findAllByRole('row')
    // linha 0 é o cabeçalho; linha 1 deve ser Luísa Farias (pendente) mesmo sendo o último id
    expect(linhas[1]).toHaveTextContent('Luísa Farias')
    expect(linhas[2]).toHaveTextContent('Ana Paula Ferreira')
    expect(linhas[3]).toHaveTextContent('Bruno Dias')

    const nav = screen.getByRole('navigation', { name: 'Painel' })
    expect(await within(nav).findByLabelText('1 aguardando')).toBeInTheDocument()

    fireEvent.click(within(linhas[1]).getByRole('button', { name: 'Aprovar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await waitFor(() =>
      expect(pedidos.find((p) => p.metodo === 'PATCH' && p.rota === '/voluntarios/5')?.corpo).toEqual({
        status: 'aprovado',
      }),
    )
    await waitFor(() => expect(within(nav).queryByLabelText(/aguardando/)).not.toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent('Luísa Farias aprovado')
  })

  it('recusa na linha pedindo o motivo e filtra por busca, situação e zona', async () => {
    let lista = BASE.map((v) => ({ ...v }))
    const pedidos = simularApi({
      'GET /voluntarios': () => ({ corpo: lista }),
      'GET /voluntarios?status=pendente': () => ({ corpo: lista.filter((v) => v.status === 'pendente') }),
      'PATCH /voluntarios/5': (p) => {
        const corpo = p.corpo as { motivo_rejeicao: string }
        lista = lista.map((v) =>
          v.id === 5 ? { ...v, status: 'rejeitado', motivo_rejeicao: corpo.motivo_rejeicao } : v,
        )
        return { corpo }
      },
    })
    abrir()

    const linhas = await screen.findAllByRole('row')
    fireEvent.click(within(linhas[1]).getByRole('button', { name: 'Recusar' }))
    const modal = within(screen.getByRole('dialog'))
    fireEvent.change(modal.getByLabelText(/Motivo da recusa/), {
      target: { value: 'Não conseguimos confirmar o endereço.' },
    })
    fireEvent.click(modal.getByRole('button', { name: 'Recusar cadastro' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.metodo === 'PATCH')?.corpo).toEqual({
      status: 'rejeitado',
      motivo_rejeicao: 'Não conseguimos confirmar o endereço.',
    })

    // Filtros via listas de escolha e campo de busca
    const selectSituacao = screen.getByLabelText('Situação')
    expect(selectSituacao.tagName).toBe('SELECT')
    fireEvent.change(selectSituacao, { target: { value: 'rejeitado' } })
    expect(screen.queryByText('Ana Paula Ferreira')).not.toBeInTheDocument()
    expect(screen.getByText('Bruno Dias')).toBeInTheDocument()
    expect(screen.getByText('Luísa Farias')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Zona'), { target: { value: 'Areal' } })
    expect(screen.queryByText('Luísa Farias')).not.toBeInTheDocument()
    expect(screen.getByText('Bruno Dias')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(screen.getByText('Ana Paula Ferreira')).toBeInTheDocument()
  })
})
