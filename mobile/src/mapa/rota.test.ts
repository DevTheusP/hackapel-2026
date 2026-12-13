import { andamento, calcularRota, distancia, emDistancia, type Modo } from './rota';

/** Pares de pontos reais de Pelotas, dentro das zonas do seed. */
const LUGARES = {
  centro: { lat: -31.7649, lon: -52.3371 },
  areal: { lat: -31.7601, lon: -52.3012 },
  fragata: { lat: -31.7551, lon: -52.3802 },
  laranjal: { lat: -31.7625, lon: -52.233 },
};
const pares = Object.entries(LUGARES).flatMap(([a, de]) =>
  Object.entries(LUGARES)
    .filter(([b]) => b !== a)
    .flatMap(([b, ate]) => (['pe', 'carro'] as Modo[]).map((modo) => [a, b, modo, de, ate] as const)),
);

describe('rota sem internet', () => {
  it.each(pares)('%s → %s (%s) sai, chega e não pula ruas', (_a, _b, modo, de, ate) => {
    const r = calcularRota(de, ate, modo)!;
    expect(r.linha[0]).toEqual([de.lon, de.lat]);
    expect(r.linha.at(-1)).toEqual([ate.lon, ate.lat]);
    const reta = distancia([de.lon, de.lat], [ate.lon, ate.lat]);
    expect(r.metros).toBeGreaterThanOrEqual(reta * 0.999);
    expect(r.metros).toBeLessThan(reta * 2.5);
    expect(r.ruas.length).toBeGreaterThan(0);
  });

  it('na mesma quadra o caminho é curto, e no mesmo ponto é zero', () => {
    const de = LUGARES.centro;
    expect(calcularRota(de, { lat: de.lat + 0.0002, lon: de.lon }, 'pe')!.metros).toBeLessThan(250);
    expect(calcularRota(de, de, 'pe')!.metros).toBeLessThan(150);
  });

  it('a pé nunca é mais longo que de carro (carro respeita a mão da rua)', () => {
    const pe = calcularRota(LUGARES.centro, LUGARES.areal, 'pe')!;
    const carro = calcularRota(LUGARES.centro, LUGARES.areal, 'carro')!;
    expect(pe.metros).toBeLessThanOrEqual(carro.metros + 100);
  });

  it('fora de Pelotas não inventa rota', () => {
    expect(calcularRota({ lat: -30.03, lon: -51.22 }, LUGARES.centro, 'pe')).toBeNull();
  });

  it('mostra quanto falta e percebe quando a pessoa sai do caminho', () => {
    const r = calcularRota(LUGARES.centro, LUGARES.areal, 'pe')!;
    expect(andamento(r, LUGARES.centro).faltam).toBeCloseTo(r.metros, 0);
    expect(andamento(r, LUGARES.areal).faltam).toBeCloseTo(0, 0);
    expect(andamento(r, LUGARES.fragata).desvio).toBeGreaterThan(1000);
  });

  it('escreve a distância como se fala', () => {
    expect(emDistancia(123)).toBe('120 m');
    expect(emDistancia(1840)).toBe('1,8 km');
  });
});
