<!-- GERADO de AGENTS.md por scripts/sync-agent-files.sh. Não edite aqui. -->
# HACKAPEL 2026: regras para qualquer IA e qualquer pessoa neste repo

Fonte única de verdade. Só o P5 edita este arquivo e commita junto com a saída de `scripts/sync-agent-files.sh` (gera `CLAUDE.md`, `GEMINI.md`, regras do Cursor e do Copilot).
Leia também `docs/challenge.md` (desafio) e `docs/contract.md` (contrato) ANTES de escrever código.

## Contexto
Hackathon de 36h (sáb 12/12 8h → dom 13/12 20h). Equipe de 5, cada pessoa em um PC. A banca pontua problema (20), inovação (20), protótipo funcional (15), escalabilidade (15), pitch (15), modelo de negócio (10), título (4). Código funcionando é só parte da nota.
Meta: **mínimo produto possível, melhor que um mockup**: um fluxo ponta a ponta + 1 recurso de IA real. Não gastar tempo com segurança, auth complexa ou casos de borda.

## Política da equipe, derivada do item 7.4 do edital
O 7.4 exige código-fonte aberto, liberdade de uso/distribuição/modificação e execução "sem a necessidade de aquisição de qualquer biblioteca ou componente proprietário". As regras abaixo são a nossa leitura segura disso.
1. **Só software livre e licenças abertas.** Nada que exija compra ou componente proprietário. Repo **privado** (só a equipe), mas o código tem que poder ser aberto e entregue como software livre: licença MIT.
   - Mapas: Leaflet + OpenStreetMap. Banco: SQLite ou Postgres. **Proibido:** Firebase, Google Maps, Mapbox, Auth0, Clerk e recursos que só existem em uma nuvem específica.
   - Modelos de IA só com licença **Apache-2.0 ou MIT** (ex.: Qwen3, Phi-4-mini, Mistral 7B, bge-m3, scikit-learn). **Nada de Llama ou Gemma** (licença própria). Confirmar a licença exata do modelo antes de adotar.
2. **Tudo roda localmente com um comando**, sem pagar e sem chave secreta. Se usar API externa, precisa de fallback local ou mock. Deploy em nuvem é opcional.
3. **IA agregada** na solução (requisito obrigatório). Registrar em `docs/ia-utilizada.md` toda IA usada no desenvolvimento (obrigatório).
4. **Proibido pedir ajuda a pessoas de fora do evento.** IA pode ser usada, mas **a IA nunca posta em fórum, Discord ou Stack Overflow, nunca abre issue em repo de terceiros, nunca envia e-mail ou mensagem.** O grupo de WhatsApp tem só os 5.
5. **Dados:** sintéticos por padrão. Dados da organização ficam **fora da pasta do repo** (ex.: `~/hackapel-dados/`), lidos via `DADOS_DIR` no `.env`; **não colar em IA na nuvem nem commitar**. Sem `DADOS_DIR`, o produto roda com o seed sintético.
6. **Segredos:** nunca commitar chave, token ou `.env`. **Nunca escrever CPF, PIX, telefone ou documento em arquivo do repo.** Configuração em `.env.example` com valores falsos. Arquivo maior que 50 MB nunca entra no git (pesos de modelo ficam fora, em `models/`, ignorado).

## Git: regras para humanos e IAs
- **Cada pessoa é dona de uma pasta** (tabela abaixo). Edite fora dela só se combinar no grupo. **A IA de P1–P4 não cria arquivo na raiz** (`package.json`, `docker-compose`, `Makefile` são só do P5). Tudo que não está na tabela de donos é do P5.
- Antes de editar, confirme qual é o seu papel (P1–P5). Se não souber, pergunte; não edite.
- Mudou algo que outro consome (API, formato de dado)? Só a IA do P3 edita `docs/contract.md` e `.env.example`: P2 e P4 propõem a mudança ao P3 e avisam no grupo.
- Se achar que o `AGENTS.md` precisa mudar, escreva a proposta em `docs/decisions.md` e avise o humano; nunca edite `AGENTS.md` nem os arquivos gerados dele.
- `docs/status.md`, `docs/decisions.md` e `docs/ia-utilizada.md` são de todos: **só acrescente uma linha no fim**, nunca reescreva linha alheia.
- Sem workspaces: cada app tem seu próprio lockfile; a raiz só orquestra (Makefile/docker-compose).
- Uma vez por máquina: `git config pull.rebase true && git config rebase.autoStash true`.
- No Codex (sandbox sem escrita em `.git`), quem roda `add`/`commit`/`worktree` é o humano.
- Commits pequenos, push a cada 30–45 min. `git pull --rebase` antes do `git push`.
- **IA: use só `git add <sua pasta>`.** Nunca `git add -A` nem `git add .`.
- **Proibido para IA:** `reset --hard`, `checkout .`, `clean -f`, `rebase -i`, `push --force`, `stash` de trabalho alheio, apagar ou mover arquivo fora da sua pasta, resolver conflito em pasta de outra pessoa. **Em conflito ou erro de git, PARE e avise o humano.** Quem faz push é o humano.
- Branch: trabalhar direto em `main` na própria pasta. Algo arriscado vai em `feat/<nome>`; o **P5 faz o merge**.
- Mais de um agente de IA na mesma máquina: `git worktree add ../wt-<nome> -b feat/<nome>`.
- Decisões em `docs/decisions.md` (1 linha). Estado em `docs/status.md`.
- Commit: `<área>: <o quê>` (ex.: `web: tela de triagem`).

## Donos
| Papel | Pasta | Missão |
|---|---|---|
| P1 Pitch & Produto | `docs/pitch/`, `docs/challenge.md`, `docs/projeto.md` | problema, **título**, modelo de negócio, escala, deck, ensaio |
| P2 UX & Frontend | `apps/web/`, `docs/wireframe/` | wireframe baixa fidelidade, UI, fluxo da demo |
| P3 Backend & Dados | `apps/api/`, `docs/contract.md` | API, banco, dados sintéticos, contrato |
| P4 IA | `ai/` | o recurso de IA (modelo aberto, fallback sempre) |
| P5 Integração & QA | raiz, `infra/`, `docs/entregas.md`, `docs/ia-utilizada.md`, `docs/status.md`, `AGENTS.md`, README | repo, subir tudo em um comando, checklist de entregas, vídeo de reserva, cronômetro |

P4 propõe a seção "Recurso de IA" do contrato; P3 edita o arquivo. Nomes das pessoas em `docs/status.md`.

## Prioridades quando houver dúvida
1. O fluxo da demo funciona do início ao fim.
2. O pitch conta uma história clara (problema → solução → público → escala → dinheiro).
3. Entregas obrigatórias do edital completas (`docs/entregas.md`, `docs/projeto.md`).
4. Só então polimento e features extras.
