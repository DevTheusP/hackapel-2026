import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api/cliente.ts'
import type { Chamado, Vulneravel, Zonas } from '../api/tipos.ts'
import { EtiquetasPessoa } from '../comum/EtiquetasPessoa.tsx'
import Mapa, { type Ponto } from '../comum/Mapa.tsx'
import { condicoes, data, estaAberto, formatarCpf } from '../comum/textos.ts'
import { Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'
import { Apoio } from './VulneravelDetalhe.tsx'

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
  // Padrão: ativos e os que aguardam aprovação (estes no topo); inativados só no filtro
  const [status, setStatus] = useState('abertos')
  const [revisando, setRevisando] = useState<Vulneravel | null>(null)
  const navegar = useNavigate()
  const filtro = new URLSearchParams()
  if (busca.trim()) filtro.set('busca', busca.trim())
  if (zona) filtro.set('zona_id', zona)
  if (status && status !== 'abertos') filtro.set('status', status)
  const { dados: todos, erro, recarregar } = useDados<Vulneravel[]>(`/vulneraveis?${filtro}`, 15000)
  const dados = status === 'abertos' ? todos?.filter((v) => v.status !== 'visitado_inativo') : todos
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
            <option value="abertos">Ativos e aguardando aprovação</option>
            <option value="ativo">Só ativos</option>
            <option value="pendente">Só aguardando aprovação</option>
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
            {[...dados]
              // Aguardando aprovação primeiro; depois por nome
              .sort(
                (a, b) =>
                  Number(b.status === 'pendente') - Number(a.status === 'pendente') ||
                  a.nome.localeCompare(b.nome, 'pt-BR'),
              )
              .map((v) => (
              <tr key={v.id} className="clicavel" onClick={() => void navegar(String(v.id))}>
                <td>
                  <Link to={String(v.id)} onClick={(e) => e.stopPropagation()}>
                    {v.nome}
                    {v.idade !== null && `, ${v.idade} anos`}
                  </Link>
                  {v.status === 'visitado_inativo' && (
                    <div>
                      <span className="nivel neutro">Inativada</span>
                    </div>
                  )}
                  {v.status === 'pendente' && (
                    <div className="lin" style={{ gap: 8, marginTop: 6 }}>
                      <span className="nivel alta">Aguardando aprovação</span>
                      <button
                        type="button"
                        className="bt pequeno"
                        onClick={(e) => {
                          e.stopPropagation()
                          setRevisando(v)
                        }}
                      >
                        Aprovar cadastro
                      </button>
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
      {revisando && (
        <RevisarCadastro
          v={revisando}
          fechar={() => setRevisando(null)}
          depois={async () => {
            setRevisando(null)
            await recarregar()
          }}
        />
      )}
    </>
  )
}

/** Confere o cadastro inteiro antes de aprovar: só depois a pessoa entra no mapa e nas buscas. */
function RevisarCadastro({ v, fechar, depois }: { v: Vulneravel; fechar: () => void; depois: () => Promise<void> }) {
  const acao = useAcao()
  const [recusar, setRecusar] = useState(false)
  const pontos = useMemo<Ponto[]>(
    () => [{ chave: 'casa', lat: v.lat, lon: v.lon, cor: '#b93c0a', linhas: [v.nome, v.endereco] }],
    [v],
  )
  const decidir = (rota: 'aprovar' | 'recusar') =>
    acao.executar(async () => {
      await api(`/vulneraveis/${v.id}/${rota}`, 'POST')
      await depois()
    })
  return (
    <Modal titulo={`Cadastro de ${v.nome}`} aoFechar={fechar}>
      <div className="revisar">
        <dl className="fatos">
          <dt>Nome</dt>
          <dd>{v.nome}</dd>
          <dt>Idade</dt>
          <dd>{v.idade ?? 'Não informada'}</dd>
          <dt>CPF</dt>
          <dd className="sem-quebra">{formatarCpf(v.cpf)}</dd>
          <dt>Endereço</dt>
          <dd>
            {v.endereco}
            <div className="sec">{v.zona_nome ?? 'Fora das zonas de Pelotas'}</div>
          </dd>
          <dt>Condições</dt>
          <dd>
            <EtiquetasPessoa pessoa={v} comIdade={false} />
          </dd>
          <dt>Cuidados</dt>
          <dd className="quebra">{v.observacao || <span className="sec">Nenhum informado</span>}</dd>
          <dt>Apoio</dt>
          <dd>
            <Apoio nome={v.apoio_nome} contato={v.apoio_contato} />
          </dd>
          <dt>Cadastrado em</dt>
          <dd>
            {data(v.criado_em)} <span className="sec">· {v.protocolo}</span>
          </dd>
        </dl>
        <div>
          <p className="rotulo-pequeno" style={{ marginBottom: 6 }}>
            Local marcado no cadastro
          </p>
          <Mapa pontos={pontos} poligonos={[]} enquadrar={`casa-${v.id}`} />
        </div>
      </div>
      <Erro>{acao.erro}</Erro>
      {recusar ? (
        <div className="destaque" style={{ display: 'grid', gap: 10 }}>
          <span>
            <strong>Recusar apaga o cadastro na hora.</strong> Use se os dados estiverem errados ou se a pessoa não
            for de Pelotas.
          </span>
          <div className="lin">
            <button className="bt perigo" disabled={acao.enviando} onClick={() => void decidir('recusar')}>
              {acao.enviando ? 'Recusando…' : 'Recusar e apagar'}
            </button>
            <button className="bt sec2" type="button" onClick={() => setRecusar(false)}>
              Voltar
            </button>
          </div>
        </div>
      ) : (
        <div className="lin">
          <button className="bt" disabled={acao.enviando} onClick={() => void decidir('aprovar')}>
            {acao.enviando ? 'Aprovando…' : 'Aprovar cadastro'}
          </button>
          <button className="bt sec2" type="button" onClick={() => setRecusar(true)}>
            Recusar
          </button>
          <span className="sec">Ao aprovar, a pessoa entra no mapa e nas buscas ativas.</span>
        </div>
      )}
    </Modal>
  )
}

function Visita({ c, carregando }: { c?: Chamado; carregando: boolean }) {
  if (!c) return <span className="sec">{carregando ? '…' : 'Nenhuma busca ativa'}</span>
  const { texto, classe } = estadoDaVisita(c)
  return (
    <>
      <span className={classe}>{texto}</span>
      <div className="sec sem-quebra" style={{ marginTop: 4 }}>
        Aberto em {data(c.criado_em)}
      </div>
      <Link
        className="bt pequeno sec2 ver-chamado"
        to={`/admin/chamados/${c.id}`}
        onClick={(e) => e.stopPropagation()}
      >
        Ver chamado <span aria-hidden="true">→</span>
      </Link>
    </>
  )
}
