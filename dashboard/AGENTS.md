# dashboard/: regras para IA e pessoas

Painel web da Defesa Civil (`/admin`) e página pública de transparência (`/`). Vale junto com o `AGENTS.md` da raiz. Contrato das rotas: `geral/docs/contract.md`. Telas e campos: `geral/docs/features.md`.

## Stack
- **React 19 + Vite 8 + TypeScript strict**, Node 24 LTS (`.nvmrc`). Porta **5173**.
- O front sempre chama o caminho relativo `/api/...`; o Vite faz proxy para a API em `http://localhost:8000` (`vite.config.ts`).
- **Lint:** oxlint (`npm run lint`, já vem no template do Vite). **Testes:** Vitest + Testing Library + jsdom.
- **Rotas:** `react-router` (MIT).
- **Mapa:** Leaflet direto com `useRef`/`useEffect` + OpenStreetMap. **Proibido `react-leaflet`** (licença Hippocratic), Google Maps e Mapbox.
- Tipos da API em `src/api/` (espelho do contrato, sem `any`).

## Comandos
```bash
npm install
npm run dev          # http://localhost:5173 (suba a API antes)
npm run lint && npm run typecheck
npm test
npm run build
```

## Estrutura
```
src/main.tsx       entrada
src/App.tsx        rotas, menu e login
src/api/           cliente (token, erros) e tipos da API
src/paginas/       uma tela por arquivo
src/comum/         mapa, componentes, textos e useDados/useAcao
src/estilo.css     estilo único
src/termos.ts      gerado por geral/scripts/sincronizar-termos.mjs; não edite
src/*.test.tsx     testes ao lado do código
```

## Regras
- Português, alto contraste, legível em projetor.
- Só dependências MIT, BSD, ISC ou Apache. Confira antes de instalar.
- IA só no boletim público da transparência (dados das visitas registradas pelos voluntários no app). O registro da visita não passa por IA; o resultado é do voluntário e concluir os encaminhados é da Defesa Civil.

## Skills (`dashboard/.claude/skills/`)
- `frontend-design` (criar telas), `frontend-patterns`, `vercel-react-best-practices`, `web-design-guidelines` (revisar UI), `webapp-testing` (Playwright no fluxo da demo).
- Da raiz: `impeccable` (polir antes da demo), `ui-ux-pro-max` (paleta e UX).
- Codex: peça "leia `dashboard/.claude/skills/<nome>/SKILL.md` e siga".
