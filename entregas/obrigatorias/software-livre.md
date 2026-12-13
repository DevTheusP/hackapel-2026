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
| Rota sem internet no aplicativo | Cálculo próprio (código MIT da equipe) com as ruas de Pelotas da Overture Maps: OpenStreetMap e TomTom (0,6 MB, dentro do app) | MIT (código) / ODbL-1.0 (dados) |
| IA (boletim público feito com os dados das visitas registradas pelos voluntários no app) | Ollama + Qwen3 (`qwen3:4b`, local) | MIT / Apache-2.0 |

**Conferência de licenças:** verificamos a licença declarada das dependências nos três `package-lock.json` (MIT, ISC, BSD, Apache-2.0, MPL-2.0, BlueOak-1.0.0 e equivalentes; `caniuse-lite` usa CC-BY-4.0 para dados; `react-native-compressor` e `react-native-nitro-modules` conferidos como MIT). Refazer a conferência se entrar dependência nova antes do zip final.

## Como rodar
Precisa de Node 24 LTS. Para a IA do boletim, o Ollama (MIT).

```bash
cd api && npm install && npm run start:offline     # API em http://localhost:8000 (SQLite + vídeo em disco + seed da demo)
cd dashboard && npm install && npm run dev         # painel em http://localhost:5173 (/ pública e /admin Defesa Civil)
cd mobile && npm install && npx expo start         # aplicativo no emulador Android ou celular
```

- **Sem configurar nada:** a API usa SQLite, grava vídeos em disco e aplica o fallback por palavras-chave.
- **Com IA local (Qwen3) no boletim público:** `ollama pull qwen3:4b` e `AI_MODE=ollama` no `api/.env`. Sem isso, o boletim sai com o texto automático.
- **Com Postgres e SeaweedFS (opcional, Docker):** `cd api && npm run db:up && npm run start:dev`.
- **Compressão nativa no app:** `react-native-compressor` requer build local (`npx expo run:android|ios`); no Expo Go o app grava direto em 480p pela câmera.
- **CEP no cadastro:** o app confere o CEP no ViaCEP (serviço público e gratuito, sem chave nem conta). Sem internet, o cadastro segue: vale qualquer CEP de Pelotas (960…) e a pessoa digita rua e bairro.
