# API (NestJS)

API da plataforma NUPDEC em `http://localhost:8000/api`. Regras e estrutura: `AGENTS.md`.

```bash
npm install
npm run start:offline    # SQLite, sem Docker
# ou: cp .env.example .env && npm run db:up && npm run start:dev   (Postgres)
```

Testes: `npm test` (unitários) e `npm run test:e2e` (e2e, SQLite em memória).
