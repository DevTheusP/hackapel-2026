# api/: regras para IA e pessoas

Vale junto com o `AGENTS.md` da raiz (git, licença MIT/Apache, sem segredo, sem dado real). Contrato das rotas: `geral/docs/contract.md` e `geral/docs/mock/`.

## Stack
- **NestJS 12** (ESM, TypeScript strict), Node 24 LTS (`.nvmrc`).
- **Banco:** TypeORM. `DB_TYPE=postgres` usa o Postgres do `docker-compose.yml` (`npm run db:up`). `DB_TYPE=sqlite` é o **modo offline**: SQLite em arquivo (`DB_FILE`), sem Docker. Os testes e2e rodam em SQLite em memória.
- **Validação:** Zod com `@Body({ schema })` / `@Query({ schema })` / `@Param('id', { schema })` e `StandardSchemaValidationPipe` global (entrada inválida = 422).
- **Erros:** sempre `{"detail": "mensagem em português"}` (`src/filtro-de-erro.ts`).
- **IA:** `src/ia/`. `AI_MODE=ollama` chama o modelo local (Qwen3 via Ollama, Apache-2.0) e cai no fallback por regras; `AI_MODE=fallback` usa só regras. A IA só organiza o relato, nunca decide nem prioriza. Nunca lança exceção.
- **Lint:** oxlint (`npm run lint`). **Testes:** Vitest + Supertest.

## Comandos
```bash
npm install
npm run start:offline        # API em :8000 com SQLite, sem Docker
npm run db:up && npm run start:dev   # API com Postgres
npm run lint && npm run typecheck
npm test                     # unitários (*.spec.ts ao lado do código)
npm run test:e2e             # e2e (test/*.e2e-spec.ts), SQLite em memória
```

## Estrutura
```
src/main.ts              sobe a app em PORT (8000)
src/configurar-app.ts    prefixo /api, CORS, validação, filtro de erro (usado também no e2e)
src/banco/               opções do TypeORM (Postgres ou SQLite)
src/saude/               GET /api/saude
src/voluntarios/         POST/GET /api/voluntarios (exemplo de módulo com banco)
src/ia/                  resumo do relato: Ollama + fallback por regras
test/                    e2e
```
Rota nova: um módulo por recurso (`<recurso>.module.ts`, `.controller.ts`, `.service.ts`, `.schemas.ts`, `.entity.ts`), registrado no `app.module.ts`. JSON em `snake_case`, igual ao `geral/docs/mock/`.

## Regras do NestJS (a versão é mais nova que o seu treino)
- Docs: https://docs.nestjs.com/llms.txt (cada capítulo em markdown na URL + `.md`).
- ESM: imports relativos terminam em `.js`; não existe `__dirname` (use `import.meta.dirname`); mocks com `vi.fn()`.
- Nunca `import type` de uma classe injetada (quebra a injeção de dependência).
- `@Post()` responde 201; ação que não cria nada leva `@HttpCode(200)`.
- Atualize com `repo.update(...)` e confira `affected`; não leia e depois `save()`.
- `DB_SYNC=true` cria tabelas pelas entidades: só em banco descartável da demo.
- Rode pelo Nest CLI (`nest start`), não com `tsx` (sem metadata de decorator).

## Skills (`api/.claude/skills/`)
- NestJS oficiais: `nestjs`, `nestjs-feature`, `nestjs-data`, `nestjs-testing`, `nestjs-production`, `nestjs-auth` (login fica fora do MVP).
- API: `api-design`, `backend-patterns`.
- IA: `prompt-engineering-patterns`, `regex-vs-llm-structured-text` (fallback), `llm-evaluation` (número de acerto para o pitch), `rag-implementation`, `embedding-strategies`.
- Codex: peça "leia `api/.claude/skills/<nome>/SKILL.md` e siga".

## Não fazer
- Nada de serviço de nuvem, telemetria externa (NestJS Observe, Mau) ou chave paga.
- Nada de dado real do kit no seed, no teste ou no git.
