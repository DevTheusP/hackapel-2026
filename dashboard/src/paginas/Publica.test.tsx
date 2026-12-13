import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { Rotas } from '../App.tsx'
import { DadosIniciaisContexto } from '../comum/dadosIniciais.ts'
import type { Insights, Transparencia } from '../api/tipos.ts'
import { render as renderNoServidor } from '../entrada-servidor.tsx'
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

const insights: Insights = {
  visitas: 3,
  resolvidos: 1,
  encaminhados: 1,
  inconclusivos: 1,
  em_aberto: 2,
  pct_resolvidos: 33,
  pct_encaminhados: 33,
  pct_inconclusivos: 33,
  urgencias: 0,
  horas_ate_visita: 2.5,
  por_zona: [{ zona: 'Centro', visitas: 2, resolvidos: 1, encaminhados: 1, inconclusivos: 0, em_aberto: 0 }],
  por_categoria: [{ categoria: 'vendaval', visitas: 3, em_aberto: 2 }],
  necessidades: [{ necessidade: 'remedio', pessoas: 2 }],
  necessidades_por_zona: [],
  boletim: { texto: 'Os voluntários visitaram 3 moradores fora do digital.', origem: 'ia', modelo: 'qwen3:1.7b' },
  boletim_atualizando: false,
  atualizado_em: '2026-12-13T13:00:00Z',
}

/** Os insights têm rota própria; o resto vai para o mock de cada teste. */
const comInsights = (consultar: (url: string, init?: RequestInit) => Promise<Response>) =>
  (url: string, init?: RequestInit) =>
    url.includes('/transparencia/insights') ? Promise.resolve(Response.json(insights)) : consultar(url, init)

function abrir(rota = '/') {
  render(<MemoryRouter initialEntries={[rota]}><Publica /></MemoryRouter>)
}

describe('Resultado das visitas (insights) e SSR', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mostra o boletim da IA, os resultados e o que faltou em /transparencia', async () => {
    vi.stubGlobal('fetch', comInsights(() => Promise.resolve(Response.json(dados))))
    abrir('/transparencia')
    expect(await screen.findByText(/visitaram 3 moradores/)).toBeInTheDocument()
    expect(screen.getByText(/Resumo feito automaticamente/)).toBeInTheDocument()
    expect(screen.getByText('Encaminhado à Defesa Civil')).toHaveTextContent('1')
    expect(screen.getByText('Remédio')).toBeInTheDocument()
    expect(screen.getByText(/2,5 h/)).toBeInTheDocument()
  })

  it('o servidor devolve o HTML pronto com os números e o boletim', () => {
    const html = renderNoServidor('/transparencia', {
      '/transparencia': dados,
      '/transparencia/insights': insights,
    })
    expect(html).toContain('A rede em Pelotas')
    expect(html).toContain('visitaram 3 moradores')
    expect(html).toContain('Remédio')
    expect(html).not.toContain('Carregando indicadores')
  })

  it('o navegador hidrata o HTML do servidor sem diferença', async () => {
    vi.stubGlobal('fetch', comInsights(() => Promise.resolve(Response.json(dados))))
    const iniciais = { '/transparencia': dados, '/transparencia/insights': insights }
    const raiz = document.createElement('div')
    raiz.innerHTML = renderNoServidor('/transparencia', iniciais)
    document.body.appendChild(raiz)
    const erros: unknown[] = []
    await act(async () => {
      hydrateRoot(
        raiz,
        <MemoryRouter initialEntries={['/transparencia']}>
          <DadosIniciaisContexto.Provider value={iniciais}>
            <Rotas />
          </DadosIniciaisContexto.Provider>
        </MemoryRouter>,
        { onRecoverableError: (e) => erros.push(e) },
      )
    })
    expect(erros).toEqual([])
    expect(raiz).toHaveTextContent('visitaram 3 moradores')
    raiz.remove()
  })
})

describe('Dados públicos do NUPDEC', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it.each(['/', '/transparencia'])('mostra só totais e grupos de categoria e zona em %s', async rota => {
    const consultar = vi.fn().mockResolvedValueOnce(Response.json(dados))
    vi.stubGlobal('fetch', comInsights(consultar))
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
    expect(totais.getByText('Visitas esperando')).toHaveTextContent('5')
    expect(totais.getByText('Visitas concluídas')).toHaveTextContent('8')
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
    vi.stubGlobal('fetch', comInsights(consultar))
    await act(async () => abrir())
    expect(screen.getByText('Voluntários aprovados')).toHaveTextContent('4')
    await act(async () => vi.advanceTimersByTimeAsync(15000))
    expect(screen.getByRole('status')).toHaveTextContent('Última atualização')
    expect(screen.getByText('Voluntários aprovados')).toHaveTextContent('4')
    await act(async () => vi.advanceTimersByTimeAsync(15000))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('Voluntários aprovados')).toHaveTextContent('5')
  })

  it('oferece nova tentativa sem exibir o erro interno ou inventar números', async () => {
    const consultar = vi.fn()
      .mockResolvedValueOnce(Response.json({ detail: 'Detalhe interno' }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({
        ...dados, voluntarios_aprovados: 0, ultimos_chamados: [],
        por_zona: [{ ...dados.por_zona[0], voluntarios_aprovados: 0 }],
      }))
    vi.stubGlobal('fetch', comInsights(consultar))
    abrir('/transparencia')
    const tentar = await screen.findByRole('button', { name: 'Tentar novamente' })
    expect(screen.queryByText('Detalhe interno')).not.toBeInTheDocument()
    expect(screen.queryByText('Voluntários aprovados')).not.toBeInTheDocument()
    fireEvent.click(tentar)
    expect(await screen.findByText('Nenhum chamado registrado.')).toBeInTheDocument()
    expect(screen.getByText('Nenhum voluntário aprovado')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Dados por categoria e zona' })).queryByRole('meter')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
