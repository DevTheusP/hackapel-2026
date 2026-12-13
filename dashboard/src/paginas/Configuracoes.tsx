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
          rotulo="Raio da busca (m)"
          ajuda="Distância em volta do ponto ou da rua do chamado. Cada chamado pode trazer o seu."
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
        <h2>Categorias e o que o voluntário faz em cada uma</h2>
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
            mudar({ categorias: [...c.categorias, { nome: '', acao: 'checagem_pos_evento' }] })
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
