import { render, screen } from '@testing-library/react'
import App from './App.tsx'

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mostra o estado da API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            ok: true,
            ia: 'fallback',
            transcricao: 'indisponivel',
            stub: false,
            banco: 'sqlite',
          }),
      }),
    )

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Painel NUPDEC' })).toBeInTheDocument()
    expect(await screen.findByText(/banco sqlite · IA fallback/)).toBeInTheDocument()
  })

  it('avisa quando a API está fora do ar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Failed to fetch')))

    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('API fora do ar')
  })
})
