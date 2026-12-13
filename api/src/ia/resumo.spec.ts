import { resumirPorRegra, resumoSchema } from './resumo.js';

// Texto fixo da demo (docs/contract.md, "Textos fixos da demo")
const AUDIO_DA_CARLA =
  'Cheguei na casa da Dona Maria, ela está bem, mas caiu uma árvore no pátio, a luz está cortada e ela está sem o remédio da pressão, precisa que alguém traga hoje';

describe('resumirPorRegra (fallback da IA)', () => {
  it('organiza o relato fixo da demo como o contrato espera', () => {
    const resumo = resumirPorRegra(AUDIO_DA_CARLA);
    expect(resumo).toMatchObject({
      situacao: 'precisa_ajuda',
      pessoas_no_local: 1,
      necessidades: ['remedio'],
      urgencia_mencionada: false,
    });
    expect(() => resumoSchema.parse(resumo)).not.toThrow();
  });

  it('marca ninguém em casa como nao_encontrado', () => {
    expect(
      resumirPorRegra('Bati na porta e não encontrei ninguém.'),
    ).toMatchObject({
      situacao: 'nao_encontrado',
      pessoas_no_local: 0,
      necessidades: [],
    });
  });

  it('detecta urgência', () => {
    const resumo = resumirPorRegra('O seu Pedro desmaiou e está sem água');
    expect(resumo.urgencia_mencionada).toBe(true);
    expect(resumo.necessidades).toEqual(['agua']);
    expect(resumo.situacao).toBe('precisa_ajuda');
  });

  it.each([
    ['Cheguei na casa. Ela está bem, tem água e remédio, o filho está junto.', []],
    ['A filha trouxe comida e ela já tomou o remédio, tá tudo certo.', []],
    ['Ela tá sem luz, mas tem comida e água.', ['energia']],
    ['Ela não tem remédio em casa.', ['remedio']],
    ['Tem comida, mas falta água e o remédio acabou.', ['remedio', 'agua']],
    ['A filha trouxe comida, falta o remédio.', ['remedio']],
    ['O remédio dela acabou.', ['remedio']],
  ])('não conta como falta o que a pessoa tem: "%s"', (texto, esperado) => {
    expect(resumirPorRegra(texto).necessidades).toEqual(esperado);
  });

  it('pessoa bem que tem tudo fica ok', () => {
    expect(
      resumirPorRegra('Ela está bem, tem água e remédio.'),
    ).toMatchObject({ situacao: 'ok', necessidades: [] });
  });

  it('não inventa: relato vago vira null', () => {
    expect(resumirPorRegra('Passei na rua.')).toMatchObject({
      situacao: null,
      pessoas_no_local: null,
      necessidades: [],
    });
  });

  it.each([
    'A Wikipédia é uma enciclopédia livre.',
    'Não encontrei o artigo que procurava.',
    'Uma pergunta sem resposta.',
  ])('não presume uma visita sem contato em "%s"', (texto) => {
    expect(resumirPorRegra(texto)).toMatchObject({
      situacao: null,
      pessoas_no_local: null,
      necessidades: [],
      urgencia_mencionada: false,
    });
  });

  it.each([
    'Bati e ninguém respondeu.',
    'Ninguem atendeu.',
    'Ouvi barulho, mas ninguém abriu.',
    'Não achei o endereço.',
  ])('reconhece a tentativa sem presumir casa vazia em "%s"', (texto) => {
    expect(resumirPorRegra(texto)).toMatchObject({
      situacao: 'nao_encontrado',
      pessoas_no_local: null,
    });
  });
});
