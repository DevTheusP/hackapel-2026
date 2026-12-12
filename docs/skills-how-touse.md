# Skills da equipe

Resumo para a equipe: `.claude/skills/README.md`. Origem e licença: `docs/skills-source.md`. `AGENTS.md` vale mais que qualquer skill (git, licença Apache/MIT, sem segredo, mínimo produto possível).

## Qual usar em cada momento

- Ideia e eixo: `/grill-me` (manual), `product-lens`, `product-brainstorming`, `startup-design`; `/brainstorming` (manual, lento) só para o design final.
- Entregas do edital (`docs/projeto.md`): `write-spec` (objetivos), `feature-forge` (requisitos funcionais), `mermaid-diagrams` (fluxograma), `prototype` (mockup), `ui-ux-pro-max` (UX/design), `competitive-landscape` (base da SWOT), `crafting-effective-readmes`, `humanizer`.
- Pitch e negócio: `startup-pitch` (roteiro de 5 min + perguntas da banca), `investor-materials`, `market-sizing-analysis`, `pptx` ou `frontend-slides`. Seguir `docs/pitch/criterios.md`.
- UI: `frontend-design` (criar), `impeccable` (polir), `web-design-guidelines` (revisar), `vercel-react-best-practices`, `frontend-patterns`, `vercel-react-native-skills` (mobile).
- Backend: `api-design` (para `docs/contract.md`), `fastapi-patterns`, `backend-patterns`, `nestjs`, `nestjs-feature`.
- IA agregada: `prompt-engineering-patterns`, `regex-vs-llm-structured-text` (regra + fallback), `rag-implementation`, `embedding-strategies`, `llm-evaluation` (número de acerto para o pitch). Só modelos Apache-2.0/MIT, sempre com fallback.
- Rodar e demo: `docker-patterns` (um comando), `deployment-patterns`, `webapp-testing` (testar o fluxo da demo).
- Qualidade: `systematic-debugging`, `verification-before-completion`, `verification-loop`, `/test-driven-development` (manual, só lógica crítica), `setup-pre-commit`, `python-code-style`, `security-review`.
- Git e equipe: `commit-work` (formato `<área>: <o quê>`), `git-guardrails-claude-code`, `using-git-worktrees`, `/handoff` (manual), `dispatching-parallel-agents`, `writing-plans`, `executing-plans`.

## Como chamar

- Claude Code usa `/nome`. Codex usa `$nome` depois da configuração abaixo. Os exemplos com barra nesta página são do Claude.
- Em qualquer ferramenta com acesso aos arquivos, peça para ler `.claude/skills/<nome>/SKILL.md` e seguir as instruções compatíveis. Resolva caminhos relativos a partir da pasta da skill.
- Os hooks de `git-guardrails-claude-code` são exclusivos do Claude. Siga as regras de Git do `AGENTS.md` em todas as ferramentas.

## Configurar o Codex uma vez por clone ou worktree

O Claude já usa a biblioteca original. Para o Codex descobrir as mesmas skills, rode na raiz do repo.

Windows (PowerShell)

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\codex-skills.ps1
```

Linux e macOS (se `.agents/skills` ainda não existir)

```sh
mkdir -p .agents && [ ! -e .agents/skills ] && [ ! -L .agents/skills ] && ln -s ../.claude/skills .agents/skills
```

O vínculo local fica fora do Git. No Windows, o script cria uma junção e pode ser repetido. Edite apenas a origem em `.claude/skills/`. Alterações na origem aparecem pelos dois caminhos. Abra uma nova sessão do Codex e procure `$api-design` no seletor de skills. Se o vínculo estiver indisponível, use a leitura direta descrita acima.

## Skills manuais: quando usar

Quase todas as skills rodam sozinhas (o Claude escolhe pela descrição). Estas 4 só rodam se você digitar o comando:

| Skill | Quando | Quando não |
|---|---|---|
| `/grill-me` | Sáb de manhã, antes de codar: a ideia é atacada como a banca faria (problema, inovação, escala, dinheiro). | Depois da ideia travada. |
| `/brainstorming` | Ideia escolhida: gera opções, você escolhe, sai um design curto e depois `writing-plans`. 1 ou 2 vezes no total. | Tarefa pequena: peça direto. |
| `/test-driven-development` | Só na lógica que derruba a demo se quebrar (regra de triagem da IA, fallback regex → LLM). | Todo o resto: é rígida e come as 36h. |
| `/handoff` | Sessão longa ou passar tarefa para a IA de outra pessoa. Ex.: `/handoff próxima sessão liga o front no /api/triage`. | |

Ordem: `/grill-me` → `/brainstorming` → construir (skills automáticas) → TDD só na lógica crítica → `/handoff` ao trocar de sessão ou pessoa.
