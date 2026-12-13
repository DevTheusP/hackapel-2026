/**
 * Endereço da API. No celular de verdade use o IP do notebook
 * (EXPO_PUBLIC_API_URL=http://192.168.x.x:8000); no emulador Android, 10.0.2.2.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

/** Resposta de GET /api/saude (docs/contract.md). */
export type Saude = {
  ok: boolean;
  ia: 'ollama' | 'fallback';
  transcricao: 'whisper' | 'indisponivel';
  stub: boolean;
  banco?: 'postgres' | 'sqlite';
};

export async function buscarSaude(): Promise<Saude> {
  const res = await fetch(`${API_URL}/api/saude`);
  if (!res.ok) throw new Error(`API respondeu ${res.status}`);
  return (await res.json()) as Saude;
}
