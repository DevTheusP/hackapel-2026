import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/cliente.ts'
import type { Chamado, Concordancia, Configuracao, DecisaoSugerida, Zonas } from '../api/tipos.ts'
import { dataCurta, estaAberto, maiuscula, ORIGEM, plural } from '../comum/textos.ts'
import { Abas, Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

type Fila = 'decisao' | 'em_campo' | 'sem_voluntario' | 'encerrados' | 'todos'

const DECISAO: Record<DecisaoSugerida, string> = {
  concluido_sucesso: 'Concluir com sucesso',
  concluido_inconclusivo: 'Inconclusivo: nova visita',
  manter_em_andamento: 'Manter em andamento',
}

const COR_DECISAO: Record<DecisaoSugerida, string> = {
  concluido_sucesso: 'verde',
  concluido_inconclusivo: 'amarelo',
  manter_em_andamento: 'azul',
}

const AJUDA_FILA: Record<Fila, string> = {
  decisao: 'A IA leu o relato do voluntário e sugeriu uma decisão. Abra, confira o vídeo e confirme ou troque.',
  em_campo: 'Um voluntário disse que vai. Ainda não chegou relato.',
  sem_voluntario: 'Ninguém disse que vai. Os de cima correm mais risco: avise os voluntários da zona.',
  encerrados: 'Chamados já decididos pela Defesa Civil.',
  todos: 'Tudo, do que precisa de você agora ao que já foi encerrado.',
}

const NIVEL = { vida: 0, alta: 1, normal: 2, baixa: 3 } as const
/** Vida primeiro, depois pontos (mesma regra da API). */
const porPrioridade = (a: Chamado, b: Chamado) =>
  NIVEL[a.prioridade?.nivel ?? 'normal'] - NIVEL[b.prioridade?.nivel ?? 'normal'] ||
  (b.prioridade?.pontos ?? 0) - (a.prioridade?.pontos ?? 0)

function Prioridade({ c }: { c: Chamado }) {
  const p = c.prioridade
  if (!p || !estaAberto(c.status) || !p.motivos.length) return null
  return (
    <div className="lin" style={{ marginTop: 6, gap: 6, flexWrap: 'wrap' }}>
      {p.nivel === 'vida' && <span className="selo laranja">Prioridade máxima</span>}
      {p.nivel === 'alta' && <span className="selo amarelo">Prioridade alta</span>}
      <span className="sec" style={{ fontSize: 14 }}>
        {p.motivos.slice(0, 3).join(' · ')}
      </span>
    </div>
  )
}

const VAZIO_FILA: Record<Fila, string> = {
  decisao: 'Nenhum chamado aguardando decisão da Defesa Civil.',
  em_campo: 'Nenhum chamado em campo sem decisão pendente.',
  sem_voluntario: 'Nenhum chamado aguardando voluntário.',
  encerrados: 'Nenhum chamado encerrado com estes filtros.',
  todos: 'Nenhum chamado com estes filtros.',
}

function filaDoChamado(c: Chamado): Exclude<Fila, 'todos'> {
  if (!estaAberto(c.status)) return 'encerrados'
  if (c.sugestao_ia) return 'decisao'
  if (c.status === 'em_andamento') return 'em_campo'
  return 'sem_voluntario'
}

function situacaoDoChamado(c: Chamado): { texto: string; classe: string } {
  const aberto = estaAberto(c.status)
  if (c.sem_atendimento && aberto) return { texto: 'Ninguém atendeu', classe: 'selo amarelo' }
  if (!c.enviado && c.origem === 'busca_ativa') return { texto: 'A aprovar', classe: 'selo amarelo' }
  if (c.status === 'em_andamento') return { texto: 'Em andamento', classe: 'selo azul' }
  if (aberto) return { texto: 'Aguardando', classe: 'selo laranja' }
  if (c.status === 'concluido_inconclusivo') return { texto: 'Inconclusivo', classe: 'selo' }
  return { texto: 'Concluído', classe: 'selo verde' }
}

function ehFila(v: string | null): v is Fila {
  return v === 'decisao' || v === 'em_campo' || v === 'sem_voluntario' || v === 'encerrados' || v === 'todos'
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
        {plural(c.busca_ativa_total, 'pessoa', 'pessoas')}
        <span className="sec">
          {' '}
          · aguardando {c.busca_ativa_aguardando}, em andamento {c.busca_ativa_em_andamento},
          concluídas {c.busca_ativa_concluidos}
        </span>
      </span>
    </div>
  )
}

/** Retroalimentação: a IA só sugere; linha discreta abaixo do título. */
export function ConcordanciaIa() {
  const { dados: c } = useDados<Concordancia>('/ia/concordancia', 15000)
  if (!c?.decisoes || c.taxa_concordancia === null) return null
  const reescritos = c.motivos_editados
    ? ` · ${plural(c.motivos_editados, 'motivo editado', 'motivos editados')}`
    : ''
  return (
    <p className="sec" aria-label="Concordância da IA" style={{ marginTop: -26 }}>
      A IA acertou {c.taxa_concordancia.toLocaleString('pt-BR')}% de{' '}
      {plural(c.decisoes, 'decisão', 'decisões')} da Defesa Civil{reescritos}.
    </p>
  )
}

