import { useState } from 'react'
import type { Vulneravel } from '../api/tipos.ts'
import { useDados } from './useDados.ts'

/** Procura uma pessoa cadastrada por nome ou protocolo. */
export default function BuscaPessoa({
  aoEscolher,
}: {
  aoEscolher: (v: { id: number; nome: string; protocolo: string }) => void
}) {
  const [busca, setBusca] = useState('')
  const { dados } = useDados<Vulneravel[]>(
    busca.trim().length > 1 ? `/vulneraveis?busca=${encodeURIComponent(busca.trim())}` : null,
  )
  return (
    <div className="sugestoes">
      <input
        type="search"
        aria-label="Buscar pessoa vulnerável"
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
