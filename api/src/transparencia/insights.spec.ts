import { describe, expect, it } from 'vitest';
import {
  boletimPorRegra,
  calcularInsights,
  numerosConferem,
  textoConfere,
  type ChamadoParaInsights,
} from './insights.js';

const chamado = (
  id: number,
  resultado: ChamadoParaInsights['resultado'],
  zona: string,
  horas = 2,
): ChamadoParaInsights => ({
  id,
  status: resultado ? 'concluido_sucesso' : 'aguardando_atendimento',
  resultado,
  zona,
  categoria: 'vendaval',
  criado_em: '2026-12-13T06:00:00.000Z',
  concluido_em: null,
  atendido_em: resultado
    ? new Date(
        Date.parse('2026-12-13T06:00:00.000Z') + horas * 3_600_000,
      ).toISOString()
    : null,
});

describe('calcularInsights', () => {
  const i = calcularInsights(
    [
      chamado(1, 'resolvido', 'Centro', 1),
      chamado(2, 'nao_resolvido', 'Centro', 3),
      chamado(3, 'inconclusivo', 'Areal'),
      chamado(4, null, 'Areal'),
    ],
    [
      { chamado_id: 2, necessidades: ['remedio', 'energia'], urgente: false },
      { chamado_id: 2, necessidades: ['remedio'], urgente: true },
      { chamado_id: 1, necessidades: ['remedio'], urgente: false },
    ],
  );

  it('conta resultados, percentuais e zonas', () => {
    expect(i).toMatchObject({
      visitas: 3,
      resolvidos: 1,
      encaminhados: 1,
      inconclusivos: 1,
      em_aberto: 1,
      pct_resolvidos: 33,
      urgencias: 1,
      horas_ate_visita: 2,
    });
    expect(i.por_zona[0]).toMatchObject({ zona: 'Centro', visitas: 2 });
  });

  it('conta cada pessoa uma vez por necessidade', () => {
    expect(i.necessidades).toEqual([
      { necessidade: 'remedio', pessoas: 2 },
      { necessidade: 'energia', pessoas: 1 },
    ]);
    expect(i.necessidades_por_zona).toHaveLength(1);
  });

  it('aceita só texto com números que existem nas estatísticas', () => {
    expect(numerosConferem('Foram 3 visitas e 33% resolvidas.', i)).toBe(true);
    expect(numerosConferem('Foram 4 visitas.', i)).toBe(false);
    expect(numerosConferem(boletimPorRegra(i), i)).toBe(true);
  });

  it('boletim da regra sem visitas', () => {
    expect(boletimPorRegra(calcularInsights([], []))).toBe(
      'Ainda não há visitas registradas.',
    );
  });
});

describe('textoConfere', () => {
  const i = calcularInsights(
    [chamado(1, 'resolvido', 'Centro'), chamado(2, null, 'Fragata')],
    [],
  );
  it('recusa zona sem visita, mesmo sem número errado', () => {
    expect(
      textoConfere('O Centro teve 1 visita, seguida pela Fragata.', i),
    ).toBe(false);
    expect(textoConfere('O Centro teve 1 visita resolvida.', i)).toBe(true);
  });
  it('recusa número que não está nos fatos', () => {
    expect(textoConfere('Foram 5 visitas no Centro.', i)).toBe(false);
  });
});
