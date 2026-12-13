# Software livre

O código da solução usa a licença **MIT** (arquivo `LICENSE`): qualquer pessoa pode usar, copiar, modificar e distribuir. A execução não exige compra, chave nem componente proprietário.

| Parte | Tecnologias | Licença |
|---|---|---|
| API | NestJS 12, TypeORM, Zod, `@aws-sdk/client-s3` | MIT / Apache-2.0 |
| Banco | PostgreSQL 17 ou SQLite (`better-sqlite3`) | PostgreSQL License / domínio público / MIT |
| Armazenamento de vídeos | Disco local ou SeaweedFS (S3) | Apache-2.0 |
| Painel | React 19, Vite 8, React Router, Leaflet + OpenStreetMap | MIT / BSD-2 / ODbL |
| Aplicativo | React Native, Expo, `expo-sqlite`, `expo-camera`, `expo-video`, `react-native-webview`, `react-native-compressor`, `react-native-nitro-modules` | MIT |
| Mapa offline do aplicativo | MapLibre GL 5, PMTiles, estilo Protomaps, fontes Noto, recorte de Pelotas do OpenStreetMap (1,7 MB, dentro do app) | BSD-3 / OFL-1.1 (fontes) / ODbL (dados) |
| IA (resumo e sugestão) | Ollama + Qwen3 (`qwen3:4b` local ou `qwen3:8b` em GPU) | MIT / Apache-2.0 |
| Transcrição de vídeo | `@huggingface/transformers` + Whisper `small` + `ffmpeg` | Apache-2.0 / MIT / LGPL |

**Conferência de licenças:** verificamos a licença declarada das dependências nos três `package-lock.json` (MIT, ISC, BSD, Apache-2.0, MPL-2.0, BlueOak-1.0.0 e equivalentes; `caniuse-lite` usa CC-BY-4.0 para dados; `react-native-compressor` e `react-native-nitro-modules` conferidos como MIT). Refazer a conferência se entrar dependência nova antes do zip final.

## Como rodar
Precisa de Node 24 LTS (e `ffmpeg` instalado para transcrever vídeos localmente).

```bash
cd api && npm install && npm run start:offline     # API em http://localhost:8000 (SQLite + vídeo em disco + seed da demo)
cd dashboard && npm install && npm run dev         # painel em http://localhost:5173 (/ pública e /admin Defesa Civil)
cd mobile && npm install && npx expo start         # aplicativo no emulador Android ou celular
```

- **Sem configurar nada:** a API usa SQLite, grava vídeos em disco e aplica o fallback por palavras-chave.
- **Com IA local (Qwen3):** `ollama pull qwen3:4b` e `AI_MODE=ollama` no `api/.env` (ou `OLLAMA_URL` apontando para GPU).
- **Com transcrição local (Whisper):** `TRANSCRICAO=whisper` no `api/.env` (baixa o modelo `whisper-small` para `models/whisper` no primeiro uso).
- **Com Postgres e SeaweedFS (opcional, Docker):** `cd api && npm run db:up && npm run start:dev`.
- **Compressão nativa no app:** `react-native-compressor` requer build local (`npx expo run:android|ios`); no Expo Go o app grava direto em 480p pela câmera.
