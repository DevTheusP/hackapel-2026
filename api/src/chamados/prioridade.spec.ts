import type { Resumo } from '../ia/resumo.js';
import {
  calcularPrioridade,
  compararPrioridade,
  type EntradaDaPrioridade,
} from './prioridade.js';

const agora = new Date('2026-12-13T12:00:00.000Z');
const antes = (min: number) =>
  new Date(agora.getTime() - min * 60_000).toISOString();
const resumo = (r: Partial<Resumo>): Resumo => ({
  situacao: null,
  pessoas_no_local: null,
  necessidades: [],
  urgencia_mencionada: false,
  resumo: '',
  ...r,
});
const base = (e: Partial<EntradaDaPrioridade> = {}): EntradaDaPrioridade => ({
  categoria: 'falta de luz',
  pessoa: null,
  relatos: [],
  ninguem_atendeu_em: null,
  interessados: 1,
  aberto_desde: antes(5),
  chamados_perto: 0,
  aberto: true,
  agora,
  ...e,
});
const pessoa = {
  idade: null,
  mora_sozinho: false,
  acamado: false,
  mobilidade_reduzida: false,
  deficiencia: false,
};

describe('calcularPrioridade', () => {
  it('não desconta pontos se o celular estiver adiantado', () => {
    const p = calcularPrioridade(base({ ninguem_atendeu_em: antes(-1) }));
    expect(p.pontos).toBe(60);
    expect(p.nivel).toBe('vida');
  });

  it('compara instantes de visita e relato mesmo com fusos diferentes', () => {
    const relato = { resumo: resumo({ situacao: 'ok' }), criado_em: antes(30) };
    const nivel = (hora: string) =>
      calcularPrioridade(base({ relatos: [relato], ninguem_atendeu_em: hora }))
        .nivel;
    expect(nivel('2026-12-13T08:45:00-03:00')).toBe('vida');
    expect(nivel('2026-12-13T08:30:00-03:00')).toBe('baixa');
    expect(nivel('2026-12-13T12:15:00+01:00')).toBe('baixa');
  });

  it('urgência no último relato passa na frente de qualquer vulnerabilidade', () => {
    const urgente = calcularPrioridade(
      base({
        relatos: [
          {
            resumo: resumo({ urgencia_mencionada: true }),
            criado_em: antes(10),
          },
        ],
      }),
    );
    const vulneravel = calcularPrioridade(
      base({
        pessoa: {
          ...pessoa,
          acamado: true,
          mora_sozinho: true,
          idade: 90,
          deficiencia: true,
        },
        chamados_perto: 3,
        interessados: 0,
      }),
    );
    expect(urgente.nivel).toBe('vida');
    expect(urgente.motivos[0]).toBe('Urgência no último relato');
    expect(compararPrioridade(urgente, vulneravel)).toBeLessThan(0);
  });

  it('"Ninguém atendeu" é risco à vida e sobe com o tempo sem resposta', () => {
    const agoraMesmo = calcularPrioridade(
      base({ ninguem_atendeu_em: antes(10) }),
    );
    const tresHoras = calcularPrioridade(
      base({ ninguem_atendeu_em: antes(190) }),
    );
    expect(agoraMesmo.nivel).toBe('vida');
    expect(tresHoras.pontos - agoraMesmo.pontos).toBe(30);
    expect(tresHoras.motivos[0]).toBe('Ninguém atendeu há 3 horas');
  });

  it('um relato depois do "Ninguém atendeu" encerra o alerta', () => {
    const p = calcularPrioridade(
      base({
        ninguem_atendeu_em: antes(60),
        relatos: [{ resumo: resumo({ situacao: 'ok' }), criado_em: antes(30) }],
      }),
    );
    expect(p.nivel).toBe('baixa');
  });

  it('relatos que divergem viram risco à vida, mesmo com o último dizendo que está bem', () => {
    const p = calcularPrioridade(
      base({
        relatos: [
          { resumo: resumo({ situacao: 'ok' }), criado_em: antes(10) },
          {
            resumo: resumo({
              situacao: 'precisa_ajuda',
              necessidades: ['remedio'],
            }),
            criado_em: antes(40),
          },
        ],
      }),
    );
    expect(p.nivel).toBe('vida');
    expect(p.motivos).toContain('Relatos divergem: um pediu ajuda');
  });

  it('acamada pesa mais em falta de luz; dificuldade para andar pesa mais na água', () => {
    const luz = calcularPrioridade(
      base({ pessoa: { ...pessoa, acamado: true } }),
    );
    const vento = calcularPrioridade(
      base({ categoria: 'vendaval', pessoa: { ...pessoa, acamado: true } }),
    );
    expect(luz.pontos - vento.pontos).toBe(20);
    expect(luz.motivos).toContain('Acamada em falta de luz');
    const agua = calcularPrioridade(
      base({
        categoria: 'Alagamento',
        pessoa: { ...pessoa, mobilidade_reduzida: true },
      }),
    );
    expect(agua.motivos).toContain('Dificuldade para andar em Alagamento');
  });

  it('sem ninguém indo por mais de 30 min, avisa e sobe', () => {
    const p = calcularPrioridade(
      base({ interessados: 0, aberto_desde: antes(45) }),
    );
    expect(p.motivos).toContain('Ninguém vai há 45 min');
    expect(p.pontos).toBe(20);
  });

  it('último relato "está bem" vai para o fim, mas continua na lista', () => {
    const bem = calcularPrioridade(
      base({
        pessoa: { ...pessoa, acamado: true, idade: 88 },
        relatos: [{ resumo: resumo({ situacao: 'ok' }), criado_em: antes(10) }],
      }),
    );
    const semVisita = calcularPrioridade(base());
    expect(bem.nivel).toBe('baixa');
    expect(bem.motivos[0]).toBe('Último relato: está bem');
    expect(compararPrioridade(semVisita, bem)).toBeLessThan(0);
  });

  it('chamados perto contam até 3', () => {
    const p = calcularPrioridade(base({ chamados_perto: 5 }));
    expect(p.pontos).toBe(30);
    expect(p.motivos).toContain('5 outros chamados perto nas últimas 6 h');
  });
});
