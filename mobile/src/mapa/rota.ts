import type { Ponto } from './pagina';
import { RUAS } from './ruas.gerado';

/** Calcula a rota no próprio celular, sem internet, com as ruas de Pelotas embutidas no app. */

export type Modo = 'pe' | 'carro';
type Coord = [lon: number, lat: number];
export type RotaOffline = {
  /** Da posição da pessoa até a casa, em [lon, lat]. */
  linha: Coord[];
  metros: number;
  /** Nomes das ruas na ordem do caminho. */
  ruas: string[];
};

type Trecho = { a: number; b: number; nome: number; marcas: number; linha: Coord[]; metros: number };
type Malha = { nomes: string[]; nos: Coord[]; trechos: Trecho[]; saidas: number[][] };

const IDA = 1;
const VOLTA = 2;
const A_PE = 4;
const PARTICULAR = 8;
/** Rua mais longe que isso do ponto: fora do mapa do app. */
export const LONGE_DA_RUA = 500;

const GRAU = 111_195;
const KX = GRAU * Math.cos((31.75 * Math.PI) / 180);
/** Metros entre dois pontos. Plano: na área de Pelotas o erro é desprezível. */
export const distancia = (p: Coord, q: Coord) => Math.hypot((p[0] - q[0]) * KX, (p[1] - q[1]) * GRAU);

let malha: Malha | null = null;

function lerMalha(): Malha {
  if (malha) return malha;
  const { nomes, nos: brutos, trechos: crus } = JSON.parse(RUAS) as {
    nomes: string[];
    nos: number[];
    trechos: [number, number, number, number, number[]][];
  };
  // As coordenadas vêm em diferenças de 1e-5 grau
  const abrir = (lista: number[], x = 0, y = 0): Coord[] => {
    const saida: Coord[] = [];
    for (let i = 0; i < lista.length; i += 2) {
      x += lista[i];
      y += lista[i + 1];
      saida.push([x / 1e5, y / 1e5]);
    }
    return saida;
  };
  const nos = abrir(brutos);
  const saidas: number[][] = nos.map(() => []);
  const trechos = crus.map(([a, b, nome, marcas, meio], i) => {
    const linha = [nos[a], ...abrir(meio, Math.round(nos[a][0] * 1e5), Math.round(nos[a][1] * 1e5)), nos[b]];
    saidas[a].push(i);
    if (a !== b) saidas[b].push(i);
    return { a, b, nome, marcas, linha, metros: comprimento(linha) };
  });
  malha = { nomes, nos, trechos, saidas };
  return malha;
}

function comprimento(linha: Coord[]): number {
  let m = 0;
  for (let i = 1; i < linha.length; i++) m += distancia(linha[i - 1], linha[i]);
  return m;
}

type Encaixe = { ponto: Coord; longe: number; i: number; andado: number };

/** Ponto da linha mais perto de `p` e quantos metros da linha ficam antes dele. */
function encaixar(p: Coord, linha: Coord[]): Encaixe {
  let melhor: Encaixe = { ponto: linha[0], longe: Infinity, i: 0, andado: 0 };
  let antes = 0;
  for (let i = 1; i < linha.length; i++) {
    const [a, b] = [linha[i - 1], linha[i]];
    const dx = (b[0] - a[0]) * KX;
    const dy = (b[1] - a[1]) * GRAU;
    const tamanho = dx * dx + dy * dy;
    const t = tamanho
      ? Math.max(0, Math.min(1, ((p[0] - a[0]) * KX * dx + (p[1] - a[1]) * GRAU * dy) / tamanho))
      : 0;
    const ponto: Coord = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const longe = distancia(p, ponto);
    if (longe < melhor.longe) melhor = { ponto, longe, i, andado: antes + Math.sqrt(tamanho) * t };
    antes += Math.sqrt(tamanho);
  }
  return melhor;
}

const passa = (marcas: number, modo: Modo, ida: boolean) =>
  (marcas & (modo === 'pe' ? A_PE : ida ? IDA : VOLTA)) !== 0;

/** Custo por metro: distância a pé, tempo de carro. Rua particular só quando não há outra. */
function peso(marcas: number, modo: Modo): number {
  const base = modo === 'pe' ? 1 : 1 / Math.max(marcas >> 4, 1);
  return marcas & PARTICULAR ? base * 5 : base;
}

function ruaMaisPerto(p: Coord, modo: Modo) {
  const { trechos } = lerMalha();
  let melhor: (Encaixe & { trecho: number }) | null = null;
  trechos.forEach((t, trecho) => {
    if (!passa(t.marcas, modo, true) && !passa(t.marcas, modo, false)) return;
    const e = encaixar(p, t.linha);
    if (!melhor || e.longe < melhor.longe) melhor = { ...e, trecho };
  });
  return melhor as (Encaixe & { trecho: number }) | null;
}

/** Fila de prioridade mínima (heap binário). */
class Fila {
  private itens: [custo: number, no: number][] = [];
  get vazia() {
    return !this.itens.length;
  }
  por(custo: number, no: number) {
    const h = this.itens;
    let i = h.push([custo, no]) - 1;
    while (i > 0) {
      const pai = (i - 1) >> 1;
      if (h[pai][0] <= h[i][0]) break;
      [h[pai], h[i]] = [h[i], h[pai]];
      i = pai;
    }
  }
  tirar() {
    const h = this.itens;
    const topo = h[0];
    const ultimo = h.pop()!;
    if (h.length) {
      h[0] = ultimo;
      for (let i = 0; ; ) {
        let menor = i;
        for (const f of [2 * i + 1, 2 * i + 2]) if (f < h.length && h[f][0] < h[menor][0]) menor = f;
        if (menor === i) break;
        [h[menor], h[i]] = [h[i], h[menor]];
        i = menor;
      }
    }
    return topo;
  }
}

