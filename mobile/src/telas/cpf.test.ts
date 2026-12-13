import { cpfDeTeste, cpfValido, mascaraCpf } from './cpf';

// Gerado na hora: nenhum CPF fica escrito no repo
const valido = cpfDeTeste('100200300');
const comPontos = `${valido.slice(0, 3)}.${valido.slice(3, 6)}.${valido.slice(6, 9)}-${valido.slice(9)}`;
const errado = valido.slice(0, 10) + ((Number(valido[10]) + 1) % 10);

describe('CPF', () => {
  it.each([
    ['100', '100'],
    ['1002', '100.2'],
    ['1002003', '100.200.3'],
  ])('%s vira %s', (entrada, saida) => expect(mascaraCpf(entrada)).toBe(saida));

  it('formata os 11 dígitos e corta o excesso', () => {
    expect(mascaraCpf(valido)).toBe(comPontos);
    expect(mascaraCpf(`${comPontos}99`)).toBe(comPontos);
  });

  it('confere os dígitos verificadores', () => {
    expect(cpfValido(comPontos)).toBe(true);
    expect(cpfValido(errado)).toBe(false);
    expect(cpfValido('1'.repeat(11))).toBe(false);
    expect(cpfValido('123')).toBe(false);
  });
});
