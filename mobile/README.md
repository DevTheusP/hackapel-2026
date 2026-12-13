# Mobile (React Native + Expo)

App do voluntário para iOS e Android, com banco SQLite offline. Regras e estrutura: `AGENTS.md`.

```bash
npm install
npx expo start         # Expo Go: o vídeo vai sem compressão extra
npm run android        # build local (Android Studio), com compressão do vídeo
```

Testes: `npm test`. Lint: `npm run lint`. Voluntário de exemplo e senha: seção "Dados do seed" do `geral/docs/contract.md`.

No celular, use o IP do notebook: `EXPO_PUBLIC_API_URL=http://<ip>:8000 npx expo start`.
