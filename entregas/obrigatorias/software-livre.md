# Software livre

O código da solução usa a licença **MIT** (arquivo `LICENSE`): qualquer pessoa pode usar, copiar, modificar e distribuir. A execução não exige compra, chave nem componente proprietário.

| Parte | Tecnologias | Licença |
|---|---|---|
| API | NestJS, TypeORM, Zod | MIT |
| Banco | PostgreSQL ou SQLite | PostgreSQL License / domínio público |
| Painel | React, Vite | MIT |
| Aplicativo | React Native, Expo | MIT |
| IA | Ollama / Qwen3 | MIT / Apache-2.0 |
| Previstos | Leaflet / OpenStreetMap / Whisper | BSD-2 / ODbL / MIT |

**Conferência de 12/12:** lemos a licença declarada de todas as dependências nos três `package-lock.json`. Todas são livres: MIT, ISC, BSD, Apache-2.0, MPL-2.0, BlueOak-1.0.0 e equivalentes. O pacote `caniuse-lite` contém dados em CC-BY-4.0. Refazer a conferência se entrar dependência nova.

## Como rodar
Precisa de Node 24.

```bash
cd api && npm install && npm run start:offline     # API em http://localhost:8000, com SQLite
cd dashboard && npm install && npm run dev         # painel em http://localhost:5173
cd mobile && npm install && npx expo start         # aplicativo no Expo Go ou simulador
```
Sem configurar nada, a API usa a regra de palavras-chave. Para ligar a IA: `ollama pull qwen3:4b` e `AI_MODE=ollama`.
