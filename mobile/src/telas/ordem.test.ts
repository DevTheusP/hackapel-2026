import type { Chamado } from '../api/tipos';
import { ordenarParaVoluntario } from './ordem';

const c = (id: number, zona: string, interessados: number, nivel: 'vida' | 'alta' | 'normal', pontos = 0) =>
  ({ id, zona_nome: zona, interessados, prioridade: { nivel, pontos, motivos: [] } }) as unknown as Chamado;

describe('ordenarParaVoluntario', () => {
  it('zona do voluntário primeiro, depois sem ninguém indo, depois prioridade', () => {
    const lista = [
      c(1, 'Centro', 0, 'vida', 200),
      c(2, 'Areal', 1, 'vida', 150),
      c(3, 'Areal', 0, 'normal', 10),
      c(4, 'Areal', 0, 'alta', 70),
      c(5, 'Areal', 0, 'alta', 90),
    ];
    expect(ordenarParaVoluntario(lista, 'Areal').map((x) => x.id)).toEqual([5, 4, 3, 2, 1]);
  });

  it('sem zona conhecida, vale sem ninguém indo e prioridade', () => {
    const lista = [c(1, 'Centro', 2, 'vida'), c(2, 'Areal', 0, 'normal')];
    expect(ordenarParaVoluntario(lista, null).map((x) => x.id)).toEqual([2, 1]);
  });
});
