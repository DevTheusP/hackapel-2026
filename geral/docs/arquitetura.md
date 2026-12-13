# Arquitetura da plataforma NUPDEC

Visão rápida de como as peças se encaixam. Rotas e formato dos dados: `geral/docs/contract.md`. Regras de cada app: `api/AGENTS.md`, `dashboard/AGENTS.md`, `mobile/AGENTS.md`.

## Visão geral

```mermaid
flowchart LR
  subgraph Celular["mobile/ (React Native + Expo)"]
    APP[App do voluntário]
    SQLM[(SQLite no celular<br/>chamados + fila de envio)]
    APP <--> SQLM
  end

  subgraph Notebook["Defesa Civil (navegador)"]
    WEB["dashboard/ (React + Vite)<br/>/admin e / transparência"]
  end

  subgraph Servidor["api/ (NestJS, :8000)"]
    API[Rotas /api/...]
    IA[Módulo de IA<br/>transcrição + resumo]
    BUSCA[Busca ativa<br/>pessoas no raio do chamado]
    DB[(Postgres<br/>ou SQLite offline)]
    API --> DB
    API --> IA
    API --> BUSCA --> DB
    ARQ[(Vídeos<br/>disco ou SeaweedFS)]
  end

  OLL["Ollama + Qwen3<br/>(local ou Colab)"]
  INMET[Avisos INMET<br/>+ nível do canal]

  APP -- "HTTP quando tem sinal" --> API
  WEB -- "/api (proxy do Vite)" --> API
  IA -- "AI_MODE=ollama" --> OLL
  API -. "dados públicos" .-> INMET
  OUTROS[Sistemas que recebem chamados<br/>ex.: central 199] -- "webhook com token" --> API
  APP -- "vídeo, URL assinada" --> ARQ
  IA --> ARQ
```

## As três apps

| App | Pasta | Stack | Porta | Papel |
|---|---|---|---|---|
| API | `api/` | NestJS 12, TypeORM, Zod, Vitest | :8000 | Regras, banco, IA. Única peça que fala com o modelo e com o banco central |
| Painel | `dashboard/` | React 19, Vite 8, Vitest | :5173 | Defesa Civil aprova voluntários, vê alertas, recebe e conclui chamados, lê relatos. Página pública de transparência |
| App | `mobile/` | React Native, Expo SDK 58, `expo-sqlite`, Jest | Expo | Voluntário se cadastra, baixa chamados, marca interesse, manda vídeo mesmo offline |

Todas em **Node 24 LTS** (`.nvmrc` em cada pasta), TypeScript strict, licença MIT. Cada uma tem seu `package.json` e lockfile (sem workspaces).

## Bancos de dados

| Onde | Banco | Quando |
|---|---|---|
| API | **Postgres 17** (Docker, `api/docker-compose.yml`) | `DB_TYPE=postgres`. Banco "de verdade" da demo |
| API | **SQLite** em arquivo (`api/data/nupdec.db`) | `DB_TYPE=sqlite` ou sem `DB_TYPE`: modo offline, roda sem Docker |
| API (testes e2e) | SQLite em memória | Sempre: o e2e não depende de Docker |
| Celular | **SQLite** (`expo-sqlite`) | Sempre: guarda os chamados baixados e a fila do que foi feito sem sinal |

As entidades do TypeORM são as mesmas nos dois bancos da API. `DB_SYNC=true` cria as tabelas pelas entidades (só para banco descartável da demo).

## IA

