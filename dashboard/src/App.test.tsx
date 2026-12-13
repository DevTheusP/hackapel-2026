import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Rotas } from './App.tsx'
import { sessao } from './api/cliente.ts'

// O Leaflet precisa de um navegador de verdade
vi.mock('./comum/Mapa.tsx', () => ({ default: () => <div>mapa</div> }))

type Resposta = { status?: number; corpo?: unknown; atrasoMs?: number }
type Pedido = { metodo: string; rota: string; corpo?: unknown; token?: string }

const busca = {
  busca_ativa_total: 12,
  busca_ativa_aguardando: 9,
  busca_ativa_em_andamento: 2,
  busca_ativa_concluidos: 1,
  busca_ativa_aguardando_aprovacao: 0,
}
const chamado = {
  id: 7,
  origem: 'integracao',
  categoria: 'alagamento',
  titulo: 'Alagamento na Avenida',
  descricao: 'Água subindo',
  acao: 'retirada_antecipada',
  status: 'aguardando_atendimento',
  endereco: 'Ponto marcado no mapa',
  lat: -31.76,
  lon: -52.23,
  zona_id: 1,
  zona_nome: 'Laranjal',
  local_tipo: 'ponto',
  raio_m: 300,
  fonte_nome: 'Central 199',
  vulneravel_id: null,
  liberado_em: null,
  enviado: true,
  aprovado_em: null,
  sem_atendimento: false,
  concluido_em: null,
  criado_em: '2026-12-13T12:00:00.000Z',
  ...busca,
}
const relato = {
  id: 'r1',
  voluntario_nome: 'Carla',
  texto: null,
  video_url: '/api/arquivos/relatos/r1/video.mp4?sig=1',
  video_segundos: 20,
  transcricao: 'Ela está sem o remédio',
  origem_transcricao: 'whisper',
  resumo: {
    situacao: 'precisa_ajuda',
    pessoas_no_local: 1,
    necessidades: ['remedio'],
    urgencia_mencionada: true,
    resumo: 'Sem o remédio da pressão.',
  },
  origem_resumo: 'ia',
  status: 'processado',
  criado_em: '2026-12-13T12:00:00.000Z',
  sincronizado_em: '2026-12-13T12:00:00.000Z',
}
const detalhe = {
  ...chamado,
  area_geojson: null,
  vulneravel: null,
  chamados_origem: [],
  interessados: [{ id: 1, nome: 'Carla' }],
  vulneraveis: [],
  relatos: [relato],
}

let pedidos: Pedido[]
function simularApi(respostas: Record<string, Resposta | ((p: Pedido) => Resposta)>) {
  pedidos = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      const rota = url.replace('/api', '')
      const p: Pedido = {
        metodo: init.method ?? 'GET',
        rota,
        corpo: init.body ? JSON.parse(init.body as string) : undefined,
        token: (init.headers as Record<string, string>).Authorization,
      }
      pedidos.push(p)
      const achada = respostas[`${p.metodo} ${rota}`] ?? respostas[`${p.metodo} ${rota.split('?')[0]}`]
      const r = typeof achada === 'function' ? achada(p) : (achada ?? { corpo: [] })
      const resposta = new Response(JSON.stringify(r.corpo ?? {}), { status: r.status ?? 200 })
      if (r.atrasoMs) return new Promise<Response>(ok => setTimeout(() => ok(resposta), r.atrasoMs))
      return Promise.resolve(resposta)
    }),
  )
}
const abrir = (rota: string) =>
  render(
    <MemoryRouter initialEntries={[rota]}>
      <Rotas />
    </MemoryRouter>,
  )
const ZONAS = { 'GET /zonas': { corpo: { features: [] } } }
const CONFIG = {
  busca_ativa_raio_m: 300,
  busca_ativa_automatica: true,
  categorias: [{ nome: 'alagamento', acao: 'retirada_antecipada' }],
}

