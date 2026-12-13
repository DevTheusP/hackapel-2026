import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/cliente.ts'
import type { Acao, ChamadoDetalhe, Configuracao, Zonas } from '../api/tipos.ts'
import BuscaPessoa from '../comum/BuscaPessoa.tsx'
import Mapa from '../comum/Mapa.tsx'
import { ACAO, avisoDoRecebido, maiuscula } from '../comum/textos.ts'
import { Campo, Erro, Espera, Topo } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

export default function NovoChamado() {
  const { dados: config, erro } = useDados<Configuracao>('/configuracoes')
  const { dados: zonas } = useDados<Zonas>('/zonas')
  return (
    <>
      <Topo titulo="Criar chamado" voltar={{ para: '/admin/chamados', rotulo: 'Chamados' }} />
      {config && zonas ? <Formulario config={config} zonas={zonas} /> : <Espera erro={erro} />}
    </>
  )
}

function Formulario({ config, zonas }: { config: Configuracao; zonas: Zonas }) {
  const navegar = useNavigate()
  const acao = useAcao()
  const [categoria, setCategoria] = useState(config.categorias[0].nome)
  const [acaoEscolhida, setAcao] = useState<Acao | null>(null)
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [ponto, setPonto] = useState<{ lat: number; lon: number } | null>(null)
  const [rua, setRua] = useState('')
  const [numero, setNumero] = useState('')
  const [bairro, setBairro] = useState('')
  const [zona, setZona] = useState('')
  const [buscar, setBuscar] = useState(true)
  const [raio, setRaio] = useState(String(config.busca_ativa_raio_m))
  const [liberado, setLiberado] = useState('')
  const [pessoa, setPessoa] = useState<{ id: number; nome: string; protocolo: string } | null>(null)

  const { dados: ruas } = useDados<{ ruas: string[] }>(
    rua.trim().length > 2 ? `/locais?busca=${encodeURIComponent(rua)}` : null,
  )
  const { dados: bairros } = useDados<{ bairros: string[] }>(
    bairro.trim().length > 2 ? `/locais?busca=${encodeURIComponent(bairro)}` : null,
  )
  const padrao = config.categorias.find((c) => c.nome === categoria)?.acao ?? 'checagem_pos_evento'
  const temLocal = Boolean(ponto || rua.trim() || bairro.trim() || zona)

  const poligonos = useMemo(
    () =>
      zonas.features.map((f) => ({
        chave: String(f.properties.id),
        area: f.geometry,
        tipo: 'zona' as const,
      })),
    [zonas],
  )
  const pontos = useMemo(
    () =>
      ponto ? [{ chave: 'p', ...ponto, linhas: ['Local do chamado'], cor: '#b93c0a', forma: 'chamado' as const }] : [],
    [ponto],
  )

  return (
    <form
      className="dois"
      onSubmit={(e) => {
        e.preventDefault()
        void acao.executar(async () => {
          const criado = await api<ChamadoDetalhe>('/chamados', 'POST', {
            categoria,
            titulo,
            descricao,
            acao: acaoEscolhida ?? padrao,
            vulneravel_id: pessoa?.id ?? null,
            gerar_busca_ativa: buscar,
            raio_m: Number(raio) || null,
            liberado_em: liberado ? new Date(liberado).toISOString() : null,
            local: temLocal
              ? { ...ponto, rua, numero, bairro, zona_id: zona ? Number(zona) : null }
              : null,
          })
          // Chamado ligado a uma pessoa aparece no painel; o de uma área só gera as buscas ativas
          if (criado.vulneravel_id) void navegar(`/admin/chamados/${criado.id}`)
          else
            void navegar('/admin/chamados', {
              state: {
                aviso: avisoDoRecebido(
                  criado.busca_ativa_total,
                  criado.busca_ativa_aguardando_aprovacao,
                  temLocal && !criado.local_tipo,
                ),
              },
            })
        })
      }}
    >
      <div>
        <Campo rotulo="Categoria">
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            {config.categorias.map((c) => (
              <option key={c.nome} value={c.nome}>
                {maiuscula(c.nome)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Título">
          <input
            required
            maxLength={160}
            placeholder="Ex.: Alagamento na Rua X"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </Campo>
        <Campo rotulo="Descrição">
          <textarea
            rows={4}
            maxLength={4000}
            placeholder="O que aconteceu, o que precisa ser feito e cuidados para quem for"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </Campo>
        <Campo rotulo="O que o voluntário deve fazer" ajuda="Vem da categoria, mas dá para trocar.">
          <select value={acaoEscolhida ?? padrao} onChange={(e) => setAcao(e.target.value as Acao)}>
            {Object.entries(ACAO).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </Campo>
        <Campo
          rotulo="Liberado a partir de (opcional)"
          ajuda="Data e hora em que é seguro ir. Depois de tempestade: fim do evento + período de segurança."
        >
          <input
            type="datetime-local"
            value={liberado}
            onChange={(e) => setLiberado(e.target.value)}
          />
        </Campo>
        <div className="campo">
          <span className="rot">Morador fora do digital (opcional)</span>
          {pessoa ? (
            <span className="lin">
              {pessoa.nome} ({pessoa.protocolo})
              <button type="button" className="liso" onClick={() => setPessoa(null)}>
                Tirar
              </button>
            </span>
          ) : (
            <BuscaPessoa aoEscolher={setPessoa} />
          )}
        </div>
      </div>
      <div>
        <div className="campo">
          <span className="rot">Local (opcional)</span>
          <span className="sec">
            Marque no mapa, ou informe só a rua, só o bairro ou só a zona. Sem local, não há busca
            ativa.
          </span>
        </div>
        <Mapa
          pontos={pontos}
          poligonos={poligonos}
          enquadrar="zonas"
          aoClicar={(lat, lon) => setPonto({ lat, lon })}
        />
        {ponto && (
          <p>
            Ponto marcado. Ele vale mais que rua, bairro e zona.{' '}
            <button type="button" className="liso" onClick={() => setPonto(null)}>
              Tirar o ponto
            </button>
          </p>
        )}
        <div className="linha">
          <Campo rotulo="Rua">
            <input list="ruas" value={rua} onChange={(e) => setRua(e.target.value)} />
            <datalist id="ruas">{ruas?.ruas.map((r) => <option key={r} value={r} />)}</datalist>
          </Campo>
          <Campo rotulo="Número">
            <input value={numero} onChange={(e) => setNumero(e.target.value)} />
          </Campo>
        </div>
        <div className="linha">
          <Campo rotulo="Bairro">
            <input list="bairros" value={bairro} onChange={(e) => setBairro(e.target.value)} />
            <datalist id="bairros">
              {bairros?.bairros.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </Campo>
          <Campo rotulo="Zona">
            <select value={zona} onChange={(e) => setZona(e.target.value)}>
              <option value="">Nenhuma</option>
              {zonas.features.map(({ properties: z }) => (
                <option key={z.id} value={z.id}>
                  {z.nome}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <label className="marcar">
          <input type="checkbox" checked={buscar} onChange={(e) => setBuscar(e.target.checked)} />
          Buscar moradores fora do digital por perto
        </label>
        {buscar && (
          <Campo
            rotulo="Raio da busca (m)"
            ajuda={`Padrão: ${config.busca_ativa_raio_m}. Vale para ponto e rua; bairro e zona usam a área inteira.`}
          >
            <input
              type="number"
              min={10}
              max={5000}
              value={raio}
              onChange={(e) => setRaio(e.target.value)}
            />
          </Campo>
        )}
        <Erro>{acao.erro}</Erro>
        <button className="bt" disabled={acao.enviando}>
          {acao.enviando ? 'Criando…' : 'Criar chamado'}
        </button>
      </div>
    </form>
  )
}
