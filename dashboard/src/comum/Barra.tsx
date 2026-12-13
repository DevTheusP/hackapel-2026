import { useEffect, useRef, useState } from 'react'

/**
 * Barra que cresce do zero até o valor quando aparece na tela. O servidor (SSR) e o
 * primeiro render já mostram o tamanho certo; sem IntersectionObserver ou com movimento
 * reduzido, fica parada no valor.
 */
export function Barra({ valor, max, rotulo, texto }: { valor: number; max: number; rotulo: string; texto?: string }) {
  const final = max > 0 ? Math.round((valor / max) * 100) : 0
  const [largura, setLargura] = useState(final)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (
      !el ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setLargura(final)
      return
    }
    setLargura(0)
    const observador = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        observador.disconnect()
        // Um quadro depois do 0, para a transição do CSS ter de onde partir
        requestAnimationFrame(() => setLargura(final))
      },
      { threshold: 0.5 },
    )
    observador.observe(el)
    // Garantia: o tamanho certo aparece mesmo se o navegador não avisar
    const garantia = window.setTimeout(() => setLargura(final), 4000)
    return () => {
      observador.disconnect()
      clearTimeout(garantia)
    }
  }, [final])

  return (
    <div
      ref={ref}
      className="barra"
      role="meter"
      aria-label={rotulo}
      aria-valuenow={valor}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuetext={texto}
    >
      <i style={{ width: `${largura}%` }} />
    </div>
  )
}
