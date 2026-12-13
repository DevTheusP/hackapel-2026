// Embute o Leaflet (BSD-2) no app: o mapa abre numa WebView sem baixar código da internet.
import { readFileSync, writeFileSync } from 'node:fs';

const pasta = new URL('../node_modules/leaflet/', import.meta.url);
const ler = (arquivo) => readFileSync(new URL(arquivo, pasta), 'utf8');
const js = ler('dist/leaflet.js').replace(/\/\/# sourceMappingURL.*/, '').replaceAll('</script', '<\\/script');
writeFileSync(
  new URL('../src/mapa/leaflet.gerado.ts', import.meta.url),
  `// Gerado por scripts/gerar-leaflet.mjs. Não edite à mão. Leaflet 1.9.4, licença BSD-2-Clause.
export const LEAFLET_JS = ${JSON.stringify(js)};
export const LEAFLET_CSS = ${JSON.stringify(ler('dist/leaflet.css'))};
`,
);
