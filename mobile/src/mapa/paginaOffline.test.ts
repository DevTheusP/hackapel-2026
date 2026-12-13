import { paginaOffline } from './paginaOffline';

describe('mapa offline', () => {
  const html = paginaOffline({ lat: -31.7601, lon: -52.3012 });

  it('lê o mapa e as fontes de dentro do app, sem servidor de mapa', () => {
    expect(html).toContain("url:'pmtiles://pelotas'");
    expect(html).toContain("glyphs:'fontes://{fontstack}/{range}'");
    expect(html).not.toContain('tile.openstreetmap.org');
  });

  it('centra no ponto da visita e cita o OpenStreetMap', () => {
    expect(html).toContain('center:[-52.3012,-31.7601]');
    expect(html).toContain('© colaboradores do OpenStreetMap');
  });
});
