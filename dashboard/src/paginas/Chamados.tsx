import { Link, useNavigate, useSearchParams } from 'react-router'
import type { Chamado, Concordancia, Configuracao, Zonas } from '../api/tipos.ts'
import { data, maiuscula, ORIGEM, plural, STATUS } from '../comum/textos.ts'
import { Abas, Campo, Erro, Espera, SeloStatus, Topo, Vazio } from '../comum/ui.tsx'
import { useDados } from '../comum/useDados.ts'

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
  const status = filtro.get('status') ?? ABERTOS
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
  const buscas = origem === 'busca_ativa'

  return (
    <>
      <Topo titulo="Chamados">
        <Link className="bt sec2" to="novo">
          Criar chamado à mão
        </Link>
      </Topo>
      <ConcordanciaIa />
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
      {dados && <Erro>{erro}</Erro>}
      {!dados ? (
        <Espera erro={erro} />
      ) : !dados.length ? (
        <Vazio>
          Nenhum chamado com estes filtros. Os chamados chegam sozinhos pelas integrações.
        </Vazio>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Chamado</th>
              <th>Local</th>
              <th>{buscas ? 'Atendimento' : 'Pessoas achadas por perto'}</th>
              <th>Status</th>
              <th>Criado em</th>
            </tr>
          </thead>
          <tbody>
            {dados.map((c) => (
              <tr key={c.id} className="clicavel" onClick={() => void navegar(String(c.id))}>
                <td>
                  <Link to={String(c.id)} onClick={(e) => e.stopPropagation()}>
                    {c.titulo}
                  </Link>
                  <div className="sec">
                    {maiuscula(c.categoria)} · {c.fonte_nome ?? ORIGEM[c.origem]}
                  </div>
                </td>
                <td>
                  {c.endereco ?? 'Sem local'}
                  {c.zona_nome !== c.endereco && <div className="sec">{c.zona_nome}</div>}
                </td>
                <td>
                  {buscas ? (
                    c.sem_atendimento ? (
                      <span className="selo amarelo">Ninguém atendeu</span>
                    ) : !c.enviado ? (
                      <span className="selo amarelo">Esperando aprovação</span>
                    ) : (
                      <span className="sec">Enviado aos voluntários</span>
                    )
                  ) : (
                    <>
                      <Progresso c={c} />
                      {c.busca_ativa_aguardando_aprovacao > 0 && (
                        <span className="selo amarelo">
                          {c.busca_ativa_aguardando_aprovacao} esperando aprovação
                        </span>
                      )}
                    </>
                  )}
                </td>
                <td>
                  <SeloStatus status={c.status} />
                </td>
                <td>{data(c.criado_em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
