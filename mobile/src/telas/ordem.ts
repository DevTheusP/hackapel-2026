import type { Chamado } from '../api/tipos';

const NIVEL = { vida: 0, alta: 1, normal: 2, baixa: 3 } as const;

/**
 * Ordem da lista do voluntário: primeiro os da zona dele, depois os que ninguém disse
 * que vai, depois a prioridade da API (nível e pontos). Quem corre risco perto de você
 * e está sem ninguém aparece no topo.
 */
export function ordenarParaVoluntario(lista: Chamado[], zona: string | null | undefined): Chamado[] {
  const naZona = (c: Chamado) => (zona && c.zona_nome === zona ? 0 : 1);
  const semNinguem = (c: Chamado) => (c.interessados === 0 ? 0 : 1);
  const nivel = (c: Chamado) => NIVEL[c.prioridade?.nivel ?? 'normal'];
  return [...lista].sort(
    (a, b) =>
      naZona(a) - naZona(b) ||
      semNinguem(a) - semNinguem(b) ||
      nivel(a) - nivel(b) ||
      (b.prioridade?.pontos ?? 0) - (a.prioridade?.pontos ?? 0),
  );
}
