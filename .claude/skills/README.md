# Skills da equipe

Skills escolhidos entre os mais usados (ranking do [skills.sh](https://skills.sh) e estrelas no GitHub), cobrindo as entregas do edital e a stack. As gerais ficam aqui; as de cada app ficam em `api/`, `dashboard/` e `mobile/` (`<app>/.claude/skills/`). Origem, estrelas e licença de cada um: [geral/docs/skills-source.md](../../geral/docs/skills-source.md).

**Como usar**
- **Claude Code:** carrega sozinho tudo o que está em `.claude/skills/` e nas skills de cada app (`api/.claude/skills/`, `dashboard/.claude/skills/`, `mobile/.claude/skills/`, marcadas com a pasta abaixo). Depois do `git pull`, reinicie a sessão e rode `/skills` para conferir. Chame com `/nome` ou só descreva a tarefa.
- **Codex:** siga o [guia de configuração](../../geral/docs/skills-how-touse.md) e chame com `$nome`. As skills de cada app ficam fora do vínculo: peça "leia `<app>/.claude/skills/<nome>/SKILL.md` e siga".
- **Sem configuração, Gemini CLI ou chat web:** peça "leia `.claude/skills/<nome>/SKILL.md` e siga" ou cole o arquivo.
- As regras do `AGENTS.md` valem mais que qualquer skill (git, licenças Apache/MIT, sem segredo, mínimo produto possível).
- Só rodam quando você digita `/nome` (a IA não chama sozinha): `/grill-me`, `/handoff`, `/brainstorming`, `/test-driven-development`. Os dois últimos são lentos; use quando valer o tempo.

## 1. Ideia e escolha do eixo (sáb manhã)
- [grill-me](grill-me/) - a IA te interroga sem dó sobre a ideia ou o plano até achar os furos. Use antes de congelar o eixo.
- [product-lens](product-lens/) - diagnóstico estilo YC: problema, público, tempo até gerar valor, ICE. Gera um brief com "vai / não vai". Use para comparar eixos.
- [product-brainstorming](product-brainstorming/) - parceiro de ideias para explorar o problema e desafiar suposições. Use quando ninguém tem ideia boa ainda.
- [brainstorming](brainstorming/) - `/brainstorming`: transforma a ideia escolhida em design aprovado (perguntas uma a uma) antes de codar.
- [startup-design](startup-design/) - pesquisa de mercado, concorrentes, modelo de negócio, personas e marca. Use para o critério de negócio (10) e escala (15).

## 2. Entregas do edital (`geral/docs/projeto.md`, `geral/docs/wireframe/`)
- [write-spec](write-spec/) - PRD a partir do problema: objetivo, objetivos específicos, requisitos, métricas. Use para objetivo geral/específicos.
- [feature-forge](feature-forge/) - workshop de requisitos: histórias de usuário, requisitos funcionais (formato EARS) e critérios de aceite. Use para a tabela RF.
- [mermaid-diagrams](mermaid-diagrams/) - **fluxograma**, sequência, ER e arquitetura em Mermaid (renderiza no GitHub; exporte PNG em mermaid.live).
- [prototype](prototype/) - protótipo descartável para testar uma tela ou uma lógica rápido. Use para mockup e wireframe navegável.
- [ui-ux-pro-max](ui-ux-pro-max/) - escolhe estilo, paleta, fontes e regras de UX por tipo de produto. Use para "UX/Design dos protótipos".
- [competitive-landscape](competitive-landscape/) - concorrência e posicionamento (Porter). Base para a **matriz SWOT** (não há skill famosa só de SWOT; peça direto).
- [crafting-effective-readmes](crafting-effective-readmes/) - README do repo aberto (software livre é entrega obrigatória).
- [humanizer](humanizer/) - tira a cara de texto de IA dos documentos e do roteiro do pitch.

## 3. Pitch e modelo de negócio (sáb noite / dom manhã)
- [startup-pitch](startup-pitch/) - roteiro de pitch em 5 min (e 2 min, 1 min), preparo de perguntas da banca, nota por rubrica e ensaio com "investidor" simulado.
- [investor-materials](investor-materials/) - deck, one-pager e modelo financeiro simples (custo de rodar a IA, preço, ROI).
- [market-sizing-analysis](market-sizing-analysis/) - TAM/SAM/SOM (497 municípios no RS, ~5.570 no Brasil). Use no slide de escala.
- [pptx](pptx/) - cria ou edita o PowerPoint do pitch (o edital sugere PowerPoint ou Canva).
- [frontend-slides](frontend-slides/) - deck em HTML animado, ou converte PPTX para web. Alternativa ao PowerPoint.

## 4. Design e frontend
- [frontend-design](../../dashboard/.claude/skills/frontend-design/) (`dashboard/`) - UI com direção visual própria (foge do "cara de IA"). Use ao criar telas novas.
- [impeccable](impeccable/) - critica, poli e simplifica uma interface existente. Use antes da demo.
- [web-design-guidelines](../../dashboard/.claude/skills/web-design-guidelines/) (`dashboard/`) - revisa UI contra as diretrizes de acessibilidade e UX da Vercel.
- [vercel-react-best-practices](../../dashboard/.claude/skills/vercel-react-best-practices/) (`dashboard/`) - performance e padrões de React/Next.
- [frontend-patterns](../../dashboard/.claude/skills/frontend-patterns/) (`dashboard/`) - estado, componentes e padrões React/Next.
- [vercel-react-native-skills](../../mobile/.claude/skills/vercel-react-native-skills/) (`mobile/`) - React Native e Expo, se o produto for mobile.

## 5. Backend e API
- [api-design](../../api/.claude/skills/api-design/) (`api/`) - rotas REST, status, erros, paginação. Use ao escrever `geral/docs/contract.md`.
- [fastapi-patterns](fastapi-patterns/) - **legado** (a API agora é NestJS): FastAPI + Pydantic v2.
- [backend-patterns](../../api/.claude/skills/backend-patterns/) (`api/`) - Node/Express, banco e padrões de servidor.
- [nestjs](../../api/.claude/skills/nestjs/) (`api/`) - oficial do NestJS: criar projeto, módulos, estrutura.
- [nestjs-feature](../../api/.claude/skills/nestjs-feature/) (`api/`) - oficial do NestJS: novo endpoint com controller, service e validação.
- [nestjs-data](../../api/.claude/skills/nestjs-data/), [nestjs-testing](../../api/.claude/skills/nestjs-testing/), [nestjs-production](../../api/.claude/skills/nestjs-production/), [nestjs-auth](../../api/.claude/skills/nestjs-auth/) (`api/`) - oficiais do NestJS: banco (TypeORM), testes, produção e login.

## 6. IA agregada (o requisito obrigatório)
- [prompt-engineering-patterns](../../api/.claude/skills/prompt-engineering-patterns/) (`api/`) - prompts, few-shot e saída estruturada (JSON) para o modelo local.
- [regex-vs-llm-structured-text](../../api/.claude/skills/regex-vs-llm-structured-text/) (`api/`) - regra/regex primeiro, LLM só no caso difícil, com nota de confiança. Use para o **fallback** e para responder "por que IA e não uma regra?".
- [rag-implementation](../../api/.claude/skills/rag-implementation/) (`api/`) - RAG: chunking, busca vetorial, resposta com fonte (carta de serviços, leis, editais).
- [embedding-strategies](../../api/.claude/skills/embedding-strategies/) (`api/`) - escolher e usar embeddings (ex.: `bge-m3`) e chunking.
- [llm-evaluation](../../api/.claude/skills/llm-evaluation/) (`api/`) - mini-avaliação com 30–50 casos rotulados para mostrar "acerta X%" no pitch.

## 7. Testar, depurar, verificar
- [webapp-testing](../../dashboard/.claude/skills/webapp-testing/) (`dashboard/`) - Playwright no app local: testa o fluxo da demo, tira prints, lê o console.
- [systematic-debugging](systematic-debugging/) - achar a causa raiz antes de mexer no código. Use em qualquer bug.
- [verification-before-completion](verification-before-completion/) - roda o comando e confere a saída antes de dizer "pronto".
- [verification-loop](verification-loop/) - build, tipos, lint, testes, grep de segredo e diff, com veredito PASS/FAIL. Use antes de cada push grande.
- [test-driven-development](test-driven-development/) - `/test-driven-development`: só para a lógica crítica (classificação da IA, cálculo do score).

## 8. Rodar com um comando, LAN e deploy
- [docker-patterns](docker-patterns/) - Docker Compose com web + api + ollama subindo juntos (regra "roda com um comando").
- [deployment-patterns](deployment-patterns/) - health check, container, checklist de produção. Use se for publicar.
- Na LAN (banca ou colegas abrindo pelo IP): suba com `--host 0.0.0.0` (Vite e uvicorn), libere CORS para o IP, use o IP da máquina (`ipconfig getifaddr en0` no macOS). Tenha o hotspot como plano B.

## 9. Qualidade, segurança e git
- [setup-pre-commit](setup-pre-commit/) - Husky + lint-staged + Prettier + typecheck (projetos JS/TS).
- [python-code-style](python-code-style/) - ruff, formatação e nomes (projetos Python).
- [security-review](security-review/) - checklist de segredos, entrada do usuário e endpoints. Use antes de abrir o repo.
- [commit-work](commit-work/) - stage só do que importa e mensagem clara. Formato da equipe: `<área>: <o quê>`.
- [git-guardrails-claude-code](git-guardrails-claude-code/) - instala hooks que bloqueiam `push`, `reset --hard`, `clean` etc. Aplica as regras de git do `AGENTS.md`.
- [using-git-worktrees](using-git-worktrees/) - 2 agentes na mesma máquina sem um pisar no outro.

## 10. Trabalho em equipe e com agentes
- [handoff](handoff/) - resume a conversa num documento para outra pessoa ou outra IA continuar.
- [dispatching-parallel-agents](dispatching-parallel-agents/) - divide tarefas independentes entre subagentes.
- [writing-plans](writing-plans/) - plano passo a passo a partir de uma spec, antes de codar.
- [executing-plans](executing-plans/) - executa um plano escrito, com pontos de revisão.

## Também vale (não copiados)
- Já vêm no Claude Code: `/code-review`, `/security-review`, `/simplify`, `skill-creator`.
- [coleam00/excalidraw-diagram-skill](https://github.com/coleam00/excalidraw-diagram-skill) (5,4k estrelas) - diagramas e wireframes em Excalidraw. **Sem licença**, por isso não está no repo: instale em `~/.claude/skills`.
- [trailofbits/skills](https://github.com/trailofbits/skills) - `differential-review` e `supply-chain-risk-auditor` (licença CC-BY-SA-4.0, fora da regra MIT/Apache do repo).
- [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) - navegador para a IA testar a UI (precisa instalar o CLI).
- [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill) - alternativa ao `frontend-design` para direção visual.
- [find-skills](https://github.com/vercel-labs/skills) - `npx skills find <tema>` para achar mais skills.
