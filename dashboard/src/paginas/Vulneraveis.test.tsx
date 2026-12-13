import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Rotas } from '../App.tsx'
import { sessao } from '../api/cliente.ts'
import type { Chamado, Vulneravel } from '../api/tipos.ts'
import { Apoio, Telefone } from './VulneravelDetalhe.tsx'

vi.mock('../comum/Mapa.tsx', () => ({ default: () => <div>mapa</div> }))

const pessoa = (id: number, nome: string, endereco: string, zona_nome: string | null): Vulneravel => ({
  id,
  nome,
  idade: 80,
  endereco,
  lat: -31.77,
  lon: -52.34,
  zona_id: zona_nome ? 1 : null,
  zona_nome,
  mora_sozinho: true,
  acamado: null,
  mobilidade_reduzida: null,
  deficiencia: null,
  observacao: null,
  apoio_nome: null,
  apoio_contato: null,
  protocolo: `NP-000${id}`,
  criado_em: '2026-12-13T02:00:00.000Z',
  status: 'ativo',
  visitado_inativo_em: null,
  visitado_inativo_por: null,
})

const busca = (id: number, vulneravel_id: number, extra: Partial<Chamado>) =>
  ({
    id,
    origem: 'busca_ativa',
    vulneravel_id,
    status: 'em_andamento',
    enviado: true,
    sem_atendimento: false,
    sugestao_ia: null,
    criado_em: '2026-12-13T02:48:00.000Z',
    ...extra,
  }) as Chamado

function simularApi(corpos: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const rota = url.replace('/api', '').split('?')[0]
      return Promise.resolve(new Response(JSON.stringify(corpos[rota] ?? []), { status: 200 }))
    }),
  )
}

describe('Pessoas vulneráveis (U8)', () => {
  beforeEach(() => {
    sessionStorage.clear()
    sessao.entrar('t1')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('mostra a visita atual de cada pessoa e não repete a zona que já está no endereço', async () => {
    simularApi({
      '/zonas': { features: [] },
      '/vulneraveis': [
        pessoa(1, 'Maria', 'Rua dos Juncos, 128 · Laranjal', 'Laranjal'),
        pessoa(2, 'Pedro', 'Rua das Garças, 54', 'Laranjal'),
        pessoa(3, 'Neli', 'Rua das Hortênsias, 112 · Areal', 'Areal'),
      ],
      '/chamados': [
        // a busca mais nova (id maior) é a que vale
        busca(5, 1, { status: 'concluido_sucesso' }),
        busca(9, 1, {
          sugestao_ia: {
            decisao: 'concluido_sucesso',
            motivo: 'Está bem',
            origem: 'ia',
            relato_id: 'r1',
            criado_em: '2026-12-13T03:00:00.000Z',
          },
        }),
        busca(6, 3, { status: 'aguardando_atendimento' }),
      ],
    })
    render(
      <MemoryRouter initialEntries={['/admin/pessoas']}>
        <Rotas />
      </MemoryRouter>,
    )

    const maria = (await screen.findByText('Maria, 80 anos')).closest('tr')!
    expect(await within(maria).findByText('Precisa de decisão')).toBeInTheDocument()
    expect(within(maria).getByRole('link', { name: 'Abrir chamado' })).toHaveAttribute(
      'href',
      '/admin/chamados/9',
    )
    expect(within(maria).queryByText('Laranjal')).toBeNull()

    const pedro = screen.getByText('Pedro, 80 anos').closest('tr')!
    expect(within(pedro).getByText('Nenhuma busca ativa')).toBeInTheDocument()
    expect(within(pedro).getByText('Laranjal')).toBeInTheDocument()

    const neli = screen.getByText('Neli, 80 anos').closest('tr')!
    expect(within(neli).getByText('Sem voluntário')).toBeInTheDocument()
  })

  it('contato vira link de ligar; o do seed, com X, fica como texto', () => {
    render(<Telefone numero="(53) 99999-0001" />)
    expect(screen.getByRole('link', { name: '(53) 99999-0001' })).toHaveAttribute(
      'href',
      'tel:+5553999990001',
    )
    render(<Telefone numero="(53) 9XXXX-0002" />)
    expect(screen.getByText('(53) 9XXXX-0002').tagName).not.toBe('A')
  })

  it('apoio vazio aparece como "Sem apoio"; com contato, vira link', () => {
    render(<Apoio nome={null} contato={null} />)
    expect(screen.getByText('Sem apoio')).toBeInTheDocument()
    render(<Apoio nome="Rosa (vizinha)" contato="(53) 90000-0104" />)
    expect(screen.getByText(/Rosa \(vizinha\)/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '(53) 90000-0104' })).toBeInTheDocument()
  })

  it('telefone digitado sem máscara aparece formatado', () => {
    render(<Telefone numero="53900000003" />)
    expect(screen.getByRole('link', { name: '(53) 90000-0003' })).toHaveAttribute(
      'href',
      'tel:+5553900000003',
    )
    render(<Telefone numero="+55 53 3222-2222" />)
    expect(screen.getByRole('link', { name: '(53) 3222-2222' })).toHaveAttribute(
      'href',
      'tel:+555332222222',
    )
  })
})
