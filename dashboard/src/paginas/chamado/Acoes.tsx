import { useState } from 'react'
import { api } from '../../api/cliente.ts'
import { Campo, Erro, Modal } from '../../comum/ui.tsx'
import { useAcao } from '../../comum/useDados.ts'

/** Ações da Defesa Civil num chamado. Quem diz como foi a visita é o voluntário; a IA não decide. */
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
            Resolvido: a pessoa foi atendida
          </label>
          <label className="marcar">
            <input
              type="radio"
              name="status"
              checked={status === 'concluido_inconclusivo'}
              onChange={() => setStatus('concluido_inconclusivo')}
            />
            Inconclusivo: não deu para resolver nem confirmar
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

/** "Devolver aos voluntários": o chamado volta para o app, com o comentário, para outra visita. */
export function DevolverModal({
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
    <Modal titulo="Devolver aos voluntários" aoFechar={fechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void executar(async () => {
            await api(`/chamados/${id}/manter-ativo`, 'POST', { comentario })
            await recarregar()
          }).then((ok) => ok && fechar())
        }}
      >
        <Campo rotulo="O que o próximo voluntário precisa saber">
          <textarea
            rows={3}
            maxLength={2000}
            required
            placeholder="Ex.: levar o remédio que a UBS separou"
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
        </Campo>
        <Erro>{erro}</Erro>
        <div className="lin">
          <button className="bt" disabled={enviando || !comentario.trim()}>
            Devolver aos voluntários
          </button>
          <button type="button" className="bt sec2" onClick={fechar}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  )
}
