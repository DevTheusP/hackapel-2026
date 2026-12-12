# Rede Vital

**A Defesa Civil chega primeiro em quem não pede ajuda.**

Solução da equipe para o desafio **Pelotas Resiliente** do HACKAPEL 2026. Os endereços do Censo não dizem quem mora na casa. A Rede Vital cruza cadastros de vulnerabilidade (idosos, pessoas com deficiência, acamados, baixa renda) com as áreas de risco e organiza a ida até essas pessoas:
- **antes** do evento: plano por cenário, com remoção assistida, abrigos, UBS afetadas e lista para avisar de porta em porta;
- **depois** do evento: busca ativa offline, com o relato do agente virando ficha por IA, fila de atendimento e total de materiais.

Repositório **privado** da equipe. Licença MIT: o código precisa poder ser aberto, porque o edital exige software livre.

## Onde está cada coisa
| Arquivo | O que tem |
|---|---|
| `AGENTS.md` | Regras para pessoas e IAs (git, licenças, dados, segredos). Ler primeiro |
| `docs/projeto.md` | Entregas do edital: título, problema, objetivos, requisitos funcionais, métricas |
| `docs/contract.md` | Stack, modelo de dados, rotas da API, formato da IA e fluxo da demo. Ler antes de codar |
| `docs/mock/` | JSON exato de cada rota: mock do front, stub da API e referência do teste de fumaça |
| `docs/challenge.md` | O desafio como foi apresentado na abertura |
| `docs/status.md` | Quem está fazendo o quê e tarefas para pegar |
| `docs/decisions.md` | Decisões, uma por linha |
| `docs/analise-dados.md` | Números do kit de dados (cotas, MDT, alagamento de 2024) |
| `docs/dados.md` | Como montar o `historic-data/` local (nunca vai para o git) |
| `docs/pitch/criterios.md` | Como pontuar em cada critério e roteiro de 5 min |
| `cronograma.md` | Prazos das entregas |
| `docs/abertura/` | Material da abertura: PDF do desafio, transcrição do áudio, anotações das conversas |
| `docs/historico/` | Ideias anteriores que não seguem a Rede Vital (só consulta) |
| `docs/divisao.md` | **Comece aqui para codar:** 5 trilhas, marcos, padrão de qualidade e o prompt de cada IA |
| `apps/` | `api` (FastAPI), `painel` (Defesa Civil) e `campo` (agente e cidadão, PWA offline) |
| `ai/` | Módulo de IA (`ficha.py`) e avaliação |
| `scripts/` | Análise dos dados e seed |

## Como rodar
Ver "Como subir tudo localmente" em `docs/contract.md`. Sem `DADOS_DIR` no `.env`, roda com dados sintéticos.

## Skills
Claude Code e Codex compartilham as skills em `.claude/skills/`. Veja o [guia de uso e configuração do Codex](docs/skills-how-touse.md).
