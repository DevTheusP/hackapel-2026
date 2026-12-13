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
box-shadow:0 1px 5px #0008;transform:rotate(-45deg)}
.eu{width:20px;height:20px;border-radius:50%;background:#1a5fd0;border:4px solid #fff;box-shadow:0 0 0 2px #1a5fd0,0 1px 6px #0008}
#centrar{position:absolute;right:12px;bottom:40px;display:none;min-height:48px;padding:0 18px;border:0;border-radius:24px;
background:#fff;color:#1a3f9c;font:700 16px sans-serif;box-shadow:0 1px 6px #0006}</style></head>
<body><div id="m"></div><button id="centrar">Onde estou</button><div id="aviso">Não foi possível abrir o mapa neste celular.</div>
<script>${MAPLIBRE_JS}</script><script>${PMTILES_JS}</script><script>
(function(){
function bytes(b64){var s=atob(b64),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function avisar(t){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(t)}
function falhar(e){document.getElementById('aviso').style.display='flex';avisar('erro:'+(e&&e.message||e))}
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
      sources:{protomaps:{type:'vector',url:'pmtiles://pelotas',attribution:'© colaboradores do OpenStreetMap · Overture Maps'}},
      layers:${CAMADAS}}});
  var el=document.createElement('div');el.innerHTML='<div class="pino"></div>';el.style.paddingBottom='6px';
  new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([${lon},${lat}]).addTo(mapa);
  // Rota e posição chegam do app (MapaOffline.tsx) depois do 'pronto'
  var centrar=document.getElementById('centrar'),eu=null,seguir=true,enquadrou=false;
  function irAteEu(){if(eu)mapa.easeTo({center:eu.getLngLat(),zoom:Math.max(mapa.getZoom(),16)})}
  function soltar(e){if(e.originalEvent){seguir=false;if(eu)centrar.style.display='block'}}
  mapa.on('dragstart',soltar);mapa.on('zoomstart',soltar);
  centrar.onclick=function(){seguir=true;centrar.style.display='none';irAteEu()};
  window.mostrarRota=function(linha){
    var dado={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:linha}};
    var fonte=mapa.getSource('rota');
    if(fonte)fonte.setData(dado);
    else{
      mapa.addSource('rota',{type:'geojson',data:dado});
      var forma={'line-cap':'round','line-join':'round'};
      mapa.addLayer({id:'rota-borda',type:'line',source:'rota',layout:forma,paint:{'line-color':'#fff','line-width':11}});
      mapa.addLayer({id:'rota',type:'line',source:'rota',layout:forma,paint:{'line-color':'#1a5fd0','line-width':6}});
    }
    if(!enquadrou){
      // Começa com o caminho inteiro; "Onde estou" faz o mapa seguir a pessoa
      enquadrou=true;
      var b=new maplibregl.LngLatBounds();linha.forEach(function(p){b.extend(p)});
      mapa.fitBounds(b,{padding:50,maxZoom:17,duration:0});
      if(eu)centrar.style.display='block';
      seguir=false;
    }
  };
  window.mostrarEu=function(lon,lat){
    if(eu)eu.setLngLat([lon,lat]);
    else{var ponto=document.createElement('div');ponto.className='eu';
      eu=new maplibregl.Marker({element:ponto}).setLngLat([lon,lat]).addTo(mapa)}
    if(!seguir)centrar.style.display='block';
    else if(enquadrou)irAteEu();
  };
  mapa.once('load',function(){avisar('pronto')});
  mapa.on('error',function(e){console.log(e&&e.error&&e.error.message)});
}catch(e){falhar(e)}
})();
</script></body></html>`;
