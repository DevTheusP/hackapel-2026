// Gera o PDF do pitch a partir de pitch.html, um slide por página (1280 × 800, 16:10).
// Uso: node entregas/fonte/pitch-html/gerar-pdf.mjs [saída.pdf]
// Precisa do Playwright (playwright-core) e de um Chromium: CHROMIUM=/caminho/do/chrome
import { chromium } from 'playwright-core'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const aqui = dirname(fileURLToPath(import.meta.url))
const saida = resolve(process.argv[2] ?? join(aqui, '../../obrigatorias/2-pitch-final.pdf'))
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined })
const pagina = await navegador.newPage({ viewport: { width: 1280, height: 800 } })
await pagina.goto(pathToFileURL(join(aqui, 'pitch.html')).href)
await pagina.evaluate(() => document.fonts.ready)
await pagina.pdf({ path: saida, width: '1280px', height: '800px', printBackground: true, preferCSSPageSize: true })
await navegador.close()
console.log('PDF:', saida)
