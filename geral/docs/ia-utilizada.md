# IA utilizada no desenvolvimento (entrega obrigatória)

| Pessoa | Ferramenta/modelo | Para que usou |
|---|---|---|
| garyt | OpenAI Codex (GPT-6) | Auditoria de entregas em f2830c1 contra o edital, conferência dos PDFs, pacotes e requisitos, execução dos testes das três aplicações e avaliação crítica do pitch. |
| garyt | OpenAI Codex (GPT-6) | Conferência e sincronização Git dos registros da auditoria. |
| filipe | OpenAI Codex (GPT-6) | Análise do repositório, integração e teste da descoberta de skills, adaptação de grill-me e documentação do fluxo Claude/Codex. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Organização dos dados da organização, análise do kit (cotas, MDT, alagamento 2024) e `scripts/analise_dados.py`. Só agregados foram para a IA. |
| godinhojoao | Claude Code (Claude Opus 5.5) | Cronograma do evento a partir das entregas da plataforma e resumo dos critérios e requisitos no `CLAUDE.md`. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Discussão das ideias do MVP, pesquisa de evidências na imprensa e `docs/ideias-mvp.md`. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Avaliação da ideia Rede Vital (vinda do Gemini), escolha de onde usar a IA, objetivos e requisitos funcionais. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Grill da ideia, pesquisa (cadastro de equipamento vital ANEEL, oxigênio domiciliar, Melhor em Casa), versão final da Rede Vital, contrato da API e organização do repositório. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Troca de rumo para os NUPDECs: contrato v2, mocks, objetivos e RFs, divisão em trilhas; pesquisa sobre NUPDECs e teste da API pública de avisos do INMET. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Leitura do item 7.4 sobre onde a IA pode rodar e notebook `ai/colab/ollama-colab.ipynb` (Ollama + Qwen3 no Colab com túnel). |
| godinhojoao | Claude Code (Claude Opus 5.5) | Esqueleto das apps `api/`, `dashboard/` e `mobile/` (código, testes, lint, CI), divisão das skills por app e reorganização do repo em `geral/`. |
| DevTheusP | Claude Code (Claude Opus 5.5) | IA ligada ao Colab, diagnóstico do timeout (`num_predict` e aquecimento), prompt com exemplos e avaliação com 40 relatos sintéticos escritos pela IA. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Teste estatístico da IA: 4 subagentes (3 geraram 150 relatos sintéticos em estilos diferentes sem ver o prompt, 1 fez a 2ª rotulagem cega), script `api/eval/estatistica.ts` e `geral/docs/avaliacao-ia.md`. |
| edmar | Claude Code (Claude Opus 5.5) | Pasta `geral/entregas/`: textos das entregas, wireframe, telas de UX/Design, mockup navegável, personas, SWOT, fluxograma e scripts que geram os arquivos. |
| godinhojoao | Claude Code (Claude Opus 5.5) | Lista de funcionalidades e dados por tela do dashboard e do mobile (`geral/docs/features.md`) e rascunho dos termos de uso com base na LGPD (`geral/docs/termos-de-uso.md`). |
| Celina | Codex e Figma | Ideação e revisão de três versões da página pública NUPDEC com ilustração vetorial e dados sintéticos. |
| Celina | Codex e Figma | Protótipo clicável de cadastro, aprovação e recusa de voluntários pela Defesa Civil, com dados fictícios. |
| Celina | Codex e Figma | Simplificação do painel e prototipagem das fichas, filtros, emissão de alertas e abertura e encerramento de chamados. |
| Celina | Codex e Figma | Remoção de quatro fichas de exemplo e das respectivas telas de edição. |
| Celina | Codex | Conferência visual do menu público no modo Protótipo do Figma e comparação com o frontend local. |
| Celina | Codex | Reconstrução local do protótipo com OpenPencil, criação da tela Participar, ligações do menu e conferência dos quadros e da prévia sem navegador. |
| Celina | Codex | Resolução dos conflitos nas tabelas de status e uso de IA durante o rebase do wireframe. |
| edmar | Claude Code (Claude Opus 5.5) | Implementação de `features.md`: API (login, webhook, busca ativa, relatos em vídeo, storage, alertas, transparência, seed), painel da Defesa Civil, app do voluntário com fila offline, testes das três apps, contrato v3 e atualização dos guias. |
| DevTheusP | Claude Code | Debate sobre IA que sugere a decisão do chamado e busca ativa por proximidade; código da sugestão de decisão (`api/src/ia/decisao.ts`) com testes. |
| garyt | Codex | Comparação do contrato NUPDEC com o código de mobile e API, elaboração do [guia de implementação mobile](mobile.md) e conferência de links e mocks. |
| garyt | Codex | Inspeção do Figma web, criação de protótipo de campo em .fig e HTML e testes de navegação e persistência local com dados sintéticos. Sugestões de IA simuladas na demo. |
| garyt | Codex | Revisão do protótipo para central do NUPDEC, vídeo de exemplo e testes de duração, reprodução e armazenamento offline. A análise do vídeo pela IA é simulada. |
| garyt | Codex | Simplificação da interface de emergência, classificação das chamadas e testes dos percursos, da persistência e do ajuste de tela da demo. |
| filipe | Codex | Pull a9eb181 e conferência dos registros locais. |
| filipe | Codex | Pull 77c0b0d e conferência dos registros locais. |
| filipe | Codex | Pull 7c70411 e conferência dos arquivos mobile para envio. |
| filipe | Codex | Criação do script da tarefa 1.4 e teste do webhook na API local com dados sintéticos, incluindo a reutilização das buscas abertas e a recusa de uma fonte desativada. |
| filipe | Codex | Correção do alerta de visita sem resposta de acordo com a decisão da equipe de 13/12. |
| filipe | Codex | Criação e verificação do seed da 1.3 em SQLite em memória. Na sincronização, a tabela de status preservou a versão remota e recebeu apenas o registro local. |
| filipe | Codex | Configuração da API do Android, roteiro de ensaio e simulação das chamadas HTTP com vídeo MP4 sintético em banco descartável. Sem gravação nativa. |
| filipe | Codex | Ajustes visuais do app de campo com a prévia NUPDEC Mobile. Validação em React Native Web com dados fictícios e conferência do fluxo web com Playwright e API local. |
| filipe | Codex | Diagnóstico e correção da lista offline após uma visita sem resposta. Testes com banco em memória, rede simulada e reconexão. |
| filipe | Codex | Integração da validação de avisos do INMET ao visual atualizado do painel, com testes de disponibilidade e de abertura manual de chamados. |
| filipe | Codex | Ensaio da 5.2 com a API Nest em PostgreSQL 18.4 e SeaweedFS 4.57 isolados, dados e vídeo sintéticos, sem transcrição e com sugestão por regra. Verificação da integridade do vídeo e da idempotência do relato. |
| DevTheusP | Antigravity | Implementação da tarefa 2.1 no painel (`dashboard/src/paginas/ChamadoDetalhe.tsx`, `dashboard/src/api/tipos.ts`, `dashboard/src/App.test.tsx`): bloco `sugestao_ia`, botões "Concluir" e "Manter ativo" pré-preenchidos, histórico de comentários, transcrição e resumo dos relatos. |
| Equipe web | Codex | Mapeamento das telas do protótipo para componentes React e rotas da API, com prioridades para a demo. |
| Celina | Codex | 4.1 · Leitura do arquivo Figma local, implementação do visual do painel e comparação por capturas do navegador com dados fictícios. |
| Celina | Codex | Extração de vetores e medidas do .fig entregue, revisão da página pública e painel React, testes de interface e comparação no Edge com API local. |
| Celina | Codex | Diagnóstico de processos duplicados do painel e da API e verificação das portas locais. |
| Celina | Codex | Integração das mudanças do dashboard com as da equipe, correção do lint do Markdown e verificação da entrega. |
| Celina | Codex | 4.3 · Agregação dos chamados públicos por categoria e zona, tratamento de indisponibilidade e testes com dados sintéticos no Vitest e no Edge. |
| DevTheusP | Antigravity | Atualização da tarefa 4.4 em `geral/docs/projeto.md` e `entregas/` (objetivos, 15 RFs com situação real, uso de IA com números de `avaliacao-ia.md`, software livre, fontes de wireframe/UX/SWOT/fluxograma/mockup e regeneração dos PDFs/PNGs/HTML com Chromium). |
| DevTheusP | Claude Code (Opus 5.5) | Revisão de bugs e cobertura de testes das 3 apps com subagentes de leitura; correção de 10 bugs com testes novos |
| DevTheusP | Antigravity | Auditoria visual dos PDFs de entrega e alinhamento de `entregas/fonte/` (`base.css`, `wire.css`, `doc.css`, `telas.mjs`, `gerar.mjs`) ao Figma (paleta, barra superior, página pública 4.3), telas reais (player único de vídeo, concordância da IA, pessoas/LGPD) e padrões de Engenharia de Software (fluxograma com Início/Fim e rastreabilidade RF1–RF15). |
| DevTheusP | Claude Code (Opus 5.5) | Crítica de UX do app e do painel (prints do emulador e do Playwright), primeira parte do redesenho do app, separação mecânica do detalhe do chamado e escrita das tarefas U1 a U8 |
| DevTheusP | Claude Code (Opus 5.5) | U5: bloco de decisão da IA no detalhe do chamado do painel (relato de origem, aviso de divergência, 3 botões, próximo da fila), testes e print com Playwright |
| Celina | Codex | Diagnóstico e correção do login automático no painel, testes no Edge com SQLite em memória, ajuste do prompt e das regras para falas sem informação de visita, testes com relatos sintéticos e respostas simuladas do Ollama. |

