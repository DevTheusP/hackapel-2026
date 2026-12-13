import { useState } from 'react'
import type { Vulneravel } from '../api/tipos.ts'
import { useDados } from './useDados.ts'

/** Procura um morador fora do digital por nome ou protocolo. */
export default function BuscaPessoa({
  aoEscolher,
  desabilitada,
}: {
  aoEscolher: (v: { id: number; nome: string; protocolo: string }) => void
  desabilitada?: boolean
}) {
  const [busca, setBusca] = useState('')
  const { dados } = useDados<Vulneravel[]>(
    busca.trim().length > 1 ? `/vulneraveis?busca=${encodeURIComponent(busca.trim())}` : null,
  )
  return (
    <div className="sugestoes">
      <input
        type="search"
        disabled={desabilitada}
        aria-label="Buscar morador fora do digital"
        placeholder="Busque por nome ou protocolo"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      {dados && (
        <ul>
          {dados.slice(0, 6).map((v) => (
            <li key={v.id}>
              <button
                type="button"
                disabled={desabilitada}
                onClick={() => {
                  aoEscolher(v)
                  setBusca('')
                }}
              >
                {v.nome}
                {v.idade !== null && `, ${v.idade} anos`}
                <span className="sec">
                  {' '}
                  {v.protocolo} · {v.endereco}
                </span>
              </button>
            </li>
          ))}
          {!dados.length && <li className="sec">Ninguém encontrado</li>}
        </ul>
      )}
    </div>
  )
}
