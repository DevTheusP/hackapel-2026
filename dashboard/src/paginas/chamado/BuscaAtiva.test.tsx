import { fireEvent, render, screen, waitFor } from '@testing-library/react'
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

  it('mostra progresso por estado, voluntários, sugestão da IA, divergência e confirmação rápida', async () => {
    let osvaldoConcluido = false
    const pedidos: { metodo: string; rota: string; corpo?: unknown }[] = []

    const detalheOsvaldo = (): ChamadoDetalhe => ({
      ...base,
      id: 8,
      origem: 'busca_ativa',
      titulo: 'Busca ativa: Osvaldo Ramos',
      status: osvaldoConcluido ? 'concluido_sucesso' : 'em_andamento',
      interessados: [{ id: 1, nome: 'Ana' }],
      sugestao_ia: osvaldoConcluido
        ? null
        : {
            decisao: 'concluido_sucesso',
            motivo: 'A pessoa foi encontrada e não precisa de nada.',
            origem: 'ia',
            relato_id: 'r8',
            criado_em: '2026-12-13T06:38:00.000Z',
          },
      relatos: [
        {
          id: 'r8',
          voluntario_nome: 'Ana',
          texto: null,
          video_url: null,
          video_segundos: 12,
          transcricao: 'Ele está bem',
          origem_transcricao: 'whisper',
          resumo: {
            situacao: 'ok',
            pessoas_no_local: 1,
            necessidades: [],
            urgencia_mencionada: false,
            resumo: 'Morador bem.',
          },
          origem_resumo: 'ia',
          status: 'processado',
          criado_em: '2026-12-13T06:37:00.000Z',
          sincronizado_em: '2026-12-13T06:37:00.000Z',
        },
      ],
    })

    const detalheIolanda: ChamadoDetalhe = {
      ...base,
      id: 7,
      origem: 'busca_ativa',
      titulo: 'Busca ativa: Iolanda Marques',
      status: 'em_andamento',
      interessados: [
        { id: 1, nome: 'Ana' },
        { id: 2, nome: 'Matheus' },
      ],
      sugestao_ia: {
        decisao: 'concluido_sucesso',
        motivo: 'Moradora atendida.',
        origem: 'ia',
        relato_id: 'r7b',
        criado_em: '2026-12-13T06:49:00.000Z',
      },
      relatos: [
        {
          id: 'r7b',
          voluntario_nome: 'Matheus',
          texto: null,
          video_url: null,
          video_segundos: 10,
          transcricao: 'Tudo certo',
          origem_transcricao: 'whisper',
          resumo: { situacao: 'ok', pessoas_no_local: 1, necessidades: [], urgencia_mencionada: false, resumo: 'Bem.' },
          origem_resumo: 'ia',
          status: 'processado',
          criado_em: '2026-12-13T06:48:00.000Z',
          sincronizado_em: '2026-12-13T06:48:00.000Z',
        },
        {
          id: 'r7a',
          voluntario_nome: 'Ana',
          texto: null,
          video_url: null,
          video_segundos: 15,
          transcricao: 'Sem remédio',
          origem_transcricao: 'whisper',
          resumo: {
            situacao: 'precisa_ajuda',
            pessoas_no_local: 1,
            necessidades: ['remedio'],
            urgencia_mencionada: true,
            resumo: 'Precisa de remédio.',
          },
          origem_resumo: 'ia',
          status: 'processado',
          criado_em: '2026-12-13T06:20:00.000Z',
          sincronizado_em: '2026-12-13T06:20:00.000Z',
        },
      ],
    }

    const detalheValdir: ChamadoDetalhe = {
      ...base,
      id: 10,
      origem: 'busca_ativa',
      titulo: 'Busca ativa: Valdir Cardoso',
      status: 'aguardando_atendimento',
      interessados: [],
      sugestao_ia: null,
      relatos: [],
    }

    const detalheTeresa: ChamadoDetalhe = {
      ...base,
      id: 9,
      origem: 'busca_ativa',
      titulo: 'Busca ativa: Teresa Machado',
      status: 'concluido_sucesso',
      interessados: [{ id: 1, nome: 'Ana' }],
      sugestao_ia: null,
      relatos: [],
    }

    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        const rota = url.replace('/api', '')
        const metodo = init?.method ?? 'GET'
        const corpo = init?.body ? JSON.parse(init.body as string) : undefined
        pedidos.push({ metodo, rota, corpo })
        if (metodo === 'POST' && rota === '/chamados/8/concluir') {
          osvaldoConcluido = true
          return Promise.resolve(new Response(JSON.stringify(detalheOsvaldo()), { status: 200 }))
        }
        const respostas: Record<string, unknown> = {
          '/chamados/8': detalheOsvaldo(),
          '/chamados/7': detalheIolanda,
          '/chamados/10': detalheValdir,
          '/chamados/9': detalheTeresa,
        }
        return Promise.resolve(new Response(JSON.stringify(respostas[rota] ?? {}), { status: 200 }))
      }),
    )

    render(
      <MemoryRouter>
        <BuscaAtiva c={base} enviando={false} refazer={() => {}} />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Precisa de decisão: 2')).toBeInTheDocument()
    expect(screen.getByText('Sem voluntário: 1')).toBeInTheDocument()
    expect(screen.getByText('Em campo: 0')).toBeInTheDocument()
    expect(screen.getByText('Encerradas: 1')).toBeInTheDocument()

    expect(screen.getByText(/Voluntário: Ana, Matheus · 2 relatos recebidos/)).toBeInTheDocument()
    expect(screen.getByText(/Sem voluntário ainda · Nenhum relato ainda/)).toBeInTheDocument()

    // Iolanda tem divergência: abre o detalhe em vez de confirmar na linha
    expect(screen.getByText('Relatos divergem')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Revisar no detalhe' })).toHaveAttribute('href', '/admin/chamados/7')

    // Osvaldo pode ser confirmado em 1 clique na própria linha
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar sugestão' }))
    await waitFor(() =>
      expect(pedidos).toContainEqual({
        metodo: 'POST',
        rota: '/chamados/8/concluir',
        corpo: {
          status: 'concluido_sucesso',
          conclusao_observacao: 'A pessoa foi encontrada e não precisa de nada.',
        },
      }),
    )
    expect(await screen.findByText('Precisa de decisão: 1')).toBeInTheDocument()
    expect(screen.getByText('Encerradas: 2')).toBeInTheDocument()
  })
})
