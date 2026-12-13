import { useEffect, useRef, useState } from 'react'

/**
 * Gráfico de rosca em SVG, sem biblioteca. Os pedaços crescem quando a rosca aparece na
 * tela; no servidor (SSR) e sem IntersectionObserver já vem desenhada.
 */
export function Rosca({
  partes,
  centro,
  legenda,
  rotulo,
}: {
  partes: { valor: number; cor: string }[]
  centro: number
  legenda: string
  rotulo: string
}) {
  const total = partes.reduce((s, p) => s + p.valor, 0)
  const [cheio, setCheio] = useState(true)
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const el = ref.current
    if (
      !el ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return
    setCheio(false)
    const observador = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        observador.disconnect()
        requestAnimationFrame(() => setCheio(true))
      },
      { threshold: 0.4 },
    )
    observador.observe(el)
    const garantia = window.setTimeout(() => setCheio(true), 4000)
    return () => {
      observador.disconnect()
      clearTimeout(garantia)
    }
  }, [total])

  // Circunferência 100: cada pedaço usa a porcentagem direto no dasharray
  const pcts = partes.map((p) => (total ? (p.valor / total) * 100 : 0))
  const inicios = pcts.map((_, i) => pcts.slice(0, i).reduce((s, x) => s + x, 0))
  return (
    <svg ref={ref} className="rosca" viewBox="0 0 42 42" role="img" aria-label={rotulo}>
      <circle cx="21" cy="21" r="15.915" className="rosca-fundo" />
      {total > 0 &&
        partes.map((p, i) => {
          const pct = pcts[i]
          const inicio = inicios[i]
          return (
            <circle
              key={i}
              cx="21"
              cy="21"
              r="15.915"
              className="rosca-pedaco"
              stroke={p.cor}
              strokeDasharray={`${cheio ? pct : 0} ${100 - (cheio ? pct : 0)}`}
              strokeDashoffset={25 - inicio}
            />
          )
        })}
      <text x="21" y="21" className="rosca-numero">{centro}</text>
      <text x="21" y="26.5" className="rosca-legenda">{legenda}</text>
    </svg>
  )
}
