import { useState } from 'react'
import { api } from '../api/cliente.ts'
import type { StatusVoluntario, Voluntario } from '../api/tipos.ts'
import { data, VOLUNTARIO } from '../comum/textos.ts'
import { Abas, Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

type Acao = { tipo: 'rejeitar' | 'desativar'; v: Voluntario }

export default function Voluntarios() {
  const [aba, setAba] = useState<StatusVoluntario>('pendente')
  const { dados: todos, erro, recarregar } = useDados<Voluntario[]>('/voluntarios', 5000)
  const [modal, setModal] = useState<Acao | null>(null)
  const acao = useAcao()
  const agir = (rota: string, metodo: 'PATCH' | 'POST', corpo?: unknown) =>
    acao.executar(async () => {
      await api(`/voluntarios/${rota}`, metodo, corpo)
      await recarregar()
    })
  const contar = (s: StatusVoluntario) => todos?.filter((v) => v.status === s).length ?? 0
  const lista = todos?.filter((v) => v.status === aba)

  return (
    <>
      <Topo titulo="Voluntários">
        {contar('pendente') > 0 && (
          <span className="selo laranja">{contar('pendente')} aguardando</span>
        )}
      </Topo>
      <Abas
        atual={aba}
        aoMudar={setAba}
        opcoes={(Object.keys(VOLUNTARIO) as StatusVoluntario[]).map((s) => [
          s,
          `${VOLUNTARIO[s]} (${contar(s)})`,
        ])}
      />
      {!modal && <Erro>{acao.erro}</Erro>}
      {!lista ? (
        <Espera erro={erro} />
      ) : !lista.length ? (
        <Vazio>Ninguém aqui.</Vazio>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Contato</th>
              <th>Zona</th>
              <th>Cadastro</th>
              <th>{aba === 'rejeitado' ? 'Motivo' : 'Decisão'}</th>
              <th>
                <span className="oculto">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lista.map((v) => (
              <tr key={v.id}>
                <td>{v.nome ?? `Voluntário inativo nº ${v.id}`}</td>
                <td>{v.contato ?? 'Apagado'}</td>
                <td>{v.zona_nome ?? 'Fora das zonas'}</td>
                <td>{data(v.criado_em)}</td>
                <td>{v.motivo_rejeicao ?? data(v.decidido_em)}</td>
                <td className="acoes">
                  {(aba === 'pendente' || aba === 'rejeitado') && (
                    <button
                      className="bt peq"
                      disabled={acao.enviando}
                      onClick={() => void agir(String(v.id), 'PATCH', { status: 'aprovado' })}
                    >
                      Aprovar
                    </button>
                  )}
                  {aba === 'pendente' && (
                    <button
                      className="bt sec2 peq"
                      onClick={() => setModal({ tipo: 'rejeitar', v })}
                    >
                      Rejeitar
                    </button>
                  )}
                  {(aba === 'aprovado' || aba === 'rejeitado') && (
                    <button className="liso" onClick={() => setModal({ tipo: 'desativar', v })}>
                      Desativar a pedido
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {modal?.tipo === 'rejeitar' && (
        <Rejeitar
          v={modal.v}
          erro={acao.erro}
          fechar={() => setModal(null)}
          rejeitar={async (motivo_rejeicao) => {
            const ok = await agir(String(modal.v.id), 'PATCH', {
              status: 'rejeitado',
              motivo_rejeicao,
            })
            if (ok) setModal(null)
          }}
        />
      )}
      {modal?.tipo === 'desativar' && (
        <Modal titulo={`Desativar ${modal.v.nome}?`} aoFechar={() => setModal(null)}>
          <p>
            Apaga nome, telefone, senha, localização e interesses. Os relatos que a pessoa fez
            continuam guardados, sem o nome. Não dá para desfazer.
          </p>
          <Erro>{acao.erro}</Erro>
          <div className="lin">
            <button
              className="bt"
              disabled={acao.enviando}
              onClick={async () => {
                if (await agir(`${modal.v.id}/desativar`, 'POST')) setModal(null)
              }}
            >
              Desativar conta
            </button>
            <button className="bt sec2" onClick={() => setModal(null)}>
              Voltar
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

function Rejeitar({
  v,
  erro,
  rejeitar,
  fechar,
}: {
  v: Voluntario
  erro: string | null
  rejeitar: (motivo: string) => Promise<void>
  fechar: () => void
}) {
  const [motivo, setMotivo] = useState('')
  return (
    <Modal titulo={`Rejeitar ${v.nome}`} aoFechar={fechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void rejeitar(motivo)
        }}
      >
        <Campo
          rotulo="Motivo da rejeição"
          ajuda="Aparece para o voluntário no app. Escreva de forma respeitosa."
        >
          <textarea
            required
            rows={3}
            maxLength={300}
            placeholder="Ex.: não conseguimos confirmar os dados. Procure a Defesa Civil."
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </Campo>
        <Erro>{erro}</Erro>
        <div className="lin">
          <button className="bt">Rejeitar cadastro</button>
          <button type="button" className="bt sec2" onClick={fechar}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  )
}
