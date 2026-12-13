import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api/cliente.ts'
import type { ChamadoDetalhe as Detalhe } from '../../api/tipos.ts'
import { EtiquetasPessoa } from '../../comum/EtiquetasPessoa.tsx'
import { COR_RESULTADO, estaAberto, plural, RESULTADO, separarMotivos, situacaoGrave } from '../../comum/textos.ts'
import { SeloStatus } from '../../comum/ui.tsx'

type EstadoBusca = 'sem_voluntario' | 'em_campo' | 'encaminhadas' | 'encerradas'

function ehDetalhe(v: unknown): v is Detalhe {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Detalhe).id === 'number')
}

function textoRelatos(det: Detalhe | undefined): string | null {
  if (!det) return null
  if (!det.relatos.length) return 'Nenhum relato ainda'
  return plural(det.relatos.length, 'relato recebido', 'relatos recebidos')
}

function voluntariosDaBusca(det: Detalhe | undefined): string[] {
  if (!det) return []
  const nomes = [
    ...det.interessados.map((i) => i.nome),
    ...det.relatos.map((r) => r.voluntario_nome),
  ].filter(Boolean)
  return [...new Set(nomes)]
}

export function BuscaAtiva({
  c,
  enviando,
  refazer,
}: {
  c: Detalhe
  enviando: boolean
  refazer: (raio?: number) => void
}) {
  const [raio, setRaio] = useState(String(c.raio_m ?? ''))
  const [detalhes, setDetalhes] = useState<Record<number, Detalhe>>({})

  const ids = c.vulneraveis.map((v) => v.chamado_id)
  const chave = c.vulneraveis
    .map((v) => `${v.chamado_id}:${v.chamado_status}:${v.enviado}:${v.sem_atendimento}`)
    .join(',')

  useEffect(() => {
    if (!ids.length) return
    let ativo = true
    const carregar = async () => {
      const lista = await Promise.all(
        ids.map((id) =>
          api<Detalhe>(`/chamados/${id}`)
            .then((d) => (ehDetalhe(d) ? d : null))
            .catch(() => null),
        ),
      )
      if (!ativo) return
      const mapa: Record<number, Detalhe> = {}
      for (const d of lista) if (d) mapa[d.id] = d
      if (Object.keys(mapa).length) setDetalhes((ant) => ({ ...ant, ...mapa }))
    }
    void carregar()
    const t = setInterval(() => void carregar(), 5000)
    return () => {
      ativo = false
      clearInterval(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  const onde =
    c.local_tipo === 'ponto'
      ? `num raio de ${c.raio_m} m`
      : c.local_tipo === 'rua'
        ? `a até ${c.raio_m} m da rua`
        : c.local_tipo === 'bairro'
          ? 'no bairro'
          : 'na zona'

  const contagem: Record<EstadoBusca, number> = {
    sem_voluntario: 0,
    em_campo: 0,
    encaminhadas: 0,
    encerradas: 0,
  }
  const itens = c.vulneraveis.map((v) => {
    const det = detalhes[v.chamado_id]
    const status = det?.status ?? v.chamado_status
    const aberto = estaAberto(status)
    const resultado = det?.resultado ?? null
    const voluntarios = voluntariosDaBusca(det)
    const relatoTexto = textoRelatos(det)
    const estado: EstadoBusca =
      status === 'encaminhado'
        ? 'encaminhadas'
        : !aberto
          ? 'encerradas'
          : status === 'em_andamento' || voluntarios.length > 0 || (det?.relatos.length ?? 0) > 0
          ? 'em_campo'
          : 'sem_voluntario'
    contagem[estado]++
    return { v, det, status, aberto, resultado, voluntarios, relatoTexto, estado }
  })

  const total = itens.length || c.busca_ativa_total
  const parte = (n: number) => (total ? `${(100 * n) / total}%` : '0%')

  return (
    <section className="bloco">
      <h2>Busca ativa</h2>
      <p className="num">
        {c.busca_ativa_total}{' '}
        <small>
          {c.busca_ativa_total === 1 ? 'morador fora do digital' : 'moradores fora do digital'} {onde}
        </small>
      </p>
      {total > 0 && (
        <div className="progresso" aria-label="Progresso da busca ativa">
          <div className="barra" aria-hidden="true" style={{ background: '#e2e6f3' }}>
            <i className="verde" style={{ width: parte(contagem.encerradas) }} />
            <i style={{ width: parte(contagem.encaminhadas), background: 'var(--acao)' }} />
            <i className="azul" style={{ width: parte(contagem.em_campo) }} />
          </div>
          <div className="sec" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', marginTop: 6, fontSize: 14 }}>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: '#c5cde6' }} />
              Sem voluntário: {contagem.sem_voluntario}
            </span>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--azul)' }} />
              Em campo: {contagem.em_campo}
            </span>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--acao)' }} />
              <strong style={{ color: 'var(--tinta)' }}>Encaminhadas à Defesa Civil: {contagem.encaminhadas}</strong>
            </span>
            <span className="lin" style={{ gap: 5 }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--verde)' }} />
              Encerradas: {contagem.encerradas}
            </span>
          </div>
        </div>
      )}
      <ul className="lista">
        {itens.map(({ v, det, status, aberto, resultado, voluntarios, relatoTexto }) => (
          <li
            key={v.id}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 8,
              alignItems: 'stretch',
              paddingBlock: 14,
            }}
          >
            <div className="lin entre">
              <Link to={`/admin/chamados/${v.chamado_id}`}>
                {v.nome}
                {v.idade !== null && `, ${v.idade} anos`}
              </Link>
              <span className="lin">
                {v.sem_atendimento && aberto && <span className="selo amarelo">Ninguém atendeu</span>}
                {!v.enviado && <span className="selo amarelo">Esperando aprovação</span>}
                {resultado && (
                  <span className={`selo ${COR_RESULTADO[resultado]}`}>Voluntário: {RESULTADO[resultado]}</span>
                )}
                <SeloStatus status={status} />
              </span>
            </div>
            <div className="sec">
              {det ? (
                <>
                  {voluntarios.length ? `Voluntário: ${voluntarios.join(', ')}` : 'Sem voluntário ainda'}
                  {relatoTexto && ` · ${relatoTexto}`}
                </>
              ) : (
                v.endereco
              )}
            </div>
            {aberto && v.prioridade && v.prioridade.motivos.length > 0 && (
              <ul className="motivos" aria-label="Motivos da prioridade">
                {v.prioridade.nivel === 'vida' && <li className="selo laranja">Prioridade máxima</li>}
                {v.prioridade.nivel === 'alta' && <li className="selo amarelo">Prioridade alta</li>}
                {separarMotivos(v.prioridade.motivos).situacao.filter(situacaoGrave).map((m) => (
                  <li key={m} className="motivo grave">
                    {m}
                  </li>
                ))}
              </ul>
            )}
            <EtiquetasPessoa pessoa={v.pessoa} />
          </li>
        ))}
      </ul>
      {c.raio_m !== null && estaAberto(c.status) && (
        <form
          className="lin"
          onSubmit={(e) => {
            e.preventDefault()
            refazer(Number(raio))
          }}
        >
          <label>
            Raio (m){' '}
            <input
              className="curto"
              type="number"
              required
              min={10}
              max={5000}
              value={raio}
              onChange={(e) => setRaio(e.target.value)}
            />
          </label>
          <button className="bt sec2" disabled={enviando}>
            Buscar de novo
          </button>
        </form>
      )}
      {c.raio_m === null && estaAberto(c.status) && (
        // Bairro e zona usam o polígono: só procura quem foi cadastrado depois
        <button className="bt sec2" disabled={enviando} onClick={() => refazer()}>
          Buscar de novo {onde}
        </button>
      )}
    </section>
  )
}
