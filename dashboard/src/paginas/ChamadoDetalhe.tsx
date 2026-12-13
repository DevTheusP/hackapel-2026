import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api/cliente.ts'
import type {
  ChamadoDetalhe as Detalhe,
  Comentario,
  DecisaoSugerida,
  Relato,
  SugestaoIa,
} from '../api/tipos.ts'
import BuscaPessoa from '../comum/BuscaPessoa.tsx'
import Mapa, { type Poligono, type Ponto } from '../comum/Mapa.tsx'
import {
  ACAO,
  condicoes,
  data,
  estaAberto,
  maiuscula,
  NECESSIDADE,
  ORIGEM,
  plural,
  SITUACAO,
  STATUS,
} from '../comum/textos.ts'
import { Campo, Erro, Espera, Modal, SeloStatus, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'
import { Progresso } from './Chamados.tsx'

const COR_STATUS = {
  aguardando_atendimento: '#b93c0a',
  em_andamento: '#1f5a94',
  concluido_sucesso: '#17693f',
  concluido_inconclusivo: '#667482',
}

const DECISAO: Record<DecisaoSugerida, string> = {
  concluido_sucesso: 'Concluir com sucesso',
  concluido_inconclusivo: 'Inconclusivo · nova visita',
  manter_em_andamento: 'Manter em andamento',
}

const COR_DECISAO: Record<DecisaoSugerida, string> = {
  concluido_sucesso: 'verde',
  concluido_inconclusivo: 'amarelo',
  manter_em_andamento: 'azul',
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

function Conteudo({
  c,
  erro,
  recarregar,
}: {
  c: Detalhe
  erro?: string
  recarregar: () => Promise<void>
}) {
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
      linhas: [
        v.idade === null ? v.nome : `${v.nome}, ${v.idade} anos`,
        v.endereco,
        STATUS[v.chamado_status],
      ],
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

  return (
    <>
      <Topo titulo={c.titulo}>
        <SeloStatus status={c.status} />
        {c.sem_atendimento && aberto && <span className="selo amarelo">Ninguém atendeu</span>}
        {aberto && !sugestao && (
          <>
            <button
              className="bt"
              onClick={() => setConcluindo({ status: 'concluido_sucesso', observacao: '' })}
            >
              Concluir
            </button>
            <button className="bt sec2" onClick={() => setMantendoAtivo(true)}>
              Manter ativo
            </button>
          </>
        )}
      </Topo>
      <Erro>{acao.erro ?? erro}</Erro>
      {state?.semLocal && (
        <Erro>Não achamos esse local no mapa. O chamado foi criado sem busca ativa.</Erro>
      )}
      {aberto && sugestao && (
        <BlocoSugestao
          key={`${sugestao.criado_em}-${sugestao.relato_id ?? ''}`}
          s={sugestao}
          enviando={acao.enviando}
          aoConcluir={(comentario) =>
            setConcluindo({
              status:
                sugestao.decisao === 'concluido_inconclusivo'
                  ? 'concluido_inconclusivo'
                  : 'concluido_sucesso',
              observacao: comentario,
            })
          }
          aoManterAtivo={(comentario) => void agir('/manter-ativo', 'POST', { comentario })}
        />
      )}
      {c.busca_ativa_aguardando_aprovacao > 0 && (
        <div className="destaque">
          <span>
            <strong>
              {plural(c.busca_ativa_aguardando_aprovacao, 'busca ativa', 'buscas ativas')} esperando
              a sua aprovação.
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
                {c.zona_nome && c.zona_nome !== c.endereco && ` (${c.zona_nome})`}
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
                    {c.conclusao_observacao && (
                      <div className="quebra">{c.conclusao_observacao}</div>
                    )}
                  </dd>
                </>
              )}
            </dl>
          </section>
          <Pessoa c={c} ligar={(v) => void agir('', 'PATCH', { vulneravel_id: v })} />
          {c.origem !== 'busca_ativa' && c.local_tipo && (
            <BuscaAtiva
              c={c}
              enviando={acao.enviando}
              refazer={(raio_m) => void agir('/busca-ativa', 'POST', { raio_m })}
            />
          )}
          <Comentarios comentarios={comentarios} />
        </div>
        <div>
          {temMapa && (
            <Mapa pontos={pontos} poligonos={poligonos} enquadrar={`${c.id}-${c.raio_m}`} />
          )}
          <section>
            <h2>Relatos</h2>
            {c.relatos.map((r) => (
              <CartaoRelato key={r.id} r={r} />
            ))}
            {!c.relatos.length && <p className="sec">Nenhum relato ainda.</p>}
          </section>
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
      {mantendoAtivo && (
        <ManterAtivoModal
          id={c.id}
          fechar={() => setMantendoAtivo(false)}
          recarregar={recarregar}
        />
      )}
    </>
  )
}

function BlocoSugestao({
  s,
  enviando,
  aoConcluir,
  aoManterAtivo,
}: {
  s: SugestaoIa
  enviando: boolean
  aoConcluir: (comentario: string) => void
  aoManterAtivo: (comentario: string) => void
}) {
  const [comentario, setComentario] = useState(s.motivo)
  const concluirDestaque = s.decisao === 'concluido_sucesso'
  return (
    <section className="ia" aria-label="Sugestão da IA">
      <div className="lin entre">
        <div className="lin">
          <strong>
            {s.origem === 'ia' ? 'A IA sugere uma decisão' : 'Sugestão automática por regra'}
          </strong>
          <span className={`selo ${COR_DECISAO[s.decisao]}`}>{DECISAO[s.decisao]}</span>
          <span className="selo">{s.origem === 'ia' ? 'Origem: IA' : 'Origem: fallback'}</span>
        </div>
        <span className="sec">{data(s.criado_em)}</span>
      </div>
      <p className="quebra">{s.motivo}</p>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (!comentario.trim()) return
          aoManterAtivo(comentario)
        }}
      >
        <Campo
          rotulo="Comentário para a decisão"
          ajuda="Preenchido com o motivo sugerido. Você pode editar antes de confirmar."
        >
          <textarea
            rows={2}
            maxLength={2000}
            required
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
        </Campo>
        <div className="lin">
          <button
            type="button"
            className={concluirDestaque ? 'bt' : 'bt sec2'}
            disabled={enviando}
            onClick={() => aoConcluir(comentario)}
          >
            Concluir
          </button>
          <button
            type="submit"
            className={concluirDestaque ? 'bt sec2' : 'bt'}
            disabled={enviando || !comentario.trim()}
          >
            Manter ativo
          </button>
        </div>
      </form>
      <p className="sec">Quem decide é a Defesa Civil. Confirmar ou trocar também melhora a IA.</p>
    </section>
  )
}

