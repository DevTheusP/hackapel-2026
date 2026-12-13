import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../../api/cliente.ts'
import type { Chamado, ChamadoDetalhe, DecisaoSugerida, Relato } from '../../api/tipos.ts'
import { data, estaAberto, NECESSIDADE } from '../../comum/textos.ts'
import { Campo, Erro, Modal } from '../../comum/ui.tsx'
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

const ORDEM: DecisaoSugerida[] = ['concluido_sucesso', 'concluido_inconclusivo', 'manter_em_andamento']

/** O que outro relato da mesma pessoa diz que a sugestão pode estar ignorando. */
function alerta(r: Relato): string | null {
  const s = r.resumo
  if (!s) return null
  const partes: string[] = []
  if (s.urgencia_mencionada) partes.push('fala em urgência')
  if (s.situacao === 'precisa_ajuda') partes.push('diz que a pessoa precisa de ajuda')
  if (s.necessidades.length) partes.push(`pede ${s.necessidades.map((n) => NECESSIDADE[n] ?? n).join(', ')}`)
  if (!partes.length) return null
  return partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`
}

/**
 * Sugestão da IA no topo do detalhe: de qual relato veio, aviso quando outro relato diverge,
 * as três decisões com a sugerida em destaque e, depois de decidir, o próximo da fila.
 */
export function PainelDecisao({ c, recarregar }: { c: ChamadoDetalhe; recarregar: () => Promise<void> }) {
  const navegar = useNavigate()
  const { enviando, erro, executar } = useAcao()
  const [comentario, setComentario] = useState('')
  const [decidido, setDecidido] = useState<DecisaoSugerida | null>(null)
  const [semProximo, setSemProximo] = useState(false)
  const s = c.sugestao_ia ?? null

  if (decidido)
    return (
      <section className="ia" aria-label="Decisão registrada">
        <div className="lin entre">
          <span>
            <strong>Decisão registrada:</strong> {DECISAO[decidido]}
          </span>
          <button
            className="bt"
            disabled={enviando}
            onClick={() =>
              void executar(async () => {
                const abertos = await api<Chamado[]>('/chamados?status=aguardando_atendimento,em_andamento')
                const proximo = abertos.find((o) => o.id !== c.id && o.sugestao_ia)
                if (proximo) void navegar(`/admin/chamados/${proximo.id}`)
                else setSemProximo(true)
              })
            }
          >
            Próximo que precisa de decisão
          </button>
        </div>
        {semProximo && (
          <p>
            Nenhum outro chamado esperando decisão. <Link to="/admin/chamados">Voltar aos chamados</Link>
          </p>
        )}
        <Erro>{erro}</Erro>
      </section>
    )

  if (!s || !estaAberto(c.status)) return null

  const fonte = c.relatos.find((r) => r.id === s.relato_id)
  const divergentes =
    s.decisao === 'manter_em_andamento'
      ? []
      : c.relatos.filter((r) => r.id !== s.relato_id).flatMap((r) => {
          const a = alerta(r)
          return a ? [{ r, a }] : []
        })
  const decidir = (d: DecisaoSugerida) => {
    // Sem comentário, vale o motivo da IA (a API exige texto no inconclusivo e no manter)
    const texto = comentario.trim() || s.motivo
    void executar(async () => {
      if (d === 'manter_em_andamento') await api(`/chamados/${c.id}/manter-ativo`, 'POST', { comentario: texto })
      else await api(`/chamados/${c.id}/concluir`, 'POST', { status: d, conclusao_observacao: texto })
      setDecidido(d)
      await recarregar()
    })
  }

  return (
    <section className="ia" aria-label="Sugestão da IA">
      <div className="lin entre">
        <div className="lin">
          <strong>{s.origem === 'ia' ? 'Sugerido pela IA' : 'Sugerido por regras (IA fora do ar)'}</strong>
          <span className={`selo ${COR_DECISAO[s.decisao]}`}>{DECISAO[s.decisao]}</span>
        </div>
        <span className="sec">
          {fonte ? (
            <a href={`#relato-${fonte.id}`}>
              Do relato de {fonte.voluntario_nome}, {data(fonte.criado_em)}
            </a>
          ) : (
            data(s.criado_em)
          )}
        </span>
      </div>
      <p className="quebra">
        <span className="sec">Motivo: </span>
        {s.motivo}
      </p>
      {divergentes.map(({ r, a }) => (
        <div key={r.id} className="destaque" role="alert">
          <span>
            <strong>Atenção: outro relato diverge.</strong> O relato de {r.voluntario_nome} ({data(r.criado_em)}) {a}.{' '}
            <a href={`#relato-${r.id}`}>Assista antes de decidir.</a>
          </span>
        </div>
      ))}
      <Campo rotulo="Comentário (opcional)" ajuda="Sem comentário, o motivo acima vai junto com a decisão.">
        <textarea rows={2} maxLength={2000} value={comentario} onChange={(e) => setComentario(e.target.value)} />
      </Campo>
      <div className="lin">
        {ORDEM.map((d) => (
          <button
            key={d}
            type="button"
            className={d === s.decisao ? 'bt' : 'bt sec2'}
            disabled={enviando}
            onClick={() => decidir(d)}
          >
            {DECISAO[d]}
            {d === s.decisao && ' (sugerido)'}
          </button>
        ))}
      </div>
      <Erro>{erro}</Erro>
      <p className="sec">Quem decide é a Defesa Civil. Confirmar ou trocar também melhora a IA.</p>
    </section>
  )
}

export function Concluir({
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

export function ManterAtivoModal({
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
