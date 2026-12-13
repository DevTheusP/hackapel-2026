import { useState } from 'react'
import { api } from '../api/cliente.ts'
import type { Acao, Configuracao } from '../api/tipos.ts'
import { ACAO } from '../comum/textos.ts'
import { Campo, Erro, Espera, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

export default function Configuracoes() {
  const { dados, erro } = useDados<Configuracao>('/configuracoes')
  return (
    <>
      <Topo titulo="Configurações" voltar={{ para: '/admin/chamados', rotulo: 'Voltar' }} />
      {dados ? <Formulario inicial={dados} /> : <Espera erro={erro} />}
    </>
  )
}

function Formulario({ inicial }: { inicial: Configuracao }) {
  const [c, setC] = useState(inicial)
  const [salvo, setSalvo] = useState(false)
  const { enviando, erro, executar } = useAcao()
  const mudar = (parte: Partial<Configuracao>) => {
    setSalvo(false)
    setC({ ...c, ...parte })
  }
  const mudarCategoria = (i: number, parte: Partial<Configuracao['categorias'][0]>) =>
    mudar({ categorias: c.categorias.map((x, j) => (j === i ? { ...x, ...parte } : x)) })

  return (
    <form
      className="formulario"
      onSubmit={(e) => {
        e.preventDefault()
        void executar(async () => {
          setC(await api<Configuracao>('/configuracoes', 'PUT', c))
          setSalvo(true)
        })
      }}
    >
      <section className="bloco">
        <h2>Busca ativa</h2>
        <Campo
          rotulo="Raio geral da busca (m)"
          ajuda="Distância em volta do ponto ou da rua do chamado. Vale para as categorias sem raio próprio (abaixo). Cada chamado pode trazer o seu."
        >
          <input
            className="curto"
            type="number"
            required
            min={10}
            max={5000}
            value={c.busca_ativa_raio_m || ''}
            onChange={(e) => mudar({ busca_ativa_raio_m: Number(e.target.value) })}
          />
        </Campo>
        <Campo
          rotulo="Intervalo entre visitas (dias)"
          ajuda="Não mandar nova busca ativa para quem foi visto há menos de X dias (resolvido ou não resolvido). Inconclusivo não conta. 0 = sempre manda."
        >
          <input
            className="curto"
            type="number"
            required
            min={0}
            max={365}
            value={c.reatendimento_dias ?? 0}
            onChange={(e) => mudar({ reatendimento_dias: Number(e.target.value) })}
          />
        </Campo>
        <fieldset>
          <legend>Envio para os voluntários</legend>
          <label className="marcar">
            <input
              type="radio"
              name="envio"
              checked={c.busca_ativa_automatica}
              onChange={() => mudar({ busca_ativa_automatica: true })}
            />
            Automático: a busca ativa vai direto para o app
          </label>
          <label className="marcar">
            <input
              type="radio"
              name="envio"
              checked={!c.busca_ativa_automatica}
              onChange={() => mudar({ busca_ativa_automatica: false })}
            />
            Com aprovação: a Defesa Civil confere antes
          </label>
        </fieldset>
      </section>
      <section className="bloco">
        <h2>Categorias: o que o voluntário faz e o raio de cada uma</h2>
        <p className="sec">Raio vazio: usa o raio geral.</p>
        {c.categorias.map((cat, i) => (
          <div key={i} className="linha categoria">
            <input
              required
              aria-label={`Nome da categoria ${i + 1}`}
              maxLength={60}
              value={cat.nome}
              onChange={(e) => mudarCategoria(i, { nome: e.target.value })}
            />
            <select
              aria-label={`Ação da categoria ${cat.nome}`}
              value={cat.acao}
              onChange={(e) => mudarCategoria(i, { acao: e.target.value as Acao })}
            >
              {Object.entries(ACAO).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
            <input
              className="curto"
              type="number"
              min={10}
              max={5000}
              placeholder="Raio geral"
              aria-label={`Raio da categoria ${cat.nome} (m)`}
              title="Raio da busca ativa desta categoria, em metros"
              value={cat.raio_m ?? ''}
              onChange={(e) => mudarCategoria(i, { raio_m: e.target.value ? Number(e.target.value) : null })}
            />
            <button
              type="button"
              className="liso"
              disabled={c.categorias.length === 1}
              onClick={() => mudar({ categorias: c.categorias.filter((_, j) => j !== i) })}
            >
              Tirar
            </button>
          </div>
        ))}
        <button
          type="button"
          className="liso"
          onClick={() =>
            mudar({ categorias: [...c.categorias, { nome: '', acao: 'checagem_pos_evento', raio_m: null }] })
          }
        >
          Incluir categoria
        </button>
      </section>
      <Erro>{erro}</Erro>
      <div className="lin">
        <button className="bt" disabled={enviando}>
          Salvar
        </button>
        {salvo && <span role="status">Salvo. Vale para os próximos chamados.</span>}
      </div>
    </form>
  )
}
