# Status (quem terminou algo marca aqui)

## Quem está fazendo o quê
| Pessoa | Ferramenta de IA | Está fazendo | Estado |
|---|---|---|---|
| filipe | Codex | Compartilhar skills e orientar a retomada no Claude e no Codex | Em andamento |
| filipe | Codex | Integração Claude/Codex e guia em `docs/skills-how-touse.md` | Concluído. Codex listou 51/51 no Windows. Imports do Claude conferidos sem executar a CLI. |
| DevTheusP | Claude Code | Análise do kit de dados (`docs/analise-dados.md`, `scripts/analise_dados.py`) | Concluído. Script rodado e números conferidos. Pendente: perguntar à Defesa Civil o referencial da régua x MDT. |
| godinhojoao | Claude Code | `cronograma.md` (prazos das 6 entregas) e critérios/requisitos no `CLAUDE.md` | Concluído. Pendente: perguntar à organização sobre reenvio, campo dos RFs e acesso ao repo. |
| edmar | Claude Code | Dados públicos de Pelotas (`docs/dados-publicos.md`, `scripts/baixar_dados_publicos.py`) | Script rodado. GeoPelotas e setores do IBGE conferidos por contagem. Pendente: confirmar licenças das demais fontes. |
| DevTheusP | Claude Code | Decisão da ideia (Rede Vital), onde entra a IA, objetivos e RFs em `docs/projeto.md`, fluxo e IA em `docs/contract.md` | Concluído. Pendente: equipe revisar objetivos/RFs; definir rotas da API e modelo de dados no contrato. |
| DevTheusP | Claude Code | Repo arrumado para a Rede Vital: `README.md`, `docs/challenge.md`, `docs/contract.md` (stack, dados, rotas, IA), tarefas abaixo | Concluído. Concluído também: arquivos soltos da raiz movidos para `docs/abertura/` (contexto) e `docs/historico/` (ideias paralelas), com `git mv`. Pendente: equipe validar o contrato. |

## Quadro
- [x] Desafio registrado em `docs/challenge.md`
- [x] Eixo escolhido (Rede Vital)
- [ ] Contrato congelado
- [ ] Fluxo ponta a ponta funcionando
- [ ] IA agregada funcionando (com fallback)
- [ ] Entregas obrigatórias completas
- [ ] Deck pronto
- [ ] Pitch ensaiado no mínimo 3x cronometrado (<= 5 min)
- [ ] Vídeo de reserva da demo gravado

## Tarefas para pegar (Rede Vital)
Escreva seu nome na coluna "Quem" antes de começar. Detalhes de cada rota e campo em `docs/contract.md`.

| # | Tarefa | Onde | Depende de | Quem |
|---|---|---|---|---|
| 1 | Seed: pessoas sintéticas sobre endereços do kit, com `altitude_m` e `dentro_dique`; equipamentos; versão 100% sintética sem `DADOS_DIR` | `scripts/seed.py` | | |
| 2 | API base: SQLite, `/saude`, `/camadas`, `/pessoas`, `/cenarios`, `/cenarios/{id}/resumo` (vulneráveis, abrigos, UBS que assume) | `apps/api` | 1 | |
| 3 | Regra de prioridade, `/fila`, `/materiais`, `/visitas/sync`, `/acompanhar` | `apps/api` | 2 | |
| 4 | IA: `ai/ficha.py` (Ollama + fallback por palavras-chave) e `POST /ia/ficha` | `ai/`, `apps/api` | | |
| 5 | Avaliação: 40 relatos sintéticos rotulados e `ai/eval/avaliar.py` (IA × palavras-chave) | `ai/eval` | 4 | |
| 6 | Painel: mapa com camadas, escolha de cenário, resumo, fila e materiais | `apps/web` `/painel` | mock do contrato | |
| 7 | App de campo (PWA offline): lista da área, registro de visita, fila no Dexie, sync; cadastro do cidadão e acompanhamento | `apps/web` `/campo` | mock do contrato | |
| 8 | `/hidro/nivel`: API GraphQL da Defesa Civil RS com mock | `apps/api` | | |
| 9 | Wireframe de baixa fidelidade e UX/design | `docs/wireframe/` | | |
| 10 | Pitch: roteiro de 5 min, deck, modelo de negócio, ensaio | `docs/pitch/` | | |
