/** Geometria em metros para a escala de uma cidade (projeção plana local). Sem dependência. */
export type Posicao = [lon: number, lat: number];
export type Anel = Posicao[];
export type Area =
  | { type: 'Polygon'; coordinates: Anel[] }
  | { type: 'MultiPolygon'; coordinates: Anel[][] };

const M_POR_GRAU = 111_320;
const rad = (g: number) => (g * Math.PI) / 180;

/** Converte para metros em volta de `origem`. */
const emMetros = ([lon, lat]: Posicao, origem: Posicao): Posicao => [
  (lon - origem[0]) * M_POR_GRAU * Math.cos(rad(origem[1])),
  (lat - origem[1]) * M_POR_GRAU,
];

const emGraus = ([x, y]: Posicao, origem: Posicao): Posicao => [
  +(origem[0] + x / (M_POR_GRAU * Math.cos(rad(origem[1])))).toFixed(6),
  +(origem[1] + y / M_POR_GRAU).toFixed(6),
];

export function distancia(a: Posicao, b: Posicao): number {
  const [x, y] = emMetros(b, a);
  return Math.hypot(x, y);
}

function distanciaAoSegmento(p: Posicao, a: Posicao, b: Posicao): number {
  const [ax, ay] = emMetros(a, p);
  const [bx, by] = emMetros(b, p);
  const [dx, dy] = [bx - ax, by - ay];
  const comprimento2 = dx * dx + dy * dy;
  const t = comprimento2
    ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / comprimento2))
    : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** Menor distância do ponto até qualquer trecho da rua. */
export function distanciaARua(p: Posicao, linhas: Posicao[][]): number {
  let menor = Infinity;
  for (const linha of linhas)
    for (let i = 1; i < linha.length; i++)
      menor = Math.min(menor, distanciaAoSegmento(p, linha[i - 1], linha[i]));
  return menor;
}

function dentroDoAnel([x, y]: Posicao, anel: Anel): boolean {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i];
    const [xj, yj] = anel[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      dentro = !dentro;
  }
  return dentro;
}

export function dentroDaArea(p: Posicao, area: Area): boolean {
  const poligonos =
    area.type === 'Polygon' ? [area.coordinates] : area.coordinates;
  return poligonos.some(
    ([externo, ...furos]) =>
      dentroDoAnel(p, externo) && !furos.some((f) => dentroDoAnel(p, f)),
  );
}

export function circulo(centro: Posicao, raio: number): Area {
  const anel: Anel = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i % 64) * (Math.PI / 32);
    anel.push(emGraus([raio * Math.cos(a), raio * Math.sin(a)], centro));
  }
  return { type: 'Polygon', coordinates: [anel] };
}

/**
 * Faixa de `raio` metros dos dois lados da rua: uma "cápsula" por trecho.
 * As cápsulas se sobrepõem no mesmo sentido; no mapa, desenhar com fill-rule nonzero e sem borda.
 */
export function faixa(linhas: Posicao[][], raio: number): Area {
  const coordinates: Anel[][] = [];
  for (const linha of linhas)
    for (let i = 1; i < linha.length; i++) {
      const a = linha[i - 1];
      const [bx, by] = emMetros(linha[i], a);
      const angulo = Math.atan2(by, bx);
      const anel: Anel = [];
      for (let k = 0; k <= 10; k++) {
        const t = angulo - Math.PI / 2 + (k * Math.PI) / 10;
        anel.push(
          emGraus([bx + raio * Math.cos(t), by + raio * Math.sin(t)], a),
        );
      }
      for (let k = 0; k <= 10; k++) {
        const t = angulo + Math.PI / 2 + (k * Math.PI) / 10;
        anel.push(emGraus([raio * Math.cos(t), raio * Math.sin(t)], a));
      }
      anel.push(anel[0]);
      coordinates.push([anel]);
    }
  return { type: 'MultiPolygon', coordinates };
}

/** Centro da caixa que contém a área: serve para posicionar o chamado no mapa. */
export function centroDaArea(area: Area): Posicao {
  const aneis =
    area.type === 'Polygon' ? area.coordinates : area.coordinates.flat();
  const pontos = aneis.flat();
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of pontos) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return [+((x0 + x1) / 2).toFixed(6), +((y0 + y1) / 2).toFixed(6)];
}
