import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { normalizar } from '../comum/comum.js';
import {
  centroDaArea,
  circulo,
  dentroDaArea,
  distanciaARua,
  faixa,
  type Area,
  type Posicao,
} from './geometria.js';

export type Zona = { id: number; nome: string; area: Area };
export type TipoDeLocal = 'ponto' | 'rua' | 'bairro' | 'zona';
export type LocalInformado = {
  lat?: number | null;
  lon?: number | null;
  rua?: string | null;
  numero?: string | null;
  bairro?: string | null;
  zona_id?: number | null;
};
export type LocalResolvido = {
  tipo: TipoDeLocal;
  lat: number;
  lon: number;
  zona_id: number | null;
  area: Area;
  contem: (lat: number, lon: number) => boolean;
};

type Feicao = {
  properties: Record<string, unknown>;
  geometry: { type: string; coordinates: unknown } | null;
};
type Rua = { nome: string; chave: string; linhas: Posicao[][] };
type Bairro = { nome: string; chave: string; area: Area };

const retangulo = (x0: number, y0: number, x1: number, y1: number): Area => ({
  type: 'Polygon',
  coordinates: [
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0],
    ],
  ],
});

/**
 * Zonas sintéticas usadas sem DADOS_DIR: as 7 macrorregiões de Pelotas em retângulos aproximados,
 * só para a demo. Ids em ordem alfabética, iguais aos do GeoPelotas. A ordem da lista decide
 * quando dois retângulos se sobrepõem (o primeiro que contém o ponto vence).
 */
const ZONAS_SINTETICAS: Zona[] = [
  { id: 3, nome: 'Centro', area: retangulo(-52.355, -31.788, -52.33, -31.745) },
  {
    id: 6,
    nome: 'São Gonçalo',
    area: retangulo(-52.33, -31.785, -52.29, -31.755),
  },
  { id: 5, nome: 'Laranjal', area: retangulo(-52.29, -31.79, -52.2, -31.72) },
  { id: 1, nome: 'Areal', area: retangulo(-52.328, -31.755, -52.29, -31.715) },
  { id: 4, nome: 'Fragata', area: retangulo(-52.42, -31.8, -52.355, -31.735) },
  {
    id: 2,
    nome: 'Barragem',
    area: retangulo(-52.48, -31.735, -52.375, -31.68),
  },
  {
    id: 7,
    nome: 'Três Vendas',
    area: retangulo(-52.375, -31.755, -52.28, -31.62),
  },
];

const TIPO_DE_RUA =
  /^(RUA|R|AVENIDA|AV|TRAVESSA|TV|TRAV|ESTRADA|ESTR|PRACA|PCA|RODOVIA|ROD|ALAMEDA|AL|BECO|CORREDOR) /;
/** Nome da rua sem o tipo, para "Av. Rio Grande" e "AVENIDA RIO GRANDE" baterem. */
const chaveDeRua = (nome: string) => normalizar(nome).replace(TIPO_DE_RUA, '');

/** Nome popular → nome oficial no GeoPelotas. */
const APELIDOS: Record<string, string> = {
  'BARRO DURO': 'BALNEARIO DOS PRAZERES',
};

const titulo = (nome: string) =>
  nome
    .toLowerCase()
    .replace(
      /(^|[\s-])(\p{L})/gu,
      (_, a: string, b: string) => a + b.toUpperCase(),
    )
    .replace(/ (D[aeo]s?|E) /g, (m) => m.toLowerCase());

/**
 * Zonas, bairros e ruas lidos do disco (GeoPelotas em DADOS_DIR). Nada de geocodificador externo.
 * Sem DADOS_DIR só funcionam ponto e zona, com as 7 zonas sintéticas.
 */
@Injectable()
export class GeoService {
  private readonly logger = new Logger(GeoService.name);
  private readonly listaDeZonas: Zona[] = ZONAS_SINTETICAS;
  private readonly bairros: Bairro[] = [];
  private readonly ruas: Rua[] = [];

