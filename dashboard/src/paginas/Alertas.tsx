import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/cliente.ts'
import type { Alertas as Dados, Aviso, Zona, Zonas } from '../api/tipos.ts'
import { ACAO, data } from '../comum/textos.ts'
import { Erro, Espera, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

export default function Alertas() {
  const { dados, erro } = useDados<Dados>('/alertas', 60000)
  const { dados: zonas } = useDados<Zonas>('/zonas')
  return (
    <>
      <Topo titulo="Alertas" />
      {!dados ? (
        <Espera erro={erro} />
      ) : (
        <div className="dois alertas">
          <section>
            <h2>Avisos do INMET para Pelotas</h2>
            {dados.fonte === 'indisponivel' && (
              <Erro>O INMET não respondeu. Consulte alertas2.inmet.gov.br.</Erro>
            )}
            {dados.fonte === 'inmet' && !dados.avisos.length && (
              <Vazio>Nenhum aviso em vigor para Pelotas.</Vazio>
            )}
            {dados.avisos.map((a) => (
              <CartaoAviso
                key={a.codigo}
                a={a}
                zonas={zonas?.features.map((f) => f.properties) ?? []}
              />
            ))}
            <p className="sec">Fonte: INMET. Consultado em {data(dados.atualizado_em)}.</p>
          </section>
          <section className="bloco">
            <h2>Nível do canal</h2>
            {dados.nivel_canal ? (
              <>
                <p className="num">
                  {dados.nivel_canal.nivel_m.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} m
                </p>
                <p className="sec">
                  Medido em {data(dados.nivel_canal.atualizado_em)}. Fonte:{' '}
                  {dados.nivel_canal.fonte}.
                </p>
              </>
            ) : (
              <p className="sec">A medição não está disponível agora.</p>
            )}
          </section>
        </div>
      )}
    </>
  )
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
            const r = await api<{ chamado_id: number }>('/alertas/chamado', 'POST', {
              codigo: a.codigo,
              zona_id: Number(zona),
            })
            void navegar(`/admin/chamados/${r.chamado_id}`)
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
