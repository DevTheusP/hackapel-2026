import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api/cliente.ts'
import type { VulneravelDetalhe as Detalhe } from '../api/tipos.ts'
import { data, formatarCpf, ORIGEM, telefone } from '../comum/textos.ts'
import { Erro, Espera, Modal, SeloStatus, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

const simNao = (v: boolean | null) => (v === null ? 'Não sei' : v ? 'Sim' : 'Não')

/** Telefone que liga com um toque; o do seed tem X no lugar dos dígitos e fica como texto. */
export function Telefone({ numero }: { numero: string }) {
  const digitos = numero.replace(/\D/g, '')
  if (/[a-z]/i.test(numero) || digitos.length < 8) return <>{numero}</>
  return <a href={`tel:+55${digitos.replace(/^0+/, '').replace(/^55(?=\d{10,11}$)/, '')}`}>{telefone(numero)}</a>
}

/** Apoio da pessoa (vizinho, familiar ou conhecido). Sem nome nem contato, mostra "Sem apoio". */
export function Apoio({ nome, contato }: { nome: string | null; contato: string | null }) {
  if (!nome && !contato) return <span className="sec">Sem apoio</span>
  return (
    <>
      {nome ?? 'Sem nome'}
      {contato && (
        <>
          {' · '}
          <Telefone numero={contato} />
        </>
      )}
    </>
  )
}

export default function VulneravelDetalhe() {
  const { id } = useParams()
  const { dados: v, erro, recarregar } = useDados<Detalhe>(`/vulneraveis/${id}`)
  const [excluindo, setExcluindo] = useState(false)
  const [inativando, setInativando] = useState(false)
  const [recusando, setRecusando] = useState(false)
  const navegar = useNavigate()
  const acao = useAcao()
  if (!v) return <Espera erro={erro} />

  return (
    <>
      <Topo titulo={v.nome} voltar={{ para: '/admin/pessoas', rotulo: 'Moradores' }}>
        {v.status === 'pendente' ? (
          <>
            <button className="bt sec2 perigo" onClick={() => setRecusando(true)}>
              Recusar
            </button>
            <button
              className="bt"
              disabled={acao.enviando}
              onClick={() =>
                void acao.executar(async () => {
                  await api(`/vulneraveis/${v.id}/aprovar`, 'POST')
                  window.dispatchEvent(new Event('pessoas-atualizadas'))
                  await recarregar()
                })
              }
            >
              Aprovar cadastro
            </button>
          </>
        ) : (
          <>
            {v.status === 'ativo' && (
              <button className="bt sec2" onClick={() => setInativando(true)}>
                Inativar
              </button>
            )}
            <button className="bt sec2 perigo" onClick={() => setExcluindo(true)}>
              Excluir cadastro
            </button>
          </>
        )}
      </Topo>
      {v.status === 'pendente' && (
        <div className="destaque">
          <span>
            <strong>Aguardando aprovação.</strong> Cadastro feito por vizinho, familiar ou conhecido.
            Confira os dados: ao aprovar, a pessoa entra no mapa e nas buscas ativas.
          </span>
        </div>
      )}
      {v.status === 'visitado_inativo' && (
        <div className="destaque">
          <span>
            <strong>Inativada</strong> em {data(v.visitado_inativo_em)}
            {v.visitado_inativo_por && ` por ${v.visitado_inativo_por}`}. Está fora do mapa e da
            busca ativa.
          </span>
          <button
            className="bt"
            disabled={acao.enviando}
            onClick={() =>
              void acao.executar(async () => {
                await api(`/vulneraveis/${v.id}/reativar`, 'POST')
                await recarregar()
              })
            }
          >
            Reativar
          </button>
        </div>
      )}
      {!excluindo && !inativando && !recusando && <Erro>{acao.erro}</Erro>}
      <div className="dois">
        <section className="bloco">
          <h2>Dados</h2>
          <dl>
            <dt>Idade</dt>
            <dd>{v.idade ?? 'Não informada'}</dd>
            <dt>CPF</dt>
            <dd>{formatarCpf(v.cpf)}</dd>
            <dt>Endereço</dt>
            <dd>
              {v.endereco}
              {!v.zona_nome
                ? ' (fora das zonas)'
                : !v.endereco.includes(v.zona_nome) && ` (${v.zona_nome})`}
            </dd>
            <dt>Mora sozinha</dt>
            <dd>{simNao(v.mora_sozinho)}</dd>
            <dt>Acamada</dt>
            <dd>{simNao(v.acamado)}</dd>
            <dt>Dificuldade para andar</dt>
            <dd>{simNao(v.mobilidade_reduzida)}</dd>
            <dt>Deficiência</dt>
            <dd>{simNao(v.deficiencia)}</dd>
            <dt>Cuidados no atendimento</dt>
            <dd className="quebra">{v.observacao ?? 'Nenhum'}</dd>
            <dt>Apoio</dt>
            <dd>
              <Apoio nome={v.apoio_nome} contato={v.apoio_contato} />
            </dd>
            <dt>Cadastro</dt>
            <dd>
              {v.protocolo}, {data(v.criado_em)}
            </dd>
          </dl>
        </section>
        <section className="bloco">
          <h2>Chamados desta pessoa</h2>
          <ul className="lista">
            {v.chamados.map((c) => (
              <li key={c.id}>
                <span>
                  <Link to={`/admin/chamados/${c.id}`}>{c.titulo}</Link>
                  <div className="sec">
                    {ORIGEM[c.origem]} · {data(c.criado_em)}
                  </div>
                </span>
                <SeloStatus status={c.status} />
              </li>
            ))}
          </ul>
          {!v.chamados.length && <p className="sec">Nenhum chamado.</p>}
        </section>
      </div>
      {inativando && (
        <Modal titulo={`Inativar ${v.nome}?`} aoFechar={() => setInativando(false)}>
          <p>
            A pessoa sai do mapa e não entra em novas buscas ativas, mas o cadastro continua salvo e
            dá para reativar. Use só depois que a família ou um vizinho confirmar que ela não mora
            mais no endereço. Se ninguém atendeu, não inative: peça nova visita.
          </p>
          <Erro>{acao.erro}</Erro>
          <div className="lin">
            <button
              className="bt"
              disabled={acao.enviando}
              onClick={() =>
                void acao.executar(async () => {
                  await api(`/vulneraveis/${v.id}/inativar`, 'POST')
                  setInativando(false)
                  await recarregar()
                })
              }
            >
              Inativar
            </button>
            <button className="bt sec2" onClick={() => setInativando(false)}>
              Voltar
            </button>
          </div>
        </Modal>
      )}
      {excluindo && (
        <Modal titulo={`Excluir ${v.nome} (${v.protocolo})?`} aoFechar={() => setExcluindo(false)}>
          <p>
            Apaga o cadastro, as buscas ativas, os relatos e os vídeos sobre esta pessoa. Os
            chamados gerais ligados a ela continuam, sem o vínculo. <strong>Não dá para desfazer.</strong>
          </p>
          <Erro>{acao.erro}</Erro>
          <div className="lin">
            <button
              className="bt"
              disabled={acao.enviando}
              onClick={() =>
                void acao.executar(async () => {
                  await api(`/vulneraveis/${v.id}`, 'DELETE')
                  void navegar('/admin/pessoas')
                })
              }
            >
              Excluir para sempre
            </button>
            <button className="bt sec2" onClick={() => setExcluindo(false)}>
              Voltar
            </button>
          </div>
        </Modal>
      )}
      {recusando && (
        <Modal titulo={`Recusar o cadastro de ${v.nome}?`} aoFechar={() => setRecusando(false)}>
          <p>
            O cadastro é apagado na hora e não fica guardado. Se a pessoa precisar, alguém pode
            cadastrar de novo pelo aplicativo.
          </p>
          <p className="sec">Não dá para desfazer.</p>
          <Erro>{acao.erro}</Erro>
          <div className="lin rodape">
            <button className="bt sec2" onClick={() => setRecusando(false)}>
              Voltar
            </button>
            <button
              className="bt perigo"
              disabled={acao.enviando}
              onClick={() =>
                void acao.executar(async () => {
                  await api(`/vulneraveis/${v.id}/recusar`, 'POST')
                  window.dispatchEvent(new Event('pessoas-atualizadas'))
                  void navegar('/admin/pessoas')
                })
              }
            >
              {acao.enviando ? 'Recusando…' : 'Recusar e apagar'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