/** Caminho pelas ruas entre dois pontos (Dijkstra). `null` = fora do mapa do app. */
export function calcularRota(de: Ponto, ate: Ponto, modo: Modo): RotaOffline | null {
  const { nomes, trechos, saidas } = lerMalha();
  const inicio: Coord = [de.lon, de.lat];
  const fim: Coord = [ate.lon, ate.lat];
  const o = ruaMaisPerto(inicio, modo);
  const d = ruaMaisPerto(fim, modo);
  if (!o || !d || o.longe > LONGE_DA_RUA || d.longe > LONGE_DA_RUA) return null;
  const to = trechos[o.trecho];
  const td = trechos[d.trecho];

  const custo = new Map<number, number>();
  const veio = new Map<number, { de: number; trecho: number } | null>();
  const fila = new Fila();
  const tentar = (no: number, valor: number, origem: { de: number; trecho: number } | null) => {
    if (valor >= (custo.get(no) ?? Infinity)) return;
    custo.set(no, valor);
    veio.set(no, origem);
    fila.por(valor, no);
  };

  // Começa no meio da rua: anda até uma das pontas, respeitando a mão
  const po = peso(to.marcas, modo);
  if (passa(to.marcas, modo, true)) tentar(to.b, (to.metros - o.andado) * po, null);
  if (passa(to.marcas, modo, false)) tentar(to.a, o.andado * po, null);

  // A casa também fica no meio da rua: chega por uma das pontas
  const pd = peso(td.marcas, modo);
  let melhor = { total: Infinity, no: -1 };
  const mesmaRua =
    o.trecho === d.trecho && (d.andado === o.andado || passa(to.marcas, modo, d.andado > o.andado));
  if (mesmaRua) melhor = { total: Math.abs(d.andado - o.andado) * po, no: -1 };

  const feito = new Set<number>();
  while (!fila.vazia) {
    const [valor, no] = fila.tirar();
    if (valor >= melhor.total) break;
    if (feito.has(no)) continue;
    feito.add(no);
    if (no === td.a && passa(td.marcas, modo, true) && valor + d.andado * pd < melhor.total)
      melhor = { total: valor + d.andado * pd, no };
    if (no === td.b && passa(td.marcas, modo, false) && valor + (td.metros - d.andado) * pd < melhor.total)
      melhor = { total: valor + (td.metros - d.andado) * pd, no };
    for (const i of saidas[no]) {
      const t = trechos[i];
      const p = peso(t.marcas, modo);
      if (t.a === no && passa(t.marcas, modo, true)) tentar(t.b, valor + t.metros * p, { de: no, trecho: i });
      if (t.b === no && passa(t.marcas, modo, false)) tentar(t.a, valor + t.metros * p, { de: no, trecho: i });
    }
  }
  if (melhor.total === Infinity) return null;

  const linha: Coord[] = [inicio, o.ponto];
  const ids: number[] = [to.nome];
  if (melhor.no === -1) {
    linha.push(...entre(to.linha, o, d));
  } else {
    const passos: { no: number; trecho: number }[] = [];
    let no = melhor.no;
    for (let v = veio.get(no); v; v = veio.get(no)) {
      passos.unshift({ no, trecho: v.trecho });
      no = v.de;
    }
    // `no` agora é a primeira esquina. Rua sem saída dos dois lados (a = b) sai pela ponta mais barata
    const pelaPontaB =
      no === to.b && passa(to.marcas, modo, true) && (no !== to.a || to.metros - o.andado <= o.andado);
    linha.push(...(pelaPontaB ? to.linha.slice(o.i) : to.linha.slice(0, o.i).reverse()));
    for (const p of passos) {
      const t = trechos[p.trecho];
      linha.push(...(t.b === p.no ? t.linha : [...t.linha].reverse()).slice(1));
      ids.push(t.nome);
    }
    const pelaPontaA =
      melhor.no === td.a && passa(td.marcas, modo, true) && (td.a !== td.b || d.andado <= td.metros / 2);
    linha.push(...(pelaPontaA ? td.linha.slice(0, d.i) : td.linha.slice(d.i).reverse()));
    ids.push(td.nome);
  }
  linha.push(d.ponto, fim);

  const limpa = linha.filter((p, i) => !i || distancia(p, linha[i - 1]) > 0.1);
  const ruas = ids.filter((n) => n >= 0).map((n) => nomes[n]);
  return {
    linha: limpa.length > 1 ? limpa : [inicio, fim],
    metros: comprimento(linha),
    ruas: ruas.filter((n, i) => n !== ruas[i - 1]),
  };
}

/** Vértices de uma mesma rua entre dois pontos dela. */
function entre(linha: Coord[], o: Encaixe, d: Encaixe): Coord[] {
  return d.andado >= o.andado ? linha.slice(o.i, d.i) : linha.slice(d.i, o.i).reverse();
}

/** Onde a pessoa está na rota: metros que faltam e quanto ela se afastou do caminho. */
export function andamento(rota: RotaOffline, p: Ponto): { faltam: number; desvio: number } {
  const e = encaixar([p.lon, p.lat], rota.linha);
  return { faltam: Math.max(0, rota.metros - e.andado), desvio: e.longe };
}

export const emDistancia = (m: number) =>
  m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
