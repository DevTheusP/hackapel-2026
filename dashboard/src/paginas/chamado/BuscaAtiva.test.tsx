import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ChamadoDetalhe } from '../../api/tipos.ts'
import { BuscaAtiva } from './BuscaAtiva.tsx'

const base: ChamadoDetalhe = {
  id: 4,
  origem: 'integracao',
  categoria: 'falta de luz',
  titulo: 'Queda de energia no Laranjal',
  descricao: 'Poste caído',
  acao: 'checagem_pos_evento',
  status: 'em_andamento',
  endereco: 'Ponto marcado no mapa',
  lat: -31.7665,
  lon: -52.233,
  zona_id: 1,
  zona_nome: 'Laranjal',
  local_tipo: 'ponto',
  raio_m: 300,
  fonte_nome: 'Central 199',
  vulneravel_id: null,
  liberado_em: null,
  enviado: true,
  aprovado_em: null,
  aprovado_por: null,
  sem_atendimento: false,
  conclusao_observacao: null,
  concluido_em: null,
  criado_em: '2026-12-13T05:48:00.000Z',
  busca_ativa_total: 4,
  busca_ativa_aguardando: 1,
  busca_ativa_em_andamento: 2,
  busca_ativa_concluidos: 1,
  busca_ativa_aguardando_aprovacao: 0,
  area_geojson: null,
  vulneravel: null,
  chamados_origem: [],
  interessados: [],
  vulneraveis: [
    {
      id: 1,
      nome: 'Osvaldo Ramos',
      idade: 71,
      endereco: 'Rua das Garças, 182',
      lat: -31.7653,
      lon: -52.2334,
      protocolo: 'NP-0004',
      chamado_id: 8,
      chamado_status: 'em_andamento',
      enviado: true,
      sem_atendimento: false,
    },
    {
      id: 2,
      nome: 'Iolanda Marques',
      idade: 88,
      endereco: 'Travessa Lagoa Clara, 17',
      lat: -31.7672,
      lon: -52.2318,
      protocolo: 'NP-0003',
      chamado_id: 7,
      chamado_status: 'em_andamento',
      enviado: true,
      sem_atendimento: false,
    },
    {
      id: 3,
      nome: 'Valdir Cardoso',
      idade: 81,
      endereco: 'Travessa dos Ipês, 28',
      lat: -31.7585,
      lon: -52.2985,
      protocolo: 'NP-0009',
      chamado_id: 10,
      chamado_status: 'aguardando_atendimento',
      enviado: true,
      sem_atendimento: false,
    },
    {
      id: 4,
      nome: 'Teresa Machado',
      idade: 83,
      endereco: 'Rua dos Juncos, 215',
      lat: -31.7676,
      lon: -52.2342,
      protocolo: 'NP-0005',
      chamado_id: 9,
      chamado_status: 'concluido_sucesso',
      enviado: true,
      sem_atendimento: false,
    },
  ],
  relatos: [],
}

describe('BuscaAtiva', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mostra progresso por estado, voluntários e o resultado que cada voluntário deu', async () => {
    const detalhe = (id: number, nome: string, extra: Partial<ChamadoDetalhe>): ChamadoDetalhe => ({
      ...base,
      id,
      origem: 'busca_ativa',
      titulo: `Busca ativa: ${nome}`,
      vulneraveis: [],
      ...extra,
    })
    const respostas: Record<string, unknown> = {
      // Osvaldo: o voluntário não resolveu e encaminhou à Defesa Civil
      '/chamados/8': detalhe(8, 'Osvaldo Ramos', {
        status: 'encaminhado',
        resultado: 'nao_resolvido',
        interessados: [{ id: 1, nome: 'Ana' }],
      }),
      '/chamados/7': detalhe(7, 'Iolanda Marques', {
        status: 'em_andamento',
        interessados: [
          { id: 1, nome: 'Ana' },
          { id: 2, nome: 'Matheus' },
        ],
      }),
      '/chamados/10': detalhe(10, 'Valdir Cardoso', { status: 'aguardando_atendimento', relatos: [] }),
      '/chamados/9': detalhe(9, 'Teresa Machado', {
        status: 'concluido_sucesso',
        resultado: 'resolvido',
        interessados: [{ id: 1, nome: 'Ana' }],
      }),
    }
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          new Response(JSON.stringify(respostas[url.replace('/api', '')] ?? {}), { status: 200 }),
        ),
      ),
    )

    render(
      <MemoryRouter>
        <BuscaAtiva c={base} enviando={false} refazer={() => {}} />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Encaminhadas à Defesa Civil: 1')).toBeInTheDocument()
    expect(screen.getByText('Sem voluntário: 1')).toBeInTheDocument()
    expect(screen.getByText('Em campo: 1')).toBeInTheDocument()
    expect(screen.getByText('Encerradas: 1')).toBeInTheDocument()
    expect(screen.getByText(/Voluntário: Ana, Matheus · Nenhum relato ainda/)).toBeInTheDocument()
    expect(screen.getByText('Voluntário: Encaminhado à Defesa Civil')).toBeInTheDocument()
    expect(screen.getByText('Voluntário: Resolvido')).toBeInTheDocument()
    expect(screen.queryByText(/sugest/i)).toBeNull()
  })
})
