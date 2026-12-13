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
