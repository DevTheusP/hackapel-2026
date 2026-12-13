# Mobile (React Native + Expo)

App do voluntário para iOS e Android, com banco SQLite offline. Regras e estrutura: `AGENTS.md`.

```bash
npm install
npx expo start         # Expo Go: o vídeo vai sem compressão extra
npm run android        # build local (Android Studio), com compressão do vídeo
```

Testes: `npm test`. Lint: `npm run lint`. Voluntário de exemplo e senha: seção "Dados do seed" do `geral/docs/contract.md`.

## Ensaio no emulador Android

1. Inicie a API com `npm run start:offline` na pasta `api/`. No Git Bash, a partir da raiz, rode `sh geral/scripts/demo-webhook.sh`.
2. Abra o emulador e acesse `http://10.0.2.2:8000/api/saude` no navegador dele. O app em desenvolvimento usa esse endereço por padrão no Android. Se você já definiu `EXPO_PUBLIC_API_URL`, ela tem prioridade.
3. Em `mobile/`, rode `npx expo start` e pressione `a`. Entre com um voluntário aprovado do [seed](../geral/docs/contract.md#dados-do-seed-seeddemo-só-em-banco-vazio-tudo-inventado). Abra uma busca no Laranjal e toque em **Eu vou**.
4. Desconecte a rede do emulador. Grave um vídeo curto com fala, confira a prévia e salve. Confira a fila antes de reconectar a rede.
5. Com a rede de volta, confira se a fila esvaziou e reproduza o vídeo no detalhe **da mesma busca individual** no painel.

### Emulador deste PC (gravação da demo)
- AVD `demo` (Pixel 6, `android-34;default;x86_64`), SDK em `~/Android/Sdk`. Ligar: `~/Android/Sdk/emulator/emulator -avd demo -no-snapshot-save`.
- A câmera traseira é a cena virtual (sala com TV). **O microfone vem desligado do microfone do PC**: rode `~/Android/Sdk/platform-tools/adb emu avd hostmicon` a cada vez que ligar o emulador, senão o vídeo sai mudo e a transcrição vem vazia.
- GPS em Pelotas: `adb emu geo fix -52.2335 -31.7663` (longitude primeiro).
- Sem sinal e com sinal: `adb shell svc wifi disable` / `enable` (e `svc data`).
- Para gravar sem a engrenagem do Expo na tela, abra pelo `npx expo start --android` (a URL já leva `__expo_disable_fab=1`).

No celular físico, configure `EXPO_PUBLIC_API_URL=http://<ip-do-computador>:8000` em `mobile/.env` e reinicie o Expo.