| DevTheusP | Antigravity | U4: redesenho da lista de chamados do painel (`dashboard/src/paginas/Chamados.tsx`) como fila de trabalho com abas e contagens, coluna "A IA sugere", concordância discreta, teste em `dashboard/src/App.test.tsx` e validação visual em Chromium com API local. || DevTheusP | Claude Code (Opus 5.5) | U1: novo fluxo de relato em vídeo do app (câmera direta, tela "Relato salvo"), teste do Jest e ensaio no emulador com adb |

| DevTheusP | Antigravity | U6: enriquecimento da busca ativa no chamado de origem (`dashboard/src/paginas/chamado/BuscaAtiva.tsx`) com barra de progresso em 4 estados, voluntário, relatos, selo da IA, confirmação rápida na linha e redirecionamento em divergência, mais `BuscaAtiva.test.tsx` e print do chamado 4 em Chromium. |
| DevTheusP | Claude Code (Opus 5.5) | U9: regra de prioridade da busca ativa (API, app e painel), testes e ensaio com Playwright e emulador |
| DevTheusP | Claude Code (Opus 5.5) | Pesquisa de fontes e texto da justificativa da prioridade para o pitch |
| DevTheusP | Antigravity | U7: redesenho de `dashboard/src/paginas/Voluntarios.tsx` (pendentes no topo, aprovação em 1 clique e recusa com motivo na linha, filtros por busca e selects) e menu em `dashboard/src/App.tsx` (contador visível de pendentes e links diretos para Pessoas e Mapa), mais `Voluntarios.test.tsx` e prints em Chromium com API local. |
| DevTheusP | Claude Code (Opus 5.5) | U3: máscara do telefone, erro no campo, cadastros em blocos e hierarquia da tela inicial no app, com teste da máscara e ensaio no emulador |
| DevTheusP | Claude Code (Opus 5.5) | U8: visita atual na lista de pessoas, contato com `tel:`, textos do detalhe do chamado e teste no painel, com prints via Playwright |
| filipe | OpenAI Codex (GPT-6) | Correção de envios duplicados no painel, testes de regressão no Vitest e validação no Chrome com Playwright, dados sintéticos e falha simulada. |

