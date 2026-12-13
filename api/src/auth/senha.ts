import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  type ScryptOptions,
} from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify<string, Buffer, number, ScryptOptions, Buffer>(
  scryptCb,
);
const OPCOES = { N: 16384, r: 8, p: 1 };

export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const chave = await scrypt(senha, sal, 32, OPCOES);
  return `${sal.toString('hex')}:${chave.toString('hex')}`;
}

/** Sem hash (usuário não existe) também gasta o mesmo tempo, para não revelar quem tem conta. */
export async function conferirSenha(
  senha: string,
  hash: string | null | undefined,
): Promise<boolean> {
  const [sal, esperado] = (hash ?? `${'0'.repeat(32)}:${'0'.repeat(64)}`)
    .split(':')
    .map((h) => Buffer.from(h, 'hex'));
  const chave = await scrypt(senha, sal, 32, OPCOES);
  return timingSafeEqual(chave, esperado) && Boolean(hash);
}
