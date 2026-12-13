import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import type { ChamadoNoMapa, Vulneravel, Zonas } from '../api/tipos.ts'
import Mapa, { type Poligono, type Ponto } from '../comum/Mapa.tsx'
import { condicoes, plural, STATUS } from '../comum/textos.ts'
import { Campo, Erro, Topo } from '../comum/ui.tsx'
import { useDados } from '../comum/useDados.ts'

export default function MapaGeral() {
  const [zona, setZona] = useState('')
  const navegar = useNavigate()
  const { dados: zonas, erro } = useDados<Zonas>('/zonas', 30000)
  const { dados: pessoas } = useDados<Vulneravel[]>('/vulneraveis?status=ativo', 15000)
  const { dados: chamados } = useDados<ChamadoNoMapa[]>('/chamados/mapa', 5000)
  const daZona = (z: number | null) => !zona || z === Number(zona)
  const atual = zonas?.features.find((f) => f.properties.id === Number(zona))?.properties

  const poligonos = useMemo<Poligono[]>(() => {
    const filtro = (z: number | null) => !zona || z === Number(zona)
    return [
      ...(zonas?.features ?? [])
        .filter((f) => filtro(f.properties.id))
        .map((f) => ({
          chave: `z${f.properties.id}`,
          area: f.geometry,
          tipo: 'zona' as const,
          rotulo: `${f.properties.nome}: ${plural(f.properties.voluntarios_aprovados, 'voluntário', 'voluntários')}, ${plural(f.properties.vulneraveis, 'pessoa vulnerável', 'pessoas vulneráveis')}`,
        })),
      ...(chamados ?? [])
        .filter((c) => filtro(c.zona_id) && c.area_geojson)
        .map((c) => ({ chave: `c${c.id}`, area: c.area_geojson!, tipo: 'busca' as const })),
    ]
  }, [zonas, chamados, zona])

  const pontos = useMemo<Ponto[]>(() => {
    const filtro = (z: number | null) => !zona || z === Number(zona)
    return [
      ...(pessoas ?? [])
        .filter((v) => filtro(v.zona_id))
        .map((v) => ({
          chave: `v${v.id}`,
          lat: v.lat,
          lon: v.lon,
          cor: '#b93c0a',
          linhas: [
            v.idade === null ? v.nome : `${v.nome}, ${v.idade} anos`,
            condicoes(v).join(', '),
            v.protocolo,
          ],
          link: { texto: 'Abrir cadastro', aoClicar: () => void navegar(`/admin/pessoas/${v.id}`) },
        })),
      ...(chamados ?? [])
        .filter((c) => filtro(c.zona_id))
        .map((c) => ({
          chave: `c${c.id}`,
          lat: c.lat,
          lon: c.lon,
          cor: '#12355b',
          forma: 'chamado' as const,
          linhas: [c.titulo, STATUS[c.status]],
          link: {
            texto: 'Abrir chamado',
            aoClicar: () => void navegar(`/admin/chamados/${c.id}`),
          },
        })),
    ]
  }, [pessoas, chamados, zona, navegar])

  return (
    <>
      <Topo titulo="Mapa">
        <Campo rotulo="Zona">
          <select value={zona} onChange={(e) => setZona(e.target.value)}>
            <option value="">Todas</option>
            {zonas?.features.map(({ properties: z }) => (
              <option key={z.id} value={z.id}>
                {z.nome}
              </option>
            ))}
          </select>
        </Campo>
      </Topo>
      <Erro>{erro}</Erro>
      <p className="lin legenda">
        <i style={{ background: '#b93c0a' }} /> Pessoa vulnerável (
        {pessoas?.filter((v) => daZona(v.zona_id)).length ?? 0})
        <i style={{ background: '#12355b' }} /> Chamado aberto (
        {chamados?.filter((c) => daZona(c.zona_id)).length ?? 0})
        <i className="area" /> Área da busca ativa
        {atual && (
          <span>· {plural(atual.voluntarios_aprovados, 'voluntário', 'voluntários')} na zona</span>
        )}
      </p>
      <Mapa
        alto
        pontos={pontos}
        poligonos={poligonos}
        enquadrar={zonas && pessoas && chamados ? `zona-${zona}` : undefined}
      />
    </>
  )
}
