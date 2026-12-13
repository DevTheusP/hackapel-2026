// Embute no app o mapa de Pelotas para usar sem internet: MapLibre GL (BSD-3), PMTiles (BSD-3),
// estilo do Protomaps (BSD-3), fontes Noto (OFL-1.1) e o recorte de Pelotas do OpenStreetMap (ODbL).
// O recorte vem de assets/mapa/pelotas.pmtiles. Para refazer (precisa da CLI pmtiles, BSD-3):
//   pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles assets/mapa/pelotas.pmtiles \
//     --bbox=-52.46,-31.83,-52.19,-31.67 --maxzoom=15
// Uso: npm run gerar:mapa
import { readFileSync, writeFileSync } from 'node:fs';
import { layers, namedFlavor } from '@protomaps/basemaps';

const raiz = new URL('../', import.meta.url);
const ler = (caminho, cod) => readFileSync(new URL(caminho, raiz), cod);
const js = (caminho) =>
  ler(caminho, 'utf8')
    .replace(/\/\/# sourceMappingURL.*/g, '')
    .replaceAll('</script', '<\\/script');

// Sem sprite de ícones: tira as camadas que dependem dele
const SEM_ICONE = new Set(['roads_oneway', 'roads_shields', 'pois', 'places_locality']);
const camadas = layers('protomaps', namedFlavor('light'), { lang: 'pt' }).filter(
  (c) => !SEM_ICONE.has(c.id),
);
const fontes = Object.fromEntries(
  ['Noto Sans Regular', 'Noto Sans Medium', 'Noto Sans Italic'].map((f) => [
    f,
    ler(`assets/mapa/${f}.pbf`).toString('base64'),
  ]),
);

writeFileSync(
  new URL('src/mapa/offline.gerado.ts', raiz),
  `// Gerado por scripts/gerar-mapa-offline.mjs. Não edite à mão.
// MapLibre GL 5 (BSD-3), PMTiles (BSD-3), estilo Protomaps (BSD-3), fontes Noto (OFL-1.1),
// mapa © colaboradores do OpenStreetMap (ODbL).
export const MAPLIBRE_JS = ${JSON.stringify(js('node_modules/maplibre-gl/dist/maplibre-gl.js'))};
export const MAPLIBRE_CSS = ${JSON.stringify(ler('node_modules/maplibre-gl/dist/maplibre-gl.css', 'utf8'))};
export const PMTILES_JS = ${JSON.stringify(js('node_modules/pmtiles/dist/pmtiles.js'))};
export const CAMADAS = ${JSON.stringify(JSON.stringify(camadas))};
export const FONTES_B64 = ${JSON.stringify(JSON.stringify(fontes))};
export const PELOTAS_B64 = ${JSON.stringify(ler('assets/mapa/pelotas.pmtiles').toString('base64'))};
`,
);
console.log('src/mapa/offline.gerado.ts gerado');
