import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Vulneravel, Zonas } from '../api/tipos.ts'
import { condicoes } from '../comum/textos.ts'
import { Campo, Espera, Topo, Vazio } from '../comum/ui.tsx'
import { useDados } from '../comum/useDados.ts'

export default function Vulneraveis() {
  const [busca, setBusca] = useState('')
  const [zona, setZona] = useState('')
  const [status, setStatus] = useState('ativo')
  const navegar = useNavigate()
  const filtro = new URLSearchParams()
  if (busca.trim()) filtro.set('busca', busca.trim())
  if (zona) filtro.set('zona_id', zona)
  if (status) filtro.set('status', status)
  const { dados, erro } = useDados<Vulneravel[]>(`/vulneraveis?${filtro}`, 15000)
  const { dados: zonas } = useDados<Zonas>('/zonas')

  return (
    <>
      <Topo titulo="Pessoas vulneráveis" />
      <div className="filtros">
        <Campo rotulo="Nome ou protocolo">
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </Campo>
        <Campo rotulo="Zona">
          <select value={zona} onChange={(e) => setZona(e.target.value)}>
            <option value="">Todas</option>
            {zonas?.features.map(({ properties: z }) => (
              <option key={z.id} value={z.id}>
                {z.nome}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Situação do cadastro">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ativo">Ativos</option>
            <option value="visitado_inativo">Visitados sem atendimento</option>
            <option value="">Todos</option>
          </select>
        </Campo>
      </div>
      {!dados ? (
        <Espera erro={erro} />
      ) : !dados.length ? (
        <Vazio>Ninguém encontrado com estes filtros.</Vazio>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Condições</th>
              <th>Endereço</th>
              <th>Protocolo</th>
            </tr>
          </thead>
          <tbody>
            {dados.map((v) => (
              <tr key={v.id} className="clicavel" onClick={() => void navegar(String(v.id))}>
                <td>
                  <Link to={String(v.id)} onClick={(e) => e.stopPropagation()}>
                    {v.nome}
                    {v.idade !== null && `, ${v.idade} anos`}
                  </Link>
                  {v.status === 'visitado_inativo' && (
                    <div>
                      <span className="selo amarelo">Visitado sem atendimento</span>
                    </div>
                  )}
                </td>
                <td>{condicoes(v).join(', ') || 'Não informadas'}</td>
                <td>
                  {v.endereco}
                  <div className="sec">{v.zona_nome ?? 'Fora das zonas'}</div>
                </td>
                <td>{v.protocolo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
