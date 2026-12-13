import {
  circulo,
  dentroDaArea,
  distancia,
  distanciaARua,
  faixa,
  type Area,
  type Posicao,
} from './geometria.js';

const centro: Posicao = [-52.233, -31.7665];
/** Anda x metros para leste e y para norte. */
const andar = (x: number, y: number): Posicao => [
  centro[0] + x / (111_320 * Math.cos((centro[1] * Math.PI) / 180)),
  centro[1] + y / 111_320,
];

describe('geometria', () => {
  it('mede distância em metros', () => {
    expect(distancia(centro, andar(300, 400))).toBeCloseTo(500, 0);
  });

  it('o círculo pega quem está dentro do raio e deixa de fora quem passa', () => {
    const area = circulo(centro, 300);
    expect(dentroDaArea(andar(298, 0), area)).toBe(true);
    expect(dentroDaArea(andar(0, -302), area)).toBe(false);
  });

  it('a faixa da rua vale para os dois lados e para as pontas', () => {
    const rua = [[centro, andar(1000, 0), andar(1000, 500)]];
    const casos: [Posicao, boolean][] = [
      [andar(500, 290), true],
      [andar(500, -290), true],
      [andar(500, -310), false],
      [andar(-290, 0), true],
      [andar(-310, 0), false],
      [andar(1290, 250), true],
    ];
    for (const [ponto, esperado] of casos) {
      expect(distanciaARua(ponto, rua) <= 300).toBe(esperado);
      // O desenho no mapa precisa bater com a regra
      expect(dentroDaArea(ponto, faixa(rua, 300))).toBe(esperado);
    }
  });

  it('respeita furo e polígono múltiplo', () => {
    const quadrado = (m: number): Posicao[] => [
      andar(-m, -m),
      andar(m, -m),
      andar(m, m),
      andar(-m, m),
      andar(-m, -m),
    ];
    const area: Area = {
      type: 'MultiPolygon',
      coordinates: [[quadrado(500), quadrado(100)]],
    };
    expect(dentroDaArea(andar(0, 0), area)).toBe(false);
    expect(dentroDaArea(andar(200, 200), area)).toBe(true);
  });
});
