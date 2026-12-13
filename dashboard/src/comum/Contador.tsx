import { useEffect, useRef, useState } from 'react'

/**
 * Número que "corre" até o valor quando aparece na tela. O servidor (SSR) e o primeiro
 * render já mostram o valor final; sem IntersectionObserver ou com movimento reduzido,
 * fica parado no valor.
 */
export function Contador({ valor }: { valor: number }) {
  const [mostrado, setMostrado] = useState(valor)
  const ref = useRef<HTMLSpanElement>(null)
  const anterior = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (
      !el ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setMostrado(valor)
      return
    }
    let quadro = 0
    let garantia = 0
    const de = anterior.current
    const duracao = 1100
    const correr = () => {
      const inicio = performance.now()
      const passo = (agora: number) => {
        const t = Math.min(1, (agora - inicio) / duracao)
        const suave = 1 - Math.pow(1 - t, 3)
        setMostrado(Math.round(de + (valor - de) * suave))
        if (t < 1) quadro = requestAnimationFrame(passo)
      }
      quadro = requestAnimationFrame(passo)
      // Se a aba não desenhar quadros (segundo plano, navegador lento), o valor certo chega igual
      garantia = window.setTimeout(() => setMostrado(valor), duracao + 150)
      anterior.current = valor
    }
    // Só começa do zero se o número ainda não está na tela; senão corre na hora
    const naTela = el.getBoundingClientRect().top < window.innerHeight
    if (!naTela) setMostrado(de)
    const observador = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        observador.disconnect()
        correr()
      },
      { threshold: 0.4 },
    )
    observador.observe(el)
    return () => {
      observador.disconnect()
      cancelAnimationFrame(quadro)
      clearTimeout(garantia)
    }
  }, [valor])

  return <span ref={ref}>{mostrado.toLocaleString('pt-BR')}</span>
}