function Comentarios({ comentarios }: { comentarios: Comentario[] }) {
  return (
    <section>
      <h2>Comentários</h2>
      {comentarios.map((cm) => (
        <article key={cm.id} className="bloco">
          <div className="lin entre">
            <span className={`selo ${cm.autor === 'defesa_civil' ? 'azul' : ''}`}>
              {AUTOR_COMENTARIO[cm.autor]}
            </span>
            <span className="sec">{data(cm.criado_em)}</span>
          </div>
          <p className="quebra">{cm.texto}</p>
        </article>
      ))}
      {!comentarios.length && <p className="sec">Nenhum comentário ainda.</p>}
    </section>
  )
}

function Pessoa({ c, ligar }: { c: Detalhe; ligar: (id: number | null) => void }) {
  const v = c.vulneravel
  if (!v && !estaAberto(c.status)) return null
  return (
    <section className="bloco">
      <h2>Pessoa vulnerável</h2>
      {v ? (
        <>
          <Link to={`/admin/pessoas/${v.id}`}>
            {v.nome}
            {v.idade !== null && `, ${v.idade} anos`}
          </Link>
          <p>{condicoes(v).join(', ')}</p>
          {v.observacao && <p>{v.observacao}</p>}
          <p className="sec">
            {v.endereco} · {v.protocolo}
            {v.contato_referencia && ` · Contato: ${v.contato_referencia}`}
          </p>
          {c.origem !== 'busca_ativa' && (
            <button className="liso" onClick={() => ligar(null)}>
              Desligar do chamado
            </button>
          )}
        </>
      ) : (
        <BuscaPessoa aoEscolher={(p) => ligar(p.id)} />
      )}
    </section>
  )
}

