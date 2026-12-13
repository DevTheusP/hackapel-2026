import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api/cliente.ts'
import type { ChamadoDetalhe as Detalhe, Comentario } from '../api/tipos.ts'
import BuscaPessoa from '../comum/BuscaPessoa.tsx'
import Mapa, { type Poligono, type Ponto } from '../comum/Mapa.tsx'
import {
  ACAO,
  COR_RESULTADO,
  data,
  estaAberto,
  maiuscula,
  ORIGEM,
  plural,
  RESULTADO,
  separarMotivos,
  situacaoGrave,
  STATUS,
} from '../comum/textos.ts'
import { EtiquetasPessoa } from '../comum/EtiquetasPessoa.tsx'
import { Erro, Espera, SeloStatus, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'
import { BuscaAtiva } from './chamado/BuscaAtiva.tsx'
import { Concluir } from './chamado/Acoes.tsx'
import { CartaoRelato } from './chamado/Relato.tsx'
import { Apoio } from './VulneravelDetalhe.tsx'

const COR_STATUS = {
  aguardando_atendimento: '#b93c0a',
  em_andamento: '#1f5a94',
  encaminhado: '#b93c0a',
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
  const aberto = estaAberto(c.status)
  const encaminhado = c.status === 'encaminhado'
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
        texto: 'Ver busca ativa',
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
      <Topo titulo={c.titulo} voltar={{ para: '/admin/chamados', rotulo: 'Chamados' }}>
        <SeloStatus status={c.status} />
        {c.sem_atendimento && aberto && <span className="selo amarelo">Ninguém atendeu</span>}
        {c.resultado && (
          <span className={`selo ${COR_RESULTADO[c.resultado]}`}>Voluntário: {RESULTADO[c.resultado]}</span>
        )}
        {/* Encaminhado à Defesa Civil: só consulta, sem nenhuma ação */}
        {aberto && (
          <button className="bt" onClick={() => setConcluindo({ status: 'concluido_sucesso', observacao: '' })}>
            Concluir
          </button>
        )}
      </Topo>
      {encaminhado && (
        <div className="destaque" role="status">
          <span>
            <strong>O voluntário foi, não conseguiu resolver e encaminhou para a Defesa Civil.</strong> Este
            chamado agora é só para consulta: veja o relato abaixo.
          </span>
        </div>
      )}
      {aberto && buscasAbertas > 0 && (
        <p className="sec" aria-label="O que acontece com as buscas">
          <strong>Concluir</strong> fecha só este chamado: as{' '}
          {plural(buscasAbertas, 'busca ativa aberta', 'buscas ativas abertas')} continuam e cada uma
          é resolvida pelo voluntário que for até a casa.
        </p>
      )}
      <Erro>{acao.erro ?? erro}</Erro>
      {state?.semLocal && <Erro>Não achamos esse local no mapa. O chamado foi criado sem busca ativa.</Erro>}
      {c.origem === 'busca_ativa' && !c.enviado && aberto && (
        <div className="destaque">
          <span>
            <strong>Esta busca ativa espera a sua aprovação.</strong> Os voluntários ainda não veem.
          </span>
          <button className="bt" disabled={acao.enviando} onClick={() => void agir('/aprovar', 'POST')}>
            Aprovar e enviar
          </button>
        </div>
      )}
      {c.busca_ativa_aguardando_aprovacao > 0 && !encaminhado && (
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
          {/* Busca ativa: quem é a pessoa vem primeiro; chamado por área: o atendimento primeiro */}
          {c.origem === 'busca_ativa' ? (
            <>
              {pessoa}
              <Atendimento c={c} />
            </>
          ) : (
            <>
              <Atendimento c={c} />
              {!pessoaDepois && pessoa}
            </>
          )}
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
          {c.relatos.length || comentarios.length ? (
            <>
              <section>
                <h2>Relatos</h2>
                {c.relatos.map((r) => (
                  <CartaoRelato key={r.id} r={r} />
                ))}
                {!c.relatos.length && <p className="sec">Nenhum relato ainda.</p>}
              </section>
              {comentarios.length > 0 && <Comentarios comentarios={comentarios} />}
            </>
          ) : (
            <section className="bloco vazio-curto">
              <h2>Relatos</h2>
              <p className="sec">
                Nenhum relato ainda. Quando o voluntário registrar a visita, o vídeo ou o texto aparece aqui.
              </p>
            </section>
          )}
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
    </>
  )
}

/** "Retirada antecipada (antes da água chegar)" → título e complemento. */
function partesDaAcao(texto: string): [string, string | null] {
  const m = /^(.*?) \((.*)\)$/.exec(texto)
  return m ? [m[1], m[2]] : [texto, null]
}

function Atendimento({ c }: { c: Detalhe }) {
  const [acao, quando] = partesDaAcao(ACAO[c.acao])
  // A busca ativa traz "Orientação: ...\nMotivo: ...": separa para não repetir a ação
  const linhas = (c.descricao ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
  const motivo = c.origem === 'busca_ativa' ? linhas.find((l) => l.startsWith('Motivo:'))?.slice(7).trim() : null
  const orientacao =
    c.origem === 'busca_ativa'
      ? linhas.find((l) => !l.startsWith('Motivo:'))?.replace(/^[^:]+:\s*/, '')
      : null
  const local = [c.endereco, c.zona_nome && !(c.endereco ?? '').includes(c.zona_nome) ? c.zona_nome : null]
    .filter(Boolean)
    .join(' · ')
  return (
    <section className="bloco ficha">
      <p className="rotulo-pequeno">O que fazer</p>
      <div>
        <h2 className="ficha-titulo">
          {acao}
          {quando && <span className="sec"> · {quando}</span>}
        </h2>
        {orientacao && <p>{maiuscula(orientacao)}</p>}
        {c.origem !== 'busca_ativa' && c.descricao && <p className="quebra">{c.descricao}</p>}
      </div>
      <dl className="fatos">
        <dt>Evento</dt>
        <dd>
          {maiuscula(c.categoria)}
          {motivo && <span className="sec"> · {motivo}</span>}
        </dd>
        <dt>Local</dt>
        <dd>{local || 'Sem local'}</dd>
        <dt>Aberto em</dt>
        <dd>
          {data(c.criado_em)}
          <span className="sec"> · {c.fonte_nome ?? ORIGEM[c.origem]}</span>
        </dd>
        {c.liberado_em && (
          <>
            <dt>Liberado a partir de</dt>
            <dd>{data(c.liberado_em)}</dd>
          </>
        )}
        <dt>Última atualização</dt>
        <dd>
          {c.ultima_visita_em ? (
            <>
              {data(c.ultima_visita_em)}
              <span className="sec"> · hora em que o voluntário salvou a visita</span>
            </>
          ) : (
            <span className="sec">Nenhuma visita registrada</span>
          )}
        </dd>
        <dt>Voluntários</dt>
        <dd>
          {c.interessados.length ? (
            c.interessados.map((i) => i.nome).join(', ')
          ) : (
            <span className="sec">Ninguém disse que vai ainda</span>
          )}
        </dd>
        {c.aprovado_em && (
          <>
            <dt>Aprovada por</dt>
            <dd>
              {c.aprovado_por}, {data(c.aprovado_em)}
            </dd>
          </>
        )}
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
        {c.local_tipo && ' Os moradores fora do digital da área já entram pela busca ativa.'}
      </p>
    )
    // Chamado por área: a busca ativa já cobre as pessoas; ligar uma pessoa é exceção
    if (c.local_tipo)
      return (
        <details className="bloco">
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
            Este chamado é sobre um morador fora do digital?
          </summary>
          {explicacao}
          <BuscaPessoa desabilitada={enviando} aoEscolher={(p) => ligar(p.id)} />
        </details>
      )
    return (
      <section className="bloco">
        <h2>Morador fora do digital (opcional)</h2>
        {explicacao}
        <BuscaPessoa desabilitada={enviando} aoEscolher={(p) => ligar(p.id)} />
      </section>
    )
  }
  const p = c.prioridade
  const mostrarPrioridade = Boolean(p && estaAberto(c.status) && p.motivos.length)
  const situacao = mostrarPrioridade && p ? separarMotivos(p.motivos).situacao : []
  return (
    <section className="bloco ficha">
      <p className="rotulo-pequeno">Morador fora do digital</p>
      <div className="lin entre" style={{ alignItems: 'start', gap: 12 }}>
        <div>
          <h2 className="ficha-titulo">
            <Link to={`/admin/pessoas/${v.id}`}>{v.nome}</Link>
          </h2>
          <p className="sec">
            {v.endereco} · {v.protocolo}
          </p>
        </div>
        {mostrarPrioridade && p?.nivel === 'vida' && <span className="nivel vida">Prioridade máxima</span>}
        {mostrarPrioridade && p?.nivel === 'alta' && <span className="nivel alta">Prioridade alta</span>}
      </div>
      <EtiquetasPessoa pessoa={v} />
      {situacao.length > 0 && (
        <p className={situacao.some(situacaoGrave) ? 'agora grave' : 'agora'}>
          <strong>Agora:</strong> {situacao.join(' · ')}
        </p>
      )}
      {v.observacao && <p className="quebra">{v.observacao}</p>}
      {v.apoio_contato ? (
        <div className="apoio">
          <p>
            <strong>Apoio:</strong> <Apoio nome={v.apoio_nome} contato={v.apoio_contato} />
          </p>
          <p className="sec">
            Ligue para o apoio antes de mandar voluntários: a pessoa pode já estar bem. O sistema não liga sozinho.
          </p>
        </div>
      ) : (
        <div className="apoio sem">
          <p>
            <strong>Sem contato de apoio.</strong> Só a visita do voluntário confirma como a pessoa está.
          </p>
        </div>
      )}
      {c.origem !== 'busca_ativa' && estaAberto(c.status) && (
        <button className="liso" disabled={enviando} onClick={() => ligar(null)}>
          Desligar do chamado
        </button>
      )}
    </section>
  )
}
