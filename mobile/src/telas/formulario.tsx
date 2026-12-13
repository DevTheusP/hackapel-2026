import { useState } from 'react';
import { Erro } from '../ui';

/** Guarda qual campo falhou, para o erro aparecer embaixo dele. */
export function useFalha<C extends string>() {
  const [falha, setFalha] = useState<{ campo: C; texto: string } | null>(null);
  return {
    falha,
    /** Mostra o erro no campo e devolve `true` para quem chamou parar o envio. */
    marcar: (campo: C, texto: string) => {
      setFalha({ campo, texto });
      return true;
    },
    limpar: () => setFalha(null),
    /** O erro some quando a pessoa mexe no campo que falhou. */
    mexeu: (campo: C) => setFalha((f) => (f?.campo === campo ? null : f)),
    /** Erro deste campo, para pôr logo abaixo dele. */
    erroDe: (campo: C) => <Erro>{falha?.campo === campo ? falha.texto : null}</Erro>,
    /** Aviso curto no rodapé, perto do botão: o campo pode estar fora da tela. */
    noRodape: falha ? 'Confira o campo marcado acima.' : null,
  };
}
