import { render } from '@testing-library/react'
import L from 'leaflet'
import Mapa, { type Ponto } from './Mapa.tsx'

const ponto = (cor: string): Ponto => ({
  chave: 'v1',
  lat: -31.7665,
  lon: -52.233,
  cor,
  linhas: ['Maria'],
  link: { texto: 'Abrir', aoClicar: () => {} },
})

describe('Mapa', () => {
  it('a atualização automática com o mesmo conteúdo não redesenha (o popup aberto não fecha)', () => {
    const limpar = vi.spyOn(L.LayerGroup.prototype, 'clearLayers')
    const { rerender } = render(<Mapa pontos={[ponto('#123')]} enquadrar="a" />)
    const desenhos = limpar.mock.calls.length
    // Objeto novo, mesmo conteúdo: é o que o polling de 5 s devolve
    rerender(<Mapa pontos={[ponto('#123')]} enquadrar="a" />)
    expect(limpar.mock.calls.length).toBe(desenhos)
    // Conteúdo mudou (status da pessoa): redesenha
    rerender(<Mapa pontos={[ponto('#456')]} enquadrar="a" />)
    expect(limpar.mock.calls.length).toBe(desenhos + 1)
    limpar.mockRestore()
  })
})
