import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { Transparencia } from '../api/tipos.ts'
import Publica from './Publica.tsx'

const chamado = {
  id: 91,
  categoria: 'alagamento',
  zona_nome: 'Laranjal',
  status: 'em_andamento' as const,
  criado_em: '2026-12-12T21:47:00Z',
  titulo: 'Título privado',
  descricao: 'Observação interna',
}

const dados: Transparencia = {
  voluntarios_aprovados: 4,
  vulneraveis_cadastrados: 12,
  chamados_aguardando: 2,
  chamados_em_andamento: 3,
  chamados_concluidos_sucesso: 7,
  chamados_concluidos_inconclusivo: 1,
  chamados_total: 13,
  buscas_ativas_total: 18,
  pessoas_checadas: 9,
  por_zona: [{ id: 1, nome: 'Laranjal', voluntarios_aprovados: 3, vulneraveis: 6 }],
  ultimos_chamados: [
    chamado,
    { ...chamado, id: 90, status: 'concluido_sucesso' },
    { ...chamado, id: 89, zona_nome: 'Areal' },
    { ...chamado, id: 88, categoria: 'falta de luz' },
    { ...chamado, id: 87, zona_nome: null },
  ],
  atualizado_em: '2026-12-13T13:00:00Z',
}

function abrir(rota = '/') {
  render(<MemoryRouter initialEntries={[rota]}><Publica /></MemoryRouter>)
}

describe('Dados públicos do NUPDEC', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it.each(['/', '/transparencia'])('mostra só totais e grupos de categoria e zona em %s', async rota => {
    const consultar = vi.fn().mockResolvedValueOnce(Response.json(dados))
    vi.stubGlobal('fetch', consultar)
    abrir(rota)

    const grupos = await screen.findAllByRole('article')
    expect(grupos).toHaveLength(4)
    expect(grupos[0]).toHaveTextContent('Laranjal')
    expect(grupos[0]).toHaveTextContent('Alagamento')
    expect(grupos[0]).toHaveTextContent('2 chamados')
    expect(grupos[1]).toHaveTextContent('Areal')
    expect(grupos[2]).toHaveTextContent('Falta de luz')
    expect(grupos[3]).toHaveTextContent('Sem zona')
    expect(screen.queryByText(/Título privado|Observação interna/)).not.toBeInTheDocument()
    for (const grupo of grupos) expect(grupo).not.toHaveTextContent(/\d+:\d+|\d+h\d+/)

    const totais = within(screen.getByRole('region', { name: 'Indicadores de Pelotas' }))
    expect(totais.getByText('chamados abertos')).toHaveTextContent('5')
    expect(totais.getByText('ocorrências concluídas')).toHaveTextContent('8')
    expect(screen.getByText('3 de 4 voluntários')).toBeInTheDocument()
    expect(consultar).toHaveBeenCalledTimes(1)
    expect(consultar).toHaveBeenCalledWith('/api/transparencia', expect.objectContaining({ method: 'GET' }))
  })

  it('preserva o último total conhecido e avisa quando a atualização falha', async () => {
    vi.useFakeTimers()
    const consultar = vi.fn()
      .mockResolvedValueOnce(Response.json(dados))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json({ ...dados, voluntarios_aprovados: 5 }))
    vi.stubGlobal('fetch', consultar)
    await act(async () => abrir())
    expect(screen.getByText('voluntários aprovados')).toHaveTextContent('4')
    await act(async () => vi.advanceTimersByTimeAsync(15000))
    expect(screen.getByRole('status')).toHaveTextContent('Última atualização')
    expect(screen.getByText('voluntários aprovados')).toHaveTextContent('4')
    await act(async () => vi.advanceTimersByTimeAsync(15000))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('voluntários aprovados')).toHaveTextContent('5')
  })

  it('oferece nova tentativa sem exibir o erro interno ou inventar números', async () => {
    const consultar = vi.fn()
      .mockResolvedValueOnce(Response.json({ detail: 'Detalhe interno' }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({
        ...dados, voluntarios_aprovados: 0, ultimos_chamados: [],
        por_zona: [{ ...dados.por_zona[0], voluntarios_aprovados: 0 }],
      }))
    vi.stubGlobal('fetch', consultar)
    abrir('/transparencia')
    const tentar = await screen.findByRole('button', { name: 'Tentar novamente' })
    expect(screen.queryByText('Detalhe interno')).not.toBeInTheDocument()
    expect(screen.queryByText('voluntários aprovados')).not.toBeInTheDocument()
    fireEvent.click(tentar)
    expect(await screen.findByText('Nenhum chamado registrado.')).toBeInTheDocument()
    expect(screen.getByText('Nenhum voluntário aprovado')).toBeInTheDocument()
    expect(screen.queryByRole('meter')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
