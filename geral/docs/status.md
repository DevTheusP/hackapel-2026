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
| DevTheusP | Claude Code | Troca de rumo para os NUPDECs: `docs/contract.md` v2, `docs/mock/` novos, `docs/projeto.md`, `docs/divisao.md`, `README.md`, `.env.example` | Concluído. JSON dos mocks validado; API do INMET testada (avisos de Pelotas presentes). Pendente: equipe revisar; confirmar licença do Whisper `small`, nº de NUPDECs/voluntários em Pelotas e cota de alerta do canal; marcos refeitos (sáb 23h esqueletos). |
| DevTheusP | Claude Code | IA no Colab: `ai/colab/ollama-colab.ipynb`, nota no contrato e no `.env.example` | Concluído. JSON do notebook validado; ainda não rodado no Colab. Pendente: rodar, medir latência pelo túnel (timeout é 20 s) e testar a demo com `AI_MODE=fallback`. |
| godinhojoao | Claude Code | Esqueleto das 3 apps (`api/` NestJS + Postgres/SQLite + IA com fallback, `dashboard/` React + Vite, `mobile/` React Native + Expo + SQLite offline), skills e `AGENTS.md`/`CLAUDE.md` por app, CI no GitHub Actions; docs, entregas e scripts movidos para `geral/` | Concluído. Verificado: lint, tipos e testes das 3 apps (API 11 unitários + 5 e2e, dashboard 2, mobile 5); API rodou com Postgres (Docker) e com SQLite. Pendente: equipe aprovar a troca de stack e a trilha 2 atualizar `geral/docs/contract.md` e `geral/docs/divisao.md` (ainda falam em FastAPI, `apps/painel` e `apps/campo`). |
| DevTheusP | Claude Code | IA ligada no Colab (L4, `qwen3:8b`) pela API; `ia.service.ts` com `num_predict: 300` e aquecimento ao subir | Concluído. 13 unitários + 5 e2e, lint e tipos OK; 3 relatos pela API em 2–4 s com `origem: ia`. Pendente: avaliação dos 40 relatos (o Qwen erra negação: "já tem comida e água" virou necessidade); commitar a liberação do `better-sqlite3` no `api/package.json` (Node 26 bloqueia o script). |
| DevTheusP | Claude Code | Prompt da IA com definições e 5 exemplos (`api/src/ia/prompt.ts`) e avaliação (`api/eval/relatos.jsonl` + `avaliar.ts`) | Concluído. 40 relatos, `qwen3:8b` na L4 do Colab: IA 59% → **94%** de campos certos; fallback 61%; mediana 1,8 s por relato. Pendente: os rótulos e o prompt são do mesmo autor, então alguém da equipe escreve uns 10 relatos novos sem ver o prompt para confirmar o número antes do pitch; medir o `qwen3:4b`. |
| DevTheusP | Claude Code | Teste cego da IA: 30 relatos novos escritos por outro agente sem ver o prompt (`api/eval/relatos-novos.jsonl`) | Concluído. IA **96%** × fallback 50% (`qwen3:8b`), mediana 1,7 s. Prompt NÃO foi ajustado depois deste teste, para o número continuar valendo. |
| DevTheusP | Claude Code | Teste estatístico da IA: 150 relatos realistas (WhatsApp, áudio transcrito, bagunçados) de 3 geradores cegos + 2ª rotulagem cega; `api/eval/estatistica.ts`; `geral/docs/avaliacao-ia.md` | Concluído. n=148 com consenso: situação 93,2% [88,0–96,3] × fallback 30,4%; relato inteiro 75,0% × 10,1%; urgência 14/15 × 5/15; McNemar p<0,001. Pendente: relatos reais dos NUPDECs, rotulagem humana de uma amostra, medir `qwen3:4b`; considerar urgência = IA OU regra (IA perdeu 1 caso de falta de ar). |
| DevTheusP | Claude Code | Urgência = IA OU palavra-chave de risco (`URGENCIA` em `resumo.ts`, lista ampliada com falta de ar, dor no peito etc.) | Concluído. 14 unitários + 5 e2e OK. Reteste nos 148 relatos: 15/15 urgências, 1 alarme falso; relato inteiro 75,7%. Doc atualizado avisando que a lista foi ampliada depois de ver o erro. |
| edmar | Claude Code | Pasta `geral/entregas/`: objetivos, links, zip, wireframe, UX/Design, RFs, uso de IA, software livre e opcionais (SWOT, personas, fluxograma, mockup navegável) | Concluído, menos a apresentação do pitch. Mockup testado no fluxo inteiro (8 passos); código do zip instalado em pasta limpa com lint, tipos e testes OK. Pendente: nome da solução, acesso da banca ao repo, gerar o zip de novo após o code freeze, atualizar a situação dos RFs. |
| godinhojoao | Claude Code | `geral/docs/features.md`: funcionalidades e dados de cada tela do dashboard e do mobile (foco: busca ativa automática a partir de chamados por integração), CRUD por entidade, login (admin e voluntário), exclusão definitiva (LGPD) e rotas que faltam na API; termos de uso em `geral/docs/termos-de-uso.md` | Concluído. Conferido com `contract.md`, `geral/docs/mock/` e o código das apps. Pendente: trilha 2 pôr login, `DELETE`, aceite dos termos e mobile em Expo no contrato; Prefeitura preencher os [confirmar] dos termos; **vídeo comprimido com `react-native-compressor` não roda no Expo Go** (build local, regra em `mobile/AGENTS.md`); confirmar licenças do compressor e do ffmpeg. |
| Celina | Codex | Explorar três conceitos da página pública NUPDEC no Figma | Em andamento |
| Celina | Codex | [Página pública NUPDEC](https://www.figma.com/design/XExj4CZixqrT3xlkkaaY28) | Três conceitos desktop revisados visualmente no Figma com dados sintéticos. Pendente escolher a direção. |
| Celina | Codex | Prototipar cadastro e aprovação de voluntários pela Defesa Civil no Figma | Em andamento |
| Celina | Codex | [Painel da Defesa Civil](https://www.figma.com/design/XExj4CZixqrT3xlkkaaY28?node-id=8-2) | Seis telas revisadas e 15 interações verificadas. Cadastro direto pelo painel é proposta adicional ao RF1, sem implementação. |
| Celina | Codex | Simplificar a navegação e ligar Voluntários, Alertas e Chamados no Figma | Em andamento |
| Celina | Codex | Painel simplificado no Figma | Três abas ligadas e fluxos revisados visualmente. Busca, filtros, cadastros, alertas e chamados simulados com dados fictícios. Sem integração com a API. |
| Celina | Codex | Ficha única no Figma | Mantida a ficha de Ana Costa e verificado o acesso pela lista. |
| Celina | Codex | Conferência visual do menu público | Três conceitos no Figma, sem conexões no menu. Falta destino para Participar. O frontend local ainda exibe apenas o estado da API. |
| Celina | Codex | Versão local editável do protótipo em .fig e navegação pública | Em andamento |
| Celina | Codex | [Protótipo local](wireframe/NUPDEC-Pelotas.fig) e [prévia pública](wireframe/NUPDEC-previa.png) | Reaberto localmente com OpenPencil. 28 quadros e 225 interações com destinos válidos. Menu público conectado, incluindo Participar. Importação no Figma oficial ainda não testada. |
| Celina | Codex | Integração do wireframe à main | Conflitos resolvidos. Registros dos dois lados preservados e arquivo .fig idêntico ao original. |
| edmar | Claude Code (Claude Opus 5.5) | `features.md` implementado na `api/`, no `dashboard/` e no `mobile/`; `contract.md` v3, `arquitetura.md`, READMEs e `AGENTS.md` das apps | Código pronto. Lint e tipos OK; API 23 unitários + 11 e2e, painel 6 testes, app 14 testes, pacote JS do Android gerado e `expo-doctor` 20/20. Painel e app vistos em prints com dados simulados. **Ainda não testado:** as três apps juntas com a API no ar, app em celular de verdade (câmera, GPS, compressão do vídeo), transcrição com Whisper + ffmpeg, SeaweedFS, Postgres e Ollama com este código. Pendente: `projeto.md` e `geral/entregas/` ainda descrevem foto, áudio e ocorrências. |
| DevTheusP | Claude Code | Debate IA e busca ativa (`geral/docs/pitch/ia-decisao-e-busca-ativa.md`, 3 decisões) e sugestão de decisão da IA após cada vídeo (`api/src/ia/decisao.ts`, `POST /api/ia/analisar`, contrato atualizado) | Concluído. 23 unitários + 5 e2e, lint e tipos OK (só fallback e Ollama simulado; não testado no Colab). Pendente: ligar ao relato e ao chamado (entidades ainda não existem na API), guardar sugestão × decisão, busca ativa por raio, nova regra do "Ninguém atendeu" no app e no painel, avaliar a decisão com relatos rotulados. |
| DevTheusP | Claude Code | Sugestão da IA ligada aos relatos: memória do chamado, `POST /chamados/{id}/manter-ativo` com comentário, "Ninguém atendeu" mantém a pessoa ativa (+ `POST /vulneraveis/{id}/inativar`), relato urgente tardio reabre, retroalimentação em `decisao_ia` e `GET /ia/concordancia` | Concluído na API. 33 unitários + 12 e2e e lint OK (fallback; Qwen não testado). Mexeu em `chamados/`, `relatos/` e `vulneraveis/` do Edmar. Pendente: painel (botões Concluir/Manter ativo com comentário pré-preenchido, comentários, concordância, botão Inativar) e app (texto do "Ninguém atendeu"); typecheck falha no `@huggingface/transformers` (opcional, do Edmar). |
| garyt | Codex | Guia de implementação do app NUPDEC em `geral/docs/mobile.md` | Em andamento. Conferindo escopo, mocks e integração nativa. |
| garyt | Codex | [Guia mobile](mobile.md) com telas, integração, fila offline e critérios de aceite | Concluído. 24 links locais e JSON referenciados conferidos. Pendentes no produto a implementação das telas e das rotas de campo e o ensaio no aparelho. |
| garyt | Codex | Protótipo mobile no Figma com o visual web atualizado e o fluxo de visita offline | Em andamento |
| garyt | Codex | [Protótipo mobile local](prototipo-mobile/README.md) | HTML testado nos dois percursos e após recarga. Arquivo .fig relido localmente com 21 quadros e 46 interações. Limite da integração Starter impediu gravar no Figma. Importação no editor pendente. |
| garyt | Codex | Central NUPDEC e comprovação de visita por vídeo no protótipo | Em andamento |
| garyt | Codex | [Central NUPDEC](prototipo-mobile/README.md) com visita de exemplo | Concluído no protótipo. HTML aceitou 60 s, recusou 61 s e recuperou o vídeo após recarga. Arquivo .fig validado localmente com 24 quadros e 70 interações. Pendentes a importação oficial e o alinhamento da API e painel para vídeo. |
| garyt | Codex | Chamadas da Defesa Civil como tela inicial e busca ativa de pessoas sem celular | Em andamento |
| garyt | Codex | [Chamadas](prototipo-mobile/README.md) | Concluído no protótipo. Duas chamadas, três atendimentos, quatro tamanhos de tela e persistência do vídeo testados. .fig relido localmente com 23 quadros e 59 interações. Pendentes importação oficial e integração com a API. |
| filipe | Codex | Pull a9eb181 | Concluído. 14 linhas locais preservadas. |
| filipe | Codex | Pull 77c0b0d | Concluído. 16 linhas locais preservadas. |
| filipe | Codex | Pull 7c70411 e revisão do app | 18 linhas preservadas. Push aguarda commit humano do protótipo. |
| filipe | Codex | 1.4 · Disparo do webhook da demo com busca ativa | Em andamento |
| filipe | Codex | 1.4 · [Simular queda de energia no Laranjal](../scripts/demo-webhook.sh) | Concluído. Com a API em SQLite em memória, o primeiro disparo criou 5 buscas em 300 m e o segundo reutilizou as 5. Conferidos detalhe e mapa pela API. Com a fonte desativada, a API retornou 401 e nenhum chamado foi criado. |
| filipe | Codex | 1.5 · Corrigir a confirmação de visita sem resposta | Em andamento |
| filipe | Codex | 1.5 · Ninguém atendeu | Aviso corrigido. Conferidos texto e envio de `ninguem_atendeu` no código. Teste no emulador depende da 1.2. |
| filipe | Codex | 1.3 · Dados sintéticos para a gravação no Laranjal | Em andamento |
| filipe | Codex | 1.2 · Conexão do emulador e vídeo no detalhe do chamado | Em andamento |
| filipe | Codex | 1.3 · Dados da gravação | Concluído. Conferidos os 12 endereços nas 4 zonas, os 4 acessos aprovados, o cadastro pendente e as 5 buscas em 300 m. O segundo disparo não duplicou as buscas. |
| filipe | Codex | 1.2 · Emulador e vídeo | Parcial. URL do emulador conferida em 4 cenários. Via HTTP, testados login, Eu vou e envio de MP4 sintético de 2 s. O vídeo no detalhe é idêntico ao original. Sem SDK Android ou AVD neste PC, ficam pendentes câmera, fila nativa e avaliação da galeria. Tarefa livre para o ensaio. |
| filipe | Codex | 4.2 · Ajustar componentes do app à prévia NUPDEC Mobile | Em andamento |
| filipe | Codex | 4.2 · Visual do app | Componentes alinhados à prévia local do Figma. Quatro capturas online e offline conferidas em React Native Web, sem corte lateral. TypeScript e lint passaram. Pendente o print nativo no PC com emulador. |
| filipe | Codex | 4.3 · Conceito da página pública | Aguardando escolha do grupo entre os três conceitos no Figma. Nenhuma escolha registrada em decisions.md. Página atual preservada. |
| filipe | Codex | Ensaio complementar da 1.2 | Login e webhook, 5 buscas, mapa, vídeo, sugestão por regra, comentário e transparência verificados com a API em memória e o painel em Chrome. Passos do celular simulados via HTTP. Transcrição desligada e mapa sem fundo externo. |
| filipe | Codex | 5.1 · Validar os estados dos avisos do INMET em Pelotas | Em andamento |
| filipe | Codex | 1.5 · Reconexão após Ninguém atendeu | O app mantém a pessoa na lista e evita repetir a mesma visita enquanto ela aguarda envio. As duas suítes passaram com 14 testes, incluindo confirmação, fila e reconexão. Nesta máquina foi necessário ampliar o tempo limite da execução local. |
| filipe | Codex | 5.1 · Alertas do INMET | Concluído. Testados os três estados e a abertura do aviso pelo painel com respostas sintéticas. 13 testes, lint, tipos e build passaram. A 4.3 foi assumida pela Celina. |
| filipe | Codex | 5.2 · Ensaio isolado de PostgreSQL com SeaweedFS | Em andamento |
| filipe | Codex | 5.2 · PostgreSQL e SeaweedFS | A API local com dados sintéticos criou 5 buscas. O MP4 de 72.769 bytes voltou íntegro pela URL assinada e o reenvio manteve só 1 relato. Conferidos o interesse, a decisão por regra, a inativação, a reativação, a conclusão e a transparência sem nomes. Serviços encerrados. O comando `npm run db:up` falhou por falta de Docker. Pendentes o Compose com PostgreSQL 17 e o roteiro com app e IA real. |
| DevTheusP | Antigravity | Tarefa 2.1: sugestão da IA (`chamado.sugestao_ia`), botões "Concluir" e "Manter ativo" com motivo pré-preenchido, lista de `comentarios`, transcrição e resumo de cada relato em `dashboard/src/paginas/ChamadoDetalhe.tsx` (+ tipos e testes) | Concluído. `npm run lint`, `npm run typecheck`, `npm run build` e 8/8 testes Vitest OK; verificado chamado 2 via proxy `:5173` → API `:8000` (HTTP 200). Pendente: tarefa 2.3 (cartão de concordância e botão Inativar) e teste com Qwen (`origem: ia`) na 2.2. |
| Celina | Codex | Orientação sobre API, dashboard, mobile e Figma | Rotas e componentes comparados com contrato e registros do protótipo. Pendente conferir o visual no Figma. |
| Celina | Codex | 4.1 · Visual do painel conforme o Figma NUPDEC Pelotas | Em andamento |
| Celina | Codex | 4.1 · Painel com Inter local e estilos do Figma, mantendo rotas e filtros | Concluído. Comparação de Chamados com o quadro de 1240 px, capturas de Chamados, Voluntários e Alertas com API simulada em 5 larguras. 6 testes, tipos e build OK. Lint com aviso anterior no Markdown.tsx. |
| Celina | Codex | Revisão da 4.1 pelo arquivo entregue, incluindo a navegação pública e as tabelas do painel | Em andamento |
| Celina | Codex | Revisão pelo NUPDEC-Pelotas.fig, incluindo as quatro páginas públicas, tabelas, modais e navegação do painel | 8 testes, tipos e build OK. Comparação visual com API local, login, menu e ficha verificados. Cadastro segue pelo app, alertas seguem pelo INMET (indisponível no teste), sem envio manual. 4.3 tem implementação local para revisão do grupo. |
| Celina | Codex | Encerramento dos servidores locais de teste da 4.1 | API e painel respondiam 200. Vite reiniciado sem conflito e encerrado. Verificadas portas 5173 e 8000. |
| Celina | Codex | Integração do painel com a main até c99fee5 e correção do aviso de lint dos termos | Indicador de concordância preservado. Lint, tipos, build e 10 testes do dashboard passaram. 4.1 continua parcial para validação da equipe. |
| Celina | Codex | 4.3 · Página pública do NUPDEC, conceito do arquivo entregue e dados agregados por zona e categoria | Em andamento |
| Celina | Codex | 4.3 · Página pública conforme o conceito escolhido em entregas/wireframe/NUPDEC-Pelotas.fig | Concluída. Totais gerais separados do agrupamento dos até 5 chamados recentes por categoria e zona. Testados falha e retorno da API. Edge com API e SQLite em memória, 4 rotas de 320 a 1440 px, 17 testes, lint, tipos e build OK. |

## Quadro
- [x] Desafio registrado em `docs/challenge.md`
- [x] Eixo escolhido (Rede Vital)
- [ ] Contrato congelado
- [x] Esqueleto das 3 apps com testes (API, painel e app)
- [ ] Fluxo ponta a ponta funcionando
- [x] IA agregada funcionando (com fallback): resumo do relato na API (`POST /ia/resumir`)
- [x] IA medida contra o fallback (`geral/docs/avaliacao-ia.md`)
- [ ] Transcrição do áudio (Whisper) na API
- [ ] Entregas obrigatórias completas
  - [x] 1. Objetivos
  - [ ] 2. Apresentação do pitch
  - [ ] 3. Links dos repositórios (texto pronto; falta o acesso da banca)
  - [ ] 4. Código-fonte em .zip (script pronto; gerar de novo após o code freeze)
  - [x] 5. Wireframe
  - [x] 6. UX/Design
- [ ] Nome da solução escolhido
- [ ] Deck pronto
- [ ] Pitch ensaiado no mínimo 3x cronometrado (<= 5 min)
- [ ] Vídeo de reserva da demo gravado

## Trilhas (detalhes e prompts em `docs/divisao.md`)
| Trilha | Quem | sáb 21h | sáb 22h30 | dom 0h | dom 7h |
|---|---|---|---|---|---|
| 1. Dados e geo | Edmar | | | | |
| 2. API, IA e integração | DevTheusP | | | | |
| 3. Painel | filipe | | | | |
| 4. App de campo e cidadão | Celina | | | | |
| 5. Produto, pitch e entregas | godinhojoao | | | | |

Cada um marca ✅ na célula do seu marco quando atingir (critérios em `docs/divisao.md`).
| DevTheusP | Claude Code | 1.1 Whisper local (`geral/docs/pendente.md`): onnxruntime reinstalado, modelo em `models/whisper`, typecheck sem o pacote opcional, `geral/scripts/enviar-relato.sh` | Concluído. Vídeo de 21 s com fala em português transcrito pela API (`origem_transcricao: whisper`), resumo e sugestão em fallback, ~8 s em CPU; 33 unitários, lint e tipos OK. Pendente: testar com o Qwen do Colab (2.2). |
| DevTheusP | Claude Code | 2.2 Qwen do Colab com a API: tempo limite configurável (`OLLAMA_TIMEOUT_MS`, 45 s), aquecimento dos prompts de resumo e decisão, trava de coerência da sugestão (`contradizResumo`) e prompt da decisão priorizando o relato atual sobre o histórico | Concluído. 34 unitários + 12 e2e, lint e tipos OK. Pelo túnel (`qwen3:8b`): 3 relatos com `origem: ia` em ~4 s e decisões certas. Antes: 1ª chamada estourava 20 s e o histórico fazia a IA inventar "endereço não existe". Pendente: Whisper + Qwen juntos com vídeo falado de voluntário (só testado em separado). |
| DevTheusP | Claude Code | 2.3 painel: concordância da IA no topo de Chamados (`GET /ia/concordancia`) e botão Inativar com confirmação na pessoa vulnerável; aviso "Visitado sem atendimento" virou "Inativada" (regra de 13/12 ~00:35) | Concluído. Lint, tipos e 8 testes OK; conferido no navegador com Playwright (cartão com 100% de 1 decisão; inativar e reativar). |
| DevTheusP | Antigravity | 4.4 Docs e entregas atualizados (`geral/docs/projeto.md`, `entregas/obrigatorias/`, `entregas/fonte/`, PDFs/PNGs/`mockup.html`): vídeo até 1 min, busca ativa por raio/polígono, sugestão da IA com concordância e situação atualizada dos 15 RFs | Concluído. `node entregas/fonte/gerar.mjs` rodado com Chromium sem erros (contraste WCAG conferido); `fluxograma.png` e `matriz-swot.png` revisados visualmente; `git grep` confirmou zero menções a foto/áudio separado/ocorrências antigas. Pendente: atualizar nome da solução em `entregas/fonte/config.mjs` e gerar `4-codigo-fonte.zip` após o code freeze. |
| DevTheusP | Claude Code | Revisão de bugs nas 3 apps (3 subagentes + capturas com Playwright) e correção de 10: fila do app apagava relatos em 404 de túnel e travava no 409; popup do mapa fechava a cada 5 s; vídeo sem transcrição deixava sugestão velha; 2º chamado ligado ficava "Aguardando"; exclusão deixava comentário e `decisao_ia`; "Buscar de novo" por bairro/zona; selo "Ninguém atendeu" em chamado concluído; termos da v3; trava de coerência contava como IA | Concluído. API 35 unitários + 15 e2e, painel 19 testes, app 17 jest; lint e tipos OK nas 3. Pendente (baixo): duplo clique em botões do painel, `GET /locais` com busca repetida dá 500, alertas esperam até 8 s quando o INMET cai, teste "token da integração" do painel às vezes falha por tempo. |
| DevTheusP | Antigravity | Revisão visual e alinhamento dos PDFs de entrega (`5-wireframe.pdf`, `6-ux-design.pdf`, `fluxograma.pdf/.png`, `matriz-swot.pdf/.png`, `personas.pdf`, `mockup.html`) ao Figma real (`#263db6`, `#ff7f00` + `#19011a`, Inter, barra superior, conceito "Quem cuida do seu bairro é você.") e padrões de ES (Início/Fim + busca automática no fluxograma, rastreabilidade RF1–RF15, WCAG AA ≥ 6,3:1, player único de vídeo, concordância da IA e tela LGPD de pessoas vulneráveis) | Concluído. Regenerado com Chromium sem erros e todas as páginas críticas (`fluxograma.png`, `matriz-swot.png`, `ux-04/08/10/12/13/14/15`, `wire-09/10/11`) inspecionadas visualmente sem cortes ou sobreposições. |
