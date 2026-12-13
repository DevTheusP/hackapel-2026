import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GeoService } from './geo.service.js';

const feicao = (properties: object, type: string, coordinates: unknown) => ({
  properties,
  geometry: { type, coordinates },
});
const quadra = (x: number) => [
  [
    [x, -31.8],
    [x + 0.01, -31.8],
    [x + 0.01, -31.7],
    [x, -31.7],
    [x, -31.8],
  ],
];

describe('GeoService com DADOS_DIR', () => {
  let pasta: string;
  let geo: GeoService;

  beforeAll(() => {
    pasta = mkdtempSync(join(tmpdir(), 'geo-'));
    const dados = join(pasta, 'publicos', 'geopelotas');
    mkdirSync(dados, { recursive: true });
    const gravar = (nome: string, features: object[]) =>
      writeFileSync(join(dados, nome), JSON.stringify({ features }));
    gravar('microrregioes.geojson', [
      feicao(
        { NOMEMACRO: 'LARANJAL', NOMEMICRO: 'VALVERDE' },
        'Polygon',
        quadra(-52.24),
      ),
      feicao(
        { NOMEMACRO: 'AREAL', NOMEMICRO: 'VAZIO URBANO' },
        'Polygon',
        quadra(-52.3),
      ),
    ]);
    const linha = (y: number) => [
      [-52.24, y],
      [-52.23, y],
    ];
    gravar('logradouros.geojson', [
      feicao({ NOME_MAP: 'AV JOSÉ MARIA' }, 'LineString', linha(-31.75)),
      feicao({ NOME_MAP: 'RUA GENERAL OSORIO' }, 'LineString', linha(-31.76)),
      feicao({ NOME_MAP: 'RUA GENERAL NETO' }, 'LineString', linha(-31.77)),
    ]);
    vi.stubEnv('DADOS_DIR', pasta);
    geo = new GeoService();
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    rmSync(pasta, { recursive: true });
  });

  it('acha a rua sem ligar para tipo, acento e maiúsculas', () => {
    expect(geo.resolver({ rua: 'Avenida Jose Maria' }, 300)?.tipo).toBe('rua');
    expect(geo.resolver({ rua: 'osório' }, 300)?.tipo).toBe('rua');
  });

  it('não chuta quando o nome serve para mais de uma rua', () => {
    expect(geo.resolver({ rua: 'Rua General' }, 300)).toBeNull();
  });

  it('cai do mais preciso para o menos preciso', () => {
    const local = { rua: 'Rua que não existe', bairro: 'valverde', zona_id: 1 };
    expect(geo.resolver(local, 300)?.tipo).toBe('bairro');
    expect(geo.resolver({ ...local, bairro: 'x' }, 300)?.tipo).toBe('zona');
    expect(
      geo.resolver({ ...local, lat: -31.75, lon: -52.235 }, 300)?.tipo,
    ).toBe('ponto');
  });

  it('agrupa as microrregiões em zonas', () => {
    expect(geo.zonas().map((z) => z.nome)).toEqual(['Areal', 'Laranjal']);
    expect(geo.zonaDe(-31.75, -52.235)?.nome).toBe('Laranjal');
  });
});
