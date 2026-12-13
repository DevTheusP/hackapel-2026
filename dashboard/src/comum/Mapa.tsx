import type { GeoJsonObject } from 'geojson'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import type { Area } from '../api/tipos.ts'

export type Ponto = {
  chave: string
  lat: number
  lon: number
  /** Primeira linha em destaque. Sempre texto puro: nunca vira HTML. */
  linhas: string[]
  cor: string
  forma?: 'pessoa' | 'chamado'
  link?: { texto: string; aoClicar: () => void }
}
export type Poligono = {
  chave: string
  area: Area
  tipo: 'zona' | 'busca'
  rotulo?: string
}

type Props = {
  pontos?: Ponto[]
  poligonos?: Poligono[]
  /** Muda quando o mapa deve se enquadrar de novo. Atualização automática não mexe no zoom. */
  enquadrar?: string
  aoClicar?: (lat: number, lon: number) => void
  alto?: boolean
}

const PELOTAS: L.LatLngTuple = [-31.765, -52.31]

/** Leaflet direto (react-leaflet não é software livre). */
export default function Mapa({ pontos, poligonos, enquadrar, aoClicar, alto }: Props) {
  const div = useRef<HTMLDivElement>(null)
  const mapa = useRef<L.Map | null>(null)
  const camada = useRef<L.LayerGroup | null>(null)
  const clique = useRef(aoClicar)
  const enquadrado = useRef<string | undefined>(undefined)
  const desenhado = useRef<string | undefined>(undefined)
  const atuais = useRef(pontos)

  useEffect(() => {
    clique.current = aoClicar
    atuais.current = pontos
  })

  useEffect(() => {
    // A transição de zoom do Leaflet pode terminar depois de remove() ao trocar de tela.
    const m = L.map(div.current!, { center: PELOTAS, zoom: 12, zoomAnimation: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© colaboradores do OpenStreetMap',
    }).addTo(m)
    camada.current = L.layerGroup().addTo(m)
    m.on('click', (e) => clique.current?.(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)))
    mapa.current = m
    return () => {
      m.remove()
      mapa.current = null
      // Mapa novo precisa enquadrar e desenhar de novo (o StrictMode do dev monta o mapa duas vezes)
      enquadrado.current = undefined
      desenhado.current = undefined
    }
  }, [])

  useEffect(() => {
    const m = mapa.current
    const grupo = camada.current
    if (!m || !grupo) return
    // A atualização automática (5 s) traz objetos novos com o mesmo conteúdo: redesenhar
    // fecharia o popup aberto. Só redesenha quando algo muda de verdade.
    const assinatura = JSON.stringify([pontos, poligonos, enquadrar])
    if (desenhado.current === assinatura) return
    desenhado.current = assinatura
    grupo.clearLayers()
    const limites = L.latLngBounds([])

    for (const p of poligonos ?? []) {
      const busca = p.tipo === 'busca'
      const forma = L.geoJSON(p.area as GeoJsonObject, {
        interactive: !busca && !clique.current,
        style: {
          color: busca ? '#b93c0a' : '#1f5a94',
          // A faixa da rua é feita de trechos sobrepostos: sem borda e com fill-rule nonzero
          weight: busca ? (p.area.type === 'Polygon' ? 2 : 0) : 1.5,
          fillOpacity: busca ? 0.16 : 0.06,
          fillRule: 'nonzero',
        },
      }).addTo(grupo)
      if (p.rotulo) forma.bindTooltip(p.rotulo, { sticky: true })
      if (busca || !poligonos?.some((x) => x.tipo === 'busca')) limites.extend(forma.getBounds())
    }
    for (const p of pontos ?? []) {
      limites.extend([p.lat, p.lon])
      const marca = L.circleMarker([p.lat, p.lon], {
        radius: p.forma === 'chamado' ? 11 : 7,
        color: '#fff',
        weight: 2,
        fillColor: p.cor,
        fillOpacity: 1,
      }).addTo(grupo)
      // O clique usa o ponto mais recente com a mesma chave (o desenho pode ser de antes)
      marca.bindPopup(conteudo(p, () => atuais.current?.find((x) => x.chave === p.chave)?.link?.aoClicar()))
    }
    if (enquadrado.current !== enquadrar && limites.isValid()) {
      enquadrado.current = enquadrar
      m.fitBounds(limites, { padding: [24, 24], maxZoom: 16 })
    }
  }, [pontos, poligonos, enquadrar])

  return <div ref={div} className={`mapa ${alto ? 'alto' : ''}`} role="region" aria-label="Mapa" />
}

function conteudo(p: Ponto, aoClicar: () => void): HTMLElement {
  const div = document.createElement('div')
  p.linhas.filter(Boolean).forEach((texto, i) => {
    const linha = document.createElement(i ? 'div' : 'strong')
    linha.textContent = texto
    div.append(linha)
  })
  if (p.link) {
    const botao = document.createElement('button')
    botao.textContent = p.link.texto
    botao.className = 'liso'
    botao.onclick = aoClicar
    div.append(document.createElement('br'), botao)
  }
  return div
}
