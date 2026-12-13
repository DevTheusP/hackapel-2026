import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { Alertas as Dados, Aviso } from '../api/tipos.ts'
import Alertas from './Alertas.tsx'

const aviso: Aviso = {
  codigo: 'teste',
  descricao: 'Aviso de teste',
  severidade: 'Perigo',
  aviso_cor: null,
  inicio: '2026-12-13T12:00:00Z',
  fim: '2026-12-13T14:00:00Z',
  riscos: ['Risco de teste'],
  instrucoes: [],
  acao_sugerida: 'checagem_pos_evento',
}

function abrir(fonte: Dados['fonte'], avisos: Aviso[]) {
  const dados: Dados = { fonte, avisos, atualizado_em: '2026-12-13T12:30:00Z', nivel_canal: null }
  const fetch = vi.fn(async (url: string) =>
    Response.json(url === '/api/alertas' ? dados : { features: [] }),
  )
  vi.stubGlobal('fetch', fetch)
  render(
    <MemoryRouter>
      <Alertas />
    </MemoryRouter>,
  )
  return fetch
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('mostra o aviso e aguarda a Defesa Civil escolher uma zona', async () => {
  const chamadas = abrir('inmet', [aviso])
  fireEvent.click(await screen.findByRole('button', { name: 'Aviso de teste' }))
  expect(await screen.findByRole('heading', { name: /Aviso de teste: perigo/ })).toBeVisible()
  expect(screen.getByText('Risco de teste')).toBeVisible()
  expect(screen.getByLabelText('Zona atingida')).toBeRequired()
  expect(chamadas.mock.calls.map(([url]) => url)).not.toContain('/api/alertas/chamado')
})

it('distingue uma consulta sem avisos de uma falha do INMET', async () => {
  abrir('inmet', [])
  expect(await screen.findByText(/Nenhum aviso em vigor/)).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('não oferece abertura de chamado quando a fonte está indisponível', async () => {
  abrir('indisponivel', [])
  expect(await screen.findByRole('alert')).toHaveTextContent('INMET indisponível')
  expect(screen.queryByText(/Nenhum aviso/)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Abrir chamado/ })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Consultar alertas' }))
  const modal = within(screen.getByRole('dialog'))
  expect(modal.getByRole('alert')).toHaveTextContent('INMET indisponível')
  expect(modal.queryByRole('combobox')).not.toBeInTheDocument()
})
