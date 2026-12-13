import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api/cliente.ts'
import type { ChamadoDetalhe as Detalhe, DecisaoSugerida, Relato, SugestaoIa } from '../../api/tipos.ts'
import { estaAberto, plural } from '../../comum/textos.ts'
import { Erro, SeloStatus } from '../../comum/ui.tsx'
import { useAcao } from '../../comum/useDados.ts'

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

type EstadoBusca = 'sem_voluntario' | 'em_campo' | 'decisao' | 'encerradas'

function temAlerta(r: Relato): boolean {
  const s = r.resumo
  if (!s) return false
  return s.urgencia_mencionada || s.situacao === 'precisa_ajuda' || s.necessidades.length > 0
}

/** Mesma regra da tela de decisão: outro relato com urgência ou pedido de ajuda diverge da conclusão. */
function temDivergencia(det: Detalhe | undefined): boolean {
  const s = det?.sugestao_ia
  if (!s || s.decisao === 'manter_em_andamento') return false
  return det.relatos.some((r) => r.id !== s.relato_id && temAlerta(r))
}

function ehDetalhe(v: unknown): v is Detalhe {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Detalhe).id === 'number')
}

function textoRelatos(det: Detalhe | undefined): string | null {
  if (!det) return null
  if (!det.relatos.length) return 'Nenhum relato ainda'
  if (det.relatos.some((r) => r.status === 'pendente'))
    return `${plural(det.relatos.length, 'relato', 'relatos')} (IA lendo vídeo…)`
  return plural(det.relatos.length, 'relato recebido', 'relatos recebidos')
}

function voluntariosDaBusca(det: Detalhe | undefined): string[] {
  if (!det) return []
  const nomes = [
    ...det.interessados.map((i) => i.nome),
    ...det.relatos.map((r) => r.voluntario_nome),
  ].filter(Boolean)
  return [...new Set(nomes)]
}

