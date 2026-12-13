# FarolPel

**FarolPel: leva a Defesa Civil até a porta de quem está fora do digital em Pelotas.** O "P" da marca é um farol (`geral/marca/`).

**A inovação:** com o FarolPel, a Defesa Civil chega em quem antes não tinha registro nenhum. Quem está fora do digital passa a receber visita e a ter um registro de como está.

Solução da equipe para o desafio **Pelotas Resiliente** do HACKAPEL 2026. Estende os NUPDECs (Núcleos Comunitários de Proteção e Defesa Civil) que Pelotas já tem, com foco em quem está **fora do digital**: idosos, acamados e pessoas sem celular, que não recebem alerta e não pedem ajuda. A Defesa Civil faz o chamado por elas:
- **voluntários** se cadastram e a Defesa Civil aprova; **famílias e vizinhos** cadastram quem não usa celular (idosos, acamados, pessoas com deficiência);
- os **chamados chegam de outros sistemas** por integração (falta de luz, alagamento, árvore caída). Para cada um, o sistema cruza o local (ponto, rua, bairro ou zona) com o endereço das pessoas cadastradas e cria sozinho um chamado de **busca ativa** para cada uma: é o chamado de quem não faz chamado;
- o chamado de fora **é só entrada**: o painel, o app, o mapa e a página pública mostram só os chamados dessas pessoas;
- o voluntário baixa os chamados para o celular, **marca interesse vendo quantos já vão** e **registra a visita** (vídeo curto ou texto, mesmo offline); no registro, o voluntário marca se foi **resolvido**, **não resolvido** (vai para a Defesa Civil) ou **inconclusivo**, e a Defesa Civil assiste ao vídeo (a observação escrita passa por uma regra de palavras-chave, **sem IA**, que marca necessidades e urgência);
- antes de ir, o voluntário liga para o **apoio** da pessoa (familiar ou vizinho), se houver; se ninguém atender, vai assim mesmo. O app não liga nem avisa ninguém sozinho;
- quem foi visto há menos de X dias não recebe outro chamado; o X e o raio de cada categoria ficam nas **Configurações** do painel;
- a Defesa Civil também vê os **avisos públicos do INMET** e o nível do canal;
- uma **página pública**, renderizada no servidor (SSR), mostra o que é o NUPDEC, como participar e o **resultado das visitas** (por zona e o que mais faltou), com um **boletim escrito por IA local** (Qwen3 via Ollama, `qwen3:4b` por padrão) a partir dos dados das visitas registradas pelos voluntários no app. **É a única IA do produto:** o código calcula os números e escreve os fatos, a IA só reescreve em linguagem simples, e o sistema confere cada número e cada nome de zona antes de publicar.

Repositório **privado** da equipe. Licença MIT: o código precisa poder ser aberto, porque o edital exige software livre.

## Apps (uma pasta por app, cada uma com `AGENTS.md`, `CLAUDE.md`, README e skills próprias)
| Pasta | O que é | Stack | Porta |
|---|---|---|---|
| `api/` | API + IA do boletim público (Ollama local, com texto do código como reserva) | NestJS, Postgres (Docker) ou SQLite offline, Vitest | :8000 |
| `dashboard/` | Painel da Defesa Civil e página de transparência | React + Vite, Vitest | :5173 |
| `mobile/` | App do voluntário (iOS e Android), offline | React Native + Expo, SQLite (`expo-sqlite`), Jest | Expo |

Tudo em Node 24 LTS. Entregas do edital ficam em `entregas/`; documentação e scripts, em `geral/`.

## Onde está cada coisa
| Arquivo | O que tem |
|---|---|
| `AGENTS.md` | Regras para pessoas e IAs (git, licenças, dados, segredos). Ler primeiro |
| `entregas/` | Arquivos para enviar na plataforma, checklist das entregas e wireframe (ver `entregas/README.md`) |
| `geral/docs/projeto.md` | Entregas do edital: título, problema, objetivos, requisitos funcionais, métricas |
| `geral/docs/arquitetura.md` | Como as apps, os bancos e a IA se encaixam, com diagramas |
| `geral/docs/features.md` | **O que o produto faz**, tela por tela, com os dados de cada uma |
| `geral/docs/contract.md` | Rotas da API, valores permitidos, formato da IA, dados do seed e fluxo da demo. Ler antes de codar |
| `geral/docs/challenge.md` | O desafio como foi apresentado na abertura |
| `geral/docs/status.md` | Quem está fazendo o quê e tarefas para pegar |
| `geral/docs/decisions.md` | Decisões, uma por linha |
| `geral/docs/analise-dados.md` | Números do kit de dados (cotas, MDT, alagamento de 2024) |
| `geral/docs/dados.md` | Como montar o `historic-data/` local (nunca vai para o git) |
| `geral/docs/pitch/criterios.md` | Como pontuar em cada critério e roteiro de 5 min |
| `geral/cronograma.md` | Prazos das entregas |
| `geral/docs/abertura/` | Material da abertura: PDF do desafio, transcrição do áudio, anotações das conversas |
| `geral/docs/divisao.md` | **Comece aqui para codar:** 5 trilhas, marcos, padrão de qualidade e o prompt de cada IA |
| `geral/scripts/` | Análise dos dados e seed |

## Como rodar
```bash
cd api && npm install && npm run start:offline     # API em :8000 (SQLite, sem Docker, dados inventados)
cd dashboard && npm install && npm run dev         # painel em :5173
cd mobile && npm install && npx expo start         # app no Expo Go ou simulador
```
Postgres: `cd api && cp .env.example .env && npm run db:up && npm run start:dev`. Testes: `npm test` em cada pasta e `npm run test:e2e` na API.

## Skills
Skills gerais em `.claude/skills/`; as de cada app em `<app>/.claude/skills/`. Veja o [guia de uso e configuração do Codex](geral/docs/skills-how-touse.md).