  constructor() {
    const pasta = join(process.env.DADOS_DIR ?? '', 'publicos', 'geopelotas');
    if (!process.env.DADOS_DIR || !existsSync(pasta)) {
      this.logger.warn('Sem DADOS_DIR: zonas sintéticas, sem ruas e bairros');
      return;
    }
    const ler = (arquivo: string): Feicao[] => {
      try {
        const texto = readFileSync(join(pasta, arquivo), 'utf8');
        return (JSON.parse(texto) as { features: Feicao[] }).features;
      } catch (erro) {
        this.logger.warn(`${arquivo} não carregado: ${String(erro)}`);
        return [];
      }
    };

    const regioes = new Map<string, Area>();
    for (const f of ler('microrregioes.geojson')) {
      const area = comoArea(f);
      if (!area) continue;
      const macro = texto(f.properties.NOMEMACRO);
      const micro = texto(f.properties.NOMEMICRO);
      const atual = regioes.get(macro);
      regioes.set(macro, atual ? juntar(atual, area) : area);
      if (micro && micro !== 'VAZIO URBANO') this.incluirBairro(micro, area);
    }
    for (const f of ler('loteamentos.geojson')) {
      const area = comoArea(f);
      const nome = texto(f.properties.RefName_1);
      if (area && nome) this.incluirBairro(nome, area);
    }
    if (regioes.size) {
      this.listaDeZonas = [...regioes]
        .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
        .map(([nome, area], i) => ({ id: i + 1, nome: titulo(nome), area }));
      // "Laranjal", "Areal"... também valem como bairro
      for (const z of this.listaDeZonas) this.incluirBairro(z.nome, z.area);
    }

    const porChave = new Map<string, Rua>();
    for (const f of ler('logradouros.geojson')) {
      const nome = texto(f.properties.NOME_MAP);
      const linhas = comoLinhas(f);
      if (!nome || !linhas) continue;
      const chave = chaveDeRua(nome);
      const rua = porChave.get(chave);
      if (rua) rua.linhas.push(...linhas);
      else porChave.set(chave, { nome: titulo(nome), chave, linhas });
    }
    this.ruas.push(...porChave.values());
    this.logger.log(
      `${this.listaDeZonas.length} zonas, ${this.bairros.length} bairros e ${this.ruas.length} ruas`,
    );
  }

  /** Em ordem de id (alfabética), seja qual for a ordem de busca das sintéticas. */
  zonas(): Zona[] {
    return [...this.listaDeZonas].sort((a, b) => a.id - b.id);
  }

  nomeDaZona(id: number | null): string | null {
    return this.listaDeZonas.find((z) => z.id === id)?.nome ?? null;
  }

  zonaDe(lat: number | null, lon: number | null): Zona | null {
    if (lat === null || lon === null) return null;
    return (
      this.listaDeZonas.find((z) => dentroDaArea([lon, lat], z.area)) ?? null
    );
  }

  /** Sugestões para o formulário do painel. */
  /**
   * Rua mais perto (até 80 m) e bairro do ponto, para o app preencher o endereço
   * a partir do GPS. Sem DADOS_DIR, os dois voltam nulos e a pessoa digita.
   */
  enderecoDe(
    lat: number,
    lon: number,
  ): { rua: string | null; bairro: string | null } {
    const p: [number, number] = [lon, lat];
    let rua: Rua | undefined;
    let menor = 80;
    for (const r of this.ruas) {
      const d = distanciaARua(p, r.linhas);
      if (d < menor) [menor, rua] = [d, r];
    }
    const bairro = this.bairros.find((b) => dentroDaArea(p, b.area));
    return { rua: rua?.nome ?? null, bairro: bairro?.nome ?? null };
  }

  /** Ponto da rua (o do CEP), para o mapa já abrir perto da casa. Nulo se a rua não for achada. */
  pontoDaRua(rua: string): { lat: number; lon: number } | null {
    const r = this.resolver({ rua }, 50);
    return r?.tipo === 'rua' ? { lat: r.lat, lon: r.lon } : null;
  }

