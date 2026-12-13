/**
 * Formata o telefone enquanto a pessoa digita: `(53) 99999-9999` (ou `(53) 3222-2222`).
 * Só mexe quando o texto tem apenas dígitos e pontuação de telefone; qualquer outro
 * texto (por exemplo, com X no lugar dos dígitos) entra como foi escrito.
 */
export function mascaraTelefone(texto: string): string {
  if (!/^[+\d\s()-]*$/.test(texto)) return texto;
  let d = texto.replace(/\D/g, '');
  // O teclado preenche com +55. Quem digita já vem com a máscara "(": 55 ali é o DDD de Santa Maria
  if (d.length > 11 && d.startsWith('55') && !texto.trim().startsWith('(')) d = d.slice(2);
  d = d.slice(0, 11);
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  const corte = resto.length === 9 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}
