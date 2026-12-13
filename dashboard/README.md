# Dashboard (React + Vite)

Painel da Defesa Civil e página de transparência em `http://localhost:5173`. Regras e estrutura: `AGENTS.md`.

```bash
npm install
npm run dev     # suba a API antes (api/)
```

`/` é a página pública. O botão **Defesa Civil**, `/admin` e `/login` sempre pedem as credenciais. Use `ADMIN_EMAIL` e `ADMIN_SENHA` da API local (veja `api/.env.example`).

O login abre `/admin/chamados`. A sessão fica na aba e sobrevive a uma atualização das telas internas. Para encerrar, use **Defesa Civil → Sair** no menu do painel ou volte à tela de login.

Testes: `npm test`. Lint: `npm run lint`.

## Link do app na página Participar

O botão "Baixar o app" usa `VITE_LINK_APP` (endereço na loja). Enquanto o app não está publicado, deixe vazio: o botão aparece, mas não leva a lugar nenhum.