  sugestoes(busca: string): { ruas: string[]; bairros: string[] } {
    const [r, b] = [chaveDeRua(busca), normalizar(busca)];
    return {
      ruas: this.ruas
        .filter((x) => x.chave.includes(r))
        .slice(0, 8)
        .map((x) => x.nome),
      bairros: this.bairros
        .filter((x) => x.chave.includes(b))
        .slice(0, 8)
        .map((x) => x.nome),
    };
  }

  /** Usa o dado mais preciso que conseguir achar: ponto, rua, bairro e, por último, zona. */
  resolver(local: LocalInformado, raio: number): LocalResolvido | null {
    const { lat, lon } = local;
    if (typeof lat === 'number' && typeof lon === 'number') {
      const area = circulo([lon, lat], raio);
      return {
        tipo: 'ponto',
        lat,
        lon,
        zona_id: this.zonaDe(lat, lon)?.id ?? null,
        area,
        contem: (la, lo) => dentroDaArea([lo, la], area),
      };
    }
    const rua = local.rua ? this.acharRua(local.rua) : undefined;
    if (rua) {
      const { linhas } = rua;
      const maior = linhas.reduce((a, b) => (b.length > a.length ? b : a));
      const meio = maior[Math.floor(maior.length / 2)];
      return {
        tipo: 'rua',
        lon: meio[0],
        lat: meio[1],
        zona_id: this.zonaDe(meio[1], meio[0])?.id ?? null,
        area: faixa(linhas, raio),
        contem: (la, lo) => distanciaARua([lo, la], linhas) <= raio,
      };
    }
    const bairro = local.bairro ? this.acharBairro(local.bairro) : undefined;
    if (bairro) return this.porPoligono('bairro', bairro.area, null);
    const zona = this.listaDeZonas.find((z) => z.id === local.zona_id);
    if (zona) return this.porPoligono('zona', zona.area, zona.id);
    return null;
  }

  private porPoligono(
    tipo: TipoDeLocal,
    area: Area,
    zona: number | null,
  ): LocalResolvido {
    const [lon, lat] = centroDaArea(area);
    return {
      tipo,
      lat,
      lon,
      zona_id: zona ?? this.zonaDe(lat, lon)?.id ?? null,
      area,
      contem: (la, lo) => dentroDaArea([lo, la], area),
    };
  }

  private incluirBairro(nome: string, area: Area) {
    const chave = normalizar(nome);
    if (!this.bairros.some((b) => b.chave === chave))
      this.bairros.push({ nome: titulo(nome), chave, area });
  }

  /** Nome exato; senão, só aceita trecho do nome se ele apontar para uma rua só. */
  private acharRua(nome: string): Rua | undefined {
    return acharPorNome(this.ruas, chaveDeRua(nome));
  }

  private acharBairro(nome: string): Bairro | undefined {
    const chave = normalizar(nome);
    return acharPorNome(this.bairros, APELIDOS[chave] ?? chave);
  }
}

function acharPorNome<T extends { chave: string }>(
  lista: T[],
  chave: string,
): T | undefined {
  if (!chave) return undefined;
  const exato = lista.find((x) => x.chave === chave);
  if (exato) return exato;
  const palavras = chave.split(' ');
  const parecidos = lista.filter((x) => {
    const tem = new Set(x.chave.split(' '));
    return palavras.every((p) => tem.has(p));
  });
  return parecidos.length === 1 ? parecidos[0] : undefined;
}

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

function comoArea({ geometry: g }: Feicao): Area | null {
  return g?.type === 'Polygon' || g?.type === 'MultiPolygon'
    ? (g as Area)
    : null;
}

function comoLinhas({ geometry: g }: Feicao): Posicao[][] | null {
  if (g?.type === 'LineString') return [g.coordinates as Posicao[]];
  if (g?.type === 'MultiLineString') return g.coordinates as Posicao[][];
  return null;
}

const juntar = (a: Area, b: Area): Area => ({
  type: 'MultiPolygon',
  coordinates: [a, b].flatMap((x) =>
    x.type === 'Polygon' ? [x.coordinates] : x.coordinates,
  ),
});
