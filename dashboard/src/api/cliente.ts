/** Resposta de GET /api/saude (docs/contract.md). */
export type Saude = {
  ok: boolean
  ia: 'ollama' | 'fallback'
  transcricao: 'whisper' | 'indisponivel'
  stub: boolean
  banco?: 'postgres' | 'sqlite'
}

export async function buscarSaude(): Promise<Saude> {
  const res = await fetch('/api/saude')
  if (!res.ok) throw new Error(`API respondeu ${res.status}`)
  return (await res.json()) as Saude
}
