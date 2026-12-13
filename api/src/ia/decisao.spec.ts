import {
  contradizResumo,
  decidirPorRegra,
  mensagensDecisao,
  MAX_CORRECOES,
} from './decisao.js';
import { resumirPorRegra, type Resumo } from './resumo.js';

const base: Resumo = {
  situacao: 'ok',
  pessoas_no_local: 1,
  necessidades: [],
  urgencia_mencionada: false,
  resumo: '',
};

describe('decidirPorRegra (fallback da sugestão de decisão)', () => {
  it('pessoa bem ou removida sugere sucesso', () => {
    expect(decidirPorRegra(base).decisao).toBe('concluido_sucesso');
    expect(
      decidirPorRegra({ ...base, situacao: 'removido', pessoas_no_local: 0 })
        .decisao,
    ).toBe('concluido_sucesso');
  });

  it('ninguém atendeu sugere inconclusivo (nova visita), não tira do mapa', () => {
    const resumo = resumirPorRegra('Bati na porta e não encontrei ninguém.');
    const sugestao = decidirPorRegra(resumo);
    expect(sugestao.decisao).toBe('concluido_inconclusivo');
    expect(sugestao.motivo).toMatch(/nova visita/);
  });

  it('algo faltando ou urgência mantém em andamento', () => {
    expect(
      decidirPorRegra({
        ...base,
        situacao: 'precisa_ajuda',
        necessidades: ['remedio'],
      }),
    ).toEqual({
      decisao: 'manter_em_andamento',
      motivo: 'Ainda falta: remedio.',
    });
    expect(
      decidirPorRegra({
        ...base,
        situacao: 'removido',
        urgencia_mencionada: true,
      }).decisao,
    ).toBe('manter_em_andamento');
  });

  it('relato vago sugere inconclusivo', () => {
    expect(decidirPorRegra({ ...base, situacao: null }).decisao).toBe(
      'concluido_inconclusivo',
    );
  });
});

describe('mensagensDecisao', () => {
  it('põe só as correções mais recentes da Defesa Civil como exemplo, antes do relato', () => {
    const correcoes = Array.from({ length: MAX_CORRECOES + 2 }, (_, i) => ({
      texto: `relato ${i}`,
      decisao: 'concluido_sucesso' as const,
    }));
    const msgs = mensagensDecisao('relato novo', base, correcoes);
    const textos = msgs.map((m) => m.content).join('\n');
    expect(textos).not.toContain('relato 0');
    expect(textos).not.toContain('relato 1\n');
    expect(textos).toContain(`relato ${MAX_CORRECOES + 1}`);
    expect(msgs.at(-1)?.content).toContain('Relato: relato novo');
  });

  it('põe a memória do chamado (visitas anteriores) junto do relato novo', () => {
    const msgs = mensagensDecisao(
      'voltei e ela está bem',
      base,
      [],
      ['Comentário: ninguém atendeu, vizinho disse que ela vai à filha'],
    );
    const ultima = msgs.at(-1)?.content ?? '';
    expect(ultima).toContain('Histórico deste chamado');
    expect(ultima).toContain('vizinho disse');
    expect(ultima.indexOf('Histórico')).toBeLessThan(ultima.indexOf('Relato:'));
  });
});

describe('contradizResumo (trava de coerência depois do modelo)', () => {
  const sucesso = { decisao: 'concluido_sucesso' as const, motivo: 'ok' };
  const falta: Resumo = {
    ...base,
    situacao: 'precisa_ajuda',
    necessidades: ['remedio'],
  };

  it('falta algo e as palavras-chave confirmam: não pode concluir com sucesso (v057)', () => {
    const texto =
      'o seu Jorge tá bem, ele tem comida, a filha trouxe ontem, mas pera, ele disse que tá sem o remédio da pressão';
    expect(
      contradizResumo(falta, sucesso, resumirPorRegra(texto).necessidades),
    ).toBe(true);
  });

  it('resolvido na visita: o modelo pode concluir mesmo se o resumo listou a necessidade', () => {
    const texto =
      'a dona Iracema tá bem, tem os remédio da pressão, tá com água também, tá tranquila';
    expect(
      contradizResumo(falta, sucesso, resumirPorRegra(texto).necessidades),
    ).toBe(false);
  });

  it('removida para lugar seguro pode concluir com sucesso', () => {
    const removida: Resumo = { ...falta, situacao: 'removido' };
    expect(
      contradizResumo(
        removida,
        sucesso,
        resumirPorRegra('levaram ela pro abrigo, tá sem o remédio')
          .necessidades,
      ),
    ).toBe(false);
  });

  it('continua: urgência nunca conclui e pessoa bem nunca é inconclusivo', () => {
    expect(
      contradizResumo({ ...base, urgencia_mencionada: true }, sucesso),
    ).toBe(true);
    expect(
      contradizResumo(base, { decisao: 'concluido_inconclusivo', motivo: 'x' }),
    ).toBe(true);
  });
});
