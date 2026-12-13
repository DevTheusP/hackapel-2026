// Copia geral/docs/termos-de-uso.md para o painel e o app (que mostra os termos sem sinal).
// Mudou os termos? Rode: node geral/scripts/sincronizar-termos.mjs
// Se a versão mudar, atualize também TERMOS_VERSAO em api/src/config/termos.ts.
import { readFileSync, writeFileSync } from 'node:fs';

const raiz = new URL('../../', import.meta.url);
const texto = readFileSync(new URL('geral/docs/termos-de-uso.md', raiz), 'utf8');
const codigo = `// Gerado por geral/scripts/sincronizar-termos.mjs. Não edite à mão.
export const TERMOS = ${JSON.stringify(texto)};
`;
for (const app of ['dashboard', 'mobile'])
  writeFileSync(new URL(`${app}/src/termos.ts`, raiz), codigo);
