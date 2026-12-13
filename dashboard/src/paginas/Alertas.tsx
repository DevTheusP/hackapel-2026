import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/cliente.ts'
import type { Alertas as Dados, Aviso, Zona, Zonas } from '../api/tipos.ts'
import { ACAO, avisoDoRecebido, data, dataCurta } from '../comum/textos.ts'
import { Erro, Espera, Modal, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

export default function Alertas() {
  const { dados: ultimaConsulta, erro } = useDados<Dados>('/alertas', 60000)
  // Não ofereça uma ação sobre um alerta antigo se a atualização falhou.
  const dados = erro ? undefined : ultimaConsulta
  const { dados: zonas } = useDados<Zonas>('/zonas')
  const [selecionado, selecionar] = useState<string | null>(null)
  const aviso = dados?.avisos.find(a => a.codigo === selecionado)
  return (
    <>
      <Topo titulo="Alertas">
        <button className="bt" onClick={() => selecionar('')}>Consultar alertas</button>
      </Topo>
      <section className="quadro alertas-inmet">
        {!dados ? <Espera erro={erro} /> : (
          <>
            <table>
              <thead><tr><th>Título</th><th>Área</th><th>Início</th><th>Situação</th></tr></thead>
              <tbody>
                {dados.avisos.map(a => (
                  <tr key={a.codigo} className="clicavel" onClick={() => selecionar(a.codigo)}>
                    <td><button className="titulo-aviso">{a.descricao}</button></td>
                    <td>Pelotas</td>
                    <td>{dataCurta(a.inicio)}</td>
                    <td><span className="situacao">{a.severidade ?? 'Ativo'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <EstadoDosAvisos dados={dados} />
          </>
        )}
      </section>
      {selecionado !== null && (
        <Modal titulo="Alertas do INMET" aoFechar={() => selecionar(null)}>
          {!dados ? <Espera erro={erro} /> : (
            <>
              <p className="sec">Última consulta ao INMET em {data(dados.atualizado_em)}.</p>
              <EstadoDosAvisos dados={dados} />
              {dados.avisos.length > 0 && (
                <select aria-label="Aviso" value={selecionado} onChange={e => selecionar(e.target.value)}>
                  <option value="">Selecione um aviso para abrir um chamado</option>
                  {dados.avisos.map(a => <option key={a.codigo} value={a.codigo}>{a.descricao}</option>)}
                </select>
              )}
              {aviso && <CartaoAviso key={aviso.codigo} a={aviso} zonas={zonas?.features.map(f => f.properties) ?? []} />}
              <h3>Nível do canal</h3>
              {dados.nivel_canal ? (
                <p>{dados.nivel_canal.nivel_m.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} m
                  {' · '}{dados.nivel_canal.fonte} · {data(dados.nivel_canal.atualizado_em)}</p>
              ) : <p>A medição não está disponível agora.</p>}
            </>
          )}
          <button className="bt sec2" onClick={() => selecionar(null)}>Fechar</button>
        </Modal>
      )}
    </>
  )
}

function EstadoDosAvisos({ dados }: { dados: Dados }) {
  if (dados.fonte === 'indisponivel') {
    return (
      <p className="sem-avisos" role="alert">
        INMET indisponível.{' '}
        <a href="https://alertas2.inmet.gov.br/" target="_blank" rel="noreferrer">
          Consultar o portal do INMET
        </a>
      </p>
    )
  }
  if (dados.avisos.length) return null
  return <p className="sem-avisos">Nenhum aviso em vigor para Pelotas.</p>
}

function CartaoAviso({ a, zonas }: { a: Aviso; zonas: Zona[] }) {
  const [zona, setZona] = useState('')
  const navegar = useNavigate()
  const { enviando, erro, executar } = useAcao()
  return (
    <article className="bloco aviso" style={{ borderLeftColor: a.aviso_cor ?? undefined }}>
      <h3>
        {a.descricao}
        {a.severidade && `: ${a.severidade.toLowerCase()}`}
      </h3>
      <p>
        De {data(a.inicio)} até {data(a.fim)}
      </p>
      {a.riscos.map((r) => (
        <p key={r}>{r}</p>
      ))}
      {a.instrucoes.length > 0 && (
        <details>
          <summary>Instruções</summary>
          <ul>
            {a.instrucoes.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </details>
      )}
      <form
        className="lin"
        onSubmit={(e) => {
          e.preventDefault()
          void executar(async () => {
            const r = await api<{ busca_ativa_criados: number; busca_ativa_existentes: number }>(
              '/alertas/chamado',
              'POST',
              { codigo: a.codigo, zona_id: Number(zona) },
            )
            void navegar('/admin/chamados', {
              state: { aviso: avisoDoRecebido(r.busca_ativa_criados + r.busca_ativa_existentes) },
            })
          })
        }}
      >
        <select
          required
          aria-label="Zona atingida"
          value={zona}
          onChange={(e) => setZona(e.target.value)}
        >
          <option value="">Escolha a zona atingida</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nome} ({z.vulneraveis} pessoas)
            </option>
          ))}
        </select>
        <button className="bt" disabled={enviando}>
          Abrir chamado e busca ativa
        </button>
      </form>
      <p className="sec">Ação: {ACAO[a.acao_sugerida]}</p>
      <Erro>{erro}</Erro>
    </article>
  )
}
