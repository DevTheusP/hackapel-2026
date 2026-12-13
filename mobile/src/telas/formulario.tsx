import { useState } from 'react';
import { Erro } from '../ui';

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Confere todos os campos de uma vez. Cada erro aparece embaixo do seu campo e o rodapé,
 * perto do botão, lista qual campo está errado e por quê ("CPF: os números não batem").
 */
export function useFalha<C extends string>(rotulos: Record<C, string>) {
  const [falhas, setFalhas] = useState<Partial<Record<C, string>>>({});
  const lista = (Object.keys(falhas) as C[]).map((c) => `${rotulos[c]}: ${falhas[c]}`);
  return {
    /** Recebe [campo, problema ou false]. Devolve `true` se algum falhou, para parar o envio. */
    conferir: (regras: [C, string | false][]) => {
      const novas: Partial<Record<C, string>> = {};
      for (const [campo, problema] of regras)
        if (problema && !novas[campo]) novas[campo] = problema;
      setFalhas(novas);
      return Object.keys(novas).length > 0;
    },
    /** Marca um campo só, sem mexer nos outros erros. */
    marcar: (campo: C, problema: string) => {
      setFalhas((f) => ({ ...f, [campo]: problema }));
      return true;
    },
    limpar: () => setFalhas({}),
    /** O erro do campo some quando a pessoa mexe nele. */
    mexeu: (campo: C) =>
      setFalhas((f) => {
        if (!f[campo]) return f;
        const resto = { ...f };
        delete resto[campo];
        return resto;
      }),
    /** Erro deste campo, para pôr logo abaixo dele. */
    erroDe: (campo: C) => <Erro>{falhas[campo] ? maiuscula(falhas[campo]) : null}</Erro>,
    /** Rodapé: o campo pode estar fora da tela, então diz qual é e o que corrigir. */
    noRodape: !lista.length
      ? null
      : lista.length === 1
        ? `Corrija o campo ${lista[0]}`
        : `Corrija ${lista.length} campos:\n${lista.map((l) => `• ${l}`).join('\n')}`,
  };
}