export default function Chamados() {
  const [filtro, setFiltro] = useSearchParams()
  const navegar = useNavigate()
  const filaParam = filtro.get('fila')
  const origem = filtro.get('origem') ?? ''
  const categoria = filtro.get('categoria') ?? ''
  const zona = filtro.get('zona') ?? ''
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
  if (origem) rota.set('origem', origem)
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
    decisao: 0,
    em_campo: 0,
    sem_voluntario: 0,
    encerrados: 0,
    todos: todos.length,
  }
  for (const c of todos) contagem[filaDoChamado(c)]++

  // Sem aba escolhida na URL, abre direto em "Precisa de decisão" quando houver sugestões;
  // caso contrário, abre a primeira fila aberta com trabalho.
  const filaPadrao: Fila =
    contagem.decisao > 0
      ? 'decisao'
      : contagem.em_campo > 0
        ? 'em_campo'
        : contagem.sem_voluntario > 0
          ? 'sem_voluntario'
          : 'todos'
  const filaAtual: Fila = ehFila(filaParam) ? filaParam : filaPadrao

  const visiveis = todos
    .filter((c) => filaAtual === 'todos' || filaDoChamado(c) === filaAtual)
    .sort((a, b) => {
      if (filaAtual === 'decisao') {
        const ta = a.sugestao_ia?.criado_em ?? ''
        const tb = b.sugestao_ia?.criado_em ?? ''
        // Vida primeiro; empate: o que espera há mais tempo
        return porPrioridade(a, b) || ta.localeCompare(tb) || a.id - b.id
      }
      if (filaAtual === 'todos') {
        const peso = (c: Chamado) => {
          const f = filaDoChamado(c)
          return f === 'decisao' ? 0 : f === 'em_campo' ? 1 : f === 'sem_voluntario' ? 2 : 3
        }
        return peso(a) - peso(b) || porPrioridade(a, b) || b.id - a.id
      }
      if (filaAtual === 'encerrados') return b.id - a.id
      return porPrioridade(a, b) || b.id - a.id
    })

  const temFiltroExtra = Boolean(origem || categoria || zona)

  return (
    <>
      <Topo titulo="Chamados">
        <button className="bt adicionar" onClick={() => setNovo(true)}>
          Novo chamado
        </button>
      </Topo>
      <ConcordanciaIa />
      {dados && <Erro>{erro}</Erro>}
      <Abas<Fila>
        atual={filaAtual}
        aoMudar={(v) => mudar('fila', v)}
        opcoes={[
          ['decisao', `Precisa de decisão (${contagem.decisao})`],
          ['em_campo', `Em campo (${contagem.em_campo})`],
          ['sem_voluntario', `Sem voluntário (${contagem.sem_voluntario})`],
          ['encerrados', `Encerrados (${contagem.encerrados})`],
          ['todos', `Todos (${contagem.todos})`],
        ]}
      />
      <p className="sec" style={{ margin: '-4px 0 10px' }}>
        {AJUDA_FILA[filaAtual]}
      </p>
      <section className="quadro">
        {!dados ? (
          <Espera erro={erro} />
        ) : !visiveis.length ? (
          <Vazio>{VAZIO_FILA[filaAtual]}</Vazio>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: '33%' }}>Chamado</th>
                <th style={{ width: '15%' }}>Zona</th>
                <th style={{ width: '12%' }}>Abertura</th>
                <th style={{ width: '16%', paddingLeft: 0 }}>Situação</th>
                <th style={{ width: '24%' }}>A IA sugere</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((c) => {
                const aberto = estaAberto(c.status)
                const situacao = situacaoDoChamado(c)
                const sugestao = aberto ? (c.sugestao_ia ?? null) : null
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
                    <td>
                      <span className={situacao.classe}>{situacao.texto}</span>
                    </td>
                    <td>
                      {sugestao ? (
                        <div>
                          <span className={`selo ${COR_DECISAO[sugestao.decisao]}`} title={sugestao.motivo}>
                            {DECISAO[sugestao.decisao]}
                          </span>
                          <div className="sec" style={{ marginTop: 4, paddingLeft: 4, fontSize: 13 }}>
                            {sugestao.origem === 'ia' ? 'Pela IA' : 'Por regras'}
                          </div>
                        </div>
                      ) : (
                        <span className="sec">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
      <details className="opcoes-lista">
        <summary>Filtros{temFiltroExtra && ' · filtros aplicados'}</summary>
        <div className="filtros">
          <Campo rotulo="Origem">
            <select value={origem} onChange={(e) => mudar('origem', e.target.value)}>
              <option value="">Todas (chamados e busca ativa)</option>
              <option value="busca_ativa">Só busca ativa</option>
              <option value="integracao,manual">Recebidos e manuais</option>
              <option value="integracao">Só integração</option>
              <option value="manual">Só manuais</option>
            </select>
          </Campo>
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
                    f.delete('origem')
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
      </details>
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
                void navegar(`/admin/chamados/${criado.id}`)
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
                Abrir chamado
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