| DevTheusP | Antigravity | U2: redesenho de `mobile/src/telas/Fila.tsx` (selos de estado, explicação clara de erro, botões compactos lado a lado, vazio "Tudo enviado" com ícone) e `mobile/src/telas/Conta.tsx` (dados em lista, situação em selo, "Sair da plataforma" separado e correção da pilha ao sair), mais `FilaConta.test.tsx` e prints no emulador Android. |
| DevTheusP | Claude Code (Opus 5.5) | Caça a problemas (roteiro por script) e avaliação nova da IA: 1 subagente gerou 150 falas de visita sem ver o prompt, 2 subagentes rotularam às cegas; script `api/eval/visitas.ts` com Wilson, McNemar e kappa; correção do fallback e atualização dos números no pitch e nas entregas |
| filipe | OpenAI Codex (GPT-6) | Ensaio com painel no Chrome, cliente e fila do app em SQLite, voz sintética em português e Whisper local. Diagnóstico das interrupções de conexão, isolamento do Whisper e validação da busca de locais. Experimento de fala vaga com Ollama simulado separado da implementação de Celina. |
| filipe | OpenAI Codex (GPT-6) | Alternativa local da U4 validada com chamadas sintéticas e Playwright, incluindo a identificação da sugestão por regra e a exibição de IA simulada. Fora da árvore de trabalho para respeitar a reserva publicada. |
| filipe | OpenAI Codex (GPT-6) | U7 · Implementação da aprovação e recusa na lista de voluntários, dos filtros e do menu do painel. Testes com Chrome, Playwright e API local em SQLite com cadastros sintéticos. Reprodução do erro de zoom na versão anterior. |
| filipe | OpenAI Codex (GPT-6) | U8 e passo 3 · Visitas na lista de pessoas, detalhes dos chamados e correção da saída do mapa durante o zoom. Verificação no Chrome com dados sintéticos. Alternativas da U2 e U3 testadas em Jest e React Native Web e guardadas fora do repositório após as reservas da equipe. |
| filipe | OpenAI Codex (GPT-6) | Revisão das correções locais. Recuperação da fila após perda de comunicação com o Whisper, teste de transcrição com vídeo sintético e consultas simultâneas à API, testes de regressão do mapa e da busca de locais, validação no Chrome e atualização do contrato. |
| filipe | OpenAI Codex (GPT-6) | Simulação de lentidão e falha do INMET e da medição do canal, implementação e teste do cache por fonte e teste do token de integração com relógio simulado. Validação da avaliação de visitas após a atualização da equipe. |
| filipe | OpenAI Codex (GPT-6) | Reprodução e correção da perda de urgência após vídeo sem transcrição, teste da decisão humana na API e verificação da fila no Chrome com dados sintéticos. Correção de seis avisos de lint e testes dos campos públicos de pessoas e integrações. |
| filipe | OpenAI Codex (GPT-6) | Correção e testes da prioridade de visitas sem resposta com relógio adiantado e fusos diferentes. Verificação da normalização em UTC e das respostas da API para o painel e o voluntário com dados sintéticos. |
| filipe | OpenAI Codex (GPT-6) | Reprodução e correção do selo desatualizado e da substituição de sugestão por visita antiga sincronizada depois. Testes da API nas duas ordens de envio, empate e repetição, com verificação do painel no Chrome. |
| filipe | OpenAI Codex (GPT-6) | Adaptação do ensaio de vídeo para Node 24 com escolha de chamado. Correção do empacotamento dos documentos e teste do ZIP em cópia isolada com alteração local. Validação com vídeos sintéticos pela API. |
| DevTheusP | Antigravity | Atualização das entregas opcionais e fontes (`entregas/fonte/`, `entregas/opcionais/` e `entregas/obrigatorias/`) com as melhorias de U1–U9 (prioridade vida primeiro, raio por categoria, câmera direta, fila com selos, conta em lista, painel em abas, confirmação em 1 clique, alerta de divergência, travas da IA e Whisper em worker), regeneração com Chromium e inspeção visual. |
| filipe | OpenAI Codex (GPT-6) | Verificação do ZIP em pasta limpa, ensaios com dados fictícios e geração de duas tomadas locais com capturas das telas. Preparação do PowerPoint e roteiro com a avaliação de 150 relatos simulados. Revisão dos alertas do Gitleaks e das licenças declaradas. |
| DevTheusP | Claude Code (Opus 5.5) | Revisão dos estados do chamado em API e painel de teste (Playwright), correções de busca ativa e rótulos, e mapa offline do app (recorte PMTiles de Pelotas, gerador e teste no emulador sem rede) |
| godinhojoao | Claude Code (Claude Opus 5.5) | Seed com chamados em cada fase, telefone formatado no painel e no app, ficha do voluntário, alinhamento dos filtros e revisão de espaçamento do app com prints do simulador |
| godinhojoao | Claude Code (Claude Opus 5.5) | Chamado de fora só como entrada (painel, app, mapa e página pública só com chamados de pessoa), aprovação na própria busca, seed com chamados de hoje cruzando por zona e docs do novo escopo |
| godinhojoao | Claude Code (Claude Opus 5.5) | Retirada da sugestão de decisão da IA, resultado escolhido pelo voluntário, período sem nova busca e raio por categoria; painel e app feitos em paralelo por dois agentes (forks), revisados e testados; docs do novo escopo |
| godinhojoao | Claude Code (Claude Opus 5.5) | Insights públicos (estatísticas + boletim por IA local conferido), seção na página de transparência, SSR da página pública e testes de hidratação |
| godinhojoao | Claude Code (Claude Opus 5.5) | Marca e ícone FarolPel (SVG desenhado no código e PNG gerado com Chrome headless), landing animada e revisão visual por screenshots |
| godinhojoao | Claude Code (Claude Opus 5.5) | Atualização dos documentos de entrega e do pitch para a IA só no boletim público |
| edmar | Claude Code (Claude Opus 5.5) | Diagnóstico e correção do filtro inicial da tela Moradores e conferência das telas do painel com Chrome headless |
| edmar | Claude Code (Claude Opus 5.5) | Rota offline no app do voluntário (gerador da malha de ruas, cálculo do caminho, tela e testes), retirada do "Ninguém atendeu" e cor de "voluntário vai" |
| edmar | Claude Code (Claude Opus 5.5) | Revisão de bugs do app do voluntário (banco offline, navegação, relato, telefone) com testes de regressão |
| Celina | Codex (OpenAI) | Revisão do texto e diagramação da matriz SWOT do FarolPel, exportada em PNG e PDF. |
| Celina | Codex (OpenAI) | Redação da fraqueza sobre visitas duplicadas sem conexão, conferência visual do PDF e do PNG e atualização das referências da SWOT. |
| edmar | Claude Code (Claude Opus 5.5) | Tema LaTeX, slides e falas do pitch, captura das telas e conferência das notícias citadas |
| garyt | OpenAI Codex (GPT-6) | Pesquisa em fontes públicas sobre canais de atendimento e sistemas da Defesa Civil de Pelotas e do RS. |
| garyt | OpenAI Codex (GPT-6) | Pesquisa sobre pedidos de telhas por WhatsApp, vistorias e triagem em Pelotas. |
| garyt | OpenAI Codex (GPT-6) | Pesquisa sobre voluntários dos núcleos comunitários de Defesa Civil de Pelotas. |
| garyt | OpenAI Codex (GPT-6) | Análise das atribuições comunitárias e do fluxo proposto de busca ativa. |
| garyt | OpenAI Codex (GPT-6) | Comparação da mobilização territorial em Pelotas com o fluxo de interesse do aplicativo. |
| garyt | OpenAI Codex (GPT-6) | Sugestões de objetivos gerais e específicos para a entrega. |
| filipe | Codex | Pull 7754c7e e conferência das linhas locais. |
| garyt | OpenAI Codex (GPT-6) | Revisão dos objetivos após mudanças no resultado das visitas. |
| garyt | OpenAI Codex (GPT-6) | Síntese do uso de IA nos relatos de visita. |
| garyt | OpenAI Codex (GPT-6) | Conferência dos campos de entrega com os arquivos do projeto e o escopo atualizado da IA. |
| filipe | Codex | Pull 44cbc7c e conferência dos registros locais. |
| garyt | OpenAI Codex (GPT-6) | Conferência do escopo vigente da IA na documentação e no código de origin/main. |
| garyt | OpenAI Codex (GPT-6) | Redação e montagem do PDF opcional de descrição das personas do FarolPel. |
| garyt | OpenAI Codex (GPT-6) | Revisão das personas frente à versão remota do código, contrato e página pública. |
| garyt | OpenAI Codex (GPT-6) | Consulta ao repositório sobre quem atende os chamados no app. |
| filipe | Codex | Pull 67eb6ae e conferência das alterações locais. |
| garyt | OpenAI Codex (GPT-6) | Execução local e verificação HTTP da API, do painel e da landing do FarolPel. |
| garyt | OpenAI Codex (GPT-6) | Diagnóstico, recuperação e verificação dos serviços locais do FarolPel. |
| garyt | OpenAI Codex (GPT-6) | Diagramação e revisão visual do fluxograma opcional do FarolPel com caso ilustrativo de alagamento. |
| garyt | OpenAI Codex (GPT-6) | Redação do prompt para atualizar a entrega de UX/Design com base no PDF e na interface vigente. |
| garyt | OpenAI Codex (GPT-6) | Revisão de requisitos e interfaces, capturas com dados sintéticos, renderização do app em React Native Web e diagramação e conferência do PDF de UX/Design. |
| garyt | OpenAI Codex (GPT-6) | Redação do prompt para atualizar o wireframe de baixa fidelidade do FarolPel. |
| garyt | OpenAI Codex (GPT-6) | Conferência das interfaces e requisitos, desenho dos wireframes e fluxograma em escala de cinza e validação do PDF de baixa fidelidade. |
| garyt | OpenAI Codex (GPT-6) | Revisão dos cinco perfis ilustrativos, conferência do cadastro de voluntários e atualização do PDF de personas. |
| garyt | OpenAI Codex (GPT-6) | Simplificação do perfil do voluntário na descrição das personas. |
| garyt | OpenAI Codex (GPT-6) | Auditoria dos seis campos, anexos e opcionais com inspeção dos PDFs, slides, ZIP, mockup e testes locais de API, painel e app. |
| garyt | OpenAI Codex (GPT-6) | Conferência do cronograma e correção do fluxo de visitas no PDF opcional e no wireframe conforme 70e6a2a. |
| garyt | OpenAI Codex (GPT-6) | Pull de main ate 5809580 com preservacao e conferencia das alteracoes locais. |
| garyt | OpenAI Codex (GPT-6) | Atualização do mockup HTML do FarolPel com caso fictício, rota ilustrativa, fila offline, resultados de visita e boletim simulado. Verificação no Chrome sem rede. |
| garyt | OpenAI Codex (GPT-6) | Sincronizacao Git com verificacao do remoto e preservacao das alteracoes locais. |
| garyt | OpenAI Codex (GPT-6) | Sincronização de main, preservando as alterações locais e conferindo o push. |
| garyt | OpenAI Codex (GPT-6) | Revisao, commit e sincronizacao Git dos arquivos de entrega do FarolPel. |
| garyt | OpenAI Codex (GPT-6) | Atualização dos protótipos Figma do FarolPel a partir do dashboard e das telas do app com React Native Web, dados sintéticos, captura local, montagem e verificação no OpenPencil. |
| garyt | OpenAI Codex (GPT-6) | Conferencia dos arquivos de design e sincronizacao Git da entrega dos prototipos. |
| DevTheusP | Claude Code (Claude Opus 5.5) | Roteiro final do pitch, dados do IBGE (SIDRA) e slides em HTML/PDF no visual FarolPel; transcrição local do áudio da orientação do pitch com faster-whisper (MIT) (`geral/docs/pitch/roteiro-pitch.md`, `entregas/obrigatorias/2-pitch-final.pdf`). |
| DevTheusP | Claude Code (Claude Opus 5.5) | Atualização do wireframe de baixa fidelidade com as telas atuais do app, do painel e da página pública (`entregas/fonte/telas.mjs`, `gerar.mjs`, `wire.css`). |
| godinhojoao | Claude Code (Opus 5.5) | Gravação do vídeo da demo (1min18s): app no simulador iOS dirigido por XCUITest e painel por Playwright, sincronizados; boletim da página pública gerado pelo qwen3:4b local. Ferramentas de gravação fora do repo. |
| garyt | OpenAI Codex (GPT-6) | Reavaliação dos materiais de entrega e conferência do pitch e dos pacotes locais na versão 6179529. |
| garyt | OpenAI Codex (GPT-6) | Revisão editorial das cinco personas fictícias do FarolPel, criação do gerador dedicado em ReportLab e conferência do PDF com o pitch, fluxograma, mockup e implementação. |
| garyt | OpenAI Codex (GPT-6) | Revisão do wireframe com base no código do app, painel e site, testes e materiais opcionais. Ajuste do gerador, regeneração do PDF e inspeção visual das 14 páginas. |
| garyt | OpenAI Codex (GPT-6) | Conferencia dos PDFs e sincronizacao Git das entregas de wireframe e personas. |
| garyt | OpenAI Codex (GPT-6) | Identifica??o e remo??o de vers?es antigas das entregas, atualiza??o de refer?ncias e verifica??o dos arquivos atuais e do gerador. |
| garyt | OpenAI Codex (GPT-6) | Conferencia das referencias e sincronizacao Git da limpeza das entregas. |
| DevTheusP | Antigravity | Revisão de design, estrutura e auditoria de fontes/tipografia dos slides finais do pitch (`entregas/fonte/pitch-html/pitch.html`, `geral/docs/pitch/roteiro-pitch.md`), regeneração do PDF (11 slides, 100% Inter, link relativo para `farolpel-demo.mp4`) e sincronização do PPTX com notas do apresentador. |
| celin | Codex | Conversão de 2-pitch-final.pptx para 16:9 e comparação das imagens, vídeo e notas com o original. |
| celin | Codex | Extensão dos fundos laterais do PPTX e verificação da cobertura em 16:9. |
| godinhojoao | Claude Code | Novo texto do slide 6 do pitch, PDF gerado de novo (Playwright + Chrome), imagem e nota do slide 6 trocadas no PPTX e link do vídeo deixado relativo. |
| godinhojoao | Claude Code | Troca de "com os NUPDECs" por "incluindo os NUPDECs" nos slides 4 e 8 do pitch (PDF e PPTX gerados de novo). |
| godinhojoao | Claude Code | Remoção de quem hospeda nos slides 8 e 9 do pitch e notas (PDF e PPTX gerados de novo). |
| godinhojoao | Claude Code | Card de recursos necessários no slide 9 e remoção dos travessões do pitch (PDF e PPTX). |
| godinhojoao | Claude Code | Remoção de frase no slide 7 do pitch (PDF e PPTX). |
| godinhojoao | Claude Code | Slide 9 do pitch sem receita e sem número de usuários (PDF e PPTX). |
| godinhojoao | Claude Code | Troca de papéis no slide 10 do pitch (PDF e PPTX). |