describe('Painel', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('não restaura o acesso ao painel pelo token salvo por uma versão anterior', () => {
    localStorage.setItem('nupdec.token', 'antigo')
    simularApi({})
    abrir('/admin/chamados')
    expect(screen.getByLabelText('Senha')).toBeInTheDocument()
    expect(localStorage.getItem('nupdec.token')).toBeNull()
    expect(pedidos).toEqual([])
  })

  it.each(['/login', '/admin'])('pede as credenciais ao abrir %s com sessão ativa', (rota) => {
    sessao.entrar('anterior')
    simularApi({})
    abrir(rota)
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument()
    expect(sessao.token()).toBeNull()
    expect(pedidos.map(p => p.rota)).toEqual(['/auth/sair'])
  })

  it('Defesa Civil na página pública exige novo login mesmo depois de usar o painel', async () => {
    sessao.entrar('anterior')
    simularApi({
      'POST /auth/admin': { status: 401, corpo: { detail: 'E-mail ou senha incorretos' } },
    })
    abrir('/participar')
    fireEvent.click(screen.getByRole('link', { name: 'Defesa Civil' }))
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@b.com' } })
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos')
    expect(pedidos.map(p => p.token)).toEqual(['Bearer anterior', undefined])
    expect(sessao.token()).toBeNull()
  })

  it('sem login, /admin leva ao login; senha errada mostra o erro', async () => {
    simularApi({
      'POST /auth/admin': { status: 401, corpo: { detail: 'E-mail ou senha incorretos' } },
    })
    abrir('/admin/chamados')
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@b.com' } })
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos')
  })

  it('entra e mostra os chamados recebidos com a busca ativa', async () => {
    simularApi({
      ...ZONAS,
      'POST /auth/admin': { corpo: { token: 't1' } },
      'GET /configuracoes': { corpo: CONFIG },
      'GET /chamados': { corpo: [chamado] },
      'GET /voluntarios': { corpo: [{ id: 1 }, { id: 2 }] },
    })
    abrir('/login')
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@b.com' } })
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'certa' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('link', { name: 'Alagamento na Avenida' })).toBeInTheDocument()
    expect(screen.getByText(/12 pessoas/)).toBeInTheDocument()
    expect(await screen.findByLabelText('2 aguardando')).toBeInTheDocument()
    expect(pedidos.find((p) => p.rota.startsWith('/chamados'))?.token).toBe('Bearer t1')
  })

  it('organiza os chamados e buscas ativas em abas da fila de trabalho com sugestão da IA', async () => {
    sessao.entrar('t1')
    const semBusca = {
      busca_ativa_total: 0,
      busca_ativa_aguardando: 0,
      busca_ativa_em_andamento: 0,
      busca_ativa_concluidos: 0,
      busca_ativa_aguardando_aprovacao: 0,
    }
    const lista = [
      {
        ...chamado,
        ...semBusca,
        id: 11,
        origem: 'busca_ativa',
        titulo: 'Busca ativa: Iolanda Marques',
        status: 'em_andamento',
        sugestao_ia: {
          decisao: 'concluido_sucesso',
          motivo: 'Voluntário confirmou que a moradora está bem.',
          origem: 'ia',
          relato_id: 'r1',
          criado_em: '2026-12-13T12:15:00.000Z',
        },
      },
      {
        ...chamado,
        ...semBusca,
        id: 12,
        origem: 'busca_ativa',
        titulo: 'Busca ativa: Pedro Nunes',
        status: 'em_andamento',
        sugestao_ia: null,
      },
      {
        ...chamado,
        ...semBusca,
        id: 13,
        origem: 'busca_ativa',
        titulo: 'Busca ativa: Osvaldo Ramos',
        status: 'aguardando_atendimento',
        sugestao_ia: null,
      },
      {
        ...chamado,
        ...semBusca,
        id: 14,
        origem: 'busca_ativa',
        titulo: 'Busca ativa: Teresa Machado',
        status: 'concluido_sucesso',
        sugestao_ia: null,
      },
    ]
    simularApi({
      ...ZONAS,
      'GET /configuracoes': { corpo: CONFIG },
      'GET /chamados': { corpo: lista },
      'GET /ia/concordancia': {
        corpo: {
          decisoes: 2,
          concordou: 2,
          taxa_concordancia: 100,
          motivos_editados: 0,
          sugeridas_pela_ia: 2,
          sugeridas_pela_regra: 0,
        },
      },
    })
    abrir('/admin/chamados')
    expect(await screen.findByRole('link', { name: 'Busca ativa: Iolanda Marques' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Precisa de decisão (1)' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Em campo (1)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sem voluntário (1)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Encerrados (1)' })).toBeInTheDocument()
    expect(screen.getByText('Concluir com sucesso')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Encerrar' })).not.toBeInTheDocument()
    const concordancia = screen.getByLabelText('Concordância da IA')
    expect(concordancia).toHaveTextContent('A IA acertou 100% de 2 decisões da Defesa Civil.')
    expect(concordancia).not.toHaveClass('destaque')

    fireEvent.click(screen.getByRole('button', { name: 'Em campo (1)' }))
    expect(screen.getByRole('link', { name: 'Busca ativa: Pedro Nunes' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Busca ativa: Iolanda Marques' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sem voluntário (1)' }))
    expect(screen.getByRole('link', { name: 'Busca ativa: Osvaldo Ramos' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Encerrados (1)' }))
    expect(screen.getByRole('link', { name: 'Busca ativa: Teresa Machado' })).toBeInTheDocument()
  })

  it('abre o formulário rápido e envia o chamado para a zona escolhida', async () => {
    sessao.entrar('t1')
    simularApi({
      'GET /zonas': { corpo: { features: [{ properties: { id: 3, nome: 'Laranjal' } }] } },
      'GET /configuracoes': { corpo: CONFIG },
      'GET /chamados': { corpo: [] },
      'POST /chamados': { corpo: { id: 7 } },
      'GET /chamados/7': { corpo: detalhe },
    })
    abrir('/admin/chamados')
    fireEvent.click(await screen.findByRole('button', { name: 'Novo chamado' }))
    const modal = within(screen.getByRole('dialog'))
    await modal.findByText('Laranjal')
    fireEvent.change(modal.getByLabelText('Título'), { target: { value: 'Checagem' } })
    fireEvent.change(modal.getByLabelText('Zona de destino'), { target: { value: '3' } })
    fireEvent.click(modal.getByRole('button', { name: 'Abrir chamado' }))
    await waitFor(() => expect(pedidos.find(p => p.metodo === 'POST')?.corpo).toMatchObject({
      titulo: 'Checagem', local: { zona_id: 3 },
    }))
  })

  it('filtra voluntários, abre a ficha e aprova a inscrição', async () => {
    sessao.entrar('t1')
    simularApi({
      'GET /voluntarios': { corpo: [
        { id: 3, nome: 'Ana Costa', zona_nome: 'Laranjal', status: 'pendente' },
        { id: 4, nome: 'Bruno Dias', zona_nome: 'Barro Duro', status: 'aprovado' },
      ] },
      'PATCH /voluntarios/3': { corpo: {} },
    })
    abrir('/admin/voluntarios')
    await screen.findByText('Bruno Dias')
    fireEvent.change(screen.getByLabelText('Buscar por nome'), { target: { value: 'ana' } })
    expect(screen.queryByText('Bruno Dias')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ana Costa' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Aprovar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find(p => p.metodo === 'PATCH')?.corpo).toEqual({ status: 'aprovado' })
  })

  it('sessão vencida volta para o login', async () => {
    sessao.entrar('velho')
    simularApi({ 'GET /chamados': { status: 401, corpo: { detail: 'Entre na sua conta' } } })
    abrir('/admin/chamados')
    expect(await screen.findByRole('heading', { name: 'Painel da Defesa Civil' })).toBeInTheDocument()
    expect(sessao.token()).toBeNull()
  })

  it('mostra o relato como sugestão da IA e conclui o chamado', async () => {
    sessao.entrar('t1')
    let concluido = false
    simularApi({
      'GET /chamados/7': () => ({
        corpo: concluido ? { ...detalhe, status: 'concluido_inconclusivo' } : detalhe,
      }),
      'POST /chamados/7/concluir': () => {
        concluido = true
        return { corpo: {} }
      },
    })
    abrir('/admin/chamados/7')
    expect(await screen.findByText('A IA sugere')).toBeInTheDocument()
    expect(screen.getByText('Precisa de ajuda')).toBeInTheDocument()
    expect(screen.getByText('remédio')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    const modal = within(screen.getByRole('dialog'))
    fireEvent.click(modal.getByLabelText(/Inconclusivo/))
    const observacao = modal.getByLabelText('Encaminhamento e observação')
    expect(observacao).toBeRequired()
    fireEvent.change(observacao, { target: { value: '2 casas sem ninguém' } })
    fireEvent.click(modal.getByRole('button', { name: 'Concluir chamado' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(pedidos.find((p) => p.rota === '/chamados/7/concluir')?.corpo).toEqual({
      status: 'concluido_inconclusivo',
      conclusao_observacao: '2 casas sem ninguém',
    })
    expect(screen.queryByRole('button', { name: 'Concluir' })).not.toBeInTheDocument()
  })

  it('mostra sugestao_ia com o relato de origem, mantém ativo com comentário e exibe comentários e transcrição', async () => {
    sessao.entrar('t1')
    let mantido = false
    const comSugestao = {
      ...detalhe,
      status: 'em_andamento',
      sugestao_ia: {
        decisao: 'manter_em_andamento',
        motivo: 'Ainda falta entregar o remédio da pressão.',
        origem: 'ia',
        relato_id: 'r1',
        criado_em: '2026-12-13T12:05:00.000Z',
      },
      comentarios: [
        {
          id: 1,
          autor: 'sistema',
          texto: 'Ninguém atendeu na visita anterior.',
          criado_em: '2026-12-13T11:30:00.000Z',
        },
      ],
    }
    simularApi({
      'GET /chamados/7': () => ({
        corpo: mantido
          ? {
              ...comSugestao,
              sugestao_ia: null,
              comentarios: [
                {
                  id: 2,
                  autor: 'defesa_civil',
                  texto: 'Ainda falta entregar o remédio da pressão. UBS avisada.',
                  criado_em: '2026-12-13T12:10:00.000Z',
                },
                ...comSugestao.comentarios,
              ],
            }
          : comSugestao,
      }),
      'POST /chamados/7/manter-ativo': () => {
        mantido = true
        return { corpo: {} }
      },
    })
    abrir('/admin/chamados/7')
    const bloco = await screen.findByRole('region', { name: 'Sugestão da IA' })
    expect(within(bloco).getByText('Manter em andamento')).toBeInTheDocument()
    expect(within(bloco).getByText('Sugerido pela IA')).toBeInTheDocument()
    expect(within(bloco).getByRole('link', { name: /Do relato de Carla/ })).toHaveAttribute('href', '#relato-r1')
    expect(screen.getByText('Ela está sem o remédio')).toBeInTheDocument()
    expect(screen.getByText('Sem o remédio da pressão.')).toBeInTheDocument()
    expect(screen.getByText('Ninguém atendeu na visita anterior.')).toBeInTheDocument()

    const campo = within(bloco).getByLabelText(/Comentário \(opcional\)/)
    expect(campo).toHaveValue('')
    fireEvent.change(campo, {
      target: { value: 'Ainda falta entregar o remédio da pressão. UBS avisada.' },
    })
    fireEvent.click(within(bloco).getByRole('button', { name: 'Manter em andamento (sugerido)' }))

    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Sugestão da IA' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('region', { name: 'Decisão registrada' })).toBeInTheDocument()
    expect(pedidos.find((p) => p.rota === '/chamados/7/manter-ativo')?.corpo).toEqual({
      comentario: 'Ainda falta entregar o remédio da pressão. UBS avisada.',
    })
    expect(
      screen.getByText('Ainda falta entregar o remédio da pressão. UBS avisada.'),
    ).toBeInTheDocument()
  })

  it('decide com um clique usando o motivo da IA, avisa a divergência e leva ao próximo', async () => {
    sessao.entrar('t1')
    let concluido = false
    const novo = {
      ...relato,
      id: 'r2',
      voluntario_nome: 'Davi',
      transcricao: 'Ninguém em casa',
      origem_transcricao: 'falhou',
      resumo: { situacao: null, pessoas_no_local: 0, necessidades: [], urgencia_mencionada: false, resumo: 'Casa fechada.' },
      criado_em: '2026-12-13T12:30:00.000Z',
    }
    const comSugestao = {
      ...detalhe,
      status: 'em_andamento',
      relatos: [novo, relato],
      sugestao_ia: {
        decisao: 'concluido_inconclusivo',
        motivo: 'O relato não permite confirmar a situação da pessoa.',
        origem: 'fallback',
        relato_id: 'r2',
        criado_em: '2026-12-13T12:31:00.000Z',
      },
      comentarios: [],
    }
    simularApi({
      'GET /chamados/7': () => ({
        corpo: concluido ? { ...comSugestao, status: 'concluido_inconclusivo', sugestao_ia: null } : comSugestao,
      }),
      'POST /chamados/7/concluir': () => {
        concluido = true
        return { corpo: {} }
      },
      'GET /chamados': { corpo: [{ ...chamado, id: 7, sugestao_ia: comSugestao.sugestao_ia }, { ...chamado, id: 9, sugestao_ia: comSugestao.sugestao_ia }] },
      'GET /chamados/9': { corpo: { ...detalhe, id: 9, titulo: 'Busca ativa: Iolanda' } },
    })
    abrir('/admin/chamados/7')
    const bloco = await screen.findByRole('region', { name: 'Sugestão da IA' })
    expect(within(bloco).getByText('Inconclusivo: nova visita')).toBeInTheDocument()
    expect(within(bloco).getByText('Sugerido por regras (IA fora do ar)')).toBeInTheDocument()
    expect(within(bloco).getByRole('alert')).toHaveTextContent(/relato de Carla .* fala em urgência/)
    expect(screen.getByText('Não deu para ler o vídeo: assista.')).toBeInTheDocument()
    expect(screen.queryByText('Pessoas no local: 0')).not.toBeInTheDocument()

    fireEvent.click(within(bloco).getByRole('button', { name: 'Inconclusivo: nova visita (sugerido)' }))
    const feito = await screen.findByRole('region', { name: 'Decisão registrada' })
    expect(pedidos.find((p) => p.rota === '/chamados/7/concluir')?.corpo).toEqual({
      status: 'concluido_inconclusivo',
      conclusao_observacao: 'O relato não permite confirmar a situação da pessoa.',
    })
    fireEvent.click(within(feito).getByRole('button', { name: 'Próximo que precisa de decisão' }))
    expect(await screen.findByRole('heading', { name: 'Busca ativa: Iolanda' })).toBeInTheDocument()
  })

  it('duplo clique em Desativar envia uma única alteração e permite tentar de novo após erro', async () => {
    sessao.entrar('t1')
    simularApi({
      'GET /integracoes': { corpo: [{ id: 1, nome: 'Central', ativa: true, recebidos: 0 }] },
      'PATCH /integracoes/1': { status: 503, corpo: { detail: 'Tente novamente' } },
    })
    abrir('/admin/integracoes')
    const botao = await screen.findByRole('button', { name: 'Desativar' })
    fireEvent.click(botao)
    fireEvent.click(botao)
    expect(pedidos.filter((p) => p.metodo === 'PATCH')).toHaveLength(1)
    expect(botao).toBeDisabled()
    expect(await screen.findByText('Tente novamente')).toBeInTheDocument()
    expect(botao).toBeEnabled()
    fireEvent.click(botao)
    expect(await screen.findByText('Tente novamente')).toBeInTheDocument()
    expect(pedidos.filter((p) => p.metodo === 'PATCH')).toHaveLength(2)
  })

  it('o token da integração aparece uma vez, mesmo com cadastro lento e atualização da lista', async () => {
    vi.useFakeTimers()
    onTestFinished(() => { vi.useRealTimers() })
    sessao.entrar('t1')
    const fonte = { id: 1, nome: 'Central 199', ativa: true, recebidos: 0 }
    const listar = vi.fn(() => ({ corpo: [fonte] })).mockReturnValueOnce({ corpo: [] })
    simularApi({
      'GET /integracoes': listar,
      'POST /integracoes': { atrasoMs: 1250, corpo: { ...fonte, token: 'segredo-1' } },
    })
    abrir('/admin/integracoes')
    fireEvent.change(screen.getByLabelText('Nova fonte de chamados'), { target: { value: fonte.nome } })
    const cadastrar = screen.getByRole('button', { name: 'Cadastrar e gerar token' })
    fireEvent.click(cadastrar)
    expect(cadastrar).toBeDisabled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await act(() => vi.advanceTimersByTimeAsync(1250))
    const janela = within(screen.getByRole('dialog', { name: 'Token de Central 199' }))
    expect(janela.getByText('segredo-1')).toBeVisible()
    fireEvent.click(janela.getByRole('button', { name: 'Já guardei' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // A consulta periódica traz a fonte sem reabrir o token nem o exemplo de envio.
    listar.mockClear()
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(listar).toHaveBeenCalledOnce()
    expect(pedidos.filter(p => p.metodo === 'POST')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: /Central 199/ })).toBeInTheDocument()
    expect(screen.queryByText(/segredo-1/)).not.toBeInTheDocument()
  })

  it('termos e página pública abrem sem login', async () => {
    simularApi({
      'GET /transparencia': {
        corpo: {
          voluntarios_aprovados: 4,
          vulneraveis_cadastrados: 12,
          chamados_concluidos_sucesso: 0,
          chamados_concluidos_inconclusivo: 0,
          por_zona: [],
          ultimos_chamados: [],
          atualizado_em: '2026-12-13T12:00:00.000Z',
        },
      },
    })
    const { unmount } = abrir('/')
    expect(await screen.findByText('voluntários aprovados')).toHaveTextContent('4')
    unmount()
    abrir('/termos')
    expect(screen.getByRole('heading', { name: '9. Seus direitos' })).toBeInTheDocument()
  })

  it('chamado por zona: "Buscar de novo" sem raio, e "Ninguém atendeu" some quando a busca foi concluída', async () => {
    sessao.entrar('t1')
    const porZona = {
      ...detalhe,
      local_tipo: 'zona',
      raio_m: null,
      vulneraveis: [
        {
          id: 3,
          nome: 'Maria',
          idade: 80,
          endereco: 'Rua A',
          lat: -31.76,
          lon: -52.23,
          protocolo: 'NP-0003',
          chamado_id: 9,
          chamado_status: 'concluido_sucesso',
          enviado: true,
          sem_atendimento: true,
        },
      ],
    }
    simularApi({
      'GET /chamados/7': { corpo: porZona },
      'POST /chamados/7/busca-ativa': { corpo: porZona },
    })
    abrir('/admin/chamados/7')
    fireEvent.click(await screen.findByRole('button', { name: 'Buscar de novo na zona' }))
    await waitFor(() =>
      expect(pedidos).toContainEqual(expect.objectContaining({ metodo: 'POST', rota: '/chamados/7/busca-ativa' })),
    )
    const pedido = pedidos.find((p) => p.rota === '/chamados/7/busca-ativa')
    expect(pedido?.corpo).toEqual({})
    expect(screen.queryByText('Ninguém atendeu')).not.toBeInTheDocument()
  })
})
