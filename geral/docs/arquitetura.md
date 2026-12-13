# Arquitetura da plataforma NUPDEC

Visão rápida de como as peças se encaixam. Rotas e formato dos dados: `geral/docs/contract.md` e `geral/docs/mock/`. Regras de cada app: `api/AGENTS.md`, `dashboard/AGENTS.md`, `mobile/AGENTS.md`.

## Visão geral

```mermaid
flowchart LR
  subgraph Celular["mobile/ (React Native + Expo)"]
    APP[App do voluntário]
    SQLM[(SQLite no celular<br/>ocorrências + fila de relatos)]
    APP <--> SQLM
  end

  subgraph Notebook["Defesa Civil (navegador)"]
    WEB["dashboard/ (React + Vite)<br/>/admin e / transparência"]
  end

  subgraph Servidor["api/ (NestJS, :8000)"]
    API[Rotas /api/...]
    IA[Módulo de IA<br/>resumo do relato]
    DB[(Postgres<br/>ou SQLite offline)]
    API --> DB
    API --> IA
  end

  OLL["Ollama + Qwen3<br/>(local ou Colab)"]
  INMET[Avisos INMET<br/>+ nível do canal]

  APP -- "HTTP quando tem sinal" --> API
  WEB -- "/api (proxy do Vite)" --> API
  IA -- "AI_MODE=ollama" --> OLL
  API -. "dados públicos" .-> INMET
```

## As três apps

| App | Pasta | Stack | Porta | Papel |
|---|---|---|---|---|
| API | `api/` | NestJS 12, TypeORM, Zod, Vitest | :8000 | Regras, banco, IA. Única peça que fala com o modelo e com o banco central |
| Painel | `dashboard/` | React 19, Vite 8, Vitest | :5173 | Defesa Civil aprova voluntários, vê alertas, abre chamados, lê relatos. Página pública de transparência |
| App | `mobile/` | React Native, Expo SDK 58, `expo-sqlite`, Jest | Expo | Voluntário se cadastra, baixa ocorrências, marca interesse, manda foto + áudio mesmo offline |

Todas em **Node 24 LTS** (`.nvmrc` em cada pasta), TypeScript strict, licença MIT. Cada uma tem seu `package.json` e lockfile (sem workspaces).

## Bancos de dados

| Onde | Banco | Quando |
|---|---|---|
| API | **Postgres 17** (Docker, `api/docker-compose.yml`) | `DB_TYPE=postgres`. Banco "de verdade" da demo |
| API | **SQLite** em arquivo (`api/data/nupdec.db`) | `DB_TYPE=sqlite` ou sem `DB_TYPE`: modo offline, roda sem Docker |
| API (testes e2e) | SQLite em memória | Sempre: o e2e não depende de Docker |
| Celular | **SQLite** (`expo-sqlite`) | Sempre: guarda as ocorrências baixadas e a fila de relatos sem sinal |

As entidades do TypeORM são as mesmas nos dois bancos da API. `DB_SYNC=true` cria as tabelas pelas entidades (só para banco descartável da demo).

## IA

- Fica **só na API** (`api/src/ia/`). O celular e o painel não rodam IA.
- **O que faz:** organiza o relato do voluntário em `situacao`, `pessoas_no_local`, `necessidades`, `urgencia_mencionada` e `resumo` (formato em `geral/docs/contract.md`).
- **Como:** `AI_MODE=ollama` chama o Ollama (`OLLAMA_URL`, modelo `OLLAMA_MODEL`, Qwen3, Apache-2.0) com saída em JSON validada por Zod. Se o Ollama cair, demorar mais de 20 s ou devolver JSON fora do formato, usa o **fallback por palavras-chave**. `AI_MODE=fallback` usa só as regras.
- **Onde roda o Ollama:** local (`ollama pull qwen3:4b`) ou no Colab com GPU via túnel (`ai/colab/ollama-colab.ipynb`).
- **Limite:** a IA só sugere. Abrir chamado, priorizar e concluir é sempre da Defesa Civil.
- Transcrição do áudio (Whisper) está no contrato, ainda não está na API NestJS.

## Fluxo offline do voluntário

```mermaid
sequenceDiagram
  participant V as App (celular)
  participant L as SQLite do celular
  participant A as API
  participant I as IA
  V->>A: GET /api/ocorrencias (com sinal)
  A-->>V: lista de ocorrências
  V->>L: salva a lista inteira
  Note over V,L: sem sinal: abre ocorrência, foto + áudio
  V->>L: relato entra na fila_relato
  Note over V,A: sinal voltou
  V->>A: POST /api/relatos
  A->>I: resumir(texto)
  I-->>A: resumo + origem (ia ou fallback)
  A-->>V: processado
  V->>L: remove da fila
```

## O que já existe e o que falta

| Parte | Já existe | Falta (ver `geral/docs/contract.md`) |
|---|---|---|
| API | `GET /api/saude`, `POST/GET /api/voluntarios`, `GET /api/voluntarios/:id`, `POST /api/ia/resumir` (teste da IA), erros `{"detail"}`, validação 422 | zonas, vulneráveis, alertas, chamados, ocorrências, interesse, relatos (multipart), arquivos, transparência, transcrição, seed |
| Painel | Tela inicial com o estado da API | `/admin` e `/` do contrato, mapa (Leaflet + OSM) |
| App | Tela inicial com estado da API e do banco offline; tabelas `ocorrencia` e `fila_relato` | Telas do voluntário, câmera, gravação de áudio, sincronização |

## Estrutura do repositório

```
api/          NestJS: src/{banco,saude,voluntarios,ia}, test/ (e2e), docker-compose.yml
dashboard/    React + Vite: src/{App.tsx,api/}
mobile/       Expo: App.tsx, src/{api,offline}/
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
