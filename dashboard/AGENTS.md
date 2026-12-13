# dashboard/: regras para IA e pessoas

Painel web da Defesa Civil (`/admin`) e página pública de transparência (`/`). Vale junto com o `AGENTS.md` da raiz. Contrato das rotas: `geral/docs/contract.md` e `geral/docs/mock/`.

## Stack
- **React 19 + Vite 8 + TypeScript strict**, Node 24 LTS (`.nvmrc`). Porta **5173**.
- O front sempre chama o caminho relativo `/api/...`; o Vite faz proxy para a API em `http://localhost:8000` (`vite.config.ts`).
- **Lint:** oxlint (`npm run lint`, já vem no template do Vite). **Testes:** Vitest + Testing Library + jsdom.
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
src/App.tsx        tela inicial (mostra o estado da API)
src/api/           cliente e tipos da API
src/*.test.tsx     testes ao lado do código
```

## Regras
- Português, alto contraste, legível em projetor.
- Só dependências MIT, BSD, ISC ou Apache. Confira antes de instalar.
- A IA só **sugere** ("a IA sugere"); decidir é sempre da Defesa Civil.

## Skills (`dashboard/.claude/skills/`)
- `frontend-design` (criar telas), `frontend-patterns`, `vercel-react-best-practices`, `web-design-guidelines` (revisar UI), `webapp-testing` (Playwright no fluxo da demo).
- Da raiz: `impeccable` (polir antes da demo), `ui-ux-pro-max` (paleta e UX).
- Codex: peça "leia `dashboard/.claude/skills/<nome>/SKILL.md` e siga".
