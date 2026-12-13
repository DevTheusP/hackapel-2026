# Plataforma NUPDEC [nome a definir]

**Os voluntários do NUPDEC chegam antes em quem não pode sair sozinho.**

Solução da equipe para o desafio **Pelotas Resiliente** do HACKAPEL 2026, em parceria com os NUPDECs (Núcleos Comunitários de Proteção e Defesa Civil) de Pelotas:
- **voluntários** se cadastram e a Defesa Civil aprova; **famílias e vizinhos** cadastram quem não usa celular (idosos, acamados, pessoas com deficiência);
- a Defesa Civil vê os **avisos públicos do INMET** e o nível do canal e abre chamados: **retirada antecipada** na enchente, **checagem pós-evento** na tempestade;
- o voluntário baixa as ocorrências para o celular, **marca interesse vendo quantos já vão** e manda **foto e áudio mesmo offline**; a **IA transcreve e organiza o relato**, a Defesa Civil decide;
- uma **página pública** mostra o que é o NUPDEC, como participar e os resultados.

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
| `docs/historico/` | Ideias anteriores (só consulta) |
| `docs/divisao.md` | **Comece aqui para codar:** 5 trilhas, marcos, padrão de qualidade e o prompt de cada IA |
| `apps/` | `api` (FastAPI), `painel` (Defesa Civil + transparência) e `campo` (voluntário e cadastro de vulnerável, PWA offline) |
| `ai/` | Transcrição e resumo do relato, e avaliação |
| `scripts/` | Análise dos dados e seed |

## Como rodar
Ver "Como subir tudo localmente" em `docs/contract.md`. Sem `DADOS_DIR` no `.env`, roda com dados sintéticos.

## Skills
Claude Code e Codex compartilham as skills em `.claude/skills/`. Veja o [guia de uso e configuração do Codex](docs/skills-how-touse.md).
