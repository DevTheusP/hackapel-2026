import { useState } from 'react'
import { Link } from 'react-router'
import type { ChamadoDetalhe as Detalhe } from '../../api/tipos.ts'
import { estaAberto } from '../../comum/textos.ts'
import { SeloStatus } from '../../comum/ui.tsx'
import { Progresso } from '../Chamados.tsx'

export function BuscaAtiva({
  c,
  enviando,
  refazer,
}: {
  c: Detalhe
  enviando: boolean
  refazer: (raio?: number) => void
}) {
  const [raio, setRaio] = useState(String(c.raio_m ?? ''))
  const onde =
    c.local_tipo === 'ponto'
      ? `num raio de ${c.raio_m} m`
      : c.local_tipo === 'rua'
        ? `a até ${c.raio_m} m da rua`
        : c.local_tipo === 'bairro'
          ? 'no bairro'
          : 'na zona'
  return (
    <section className="bloco">
      <h2>Busca ativa</h2>
      <p className="num">
        {c.busca_ativa_total}{' '}
        <small>
          {c.busca_ativa_total === 1 ? 'pessoa vulnerável' : 'pessoas vulneráveis'} {onde}
        </small>
      </p>
      {c.busca_ativa_total > 0 && <Progresso c={c} />}
      <ul className="lista">
        {c.vulneraveis.map((v) => (
          <li key={v.id}>
            <Link to={`/admin/chamados/${v.chamado_id}`}>
              {v.nome}
              {v.idade !== null && `, ${v.idade} anos`}
            </Link>
            <span className="lin">
              {v.sem_atendimento && estaAberto(v.chamado_status) && (
                <span className="selo amarelo">Ninguém atendeu</span>
              )}
              {!v.enviado && <span className="selo amarelo">Esperando aprovação</span>}
              <SeloStatus status={v.chamado_status} />
            </span>
          </li>
        ))}
      </ul>
      {c.raio_m !== null && estaAberto(c.status) && (
        <form
          className="lin"
          onSubmit={(e) => {
            e.preventDefault()
            refazer(Number(raio))
          }}
        >
          <label>
            Raio (m){' '}
            <input
              className="curto"
              type="number"
              required
              min={10}
              max={5000}
              value={raio}
              onChange={(e) => setRaio(e.target.value)}
            />
          </label>
          <button className="bt sec2" disabled={enviando}>
            Buscar de novo
          </button>
        </form>
      )}
      {c.raio_m === null && estaAberto(c.status) && (
        // Bairro e zona usam o polígono: só procura quem foi cadastrado depois
        <button className="bt sec2" disabled={enviando} onClick={() => refazer()}>
          Buscar de novo {onde}
        </button>
      )}
    </section>
  )
}
