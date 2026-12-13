import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api/cliente.ts'
import type { ChamadoDetalhe as Detalhe, Comentario } from '../api/tipos.ts'
import BuscaPessoa from '../comum/BuscaPessoa.tsx'
import Mapa, { type Poligono, type Ponto } from '../comum/Mapa.tsx'
import { ACAO, condicoes, data, estaAberto, maiuscula, ORIGEM, plural, STATUS } from '../comum/textos.ts'
import { Erro, Espera, SeloStatus, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'
import { BuscaAtiva } from './chamado/BuscaAtiva.tsx'
import { Concluir, ManterAtivoModal, PainelDecisao } from './chamado/Decisao.tsx'
import { CartaoRelato } from './chamado/Relato.tsx'
import { Telefone } from './VulneravelDetalhe.tsx'

const COR_STATUS = {
  aguardando_atendimento: '#b93c0a',
  em_andamento: '#1f5a94',
  concluido_sucesso: '#17693f',
  concluido_inconclusivo: '#667482',
}

const AUTOR_COMENTARIO: Record<Comentario['autor'], string> = {
  defesa_civil: 'Defesa Civil',
  sistema: 'Sistema',
}

export default function ChamadoDetalhe() {
  const { id } = useParams()
  const { dados: c, erro, recarregar } = useDados<Detalhe>(`/chamados/${id}`, 5000)
  // A chave limpa formulários e vídeo ao trocar de chamado
  return c ? <Conteudo key={c.id} c={c} erro={erro} recarregar={recarregar} /> : <Espera erro={erro} />
}

function Conteudo({ c, erro, recarregar }: { c: Detalhe; erro?: string; recarregar: () => Promise<void> }) {
  const navegar = useNavigate()
  const { state } = useLocation() as { state: { semLocal?: boolean } | null }
  const acao = useAcao()
  const [concluindo, setConcluindo] = useState<{
    status: 'concluido_sucesso' | 'concluido_inconclusivo'
    observacao: string
  } | null>(null)
  const [mantendoAtivo, setMantendoAtivo] = useState(false)
  const aberto = estaAberto(c.status)
  const sugestao = c.sugestao_ia ?? null
  const comentarios = c.comentarios ?? []
  const buscasAbertas =
    c.origem === 'busca_ativa' ? 0 : c.busca_ativa_total - c.busca_ativa_concluidos
  const agir = (rota: string, metodo: 'POST' | 'PATCH', corpo?: unknown) =>
    acao.executar(async () => {
      await api(`/chamados/${c.id}${rota}`, metodo, corpo)
      await recarregar()
    })

  const pontos = useMemo<Ponto[]>(() => {
    const lista: Ponto[] = c.vulneraveis.map((v) => ({
      chave: `v${v.id}`,
      lat: v.lat,
      lon: v.lon,
      cor: COR_STATUS[v.chamado_status],
      linhas: [v.idade === null ? v.nome : `${v.nome}, ${v.idade} anos`, v.endereco, STATUS[v.chamado_status]],
      link: {
        texto: 'Abrir busca ativa',
        aoClicar: () => void navegar(`/admin/chamados/${v.chamado_id}`),
      },
    }))
    if (c.lat !== null && c.lon !== null && (c.local_tipo === 'ponto' || c.origem === 'busca_ativa'))
      lista.push({
        chave: 'local',
        lat: c.lat,
        lon: c.lon,
        cor: '#12355b',
        forma: 'chamado',
        linhas: [c.titulo, c.endereco ?? ''],
      })
    return lista
  }, [c, navegar])
  const poligonos = useMemo<Poligono[]>(
    () => (c.area_geojson ? [{ chave: 'area', area: c.area_geojson, tipo: 'busca' }] : []),
    [c.area_geojson],
  )
  const temMapa = pontos.length + poligonos.length > 0
  const pessoa = (
    <Pessoa c={c} enviando={acao.enviando} ligar={(v) => void agir('', 'PATCH', { vulneravel_id: v })} />
  )
  const pessoaDepois = !c.vulneravel && Boolean(c.local_tipo)

  return (
    <>
      <Topo titulo={c.titulo}>
        <SeloStatus status={c.status} />
        {c.sem_atendimento && aberto && <span className="selo amarelo">Ninguém atendeu</span>}
        {aberto && !sugestao && (
          <>
            <button className="bt" onClick={() => setConcluindo({ status: 'concluido_sucesso', observacao: '' })}>
              Concluir
            </button>
            {c.relatos.length > 0 && (
              <button className="bt sec2" onClick={() => setMantendoAtivo(true)}>
                Manter ativo
              </button>
            )}
          </>
        )}
      </Topo>
      {aberto && !sugestao && buscasAbertas > 0 && (
        <p className="sec" aria-label="O que acontece com as buscas">
          <strong>Concluir</strong> fecha só este chamado: as{' '}
          {plural(buscasAbertas, 'busca ativa aberta', 'buscas ativas abertas')} continuam e cada uma
          é decidida no próprio detalhe.
          {c.relatos.length > 0 && (
            <>
              {' '}
              <strong>Manter ativo</strong> deixa este chamado em andamento com um comentário.
            </>
          )}
        </p>
      )}
      <Erro>{acao.erro ?? erro}</Erro>
      {state?.semLocal && <Erro>Não achamos esse local no mapa. O chamado foi criado sem busca ativa.</Erro>}
      <PainelDecisao c={c} recarregar={recarregar} />
      {c.busca_ativa_aguardando_aprovacao > 0 && (
        <div className="destaque">
          <span>
            <strong>
              {plural(c.busca_ativa_aguardando_aprovacao, 'busca ativa', 'buscas ativas')} esperando a sua aprovação.
            </strong>{' '}
            Os voluntários ainda não veem.
          </span>
          <button className="bt" disabled={acao.enviando} onClick={() => void agir('/aprovar', 'POST')}>
            Aprovar e enviar
          </button>
        </div>
      )}
      <div className="dois">
        <div>
          <section className="bloco">
            <p className="sec">
              {maiuscula(c.categoria)} · {c.fonte_nome ?? ORIGEM[c.origem]} · {data(c.criado_em)}
            </p>
            {c.descricao && <p className="quebra">{c.descricao}</p>}
            <dl>
              <dt>O que fazer</dt>
              <dd>{ACAO[c.acao]}</dd>
              <dt>Local</dt>
              <dd>
                {c.endereco ?? 'Sem local'}
                {c.zona_nome && !(c.endereco ?? '').includes(c.zona_nome) && ` (${c.zona_nome})`}
              </dd>
              {c.liberado_em && (
                <>
                  <dt>Liberado a partir de</dt>
                  <dd>{data(c.liberado_em)}</dd>
                </>
              )}
              {c.chamados_origem.length > 0 && (
                <>
                  <dt>Gerado por</dt>
                  <dd>
                    {c.chamados_origem.map((o) => (
                      <div key={o.id}>
                        <Link to={`/admin/chamados/${o.id}`}>{o.titulo}</Link>
                      </div>
                    ))}
                  </dd>
                </>
              )}
              {c.aprovado_em && (
                <>
                  <dt>Busca aprovada por</dt>
                  <dd>
                    {c.aprovado_por}, {data(c.aprovado_em)}
                  </dd>
                </>
              )}
              <dt>Interessados</dt>
              <dd>{c.interessados.map((i) => i.nome).join(', ') || 'Ninguém ainda'}</dd>
              {c.concluido_em && (
                <>
                  <dt>Concluído em</dt>
                  <dd>
                    {data(c.concluido_em)}
                    {c.conclusao_observacao && <div className="quebra">{c.conclusao_observacao}</div>}
                  </dd>
                </>
              )}
            </dl>
          </section>
          {/* Chamado por área: a busca ativa vem antes; ligar uma pessoa é exceção, embaixo */}
          {!pessoaDepois && pessoa}
          {c.origem !== 'busca_ativa' && c.local_tipo && (
            <BuscaAtiva
              c={c}
              enviando={acao.enviando}
              refazer={(raio_m) => void agir('/busca-ativa', 'POST', { raio_m })}
            />
          )}
          {pessoaDepois && pessoa}
        </div>
        <div>
          {temMapa && <Mapa pontos={pontos} poligonos={poligonos} enquadrar={`${c.id}-${c.raio_m}`} />}
          <section>
            <h2>Relatos</h2>
            {c.relatos.map((r) => (
              <CartaoRelato key={r.id} r={r} />
            ))}
            {!c.relatos.length && <p className="sec">Nenhum relato ainda.</p>}
          </section>
          <Comentarios comentarios={comentarios} />
        </div>
      </div>
      {concluindo && (
        <Concluir
          id={c.id}
          statusInicial={concluindo.status}
          observacaoInicial={concluindo.observacao}
          fechar={() => setConcluindo(null)}
          recarregar={recarregar}
        />
      )}
      {mantendoAtivo && <ManterAtivoModal id={c.id} fechar={() => setMantendoAtivo(false)} recarregar={recarregar} />}
    </>
  )
}

function Comentarios({ comentarios }: { comentarios: Comentario[] }) {
  return (
    <section>
      <h2>Comentários</h2>
      {comentarios.map((cm) => (
        <article key={cm.id} className="bloco">
          <div className="lin entre">
            <span className={`selo ${cm.autor === 'defesa_civil' ? 'azul' : ''}`}>{AUTOR_COMENTARIO[cm.autor]}</span>
            <span className="sec">{data(cm.criado_em)}</span>
          </div>
          <p className="quebra">{cm.texto}</p>
        </article>
      ))}
      {!comentarios.length && <p className="sec">Nenhum comentário ainda.</p>}
    </section>
  )
}

function Pessoa({ c, enviando, ligar }: { c: Detalhe; enviando: boolean; ligar: (id: number | null) => void }) {
  const v = c.vulneravel
  if (!v && !estaAberto(c.status)) return null
  if (!v) {
    const explicacao = (
      <p className="sec">
        Use quando o chamado é sobre uma pessoa específica (ex.: um vizinho ligou avisando dela). O
        voluntário vê os dados dela na ficha.
        {c.local_tipo && ' As pessoas cadastradas na área já entram pela busca ativa.'}
      </p>
    )
    // Chamado por área: a busca ativa já cobre as pessoas; ligar uma pessoa é exceção
    if (c.local_tipo)
      return (
        <details className="bloco">
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
            Este chamado é sobre uma pessoa cadastrada?
          </summary>
          {explicacao}
          <BuscaPessoa desabilitada={enviando} aoEscolher={(p) => ligar(p.id)} />
        </details>
      )
    return (
      <section className="bloco">
        <h2>Pessoa vulnerável (opcional)</h2>
        {explicacao}
        <BuscaPessoa desabilitada={enviando} aoEscolher={(p) => ligar(p.id)} />
      </section>
    )
  }
  return (
    <section className="bloco">
      <h2>Pessoa vulnerável</h2>
      <Link to={`/admin/pessoas/${v.id}`}>
        {v.nome}
        {v.idade !== null && `, ${v.idade} anos`}
      </Link>
      <p>{condicoes(v).join(', ')}</p>
      {v.observacao && <p>{v.observacao}</p>}
      <p className="sec">
        {v.endereco} · {v.protocolo}
      </p>
      {v.contato_referencia && (
        <p>
          Contato (familiar ou vizinho): <Telefone numero={v.contato_referencia} />
        </p>
      )}
      {c.origem !== 'busca_ativa' && (
        <button className="liso" disabled={enviando} onClick={() => ligar(null)}>
          Desligar do chamado
        </button>
      )}
    </section>
  )
}
