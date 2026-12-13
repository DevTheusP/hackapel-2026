import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api/cliente.ts'
import type { VulneravelDetalhe as Detalhe } from '../api/tipos.ts'
import { data, ORIGEM } from '../comum/textos.ts'
import { Erro, Espera, Modal, SeloStatus, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

const simNao = (v: boolean | null) => (v === null ? 'Não sei' : v ? 'Sim' : 'Não')
const QUEM = { familia: 'Família', vizinho: 'Vizinho', voluntario: 'Voluntário' }

/** Telefone que liga com um toque; o do seed tem X no lugar dos dígitos e fica como texto. */
export function Telefone({ numero }: { numero: string }) {
  const digitos = numero.replace(/\D/g, '')
  if (/[a-z]/i.test(numero) || digitos.length < 8) return <>{numero}</>
  return <a href={`tel:+55${digitos.replace(/^0+/, '')}`}>{numero}</a>
}

export default function VulneravelDetalhe() {
  const { id } = useParams()
  const { dados: v, erro, recarregar } = useDados<Detalhe>(`/vulneraveis/${id}`)
  const [excluindo, setExcluindo] = useState(false)
  const [inativando, setInativando] = useState(false)
  const navegar = useNavigate()
  const acao = useAcao()
  if (!v) return <Espera erro={erro} />

  return (
    <>
      <Topo titulo={v.nome}>
        {v.status === 'ativo' && (
          <button className="bt sec2" onClick={() => setInativando(true)}>
            Inativar
          </button>
        )}
        <button className="bt sec2" onClick={() => setExcluindo(true)}>
          Excluir a pedido
        </button>
      </Topo>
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
      {!excluindo && !inativando && <Erro>{acao.erro}</Erro>}
      <div className="dois">
        <section className="bloco">
          <dl>
            <dt>Idade</dt>
            <dd>{v.idade ?? 'Não informada'}</dd>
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
            <dt>Contato (familiar ou vizinho)</dt>
            <dd>{v.contato_referencia ? <Telefone numero={v.contato_referencia} /> : 'Não informado'}</dd>
            <dt>Cadastro</dt>
            <dd>
              {v.protocolo}, {data(v.criado_em)}, por {QUEM[v.cadastrado_por].toLowerCase()}
            </dd>
          </dl>
        </section>
        <section>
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
    </>
  )
}
