import { mascaraTelefone } from './telefone';

describe('mascaraTelefone', () => {
  it.each([
    ['', ''],
    ['5', '(5'],
    ['53', '(53'],
    ['539', '(53) 9'],
    ['539999', '(53) 9999'],
    ['5399999', '(53) 9999-9'],
    ['5332222222', '(53) 3222-2222'],
    ['53999990001', '(53) 99999-0001'],
    ['539999900012', '(53) 99999-0001'],
    ['(53) 9999-90001', '(53) 99999-0001'],
  ])('%s vira %s', (entrada, saida) => expect(mascaraTelefone(entrada)).toBe(saida));

  it('apagar o fim não trava no parêntese', () => {
    expect(mascaraTelefone('(53) ')).toBe('(53');
    expect(mascaraTelefone('(5')).toBe('(5');
  });

  it('deixa como está o telefone do seed, com X', () => {
    expect(mascaraTelefone('(53) 9XXXX-0001')).toBe('(53) 9XXXX-0001');
    expect(mascaraTelefone('(53) 9X')).toBe('(53) 9X');
  });

  it('tira o +55 que o teclado preenche, sem mexer no DDD 55', () => {
    expect(mascaraTelefone('+55 53 90000-0003')).toBe('(53) 90000-0003');
    expect(mascaraTelefone('5553900000003')).toBe('(53) 90000-0003');
    expect(mascaraTelefone('(55) 90000-00031')).toBe('(55) 90000-0003');
  });
});
