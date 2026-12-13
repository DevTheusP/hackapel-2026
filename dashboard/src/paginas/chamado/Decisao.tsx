import { useState } from 'react'
import { api } from '../../api/cliente.ts'
import type { DecisaoSugerida, SugestaoIa } from '../../api/tipos.ts'
import { data } from '../../comum/textos.ts'
import { Campo, Erro, Modal } from '../../comum/ui.tsx'
import { useAcao } from '../../comum/useDados.ts'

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

export function BlocoSugestao({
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
          <strong>{s.origem === 'ia' ? 'A IA sugere uma decisão' : 'Sugestão automática por regra'}</strong>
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
