import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';

export const agora = () => new Date().toISOString();

export const hashDeToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

export const novoToken = () => randomBytes(32).toString('base64url');

/** Maiúsculas, sem acento e sem pontuação: para comparar nomes de rua, bairro e categoria. */
export const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();

export const idSchema = z.coerce.number().int().positive();
export const uuidSchema = z.uuid();

/** Aceita ISO 8601 com fuso e guarda em UTC, para ordenar como texto. */
export const dataSchema = z.iso
  .datetime({ offset: true })
  .transform((d) => new Date(d).toISOString());

export const latSchema = z.number().min(-90).max(90);
export const lonSchema = z.number().min(-180).max(180);
export const raioSchema = z.number().int().min(10).max(5000);

/** Executa uma tarefa por vez: evita busca ativa repetida em chamados simultâneos. */
export class Fila {
  private ultima: Promise<unknown> = Promise.resolve();

  executar<T>(tarefa: () => Promise<T>): Promise<T> {
    const atual = this.ultima.then(tarefa, tarefa);
    this.ultima = atual.catch(() => undefined);
    return atual;
  }
}

/** CPF só com os 11 dígitos, se os dígitos verificadores batem; senão null. */
export function cpfValido(texto: string): string | null {
  const d = texto.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return null;
  const digito = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]) ? d : null;
}

/** Aceita com ou sem pontuação; guarda só os 11 dígitos. */
export const cpfSchema = z
  .string('Informe o CPF')
  .trim()
  .transform((t, ctx) => {
    const cpf = cpfValido(t);
    if (!cpf) {
      ctx.addIssue({ code: 'custom', message: 'os números não batem. Confira os 11 dígitos.' });
      return z.NEVER;
    }
    return cpf;
  });

/** CPF de mentira e válido, gerado a partir de um número (só para seed e testes). */
export function cpfDeTeste(n: number): string {
  const base = String(100000000 + (n % 900000000)).slice(0, 9);
  for (let dv = 0; dv < 100; dv++) {
    const cpf = base + String(dv).padStart(2, '0');
    if (cpfValido(cpf)) return cpf;
  }
  throw new Error('inalcançável');
}
