import { useState, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/cliente.ts'
import type { Chamado, Configuracao, Zonas } from '../api/tipos.ts'
import {
  avisoDoRecebido,
  dataCurta,
  estaAberto,
  maiuscula,
  naoEncerrado,
  ORIGEM,
  plural,
  separarMotivos,
  situacaoGrave,
} from '../comum/textos.ts'
import { EtiquetasPessoa } from '../comum/EtiquetasPessoa.tsx'
import { Abas, Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

type Fila = 'encaminhados' | 'em_campo' | 'sem_voluntario' | 'encerrados' | 'todos'

const AJUDA_FILA: Record<Fila, string> = {
  encaminhados:
    'O voluntário foi, não conseguiu resolver e passou para a Defesa Civil. Só para consulta: abra para ver o vídeo e o resumo.',
  em_campo: 'Um voluntário disse que vai. Ainda não chegou relato.',
  sem_voluntario:
    'Ninguém disse que vai. Os de cima correm mais risco. Se a pessoa tem apoio, ligue antes de mandar voluntários.',
  encerrados: 'Resolvidos ou inconclusivos pelo voluntário, ou concluídos pela Defesa Civil.',
  todos: 'Tudo, do que precisa de você agora ao que já foi encerrado.',
}

const NIVEL = { vida: 0, alta: 1, normal: 2, baixa: 3 } as const
/** Vida primeiro, depois pontos (mesma regra da API). */
const porPrioridade = (a: Chamado, b: Chamado) =>
  NIVEL[a.prioridade?.nivel ?? 'normal'] - NIVEL[b.prioridade?.nivel ?? 'normal'] ||
  (b.prioridade?.pontos ?? 0) - (a.prioridade?.pontos ?? 0)

function Prioridade({ c }: { c: Chamado }) {
  const p = c.prioridade
  const aberto = naoEncerrado(c.status)
  const graves = p && aberto ? separarMotivos(p.motivos).situacao.filter(situacaoGrave) : []
  const selo = aberto && (p?.nivel === 'vida' || p?.nivel === 'alta')
  if (!selo && !graves.length && !c.pessoa) return null
  return (
    <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
      {(selo || graves.length > 0) && (
        <ul className="motivos" aria-label="Prioridade">
          {aberto && p?.nivel === 'vida' && <li className="nivel vida">Prioridade máxima</li>}
          {aberto && p?.nivel === 'alta' && <li className="nivel alta">Prioridade alta</li>}
          {graves.map((m) => (
            <li key={m} className="motivo grave">
              {m}
            </li>
          ))}
        </ul>
      )}
      <EtiquetasPessoa pessoa={c.pessoa} comIdade={false} />
    </div>
  )
}

const VAZIO_FILA: Record<Fila, string> = {
  encaminhados: 'Nenhum chamado encaminhado à Defesa Civil.',
  em_campo: 'Nenhum voluntário em campo agora.',
  sem_voluntario: 'Nenhum chamado aguardando voluntário.',
  encerrados: 'Nenhum chamado encerrado com estes filtros.',
  todos: 'Nenhum chamado com estes filtros.',
}

function filaDoChamado(c: Chamado): Exclude<Fila, 'todos'> {
  if (c.status === 'encaminhado') return 'encaminhados'
  if (!estaAberto(c.status)) return 'encerrados'
  if (c.status === 'em_andamento') return 'em_campo'
  return 'sem_voluntario'
}

function situacaoDoChamado(c: Chamado): { texto: string; classe: string } {
  const aberto = estaAberto(c.status)
  if (c.sem_atendimento && aberto) return { texto: 'Ninguém atendeu', classe: 'selo amarelo' }
  if (!c.enviado && c.origem === 'busca_ativa') return { texto: 'A aprovar', classe: 'selo amarelo' }
  if (c.status === 'encaminhado') return { texto: 'Encaminhado', classe: 'selo laranja' }
  if (c.status === 'em_andamento') return { texto: 'Em andamento', classe: 'selo azul' }
  if (aberto) return { texto: 'Aguardando', classe: 'selo laranja' }
  if (c.status === 'concluido_inconclusivo') return { texto: 'Inconclusivo', classe: 'selo' }
  return { texto: 'Concluído', classe: 'selo verde' }
}

function ehFila(v: string | null): v is Fila {
  return v === 'encaminhados' || v === 'em_campo' || v === 'sem_voluntario' || v === 'encerrados' || v === 'todos'
}

export function Progresso({ c }: { c: Chamado }) {
  if (!c.busca_ativa_total) return <span className="sec">Nenhuma</span>
  const parte = (n: number) => `${(100 * n) / c.busca_ativa_total}%`
  return (
    <div className="progresso">
      <div className="barra" aria-hidden="true">
        <i className="verde" style={{ width: parte(c.busca_ativa_concluidos) }} />
        <i className="azul" style={{ width: parte(c.busca_ativa_em_andamento) }} />
      </div>
      <span>
        {plural(c.busca_ativa_total, 'morador', 'moradores')}
        <span className="sec">
          {' '}
          · aguardando {c.busca_ativa_aguardando}, em andamento {c.busca_ativa_em_andamento},
          concluídas {c.busca_ativa_concluidos}
        </span>
      </span>
    </div>
  )
}

type Coluna = 'prioridade' | 'zona' | 'abertura' | 'atualizacao' | 'situacao'
const COLUNAS: Coluna[] = ['prioridade', 'zona', 'abertura', 'atualizacao', 'situacao']
/** Primeiro clique: datas mais recentes primeiro; textos de A a Z. */
const COMECA_DECRESCENTE: Record<Coluna, boolean> = {
  prioridade: false,
  zona: false,
  abertura: true,
  atualizacao: true,
  situacao: false,
}

function lerOrdem(valor: string | null): { coluna: Coluna; desc: boolean } | null {
  if (!valor) return null
  const desc = valor.startsWith('-')
  const coluna = valor.replace(/^-/, '') as Coluna
  return COLUNAS.includes(coluna) && !(coluna === 'prioridade' && desc) ? { coluna, desc } : null
}

function Cabecalho({
  coluna,
  rotulo,
  largura,
  ordem,
  aoOrdenar,
  estilo,
}: {
  coluna: Coluna
  rotulo: string
  largura: string
  ordem: { coluna: Coluna; desc: boolean } | null
  aoOrdenar: (valor: string) => void
  estilo?: CSSProperties
}) {
  const ativa = ordem ? ordem.coluna === coluna : coluna === 'prioridade'
  // Prioridade: o padrão (sem ordem na URL) já é do mais urgente ao menos urgente
  const desc = coluna === 'prioridade' ? !ordem : ordem?.coluna === coluna ? ordem.desc : false
  const proximo = () => {
    if (coluna === 'prioridade') return ativa && desc ? 'prioridade' : ''
    if (!ativa) return COMECA_DECRESCENTE[coluna] ? `-${coluna}` : coluna
    // Segundo clique inverte; terceiro volta à ordem por prioridade
    return desc === COMECA_DECRESCENTE[coluna] ? (desc ? coluna : `-${coluna}`) : ''
  }
  const seta = ativa ? (desc ? '↓' : '↑') : ''
  return (
    <th
      style={{ width: largura, ...estilo }}
      aria-sort={ativa ? (desc ? 'descending' : 'ascending') : 'none'}
    >
      <button
        type="button"
        className={`ordenar${ativa ? ' ativa' : ''}`}
        onClick={() => aoOrdenar(proximo())}
        title={coluna === 'prioridade' ? 'Ordenar por prioridade (clique de novo para inverter)' : `Ordenar por ${rotulo.toLowerCase()}`}
      >
        {rotulo}
        {coluna === 'prioridade' && <span className="ordenar-dica"> · prioridade</span>}
        <span className="ordenar-seta" aria-hidden="true">
          {seta || '↕'}
        </span>
      </button>
    </th>
  )
}

export default function Chamados() {
  const [filtro, setFiltro] = useSearchParams()
  const navegar = useNavigate()
  const { state } = useLocation() as { state: { aviso?: string } | null }
  const filaParam = filtro.get('fila')
  const categoria = filtro.get('categoria') ?? ''
  const zona = filtro.get('zona') ?? ''
  const ordem = lerOrdem(filtro.get('ordem'))
  const mudar = (campo: string, valor: string) =>
    setFiltro(
      (f) => {
        if (valor) f.set(campo, valor)
        else f.delete(campo)
        return f
      },
      { replace: true },
    )

  const rota = new URLSearchParams()
  if (categoria) rota.set('categoria', categoria)
  if (zona) rota.set('zona_id', zona)
  const sufixo = rota.toString()
  const { dados, erro } = useDados<Chamado[]>(sufixo ? `/chamados?${sufixo}` : '/chamados', 5000)
  const { dados: zonas } = useDados<Zonas>('/zonas')
  const { dados: config } = useDados<Configuracao>('/configuracoes')
  const [novo, setNovo] = useState(false)
  const acao = useAcao()

  const todos = dados ?? []
  const contagem: Record<Fila, number> = {
    encaminhados: 0,
    em_campo: 0,
    sem_voluntario: 0,
    encerrados: 0,
    todos: todos.length,
  }
  for (const c of todos) contagem[filaDoChamado(c)]++

  // Sem aba escolhida na URL, abre sempre em "Sem voluntário"
  const filaPadrao: Fila = 'sem_voluntario'
  const filaAtual: Fila = ehFila(filaParam) ? filaParam : filaPadrao

  const visiveis = todos
    .filter((c) => filaAtual === 'todos' || filaDoChamado(c) === filaAtual)
    .sort((a, b) => {
      if (filaAtual === 'encaminhados') {
        const ta = a.atendido_em ?? ''
        const tb = b.atendido_em ?? ''
        // Vida primeiro; empate: o que espera há mais tempo
        return porPrioridade(a, b) || ta.localeCompare(tb) || a.id - b.id
      }
      if (filaAtual === 'todos') {
        const peso = (c: Chamado) => {
          const f = filaDoChamado(c)
          return f === 'encaminhados' ? 0 : f === 'em_campo' ? 1 : f === 'sem_voluntario' ? 2 : 3
        }
        return peso(a) - peso(b) || porPrioridade(a, b) || b.id - a.id
      }
      if (filaAtual === 'encerrados') return b.id - a.id
      return porPrioridade(a, b) || b.id - a.id
    })
  if (ordem?.coluna === 'prioridade') {
    // Crescente: do menos urgente ao mais urgente
    visiveis.sort((a, b) => porPrioridade(b, a) || a.id - b.id)
  } else if (ordem) {
    const fator = ordem.desc ? -1 : 1
    const chave = (c: Chamado) =>
      ordem.coluna === 'zona'
        ? (c.zona_nome ?? c.endereco ?? '')
        : ordem.coluna === 'abertura'
          ? c.criado_em
          : ordem.coluna === 'atualizacao'
            ? (c.ultima_visita_em ?? '')
            : situacaoDoChamado(c).texto
    // Sem visita registrada fica sempre no fim, nos dois sentidos
    const vazio = (c: Chamado) => (ordem.coluna === 'atualizacao' && !c.ultima_visita_em ? 1 : 0)
    visiveis.sort(
      (a, b) => vazio(a) - vazio(b) || chave(a).localeCompare(chave(b), 'pt-BR') * fator,
    )
  }

  const temFiltroExtra = Boolean(categoria || zona)

  return (
    <>
      <Topo titulo="Chamados">
        <button className="bt adicionar" onClick={() => setNovo(true)}>
          Novo chamado
        </button>
      </Topo>
      {state?.aviso && (
        <div className="destaque" role="status" style={{ marginBottom: 12 }}>
          <span>{state.aviso}</span>
        </div>
      )}
      {dados && <Erro>{erro}</Erro>}
      <Abas<Fila>
        atual={filaAtual}
        aoMudar={(v) => mudar('fila', v)}
        opcoes={[
          ['sem_voluntario', `Sem voluntário (${contagem.sem_voluntario})`],
          ['em_campo', `Em campo (${contagem.em_campo})`],
          ['encerrados', `Encerrados (${contagem.encerrados})`],
          ['todos', `Todos (${contagem.todos})`],
          ['encaminhados', `Encaminhados à Defesa Civil (${contagem.encaminhados})`],
        ]}
      />
      <p className="sec" style={{ margin: '-4px 0 10px' }}>
        {AJUDA_FILA[filaAtual]}
      </p>
      <div className="filtros compactos" role="search" aria-label="Filtrar chamados" style={{ marginBottom: 14 }}>
        <Campo rotulo="Categoria">
          <select value={categoria} onChange={(e) => mudar('categoria', e.target.value)}>
            <option value="">Todas</option>
            {config?.categorias.map((c) => (
              <option key={c.nome} value={c.nome}>
                {maiuscula(c.nome)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Zona">
          <select value={zona} onChange={(e) => mudar('zona', e.target.value)}>
            <option value="">Todas</option>
            {zonas?.features.map(({ properties: z }) => (
              <option key={z.id} value={z.id}>
                {z.nome}
              </option>
            ))}
          </select>
        </Campo>
        {temFiltroExtra && (
          <button
            type="button"
            className="bt sec2"
            onClick={() => {
              setFiltro(
                (f) => {
                  f.delete('categoria')
                  f.delete('zona')
                  return f
                },
                { replace: true },
              )
            }}
          >
            Limpar filtros
          </button>
        )}
      </div>
      <section className="quadro">
        {!dados ? (
          <Espera erro={erro} />
        ) : !visiveis.length ? (
          <Vazio>{VAZIO_FILA[filaAtual]}</Vazio>
        ) : (
          <table>
            <thead>
              <tr>
                <Cabecalho coluna="prioridade" rotulo="Chamado" largura="44%" ordem={ordem} aoOrdenar={(v) => mudar('ordem', v)} />
                <Cabecalho coluna="zona" rotulo="Zona" largura="13%" ordem={ordem} aoOrdenar={(v) => mudar('ordem', v)} />
                <Cabecalho coluna="abertura" rotulo="Abertura" largura="13%" ordem={ordem} aoOrdenar={(v) => mudar('ordem', v)} />
                <Cabecalho
                  coluna="atualizacao"
                  rotulo="Atualização"
                  largura="14%"
                  ordem={ordem}
                  aoOrdenar={(v) => mudar('ordem', v)}
                />
                <Cabecalho
                  coluna="situacao"
                  rotulo="Situação"
                  largura="16%"
                  estilo={{ paddingLeft: 0 }}
                  ordem={ordem}
                  aoOrdenar={(v) => mudar('ordem', v)}
                />
              </tr>
            </thead>
            <tbody>
              {visiveis.map((c) => {
                const situacao = situacaoDoChamado(c)
                const enderecoCurto =
                  c.endereco && c.zona_nome && c.endereco.endsWith(` · ${c.zona_nome}`)
                    ? c.endereco.slice(0, -(c.zona_nome.length + 3))
                    : c.endereco
                const subtitulo =
                  c.origem === 'busca_ativa'
                    ? [maiuscula(c.categoria), enderecoCurto].filter(Boolean).join(' · ')
                    : `${c.fonte_nome ?? ORIGEM[c.origem]} · ${maiuscula(c.categoria)}`
                return (
                  <tr className="clicavel" key={c.id} onClick={() => void navegar(String(c.id))}>
                    <td style={{ paddingBlock: 14 }}>
                      <Link to={String(c.id)} onClick={(e) => e.stopPropagation()}>
                        {c.titulo}
                      </Link>
                      {c.pessoa?.idade != null && <span className="idade-nome">{c.pessoa.idade} anos</span>}
                      <div className="sec">{subtitulo}</div>
                      <Prioridade c={c} />
                      {c.busca_ativa_total > 0 && (
                        <div style={{ marginTop: 6 }}>
                          <Progresso c={c} />
                          {c.busca_ativa_aguardando_aprovacao > 0 && (
                            <div className="sec">
                              {plural(c.busca_ativa_aguardando_aprovacao, 'busca', 'buscas')} esperando aprovação
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td>{c.zona_nome ?? c.endereco ?? 'Sem zona'}</td>
                    <td>{dataCurta(c.criado_em)}</td>
                    <td title="Hora em que o voluntário salvou a visita no celular">
                      {c.ultima_visita_em ? dataCurta(c.ultima_visita_em) : <span className="sec">—</span>}
                    </td>
                    <td>
                      <span className={situacao.classe}>{situacao.texto}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
      {novo && (
        <Modal titulo="Novo chamado" aoFechar={() => setNovo(false)}>
          <form
            className="novo-rapido"
            onSubmit={(e) => {
              e.preventDefault()
              const campos = new FormData(e.currentTarget)
              void acao.executar(async () => {
                const criado = await api<Chamado>('/chamados', 'POST', {
                  titulo: campos.get('titulo'),
                  descricao: campos.get('descricao'),
                  categoria: 'outro',
                  local: { zona_id: Number(campos.get('zona')) },
                })
                setNovo(false)
                void navegar('/admin/chamados', {
                  state: {
                    aviso: avisoDoRecebido(criado.busca_ativa_total, criado.busca_ativa_aguardando_aprovacao),
                  },
                })
              })
            }}
          >
            <Campo rotulo="Título">
              <input name="titulo" required maxLength={160} />
            </Campo>
            <Campo rotulo="Descrição">
              <textarea name="descricao" rows={3} maxLength={4000} />
            </Campo>
            <Campo rotulo="Zona de destino">
              <select name="zona" required defaultValue="">
                <option value="">Escolha a zona</option>
                {zonas?.features.map(({ properties: z }) => (
                  <option key={z.id} value={z.id}>
                    {z.nome}
                  </option>
                ))}
              </select>
            </Campo>
            <Link className="sec" to="novo">
              Categoria geral · Abrir formulário completo com mapa e categoria
            </Link>
            <Erro>{acao.erro}</Erro>
            <div className="lin">
              <button className="bt" disabled={acao.enviando}>
                Criar chamado
              </button>
              <button className="bt sec2" type="button" onClick={() => setNovo(false)}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
