import { createContext, use } from 'react';
import type { Chamado, Resultado } from './api/tipos';

export type Rota =
  | { tela: 'inicio' | 'login' | 'cadastro' | 'pessoa' | 'termos' }
  | { tela: 'chamados' | 'conta' | 'fila' }
  | { tela: 'chamado' | 'relato' | 'rota'; chamado: Chamado }
  | { tela: 'enviado'; id: string; nome: string; resultado?: Resultado };

type Navegacao = {
  ir: (rota: Rota) => void;
  voltar: () => void;
  /** Troca a pilha inteira: usado ao entrar, sair e terminar um relato. */
  recomecar: (rota: Rota) => void;
};
/** `false` quando outra tela está por cima desta. */
export const TelaVisivel = createContext(true);
export const ContextoNavegacao = createContext<Navegacao | null>(null);

export function useNavegacao(): Navegacao {
  const n = use(ContextoNavegacao);
  if (!n) throw new Error('useNavegacao fora do App');
  return n;
}
