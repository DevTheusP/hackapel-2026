# HACKAPEL 2026: regras para qualquer IA e qualquer pessoa neste repo

Fonte única de verdade. Claude Code lê via `CLAUDE.md`, Gemini CLI via `GEMINI.md` (as regras comuns ficam aqui) e o Codex lê este arquivo direto. Para mudar as regras, combinem no grupo e editem só este arquivo.
Leia também `geral/docs/challenge.md` (desafio), `geral/docs/contract.md` (contrato) e `geral/docs/BRIEFING.md` (resumo do edital e critérios) ANTES de escrever código.

## Início e retomada de sessão
- Confira `geral/docs/status.md`, `geral/docs/decisions.md` e `git status --short --branch` antes de editar. Retome pelo último registro da atividade. Para o pitch, consulte `geral/docs/pitch/criterios.md`.
- Escolha as skills pertinentes pelo guia `geral/docs/skills-how-touse.md`. Se a ferramenta não as listar, leia diretamente `.claude/skills/<nome>/SKILL.md`. Respeite as quatro skills manuais. Estas regras prevalecem sobre qualquer skill.
- Ao concluir ou passar a tarefa, acrescente uma linha na tabela de status com o resultado, a verificação e eventuais pendências. Registre o uso de IA em `geral/docs/ia-utilizada.md`.

## Contexto
Hackathon de 36h (sáb 12/12 8h → dom 13/12 20h). Equipe de 5, cada pessoa em um PC. A banca pontua problema (20), inovação (20), protótipo funcional (15), escalabilidade (15), pitch (15), modelo de negócio (10), título (4). Código funcionando é só parte da nota.
Meta: **mínimo produto possível, melhor que um mockup**: um fluxo ponta a ponta + 1 recurso de IA real. Não gastar tempo com segurança, auth complexa ou casos de borda.

## Política da equipe, derivada do item 7.4 do edital
O 7.4 exige código-fonte aberto, liberdade de uso/distribuição/modificação e execução "sem a necessidade de aquisição de qualquer biblioteca ou componente proprietário". As regras abaixo são a nossa leitura segura disso.
1. **Só software livre e licenças abertas.** Nada que exija compra ou componente proprietário. Repo **privado** (só a equipe), mas o código tem que poder ser aberto e entregue como software livre: licença MIT.
   - Mapas: Leaflet + OpenStreetMap. Banco: SQLite ou Postgres. **Proibido:** Firebase, Google Maps, Mapbox, Auth0, Clerk e recursos que só existem em uma nuvem específica.
   - Modelos de IA só com licença **Apache-2.0 ou MIT** (ex.: Qwen3, Phi-4-mini, Mistral 7B, bge-m3, scikit-learn). **Nada de Llama ou Gemma** (licença própria). Confirmar a licença exata do modelo antes de adotar.
2. **Tudo roda localmente com um comando**, sem pagar e sem chave secreta. Se usar API externa, precisa de fallback local ou mock. Deploy em nuvem é opcional.
3. **IA agregada** na solução (requisito obrigatório). Registrar em `geral/docs/ia-utilizada.md` toda IA usada no desenvolvimento (obrigatório).
4. **Proibido pedir ajuda a pessoas de fora do evento.** IA pode ser usada, mas **a IA nunca posta em fórum, Discord ou Stack Overflow, nunca abre issue em repo de terceiros, nunca envia e-mail ou mensagem.** O grupo de WhatsApp tem só os 5.
5. **Dados:** sintéticos por padrão. Dados da organização ficam em `historic-data/` na raiz do repo, **ignorada pelo git** (ver `geral/docs/dados.md`), lidos via `DADOS_DIR` no `.env`; **não colar em IA na nuvem nem commitar**. Sem `DADOS_DIR`, o produto roda com o seed sintético.
6. **Segredos:** nunca commitar chave, token ou `.env`. **Nunca escrever CPF, PIX, telefone ou documento em arquivo do repo.** Configuração em `.env.example` com valores falsos. Arquivo maior que 50 MB nunca entra no git (pesos de modelo ficam fora, em `models/`, ignorado).

## Como colaborar (sem papéis fixos)
Cada pessoa usa a sua IA e pega o que fizer sentido; o time se ajusta ao longo do desenvolvimento.
- **Anuncie o que vai fazer** em `geral/docs/status.md` (tabela "Quem está fazendo o quê") antes de começar algo grande, e marque quando terminar.
- **Evite editar o mesmo arquivo ao mesmo tempo** que outra pessoa. Se precisar, avise no grupo.
- Mudou algo que outros consomem (API, formato de dado, portas, variáveis)? Atualize `geral/docs/contract.md` (e `.env.example`) **primeiro** e avise no grupo.
- `geral/docs/status.md`, `geral/docs/decisions.md` e `geral/docs/ia-utilizada.md` são de todos: **só acrescente linhas**, nunca reescreva linha alheia.
- Evite criar arquivos na raiz sem combinar (`package.json`, `docker-compose`, `Makefile`). Sem workspaces: cada app tem seu próprio lockfile; a raiz só orquestra.
- Decisões em `geral/docs/decisions.md` (1 linha).

## Git: regras para humanos e IAs
- Commits pequenos, push a cada 30–45 min. `git pull --rebase` antes do `git push`. Uma vez por máquina: `git config pull.rebase true && git config rebase.autoStash true`.
- **IA: use só `git add <arquivos que você mexeu>`.** Nunca `git add -A` nem `git add .`.
- **Proibido para IA:** `reset --hard`, `checkout .`, `clean -f`, `rebase -i`, `push --force`, `stash` de trabalho alheio, apagar ou mover arquivo que não é seu, resolver conflito em arquivo de outra pessoa. **Em conflito ou erro de git, PARE e avise o humano.**
- Trabalhar direto em `main`. Algo arriscado vai em `feat/<nome>` e é mesclado rápido.
- Mais de um agente de IA na mesma máquina: `git worktree add ../wt-<nome> -b feat/<nome>`.
- No Codex, por decisão da equipe, quem roda `add`/`commit`/`worktree` é o humano.
- Commit: `<área>: <o quê>` (ex.: `web: tela de triagem`).

## Prioridades quando houver dúvida
1. O fluxo da demo funciona do início ao fim.
2. O pitch conta uma história clara (problema → solução → público → escala → dinheiro).
3. Entregas obrigatórias do edital completas (`geral/hackapel-resumo/entregas.md`, `geral/docs/projeto.md`).
4. Só então polimento e features extras.
