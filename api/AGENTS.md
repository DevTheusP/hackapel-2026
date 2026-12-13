# api/: regras para IA e pessoas

Vale junto com o `AGENTS.md` da raiz (git, licença MIT/Apache, sem segredo, sem dado real). O que o produto faz: `geral/docs/features.md`. Contrato das rotas: `geral/docs/contract.md`.

## Stack
- **NestJS 12** (ESM, TypeScript strict), Node 24 LTS (`.nvmrc`).
- **Banco:** TypeORM. `DB_TYPE=postgres` usa o Postgres do `docker-compose.yml` (`npm run db:up`). `DB_TYPE=sqlite` é o **modo offline**: SQLite em arquivo (`DB_FILE`), sem Docker. Os testes e2e rodam em SQLite em memória.
- **Validação:** Zod com `@Body({ schema })` / `@Query({ schema })` / `@Param('id', { schema })` e `StandardSchemaValidationPipe` global (entrada inválida = 422).
- **Erros:** sempre `{"detail": "mensagem em português"}` (`src/filtro-de-erro.ts`).
- **IA:** `src/ia/` + `src/transparencia/insights.ts`. Só no boletim público feito com os dados das visitas registradas pelos voluntários no app (`GET /transparencia/insights`): o código calcula as estatísticas e o Qwen3 local (Ollama, `OLLAMA_MODELO_BOLETIM`) só reescreve os fatos; o texto só vale se todo número e toda zona citados estiverem nos fatos, senão vale o texto automático. `AI_MODE=fallback` usa só o texto automático. O relato **não** passa por IA: o texto do voluntário vai por regra de palavras-chave e a Defesa Civil assiste ao vídeo. Nunca lança exceção.
- **Vídeos:** `src/arquivos/`, URL assinada. `ARQUIVOS_DRIVER=disco` (padrão) ou `s3` (SeaweedFS no `docker-compose.yml`).
- **Login:** token opaco, só o hash no banco. **Toda rota nasce fechada para admin**; abrir com `@Publico()`, `@SoVoluntario()` ou `@ComLogin()`.
- **Geo:** `src/geo/`, sem biblioteca. Com `DADOS_DIR`, usa as 7 macrorregiões, bairros e ruas do GeoPelotas (`python3 geral/scripts/baixar_dados_publicos.py geopelotas`); sem, as mesmas 7 zonas em retângulos aproximados, com os mesmos ids.
- **Lint:** oxlint (`npm run lint`). **Testes:** Vitest + Supertest.

## Comandos
```bash
npm install
npm run start:offline        # API em :8000 com SQLite e dados inventados, sem Docker
npm run demo:zerar           # apaga o banco e os vídeos locais (api/data)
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
src/auth/                login, sessões e guarda das rotas
src/voluntarios/         cadastro, aprovação e saída da plataforma
src/vulneraveis/         pessoas vulneráveis e exclusão definitiva
src/integracoes/         webhook e fontes
src/chamados/            chamados e busca ativa (o coração do produto)
src/relatos/, arquivos/  relato em vídeo e storage
src/geo/                 zonas, bairros, ruas e distância
src/ia/                  boletim público (Ollama) e regra de palavras-chave do relato
src/alertas/             INMET e nível do canal
src/transparencia/       números públicos, sem dado pessoal
src/config/              raio, categorias e versão dos termos
src/seed/                dados inventados da demo (SEED=demo)
test/                    e2e
```
Rota nova: um módulo por recurso (`<recurso>.module.ts`, `.controller.ts`, `.service.ts`, `.schemas.ts`, `.entity.ts`), registrado no `app.module.ts`. JSON em `snake_case`, igual ao `geral/docs/contract.md`.
Busca ativa roda numa fila em memória (`Fila`), para dois chamados juntos não duplicarem: vale para um processo só da API.

## Regras do NestJS (a versão é mais nova que o seu treino)
- Docs: https://docs.nestjs.com/llms.txt (cada capítulo em markdown na URL + `.md`).
- ESM: imports relativos terminam em `.js`; não existe `__dirname` (use `import.meta.dirname`); mocks com `vi.fn()`.
- Nunca `import type` de uma classe injetada (quebra a injeção de dependência).
- `@Post()` responde 201; ação que não cria nada leva `@HttpCode(200)`.
- Atualize com `repo.update(...)` e confira `affected`; não leia e depois `save()`.
- `DB_SYNC=true` cria tabelas pelas entidades: só em banco descartável da demo.
- Rode pelo Nest CLI (`nest start`), não com `tsx` (sem metadata de decorator).

## Skills (`api/.claude/skills/`)
- NestJS oficiais: `nestjs`, `nestjs-feature`, `nestjs-data`, `nestjs-testing`, `nestjs-production`, `nestjs-auth`.
- API: `api-design`, `backend-patterns`.
- IA: `prompt-engineering-patterns`, `regex-vs-llm-structured-text` (fallback), `llm-evaluation` (número de acerto para o pitch), `rag-implementation`, `embedding-strategies`.
- Codex: peça "leia `api/.claude/skills/<nome>/SKILL.md` e siga".

## Não fazer
- Nada de serviço de nuvem, telemetria externa (NestJS Observe, Mau) ou chave paga.
- Nada de dado real do kit no seed, no teste ou no git.
