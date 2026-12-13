import { useState } from 'react'
import { api } from '../api/cliente.ts'
import type { StatusVoluntario, Voluntario } from '../api/tipos.ts'
import { data, plural, telefone } from '../comum/textos.ts'
import { Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'
import { Telefone } from './VulneravelDetalhe.tsx'

type Acao = { tipo: 'rejeitar' | 'desativar' | 'ficha'; v: Voluntario }

const SITUACOES: Record<StatusVoluntario, string> = {
  pendente: 'Pendente',
  aprovado: 'Aprovado',
  rejeitado: 'Recusado',
  inativo: 'Inativo',
}

const ORDEM_STATUS: Record<StatusVoluntario, number> = {
  pendente: 0,
  aprovado: 1,
  rejeitado: 2,
  inativo: 3,
}

export default function Voluntarios() {
  const [situacao, setSituacao] = useState<StatusVoluntario | ''>('')
  const [busca, setBusca] = useState('')
  const [zona, setZona] = useState('')
  const [cadastro, setCadastro] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviandoId, setEnviandoId] = useState<number | null>(null)
  const { dados: todos, erro, recarregar } = useDados<Voluntario[]>('/voluntarios', 5000)
  const [modal, setModal] = useState<Acao | null>(null)
  const acao = useAcao()

  const agir = (id: number, rota: string, metodo: 'PATCH' | 'POST', corpo?: unknown, mensagem?: string) => {
    setEnviandoId(id)
    setAviso(null)
    return acao
      .executar(async () => {
        await api(`/voluntarios/${rota}`, metodo, corpo)
        await recarregar()
        window.dispatchEvent(new Event('voluntarios-atualizados'))
        if (mensagem) setAviso(mensagem)
      })
      .finally(() => setEnviandoId(null))
  }

  const contagem: Record<StatusVoluntario, number> = {
    pendente: 0,
    aprovado: 0,
    rejeitado: 0,
    inativo: 0,
  }
  for (const v of todos ?? []) contagem[v.status]++

  const zonas = [...new Set(todos?.map((v) => v.zona_nome).filter((z): z is string => z != null))].sort()
  const termo = busca.trim().toLocaleLowerCase()
  const lista = todos
    ?.filter(
      (v) =>
        (!situacao || v.status === situacao) &&
        (!zona || v.zona_nome === zona) &&
        (!termo ||
          (v.nome ?? '').toLocaleLowerCase().includes(termo) ||
          (v.contato ?? '').toLocaleLowerCase().includes(termo)),
    )
    .sort((a, b) => ORDEM_STATUS[a.status] - ORDEM_STATUS[b.status] || a.id - b.id)

  const temFiltro = Boolean(busca.trim() || situacao || zona)
  const ficha = modal?.tipo === 'ficha' ? modal.v : null

  return (
    <>
      <Topo titulo="Voluntários">
        <button className="bt adicionar" onClick={() => setCadastro(true)}>
          Cadastrar voluntário
        </button>
      </Topo>
      {contagem.pendente > 0 && (
        <p className="sec" style={{ marginTop: -18 }}>
          {plural(contagem.pendente, 'inscrição aguardando', 'inscrições aguardando')} aprovação no topo da lista.
        </p>
      )}
      <div className="filtros" role="search" aria-label="Filtrar voluntários">
        <Campo rotulo="Buscar por nome">
          <input
            type="search"
            placeholder="Nome ou contato…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </Campo>
        <Campo rotulo="Situação">
          <select value={situacao} onChange={(e) => setSituacao(e.target.value as StatusVoluntario | '')}>
            <option value="">Todas ({todos?.length ?? 0})</option>
            <option value="pendente">Pendentes ({contagem.pendente})</option>
            <option value="aprovado">Aprovados ({contagem.aprovado})</option>
            <option value="rejeitado">Recusados ({contagem.rejeitado})</option>
            <option value="inativo">Inativos ({contagem.inativo})</option>
          </select>
        </Campo>
        <Campo rotulo="Zona">
          <select value={zona} onChange={(e) => setZona(e.target.value)}>
            <option value="">Todas as zonas</option>
            {zonas.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </Campo>
        {temFiltro && (
          <button
            type="button"
            className="bt sec2"
            onClick={() => {
              setBusca('')
              setSituacao('')
              setZona('')
            }}
          >
            Limpar filtros
          </button>
        )}
      </div>
      {!modal && <Erro>{acao.erro}</Erro>}
      {aviso && (
        <p role="status" className="sec" style={{ color: 'var(--verde)', fontWeight: 700 }}>
          {aviso}
        </p>
      )}
      <section className="quadro voluntarios" style={{ marginTop: 0 }}>
        {!lista ? (
          <Espera erro={erro} />
        ) : lista.length === 0 ? (
          <Vazio>Ninguém aqui.</Vazio>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: '32%' }}>Nome</th>
                <th style={{ width: '19%' }}>Zona</th>
                <th style={{ width: '17%' }}>Situação</th>
                <th style={{ width: '32%', paddingLeft: 16 }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((v) => {
                const pendente = v.status === 'pendente'
                const ocupada = acao.enviando && enviandoId === v.id
                const nome = v.nome ?? `Voluntário inativo nº ${v.id}`
                return (
                  <tr
                    key={v.id}
                    className="clicavel"
                    style={pendente ? { background: '#fffaf2' } : undefined}
                    onClick={() => setModal({ tipo: 'ficha', v })}
                  >
                    <td style={{ paddingBlock: 12 }}>
                      <button
                        type="button"
                        className="nome-voluntario"
                        onClick={(e) => {
                          e.stopPropagation()
                          setModal({ tipo: 'ficha', v })
                        }}
                      >
                        <span aria-hidden="true">
                          {v.nome
                            ?.split(' ')
                            .slice(0, 2)
                            .map((p) => p[0])
                            .join('')
                            .toUpperCase() || '—'}
                        </span>
                        {nome}
                      </button>
                      {v.contato && (
                        <div className="sec" style={{ paddingLeft: 51, fontSize: 13 }}>
                          {telefone(v.contato)}
                        </div>
                      )}
                    </td>
                    <td>{v.zona_nome ?? 'Fora das zonas'}</td>
                    <td>
                      <span className={`situacao ${v.status}`}>{SITUACOES[v.status]}</span>
                    </td>
                    <td style={{ paddingLeft: 16 }}>
                      {pendente ? (
                        <div className="lin" style={{ gap: 8 }}>
                          <button
                            type="button"
                            className="bt peq"
                            disabled={acao.enviando}
                            style={{
                              background: 'var(--acao)',
                              color: 'var(--tinta)',
                              minHeight: 38,
                              padding: '6px 16px',
                              fontSize: 15,
                            }}
                            onClick={(e) => {
                              e.stopPropagation()
                              void agir(
                                v.id,
                                String(v.id),
                                'PATCH',
                                { status: 'aprovado' },
                                `${nome} aprovado no painel.`,
                              )
                            }}
                          >
                            {ocupada ? 'Aprovando…' : 'Aprovar'}
                          </button>
                          <button
                            type="button"
                            className="bt sec2 peq"
                            disabled={acao.enviando}
                            style={{ minHeight: 38, padding: '6px 14px', fontSize: 15 }}
                            onClick={(e) => {
                              e.stopPropagation()
                              setModal({ tipo: 'rejeitar', v })
                            }}
                          >
                            Recusar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="liso"
                          onClick={(e) => {
                            e.stopPropagation()
                            setModal({ tipo: 'ficha', v })
                          }}
                        >
                          Ver ficha
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
      {cadastro && (
        <Modal titulo="Cadastrar voluntário" aoFechar={() => setCadastro(false)}>
          <p>
            O voluntário faz o cadastro no aplicativo, informa a localização e aceita os termos. A inscrição
            aparece em Pendentes para revisão.
          </p>
          <div className="lin">
            <button
              type="button"
              className="bt"
              onClick={() => {
                setCadastro(false)
                setSituacao('pendente')
                setBusca('')
                setZona('')
              }}
            >
              Ver pendentes
            </button>
            <button type="button" className="bt sec2" onClick={() => setCadastro(false)}>
              Fechar
            </button>
          </div>
        </Modal>
      )}
      {ficha && (
        <Modal titulo={ficha.nome ?? `Voluntário nº ${ficha.id}`} aoFechar={() => setModal(null)}>
          <dl className="ficha">
            <dt>Situação</dt>
            <dd>
              <span className={`situacao ${ficha.status}`}>{SITUACOES[ficha.status]}</span>
            </dd>
            <dt>Contato</dt>
            <dd>{ficha.contato ? <Telefone numero={ficha.contato} /> : 'Apagado'}</dd>
            <dt>Zona</dt>
            <dd>{ficha.zona_nome ?? 'Fora das zonas'}</dd>
            <dt>Cadastro</dt>
            <dd>{data(ficha.criado_em)}</dd>
            {ficha.decidido_em && (
              <>
                <dt>{ficha.status === 'rejeitado' ? 'Recusado em' : 'Aprovado em'}</dt>
                <dd>{data(ficha.decidido_em)}</dd>
              </>
            )}
            {ficha.motivo_rejeicao && (
              <>
                <dt>Motivo da recusa</dt>
                <dd>{ficha.motivo_rejeicao}</dd>
              </>
            )}
          </dl>
          <Erro>{acao.erro}</Erro>
          <div className="lin entre rodape">
            {ficha.status === 'aprovado' || ficha.status === 'rejeitado' ? (
              <button
                type="button"
                className="liso perigo"
                onClick={() => setModal({ tipo: 'desativar', v: ficha })}
              >
                Excluir cadastro
              </button>
            ) : (
              <span />
            )}
            <div className="lin">
              <button type="button" className="bt sec2" onClick={() => setModal(null)}>
                Fechar
              </button>
              {ficha.status === 'pendente' && (
                <button
                  type="button"
                  className="bt sec2"
                  onClick={() => setModal({ tipo: 'rejeitar', v: ficha })}
                >
                  Recusar
                </button>
              )}
              {(ficha.status === 'pendente' || ficha.status === 'rejeitado') && (
                <button
                  type="button"
                  className="bt"
                  disabled={acao.enviando}
                  onClick={async () => {
                    const ok = await agir(
                      ficha.id,
                      String(ficha.id),
                      'PATCH',
                      { status: 'aprovado' },
                      `${ficha.nome ?? `Voluntário nº ${ficha.id}`} aprovado no painel.`,
                    )
                    if (ok) setModal(null)
                  }}
                >
                  Aprovar
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
      {modal?.tipo === 'rejeitar' && (
        <Rejeitar
          v={modal.v}
          erro={acao.erro}
          enviando={acao.enviando}
          fechar={() => setModal(null)}
          rejeitar={async (motivo_rejeicao) => {
            const ok = await agir(
              modal.v.id,
              String(modal.v.id),
              'PATCH',
              { status: 'rejeitado', motivo_rejeicao },
              `Inscrição de ${modal.v.nome ?? `voluntário nº ${modal.v.id}`} recusada.`,
            )
            if (ok) setModal(null)
          }}
        />
      )}
      {modal?.tipo === 'desativar' && (
        <Modal titulo={`Excluir o cadastro de ${modal.v.nome}?`} aoFechar={() => setModal(null)}>
          <p>
            Use quando a pessoa pedir para sair da plataforma. Nome, telefone, senha, localização e
            interesses são apagados e a conta fica inativa. Os relatos que ela fez continuam guardados, sem
            o nome.
          </p>
          <p className="sec">Não dá para desfazer.</p>
          <Erro>{acao.erro}</Erro>
          <div className="lin rodape">
            <button type="button" className="bt sec2" onClick={() => setModal({ tipo: 'ficha', v: modal.v })}>
              Voltar
            </button>
            <button
              type="button"
              className="bt perigo"
              disabled={acao.enviando}
              onClick={async () => {
                const ok = await agir(
                  modal.v.id,
                  `${modal.v.id}/desativar`,
                  'POST',
                  undefined,
                  'Cadastro excluído.',
                )
                if (ok) setModal(null)
              }}
            >
              {acao.enviando ? 'Excluindo…' : 'Excluir cadastro'}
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
  enviando,
  rejeitar,
  fechar,
}: {
  v: Voluntario
  erro: string | null
  enviando: boolean
  rejeitar: (motivo: string) => Promise<void>
  fechar: () => void
}) {
  const [motivo, setMotivo] = useState('')
  return (
    <Modal titulo={`Recusar ${v.nome}`} aoFechar={fechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const limpo = motivo.trim()
          if (limpo) void rejeitar(limpo)
        }}
      >
        <Campo
          rotulo="Motivo da recusa"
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
          <button className="bt" disabled={enviando || !motivo.trim()}>
            Recusar cadastro
          </button>
          <button type="button" className="bt sec2" onClick={fechar}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  )
}
