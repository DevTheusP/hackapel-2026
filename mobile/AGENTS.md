# mobile/: regras para IA e pessoas

App do voluntário (iOS e Android): cadastro, ocorrências offline, interesse, relato em vídeo. Funcionalidades e campos: `geral/docs/features.md`. Vale junto com o `AGENTS.md` da raiz. Contrato das rotas: `geral/docs/contract.md` e `geral/docs/mock/`.

## Stack
- **React Native + Expo SDK 58** (TypeScript strict), Node 24 LTS (`.nvmrc`).
- **Offline:** `expo-sqlite` (`src/offline/banco.ts`): tabelas `ocorrencia` (lista baixada da API) e `fila_relato` (relatos esperando sinal).
- **API:** `EXPO_PUBLIC_API_URL` (padrão `http://localhost:8000`). No celular de verdade use o IP do notebook; no emulador Android, `http://10.0.2.2:8000`.
- **Lint:** ESLint com `eslint-config-expo`. **Testes:** Jest (`jest-expo`) + React Native Testing Library.
- O celular **não roda IA**: só guarda e envia. A IA fica na API.

## Comandos
```bash
npm install
npx expo start       # QR code para o Expo Go; i = simulador iOS, a = emulador Android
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
- **Vídeo do relato (importante):** máx. 60 s (`expo-camera`, `maxDuration: 60`, `videoQuality: '480p'`) e **comprimido no celular antes de entrar na fila** (alvo ~6,5 MB/min, limite 10 MB) com `react-native-compressor` (MIT) [confirmar licença e compatibilidade com o SDK 58 antes de instalar].
  - Essa biblioteca tem código nativo: **não roda no Expo Go**. Para testar o relato, use build local (`npx expo run:android` ou `npx expo run:ios`). O Expo Go continua servindo para as outras telas.
  - Se a compressão não funcionar, a alternativa é só o `videoQuality: '480p'` do `expo-camera` (no Android, também `videoBitrate`), sem compressão extra. Avise o grupo antes de trocar.
- Navegação, se precisar: Expo Router (telas em `src/app/`).
- Só dependências MIT, BSD, ISC ou Apache.

## Estrutura
```
App.tsx              tela inicial (estado da API e do banco offline)
src/api/cliente.ts   chamadas à API
src/offline/         banco SQLite do celular
*.test.ts(x)         testes ao lado do código
```

## Skills (`mobile/.claude/skills/`)
- `vercel-react-native-skills` (React Native e Expo). Plugin `expo` ativado em `.claude/settings.json`.
- Da raiz: `impeccable` e `ui-ux-pro-max` para as telas.
- Codex: peça "leia `mobile/.claude/skills/<nome>/SKILL.md` e siga".
