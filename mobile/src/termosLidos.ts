import { useSyncExternalStore } from 'react';

/**
 * Se a pessoa leu os termos até o fim nesta sessão do app. O aceite nos cadastros
 * só libera depois disso. Fica na memória: ao reabrir o app, precisa ler de novo.
 */
let lidos = false;
const ouvintes = new Set<() => void>();

export function marcarTermosLidos() {
  if (lidos) return;
  lidos = true;
  for (const f of ouvintes) f();
}

export function useTermosLidos(): boolean {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => lidos,
  );
}

/** Só para testes. */
export function esquecerTermosLidos() {
  lidos = false;
}