export function BuscaAtiva({
  c,
  enviando,
  refazer,
}: {
  c: Detalhe
  enviando: boolean
  refazer: (raio?: number) => void
}) {
  const [raio, setRaio] = useState(String(c.raio_m ?? ''))
  const [detalhes, setDetalhes] = useState<Record<number, Detalhe>>({})
  const [confirmando, setConfirmando] = useState<number | null>(null)
  const acao = useAcao()

  const ids = c.vulneraveis.map((v) => v.chamado_id)
  const chave = c.vulneraveis
    .map((v) => `${v.chamado_id}:${v.chamado_status}:${v.enviado}:${v.sem_atendimento}`)
    .join(',')

  useEffect(() => {
    if (!ids.length) return
    let ativo = true
    const carregar = async () => {
      const lista = await Promise.all(
        ids.map((id) =>
          api<Detalhe>(`/chamados/${id}`)
            .then((d) => (ehDetalhe(d) ? d : null))
            .catch(() => null),
        ),
      )
      if (!ativo) return
      const mapa: Record<number, Detalhe> = {}
      for (const d of lista) if (d) mapa[d.id] = d
      if (Object.keys(mapa).length) setDetalhes((ant) => ({ ...ant, ...mapa }))
    }
    void carregar()
    const t = setInterval(() => void carregar(), 5000)
    return () => {
      ativo = false
      clearInterval(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  const confirmar = (chamadoId: number, s: SugestaoIa) => {
    setConfirmando(chamadoId)
    void acao
      .executar(async () => {
        if (s.decisao === 'manter_em_andamento')
          await api(`/chamados/${chamadoId}/manter-ativo`, 'POST', { comentario: s.motivo })
        else
          await api(`/chamados/${chamadoId}/concluir`, 'POST', {
            status: s.decisao,
            conclusao_observacao: s.motivo,
          })
        const atualizado = await api<Detalhe>(`/chamados/${chamadoId}`)
        if (ehDetalhe(atualizado)) setDetalhes((ant) => ({ ...ant, [chamadoId]: atualizado }))
      })
      .finally(() => setConfirmando(null))
  }

  const onde =
    c.local_tipo === 'ponto'
      ? `num raio de ${c.raio_m} m`
      : c.local_tipo === 'rua'
        ? `a até ${c.raio_m} m da rua`
        : c.local_tipo === 'bairro'
          ? 'no bairro'
          : 'na zona'

  const contagem: Record<EstadoBusca, number> = {
    sem_voluntario: 0,
    em_campo: 0,
    decisao: 0,
    encerradas: 0,
  }
  const itens = c.vulneraveis.map((v) => {
    const det = detalhes[v.chamado_id]
    const status = det?.status ?? v.chamado_status
    const aberto = estaAberto(status)
    const sugestao = aberto ? (det?.sugestao_ia ?? null) : null
    const voluntarios = voluntariosDaBusca(det)
    const relatoTexto = textoRelatos(det)
    const divergente = temDivergencia(det)
    const estado: EstadoBusca = !aberto
      ? 'encerradas'
      : sugestao
        ? 'decisao'
        : status === 'em_andamento' || voluntarios.length > 0 || (det?.relatos.length ?? 0) > 0
          ? 'em_campo'
          : 'sem_voluntario'
    contagem[estado]++
    return { v, det, status, aberto, sugestao, voluntarios, relatoTexto, divergente, estado }
  })

  const total = itens.length || c.busca_ativa_total
  const parte = (n: number) => (total ? `${(100 * n) / total}%` : '0%')

  return (
    <section className="bloco">
      <h2>Busca ativa</h2>
      <p className="num">
        {c.busca_ativa_total}{' '}
        <small>
          {c.busca_ativa_total === 1 ? 'pessoa vulnerável' : 'pessoas vulneráveis'} {onde}
        </small>
      </p>
      {total > 0 && (
        <div className="progresso" aria-label="Progresso da busca ativa">
          <div className="barra" aria-hidden="true" style={{ background: '#e2e6f3' }}>
            <i className="verde" style={{ width: parte(contagem.encerradas) }} />
            <i style={{ width: parte(contagem.decisao), background: 'var(--acao)' }} />
            <i className="azul" style={{ width: parte(contagem.em_campo) }} />
          </div>
          <div className="sec" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', marginTop: 6, fontSize: 14 }}>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: '#c5cde6' }} />
              Sem voluntário: {contagem.sem_voluntario}
            </span>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--azul)' }} />
              Em campo: {contagem.em_campo}
            </span>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--acao)' }} />
              <strong style={{ color: 'var(--tinta)' }}>Precisa de decisão: {contagem.decisao}</strong>
            </span>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--verde)' }} />
              Encerradas: {contagem.encerradas}
            </span>
          </div>
        </div>
      )}
      <Erro>{acao.erro}</Erro>
      <ul className="lista">
        {itens.map(({ v, det, status, aberto, sugestao, voluntarios, relatoTexto, divergente }) => (
          <li
            key={v.id}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 8,
              alignItems: 'stretch',
              paddingBlock: 14,
            }}
          >
            <div className="lin entre">
              <Link to={`/admin/chamados/${v.chamado_id}`}>
                {v.nome}
                {v.idade !== null && `, ${v.idade} anos`}
              </Link>
              <span className="lin">
                {v.sem_atendimento && aberto && <span className="selo amarelo">Ninguém atendeu</span>}
                {!v.enviado && <span className="selo amarelo">Esperando aprovação</span>}
                <SeloStatus status={status} />
              </span>
            </div>
            <div className="sec">
              {det ? (
                <>
                  {voluntarios.length ? `Voluntário: ${voluntarios.join(', ')}` : 'Sem voluntário ainda'}
                  {relatoTexto && ` · ${relatoTexto}`}
                </>
              ) : (
                v.endereco
              )}
            </div>
            {aberto && v.prioridade && v.prioridade.motivos.length > 0 && (
              <div className="lin" style={{ gap: 6, flexWrap: 'wrap' }}>
                {v.prioridade.nivel === 'vida' && <span className="selo laranja">Prioridade máxima</span>}
                {v.prioridade.nivel === 'alta' && <span className="selo amarelo">Prioridade alta</span>}
                <span className="sec" style={{ fontSize: 14 }}>
                  {v.prioridade.motivos.slice(0, 3).join(' · ')}
                </span>
              </div>
            )}
            {sugestao && (
              <div className="lin entre" style={{ paddingTop: 2 }}>
                <span className="lin">
                  <span className={`selo ${COR_DECISAO[sugestao.decisao]}`} title={sugestao.motivo}>
                    {DECISAO[sugestao.decisao]}
                  </span>
                  {divergente && <span className="selo amarelo">Relatos divergem</span>}
                </span>
                {divergente ? (
                  <Link className="bt sec2 peq" to={`/admin/chamados/${v.chamado_id}`}>
                    Revisar no detalhe
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="bt peq"
                    disabled={confirmando === v.chamado_id}
                    onClick={() => confirmar(v.chamado_id, sugestao)}
                  >
                    {confirmando === v.chamado_id ? 'Salvando…' : 'Confirmar sugestão'}
                  </button>
                )}
              </div>
            )}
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
