# mobile/: regras para IA e pessoas

App do voluntário (iOS e Android): cadastro, chamados offline, interesse, relato em vídeo. Funcionalidades e campos: `geral/docs/features.md`. Vale junto com o `AGENTS.md` da raiz. Contrato das rotas: `geral/docs/contract.md`.

## Stack
- **React Native + Expo SDK 58** (TypeScript strict), Node 24 LTS (`.nvmrc`).
- **Offline:** `expo-sqlite` (`src/offline/banco.ts`): tabelas `chamado` (lista baixada da API, trocada inteira) e `fila` (relato e interesse, uma ordem só). `sincronizar.ts` envia um item por vez e recomeça do passo que falhou.
- **Banco:** abra só com `useBanco()` (`src/offline/abrir.tsx`). A conexão é uma só, nunca fecha e faz uma operação por vez. Não volte para o `SQLiteProvider`: ele fecha o banco no meio da sincronização (`prepareAsync rejected`). Transação: `db.transacao((tx) => ...)`, usando só o `tx` dentro.
- **Telas com rascunho** (`COM_RASCUNHO` em `App.tsx`) continuam montadas quando outra abre por cima; use `TelaVisivel` para saber se a tela está na frente.
- **Sessão:** token no `expo-secure-store`. Sair apaga token, chamados, fila e vídeos.
- **API:** `EXPO_PUBLIC_API_URL` (padrão `http://localhost:8000`). No celular de verdade use o IP do notebook; no emulador Android, `http://10.0.2.2:8000`.
- **Lint:** ESLint com `eslint-config-expo`. **Testes:** Jest (`jest-expo`) + React Native Testing Library.
- O celular **não roda IA**: só guarda e envia. A IA fica na API.

## Comandos
```bash
npm install
npx expo start       # QR code para o Expo Go (o vídeo vai sem compressão extra)
npm run android      # build local, com a compressão do vídeo
npm run gerar:leaflet                          # se atualizar o Leaflet
npm run gerar:mapa                             # se trocar o recorte de Pelotas ou o MapLibre
python3 scripts/gerar-ruas.py                  # se atualizar as ruas da rota (precisa de duckdb)
node ../geral/scripts/sincronizar-termos.mjs   # se mudar os termos
npm run lint && npm run typecheck
npm test
```

## O Expo muda a cada SDK: não confie no treino
1. Veja a versão do `expo` no `package.json`.
2. Leia a documentação da versão: `https://docs.expo.dev/versions/v58.0.0/`. Índice: https://docs.expo.dev/llms.txt
3. Instale pacotes com `npx expo install <pacote>` (escolhe a versão compatível), nunca `npm install` direto.
4. `npx expo-doctor` diagnostica dependência e configuração.

## Regras
- Pastas `ios/` e `android/` são geradas: nunca edite à mão; configure pelo `app.json`.
- O Expo Go só tem os módulos nativos dele. Biblioteca com código nativo novo exige build local (`npx expo run:ios|android`).
- **Sem EAS nem outro serviço de nuvem** (regra do edital): build local ou Expo Go.
- **Vídeo do relato (importante):** máx. 60 s (`expo-camera`, `maxDuration: 60`, `videoQuality: '480p'`) e **comprimido no celular antes de entrar na fila** (alvo ~6,5 MB/min, limite 10 MB) com `react-native-compressor` (MIT, licença conferida).
  - Essa biblioteca tem código nativo: **não roda no Expo Go**. O `require` fica dentro de `src/video/comprimir.ts`: no Expo Go o vídeo segue como a câmera gravou (480p) e é recusado só se passar de 10 MB. Para testar a compressão, use build local.
- **Mapa:** Leaflet numa `react-native-webview` (`src/mapa/`) para marcar o ponto no cadastro. Na visita, mapa **offline** de Pelotas (`MapaOffline.tsx`): MapLibre GL 5 + PMTiles com o recorte do OpenStreetMap em `assets/mapa/` (1,7 MB), tudo embutido por `npm run gerar:mapa` em `src/mapa/offline.gerado.ts`. Fontes Noto (OFL-1.1) e dados ODbL. Nada de Google Maps.
- **Rota offline:** `src/mapa/rota.ts` calcula o caminho no celular (Dijkstra, a pé ou de carro respeitando a mão) com as ruas de `src/mapa/ruas.gerado.ts` (Overture Maps: OpenStreetMap e TomTom, ODbL; 0,6 MB), geradas por `scripts/gerar-ruas.py`. Tela em `src/telas/Rota.tsx`.
- Navegação: pilha simples em `App.tsx` + `src/navegacao.ts`.
- Só dependências MIT, BSD, ISC ou Apache.

## Estrutura
```
App.tsx              navegação
src/Contexto.tsx     estado do app: sessão, chamados, fila, sincronização
src/telas/           as telas
src/ui.tsx           cores e componentes
src/api/             chamadas e tipos da API
src/offline/         banco SQLite, arquivos de vídeo e envio da fila
src/mapa/            GPS e ponto que dá para arrastar
src/video/           compressão
*.test.ts(x)         testes ao lado do código
```

## Skills (`mobile/.claude/skills/`)
- `vercel-react-native-skills` (React Native e Expo). Plugin `expo` ativado em `.claude/settings.json`.
- Da raiz: `impeccable` e `ui-ux-pro-max` para as telas.
- Codex: peça "leia `mobile/.claude/skills/<nome>/SKILL.md` e siga".
