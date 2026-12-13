import { Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { DadosIniciaisContexto, type DadosIniciais } from './comum/dadosIniciais.ts'
import Publica from './paginas/Publica.tsx'

/** Páginas públicas que saem prontas do servidor (SSR), com os números e o boletim. */
export const PUBLICAS = ['/', '/transparencia', '/como-funciona', '/participar']

/** Rotas da API que a página pública lê; vão no HTML para o navegador não buscar de novo. */
export const ROTAS_DA_API = ['/transparencia', '/transparencia/insights']

export function render(url: string, dados: DadosIniciais) {
  return renderToString(
    <StaticRouter location={url}>
      <DadosIniciaisContexto.Provider value={dados}>
        {/* Mesma fronteira de Suspense de Rotas (App.tsx), para a hidratação bater */}
        <Suspense fallback={<p className="sec">Carregando…</p>}>
          <Publica />
        </Suspense>
      </DadosIniciaisContexto.Provider>
    </StaticRouter>,
  )
}
