import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Chamado, Vulneravel, Zonas } from '../api/tipos.ts'
import { condicoes, data, estaAberto, naoEncerrado } from '../comum/textos.ts'
import { Campo, Espera, Topo, Vazio } from '../comum/ui.tsx'
import { useDados } from '../comum/useDados.ts'

/** Estado da busca ativa mais recente da pessoa, na língua de quem coordena. */
function estadoDaVisita(c: Chamado): { texto: string; classe: string } {
  const aberto = estaAberto(c.status)
  if (c.status === 'encaminhado') return { texto: 'Encaminhada à Defesa Civil', classe: 'selo laranja' }
  if (aberto && c.sem_atendimento) return { texto: 'Ninguém atendeu', classe: 'selo amarelo' }
  if (aberto && !c.enviado) return { texto: 'A aprovar', classe: 'selo amarelo' }
  if (c.status === 'em_andamento') return { texto: 'Voluntário em campo', classe: 'selo azul' }
  if (aberto) return { texto: 'Sem voluntário', classe: 'selo laranja' }
  if (c.status === 'concluido_inconclusivo') return { texto: 'Inconclusiva', classe: 'selo' }
  return { texto: 'Atendida', classe: 'selo verde' }
}

/** Última busca ativa de cada pessoa (a mais nova pelo id). */
function ultimaVisita(chamados: Chamado[] | undefined) {
  const porPessoa = new Map<number, Chamado>()
  for (const c of chamados ?? []) {
    if (c.origem !== 'busca_ativa' || c.vulneravel_id === null) continue
    const atual = porPessoa.get(c.vulneravel_id)
    if (!atual || c.id > atual.id) porPessoa.set(c.vulneravel_id, c)
  }
  return porPessoa
}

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
  const { dados: chamados } = useDados<Chamado[]>('/chamados', 15000)
  const visitas = ultimaVisita(chamados)

  return (
    <>
      <Topo titulo="Moradores fora do digital" />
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
            <option value="pendente">Aguardando aprovação</option>
            <option value="visitado_inativo">Inativados</option>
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
              <th>Visita atual</th>
              <th>Protocolo</th>
            </tr>
          </thead>
          <tbody>
            {/* Cadastros aguardando aprovação no topo */}
            {[...dados].sort((a, b) => Number(b.status === 'pendente') - Number(a.status === 'pendente')).map((v) => (
              <tr key={v.id} className="clicavel" onClick={() => void navegar(String(v.id))}>
                <td>
                  <Link to={String(v.id)} onClick={(e) => e.stopPropagation()}>
                    {v.nome}
                    {v.idade !== null && `, ${v.idade} anos`}
                  </Link>
                  {v.status === 'visitado_inativo' && (
                    <div>
                      <span className="selo amarelo">Inativada</span>
                    </div>
                  )}
                  {v.status === 'pendente' && (
                    <div>
                      <span className="selo laranja">Aguardando aprovação</span>
                    </div>
                  )}
                </td>
                <td>{condicoes(v).join(', ') || 'Não informadas'}</td>
                <td>
                  {v.endereco}
                  {!v.zona_nome ? (
                    <div className="sec">Fora das zonas</div>
                  ) : (
                    !v.endereco.includes(v.zona_nome) && <div className="sec">{v.zona_nome}</div>
                  )}
                </td>
                <td>
                  <Visita c={visitas.get(v.id)} carregando={!chamados} />
                </td>
                <td className="sem-quebra">{v.protocolo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

function Visita({ c, carregando }: { c?: Chamado; carregando: boolean }) {
  if (!c) return <span className="sec">{carregando ? '…' : 'Nenhuma busca ativa'}</span>
  const { texto, classe } = estadoDaVisita(c)
  return (
    <>
      <span className={classe}>{texto}</span>
      <div className="sec">
        <Link to={`/admin/chamados/${c.id}`} onClick={(e) => e.stopPropagation()}>
          {naoEncerrado(c.status) ? 'Abrir chamado' : 'Ver chamado'}
        </Link>{' '}
        · {data(c.criado_em)}
      </div>
    </>
  )
}
