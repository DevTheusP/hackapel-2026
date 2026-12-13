import { useEffect, useState } from 'react'
import { buscarSaude, type Saude } from './api/cliente.ts'

export default function App() {
  const [saude, setSaude] = useState<Saude | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    buscarSaude()
      .then(setSaude)
      .catch((e: unknown) => setErro(e instanceof Error ? e.message : String(e)))
  }, [])

  return (
    <main>
      <h1>Painel NUPDEC</h1>
      {erro && <p role="alert">API fora do ar: {erro}</p>}
      {!erro && !saude && <p>Conectando à API...</p>}
      {saude && (
        <p>
          API ok · banco {saude.banco ?? '?'} · IA {saude.ia}
        </p>
      )}
    </main>
  )
}
