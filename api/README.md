# API (NestJS)

API da plataforma NUPDEC em `http://localhost:8000/api`. Regras e estrutura: `AGENTS.md`.

```bash
npm install
npm run start:offline    # SQLite, sem Docker, com dados inventados
# ou: cp .env.example .env && npm run db:up && npm run start:dev   (Postgres)
```

No primeiro uso a API cria o login da Defesa Civil com `ADMIN_EMAIL` e `ADMIN_SENHA` (valores padrão no `.env.example`). Para recomeçar do zero: `npm run demo:zerar`.

Simular um chamado de outro sistema:

```bash
curl -X POST http://localhost:8000/api/integracoes/chamados \
  -H 'X-Integracao-Token: token-local-de-exemplo' -H 'Content-Type: application/json' \
  -d '{"id_externo":"teste-1","categoria":"alagamento","titulo":"Água na rua","local":{"lat":-31.7665,"lon":-52.233}}'
```

Opcionais no `.env`: `DADOS_DIR` (ruas e bairros reais), `AI_MODE=ollama` (resumo com IA), `TRANSCRICAO=whisper` (precisa do ffmpeg), `ARQUIVOS_DRIVER=s3`.

Testes: `npm test` (unitários) e `npm run test:e2e` (e2e, SQLite em memória).
