import { LEAFLET_CSS, LEAFLET_JS } from './leaflet.gerado';

export type Ponto = { lat: number; lon: number };

export const paginaDoMapa = ({ lat, lon }: Ponto) => `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<style>${LEAFLET_CSS}
html,body,#m{height:100%;margin:0}
.pino{width:30px;height:30px;border-radius:50% 50% 50% 0;background:#b93c0a;border:3px solid #fff;
box-shadow:0 1px 5px #0008;transform:rotate(-45deg)}</style></head>
<body><div id="m"></div><script>${LEAFLET_JS}</script><script>
var m=L.map('m').setView([${lat},${lon}],17);
m.attributionControl.setPrefix(false);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© colaboradores do OpenStreetMap'}).addTo(m);
var p=L.marker([${lat},${lon}],{draggable:true,icon:L.divIcon({className:'',html:'<div class="pino"></div>',iconSize:[36,36],iconAnchor:[18,40]})}).addTo(m);
function avisar(){var l=p.getLatLng();window.ReactNativeWebView.postMessage(JSON.stringify({lat:+l.lat.toFixed(6),lon:+l.lng.toFixed(6)}))}
p.on('dragend',avisar);m.on('click',function(e){p.setLatLng(e.latlng);avisar()});
</script></body></html>`;