- Fica **só na API** (`api/src/ia/`). O celular e o painel não rodam IA.
- **O que faz:** organiza o relato do voluntário em `situacao`, `pessoas_no_local`, `necessidades`, `urgencia_mencionada` e `resumo` (formato em `geral/docs/contract.md`).
- **Como:** `AI_MODE=ollama` chama o Ollama (`OLLAMA_URL`, modelo `OLLAMA_MODEL`, Qwen3, Apache-2.0) com saída em JSON validada por Zod. Se o Ollama cair, demorar mais de 20 s ou devolver JSON fora do formato, usa o **fallback por palavras-chave**. `AI_MODE=fallback` usa só as regras.
- **Onde roda o Ollama:** local (`ollama pull qwen3:4b`) ou no Colab com GPU via túnel (`ai/colab/ollama-colab.ipynb`).
- **Limite:** a IA só sugere. Aprovar, priorizar e concluir é sempre da Defesa Civil. A busca ativa é uma regra de distância, não é IA.
- **Transcrição:** `TRANSCRICAO=whisper` tira o áudio do vídeo com ffmpeg e transcreve com Whisper `small`, local. Sem ela, a Defesa Civil assiste ao vídeo.

## Fluxo offline do voluntário

```mermaid
sequenceDiagram
  participant V as App (celular)
  participant L as SQLite do celular
  participant A as API
  participant I as IA
  V->>A: GET /api/chamados/voluntario (com sinal)
  A-->>V: lista de chamados
  V->>L: troca a lista inteira
  Note over V,L: sem sinal: abre o chamado e grava o vídeo
  V->>L: relato entra na fila
  Note over V,A: sinal voltou
  V->>A: POST /api/relatos/:id/upload
  A-->>V: URL assinada
  V->>A: PUT do vídeo (disco ou SeaweedFS)
  V->>A: POST /api/relatos
  A-->>V: 202 recebido
  V->>L: tira da fila e apaga o vídeo local
  A->>I: transcrever e resumir, em segundo plano
  I-->>A: resumo + origem (ia ou fallback)
```

## Decisões que valem saber

- **Busca ativa sem duplicar:** roda numa fila em memória da API. Vale para um processo só; para vários, trocar por trava no banco.
- **Ruas e bairros** vêm do GeoPelotas em `DADOS_DIR`, lidos do disco. Não há geocodificador externo.
- **Login** com token opaco; no banco fica só o hash. Toda rota nasce fechada para a Defesa Civil.
- **LGPD:** excluir pessoa vulnerável apaga chamados, relatos e vídeos dela.

## Estrutura do repositório

```
api/          NestJS: src/{auth,chamados,integracoes,vulneraveis,voluntarios,relatos,geo,ia...}, test/ (e2e), docker-compose.yml
dashboard/    React + Vite: src/{paginas,comum,api}/
mobile/       Expo: App.tsx, src/{telas,offline,mapa,video,api}/
ai/           notebook do Ollama no Colab
geral/        docs/ (contrato, decisões, status, projeto, pitch), hackapel-resumo/, cronograma.md, scripts/
.claude/      skills gerais (cada app tem as suas em <app>/.claude/skills/)
.github/      CI
```

## Como rodar

```bash
cd api && npm install && npm run start:offline        # API :8000 com SQLite
cd dashboard && npm install && npm run dev            # painel :5173
cd mobile && npm install && npx expo start            # Expo Go ou simulador
```
Postgres: `cd api && cp .env.example .env && npm run db:up && npm run start:dev`.
Celular de verdade: `EXPO_PUBLIC_API_URL=http://<IP do notebook>:8000 npx expo start`.

## Testes e qualidade

| App | Lint | Testes |
|---|---|---|
| API | oxlint | Vitest: unitários (`npm test`, ao lado do código) e e2e com Supertest (`npm run test:e2e`, SQLite em memória) |
| Painel | oxlint | Vitest + Testing Library (`npm test`) |
| App | ESLint (`eslint-config-expo`) | Jest + React Native Testing Library (`npm test`) |

O GitHub Actions (`.github/workflows/ci.yml`) roda lint, tipos e testes das três apps a cada push na `main` e em pull requests.

## Software livre

Tudo roda local, sem chave e sem serviço pago: NestJS, React, Expo, TypeORM, Postgres, SQLite, Zod, Vitest, Jest (MIT, BSD, Apache ou licença PostgreSQL), Qwen3 (Apache-2.0), Leaflet + OpenStreetMap para o mapa. Sem EAS, Firebase, Google Maps, Mapbox ou telemetria externa.
