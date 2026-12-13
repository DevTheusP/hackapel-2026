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

No celular físico, configure `EXPO_PUBLIC_API_URL=http://<ip-do-computador>:8000` em `mobile/.env` e reinicie o Expo.
