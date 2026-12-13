import { useState } from 'react'
import { api } from '../api/cliente.ts'
import { Link, useNavigate, useSearchParams } from 'react-router'
import type { Chamado, Concordancia, Configuracao, Zonas } from '../api/tipos.ts'
import { dataCurta, estaAberto, maiuscula, plural, STATUS } from '../comum/textos.ts'
import { Abas, Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

const ABERTOS = 'aguardando_atendimento,em_andamento'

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

/** Retroalimentação: a IA só sugere; aqui a Defesa Civil vê quanto ela acerta. */
export function ConcordanciaIa() {
  const { dados: c } = useDados<Concordancia>('/ia/concordancia', 15000)
  if (!c?.decisoes || c.taxa_concordancia === null) return null
  const reescritos = c.motivos_editados
    ? ` A Defesa Civil reescreveu ${plural(c.motivos_editados, 'motivo', 'motivos')}.`
    : ''
  return (
    <div className="destaque" aria-label="Concordância da IA">
      <span>
        <strong>A IA acertou a sugestão em {c.taxa_concordancia.toLocaleString('pt-BR')}%</strong>{' '}
        de {plural(c.decisoes, 'decisão', 'decisões')} da Defesa Civil.{reescritos} Cada correção
        entra como exemplo nas próximas sugestões.
      </span>
    </div>
  )
}

export default function Chamados() {
  const [filtro, setFiltro] = useSearchParams()
  const navegar = useNavigate()
  const origem = filtro.get('origem') ?? 'integracao,manual'
  const status = filtro.get('status') ?? ''
  const categoria = filtro.get('categoria') ?? ''
  const zona = filtro.get('zona') ?? ''
  const mudar = (campo: string, valor: string) =>
    setFiltro(
      (f) => {
        f.set(campo, valor)
        return f
      },
      { replace: true },
    )

  const rota = new URLSearchParams({ origem })
  if (status) rota.set('status', status)
  if (categoria) rota.set('categoria', categoria)
  if (zona) rota.set('zona_id', zona)
  const { dados, erro } = useDados<Chamado[]>(`/chamados?${rota}`, 5000)
  const { dados: zonas } = useDados<Zonas>('/zonas')
  const { dados: config } = useDados<Configuracao>('/configuracoes')
  const [novo, setNovo] = useState(false)
  const acao = useAcao()

  return (
    <>
      <Topo titulo="Chamados">
        <button className="bt adicionar" onClick={() => setNovo(true)}>Novo chamado</button>
      </Topo>
      <ConcordanciaIa />
      {dados && <Erro>{erro}</Erro>}
      <section className="quadro">
        {!dados ? <Espera erro={erro} /> : !dados.length ? (
          <Vazio>Nenhum chamado com estes filtros.</Vazio>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Título</th><th>Zona</th><th>Abertura</th><th>Situação</th>
                <th><span className="oculto">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {dados.map(c => {
                const aberto = estaAberto(c.status)
                const situacao = c.sem_atendimento && aberto ? 'Ninguém atendeu'
                  : !c.enviado && c.origem === 'busca_ativa' ? 'A aprovar'
                  : c.status === 'em_andamento' ? 'Em andamento'
                  : aberto ? 'Aberto' : c.status === 'concluido_inconclusivo' ? 'Inconclusivo' : 'Encerrado'
                return (
                  <tr className="clicavel" key={c.id} onClick={() => void navegar(String(c.id))}>
                    <td>
                      <Link to={String(c.id)} onClick={e => e.stopPropagation()}>{c.titulo}</Link>
                    </td>
                    <td>{c.zona_nome ?? c.endereco ?? 'Sem zona'}</td>
                    <td>{dataCurta(c.criado_em)}</td>
                    <td><span className={aberto ? 'situacao aberto' : 'situacao'}>{situacao}</span></td>
                    <td>
                      {aberto && <Link className="bt sec2" to={String(c.id)} onClick={e => e.stopPropagation()}>Encerrar</Link>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
      <details className="opcoes-lista">
        <summary>Filtros e busca ativa{filtro.size > 0 && ' · filtros aplicados'}</summary>
        <div className="filtros">
          <Abas
            atual={origem}
            aoMudar={(v) => mudar('origem', v)}
            opcoes={[
              ['integracao,manual', 'Recebidos e manuais'],
              ['integracao', 'Só integração'],
              ['manual', 'Só manuais'],
              ['busca_ativa', 'Busca ativa'],
            ]}
          />
          <Campo rotulo="Status">
            <select value={status} onChange={(e) => mudar('status', e.target.value)}>
              <option value={ABERTOS}>Abertos</option>
              <option value="">Todos</option>
              {Object.entries(STATUS).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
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
        </div>
        {dados?.map(c => c.busca_ativa_total > 0 && (
          <div key={c.id} className="bloco">
            <Link to={String(c.id)}>Busca ativa · {c.titulo}</Link>
            <Progresso c={c} />
            {c.busca_ativa_aguardando_aprovacao > 0 && (
              <span>{c.busca_ativa_aguardando_aprovacao} esperando aprovação</span>
            )}
          </div>
        ))}
      </details>
      {novo && (
        <Modal titulo="Novo chamado" aoFechar={() => setNovo(false)}>
          <form className="novo-rapido" onSubmit={e => {
            e.preventDefault()
            const campos = new FormData(e.currentTarget)
            void acao.executar(async () => {
              const criado = await api<Chamado>('/chamados', 'POST', {
                titulo: campos.get('titulo'), descricao: campos.get('descricao'),
                categoria: 'outro', local: { zona_id: Number(campos.get('zona')) },
              })
              void navegar(`/admin/chamados/${criado.id}`)
            })
          }}>
            <Campo rotulo="Título"><input name="titulo" required maxLength={160} /></Campo>
            <Campo rotulo="Descrição"><textarea name="descricao" rows={3} maxLength={4000} /></Campo>
            <Campo rotulo="Zona de destino">
              <select name="zona" required defaultValue="">
                <option value="">Escolha a zona</option>
                {zonas?.features.map(({properties: z}) => <option key={z.id} value={z.id}>{z.nome}</option>)}
              </select>
            </Campo>
            <Link className="sec" to="novo">Categoria geral · Abrir formulário completo com mapa e categoria</Link>
            <Erro>{acao.erro}</Erro>
            <div className="lin">
              <button className="bt" disabled={acao.enviando}>Abrir chamado</button>
              <button className="bt sec2" type="button" onClick={() => setNovo(false)}>Cancelar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