function BuscaAtiva({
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

function CartaoRelato({ r }: { r: Relato }) {
  // A URL assinada muda a cada atualização: trocar o src reiniciaria o vídeo
  const [video, setVideo] = useState(r.video_url)
  if (!video && r.video_url) setVideo(r.video_url)
  const s = r.resumo
  return (
    <article className="bloco">
      <div className="lin entre">
        <strong>{r.voluntario_nome}</strong>
        <span className="sec">
          {data(r.criado_em)}
          {r.sincronizado_em.slice(0, 16) !== r.criado_em.slice(0, 16) &&
            ` · enviado ${data(r.sincronizado_em)}`}
        </span>
      </div>
      {video && (
        <video
          src={video}
          controls
          preload="metadata"
          onError={() => {
            // Vencida depois de 15 min: usa a mais nova
            if (r.video_url && r.video_url !== video) setVideo(r.video_url)
          }}
        />
      )}
      {r.texto && <p className="quebra">{r.texto}</p>}
      {r.status === 'pendente' ? (
        <p className="ia">Analisando…</p>
      ) : (
        <>
          {s && (
            <div className="ia">
              <strong>{r.origem_resumo === 'ia' ? 'A IA sugere' : 'Sugestão por palavras-chave'}</strong>
              {(s.situacao || s.urgencia_mencionada || s.necessidades.length > 0) && (
                <p className="lin">
                  {s.situacao && <span className="selo azul">{SITUACAO[s.situacao]}</span>}
                  {s.urgencia_mencionada && <span className="selo laranja">Urgência mencionada</span>}
                  {s.necessidades.map((n) => (
                    <span key={n} className="selo">
                      {NECESSIDADE[n] ?? n}
                    </span>
                  ))}
                </p>
              )}
              <p className="quebra">{s.resumo}</p>
              {s.pessoas_no_local !== null && (
                <p className="sec">Pessoas no local: {s.pessoas_no_local}</p>
              )}
              {r.sugestao && (
                <p className="sec">
                  Decisão sugerida neste relato (
                  {r.origem_sugestao === 'ia' ? 'IA' : 'fallback'}): {DECISAO[r.sugestao.decisao]}{' '}
                  — {r.sugestao.motivo}
                </p>
              )}
              <p className="sec">Confira no vídeo. Quem decide é a Defesa Civil.</p>
            </div>
          )}
          {r.transcricao && (
            <details open>
              <summary>
                Transcrição da fala
                {r.origem_transcricao === 'whisper' ? ' (Whisper)' : ''}
              </summary>
              <p className="quebra">{r.transcricao}</p>
            </details>
          )}
          {r.origem_transcricao === 'falhou' && (
            <p className="sec">Não deu para transcrever a fala. Assista ao vídeo.</p>
          )}
        </>
      )}
    </article>
  )
}

function Concluir({
  id,
  statusInicial = 'concluido_sucesso',
  observacaoInicial = '',
  fechar,
  recarregar,
}: {
  id: number
  statusInicial?: 'concluido_sucesso' | 'concluido_inconclusivo'
  observacaoInicial?: string
  fechar: () => void
  recarregar: () => Promise<void>
}) {
  const [status, setStatus] = useState<'concluido_sucesso' | 'concluido_inconclusivo'>(statusInicial)
  const [observacao, setObservacao] = useState(observacaoInicial)
  const { enviando, erro, executar } = useAcao()
  return (
    <Modal titulo="Concluir chamado" aoFechar={fechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void executar(async () => {
            await api(`/chamados/${id}/concluir`, 'POST', {
              status,
              conclusao_observacao: observacao,
            })
            await recarregar()
          }).then((ok) => ok && fechar())
        }}
      >
        <fieldset>
          <legend>Resultado</legend>
          <label className="marcar">
            <input
              type="radio"
              name="status"
              checked={status === 'concluido_sucesso'}
              onChange={() => setStatus('concluido_sucesso')}
            />
            Sucesso: foi atendido
          </label>
          <label className="marcar">
            <input
              type="radio"
              name="status"
              checked={status === 'concluido_inconclusivo'}
              onChange={() => setStatus('concluido_inconclusivo')}
            />
            Inconclusivo: ficou algo por resolver
          </label>
        </fieldset>
        <Campo rotulo="Encaminhamento e observação">
          <textarea
            rows={3}
            maxLength={2000}
            required={status === 'concluido_inconclusivo'}
            placeholder="Ex.: remédio entregue pela UBS; 2 casas sem ninguém"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
          />
        </Campo>
        <Erro>{erro}</Erro>
        <div className="lin">
          <button className="bt" disabled={enviando}>
            Concluir chamado
          </button>
          <button type="button" className="bt sec2" onClick={fechar}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ManterAtivoModal({
  id,
  fechar,
  recarregar,
}: {
  id: number
  fechar: () => void
  recarregar: () => Promise<void>
}) {
  const [comentario, setComentario] = useState('')
  const { enviando, erro, executar } = useAcao()
  return (
    <Modal titulo="Manter chamado ativo" aoFechar={fechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void executar(async () => {
            await api(`/chamados/${id}/manter-ativo`, 'POST', { comentario })
            await recarregar()
          }).then((ok) => ok && fechar())
        }}
      >
        <Campo rotulo="Comentário para a próxima visita">
          <textarea
            rows={3}
            maxLength={2000}
            required
            placeholder="Ex.: ninguém atendeu; precisa de nova visita com remédio"
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
        </Campo>
        <Erro>{erro}</Erro>
        <div className="lin">
          <button className="bt" disabled={enviando || !comentario.trim()}>
            Manter ativo
          </button>
          <button type="button" className="bt sec2" onClick={fechar}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  )
}
