import { act, renderHook } from '@testing-library/react'
import { useAcao } from './useDados.ts'

it('ignora um segundo envio antes de renderizar e libera a próxima ação após o sucesso', async () => {
  const { result } = renderHook(useAcao)
  const enviar = vi.fn(async () => {})
  await act(async () => {
    const primeira = result.current.executar(enviar)
    const repetida = result.current.executar(enviar)
    expect(await repetida).toBe(false)
    expect(await primeira).toBe(true)
  })
  expect(enviar).toHaveBeenCalledTimes(1)
  await act(async () => {
    expect(await result.current.executar(enviar)).toBe(true)
  })
  expect(enviar).toHaveBeenCalledTimes(2)
})
