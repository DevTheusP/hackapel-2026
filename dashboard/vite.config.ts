/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const API = process.env.API_URL ?? 'http://localhost:8000'

type Entrada = {
  render: (url: string, dados: Record<string, unknown>) => string
  PUBLICAS: string[]
  ROTAS_DA_API: string[]
}

/** Busca na API o que a página pública mostra. Fonte fora do ar não derruba a página. */
async function buscar(rotas: string[]) {
  const dados: Record<string, unknown> = {}
  await Promise.all(
    rotas.map(async (rota) => {
      try {
        const r = await fetch(`${API}/api${rota}`, { signal: AbortSignal.timeout(2500) })
        if (r.ok) dados[rota] = await r.json()
      } catch {
        // sem o dado, o navegador busca sozinho depois
      }
    }),
  )
  return dados
}

/**
 * SSR da página pública (/, /transparencia, /como-funciona, /participar): o servidor
 * busca os números e o boletim na API e devolve o HTML pronto; o React hidrata no navegador.
 * O painel (/admin) continua só no navegador. Se algo falhar, cai na página comum (SPA).
 */
function paginaPublicaNoServidor(): Plugin {
  const middleware =
    (html: (url: string) => Promise<string>, entrada: () => Promise<Entrada>, css = '') =>
    async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      const url = ((req as IncomingMessage & { originalUrl?: string }).originalUrl ?? req.url ?? "/").split("?")[0]
      if (req.method !== 'GET' || !req.headers.accept?.includes('text/html')) return next()
      try {
        const e = await entrada()
        if (!e.PUBLICAS.includes(url)) return next()
        const [modelo, dados] = await Promise.all([html(url), buscar(e.ROTAS_DA_API)])
        const corpo = e.render(url, dados)
        // "<" escapado: o JSON não fecha a tag <script>
        const json = JSON.stringify(dados).replace(/</g, '\\u003c')
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(
          modelo
            .replace('<title>Painel NUPDEC</title>', `<title>NUPDEC Pelotas</title>${css}`)
            .replace(
              '<div id="root"></div>',
              `<div id="root">${corpo}</div><script>window.__NUPDEC__=${json}</script>`,
            ),
        )
      } catch (erro) {
        console.warn('[ssr] página pública sem SSR:', erro)
        next()
      }
    }

  return {
    name: 'nupdec-pagina-publica-ssr',
    configureServer(server) {
      server.middlewares.use(
        middleware(
          (url) => server.transformIndexHtml(url, readFileSync('index.html', 'utf8')),
          () => server.ssrLoadModule('/src/entrada-servidor.tsx') as Promise<Entrada>,
          // Em desenvolvimento o CSS chegaria só com o JS: vai no <head> para não piscar
          '<link rel="stylesheet" href="/src/estilo.css"><link rel="stylesheet" href="/src/paginas/publica.css">',
        ),
      )
    },
    // `npm run build` gera dist/ (navegador) e dist-ssr/ (servidor); `npm run preview` usa os dois
    configurePreviewServer(server) {
      server.middlewares.use(
        middleware(
          async () => readFileSync('dist/index.html', 'utf8'),
          () => import(pathToFileURL(resolve('dist-ssr/entrada-servidor.js')).href) as Promise<Entrada>,
        ),
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), paginaPublicaNoServidor()],
  server: {
    port: 5173,
    strictPort: true,
    // O front sempre chama /api/... (docs/contract.md); a API roda em :8000
    proxy: { '/api': API },
  },
  preview: { proxy: { '/api': API } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setup-testes.ts'],
  },
})
