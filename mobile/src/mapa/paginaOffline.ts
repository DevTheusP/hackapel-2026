import {
  CAMADAS,
  FONTES_B64,
  MAPLIBRE_CSS,
  MAPLIBRE_JS,
  PELOTAS_B64,
  PMTILES_JS,
} from './offline.gerado';
import type { Ponto } from './pagina';

/**
 * Página do mapa de Pelotas que funciona sem internet: o recorte do OpenStreetMap (PMTiles),
 * as fontes e o MapLibre vão dentro do app (scripts/gerar-mapa-offline.mjs).
 */
export const paginaOffline = ({ lat, lon }: Ponto) => `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<style>${MAPLIBRE_CSS}
html,body,#m{height:100%;margin:0;background:#eef0f4}
#aviso{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:16px;
font:15px sans-serif;color:#333;text-align:center}
.pino{width:30px;height:30px;border-radius:50% 50% 50% 0;background:#b93c0a;border:3px solid #fff;
box-shadow:0 1px 5px #0008;transform:rotate(-45deg)}</style></head>
<body><div id="m"></div><div id="aviso">Não foi possível abrir o mapa neste celular.</div>
<script>${MAPLIBRE_JS}</script><script>${PMTILES_JS}</script><script>
(function(){
function bytes(b64){var s=atob(b64),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function falhar(e){document.getElementById('aviso').style.display='flex';
  window.ReactNativeWebView&&window.ReactNativeWebView.postMessage('erro:'+(e&&e.message||e))}
try{
  var arquivo=new pmtiles.PMTiles(new pmtiles.FileSource(new File([bytes(${JSON.stringify(PELOTAS_B64)})],'pelotas')));
  var protocolo=new pmtiles.Protocol();protocolo.add(arquivo);
  maplibregl.addProtocol('pmtiles',protocolo.tile);
  var fontes=${FONTES_B64},vazio=new ArrayBuffer(0);
  maplibregl.addProtocol('fontes',function(p){
    var m=/fontes:\\/\\/([^/]+)\\/(\\d+)-/.exec(p.url),nome=m&&decodeURIComponent(m[1]).split(',')[0];
    var d=m&&m[2]==='0'&&fontes[nome];
    return Promise.resolve({data:d?bytes(d).buffer:vazio});
  });
  var mapa=new maplibregl.Map({container:'m',center:[${lon},${lat}],zoom:15.5,maxZoom:19,
    attributionControl:{compact:true},
    style:{version:8,glyphs:'fontes://{fontstack}/{range}',
      sources:{protomaps:{type:'vector',url:'pmtiles://pelotas',attribution:'© colaboradores do OpenStreetMap'}},
      layers:${CAMADAS}}});
  var el=document.createElement('div');el.innerHTML='<div class="pino"></div>';el.style.paddingBottom='6px';
  new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([${lon},${lat}]).addTo(mapa);
  mapa.on('error',function(e){console.log(e&&e.error&&e.error.message)});
}catch(e){falhar(e)}
})();
</script></body></html>`;
