# <Nome>: <verbo> <o quê> para <quem>   (título vale 4 pontos)

Proposta de título: **[nome]: os voluntários do NUPDEC chegam antes em quem não pode sair sozinho** [equipe decidir o nome]

Foco: **automatizar o chamado de quem não faz chamado**, fortalecendo os **NUPDECs** (Núcleos Comunitários de Proteção e Defesa Civil) de Pelotas em parceria com a Defesa Civil. Quando um chamado chega por integração (webhook de centrais como o 199) ou é aberto pela Defesa Civil, o sistema encontra automaticamente as pessoas vulneráveis cadastradas no raio ou na região atingida e dispara chamados individuais de **busca ativa** para os voluntários irem até cada casa. Contrato técnico: `geral/docs/contract.md` (v3) e funcionalidades detalhadas: `geral/docs/features.md`.

## Problema em 1 frase (com número e fonte)
A Defesa Civil depende da comunidade para chegar em cada casa, mas não tem como chamar, organizar e acompanhar os voluntários dos NUPDECs num evento: não sabe quem está disponível, nem onde, nem quem já foi checado. Enquanto isso, quem mais precisa (idoso sozinho, acamado, sem celular) não recebe alerta digital e não liga para pedir ajuda. Os endereços do Censo "não trazem idade, renda ou mobilidade dos moradores" (slide 22 da abertura), e a busca de porta em porta do granizo de agosto/2026 levou 15 dias para ~700 casas (A Hora do Sul 30/08, Radiocom 09/09). [confirmar com a Defesa Civil quantos voluntários de NUPDEC Pelotas tem hoje]

## O que é o NUPDEC (para a página de transparência e o pitch)
Grupo de voluntários da própria comunidade, formado e capacitado pela Defesa Civil municipal, que ajuda na prevenção, na preparação e na resposta a desastres. Depois da capacitação, os membros são certificados pela Defesa Civil (fonte: boas práticas de NUPDECs do Ministério da Integração, gov.br/mdr). [confirmar com a Defesa Civil de Pelotas como funcionam os núcleos locais e quantos existem]

## Personas
- **Defesa Civil (administrador):** aprova voluntários, acompanha integrações, alertas e busca ativa no mapa, revisa o vídeo, a transcrição, o resumo e a sugestão da IA e decide concluir ou manter o chamado ativo.
- **Voluntário do NUPDEC:** recebe os chamados (com destaque para a busca ativa), marca interesse ("Eu vou"), vai até a casa e grava um **vídeo de até 1 minuto** (ou registra "Ninguém atendeu"), mesmo sem internet.
- **Família ou vizinho:** cadastra a pessoa vulnerável que não usa celular (sem precisar criar conta) para que ela entre automaticamente na busca ativa.
- **População:** vê na página pública o que é o NUPDEC, como participar e os resultados agregados por zona, sem dado pessoal.

## Objetivo geral
Prototipar uma plataforma de software livre que ajude a Defesa Civil de Pelotas a automatizar a busca ativa de pessoas vulneráveis e coordenar os voluntários dos NUPDECs antes e depois de eventos climáticos, para que quem não usa celular ou não consegue pedir ajuda seja retirado a tempo nas enchentes e checado depois das tempestades.

## Objetivos específicos
- **Implementar** o cadastro de voluntários com aprovação e gestão pela Defesa Civil e o cadastro de pessoas vulneráveis por familiares, vizinhos ou voluntários, organizados por zona e coordenadas geográficas, com aceite de termos e exclusão conforme a LGPD.
- **Integrar** o recebimento de chamados externos via webhook (com token por fonte) e a consulta aos avisos públicos do INMET para Pelotas e ao nível do canal, disparando automaticamente chamados individuais de **busca ativa** para cada pessoa vulnerável no raio ou polígono atingido (com opção de aprovação prévia e abertura manual).
- **Prototipar** o aplicativo do voluntário (React Native + Expo + SQLite) com funcionamento offline: baixa os chamados abertos, marca interesse vendo quantos já vão a cada casa e registra **relato em vídeo de até 1 minuto** (ou "Ninguém atendeu") em fila local para envio automático quando voltar o sinal.
- **Implementar e validar** a IA agregada na API que extrai a fala do vídeo e transcreve localmente (Whisper `small`, MIT), organiza o relato em situação, pessoas no local, necessidades, urgência e resumo (Qwen3, Apache-2.0, com fallback por palavras-chave) e **sugere a decisão do chamado** (concluir com sucesso, inconclusivo ou manter em andamento) com base na memória do chamado e nas últimas correções da Defesa Civil — medindo o acerto em 150 falas de visita sintéticas contra a regra de palavras-chave. A IA sugere; a Defesa Civil decide.
- **Prototipar** a página pública de transparência do NUPDEC, com o que é, como participar e os totais agregados (voluntários aprovados, pessoas cadastradas, chamados, buscas ativas e atendimentos por zona), sem expor dados pessoais.

## Requisitos funcionais
Tabela sincronizada com `entregas/obrigatorias/requisitos-funcionais.md` e com o código atual (`api/`, `dashboard/`, `mobile/`).

| ID | Requisito | Usa IA? | Como | Situação |
|---|---|---|---|---|
| RF1 | Voluntário se cadastra pelo app (nome, telefone, senha, localização e aceite dos termos) | Não | App React Native/Expo (`POST /api/voluntarios`); zona calculada pela localização | **Implementado** (API + app) |
| RF2 | Defesa Civil aprova, recusa com motivo ou desativa o voluntário (LGPD) | Não | Painel `/admin/voluntarios` com login; só aprovado recebe chamados; desativação apaga dados pessoais e preserva relatos como "Voluntário inativo" | **Implementado** (API + painel + app) |
| RF3 | Família, vizinho ou voluntário cadastra pessoa vulnerável (sem login), com protocolo, inativação pela Defesa Civil e exclusão definitiva (LGPD) | Não | Formulário no app (`POST /api/vulneraveis`) com GPS/mapa e aceite dos termos; painel `/admin/pessoas` (reativar, inativar e hard delete em cascata) | **Implementado** (API + app + painel) |
| RF4 | Organizar voluntários e vulneráveis por zona e localizar ruas/bairros sem geocodificador externo | Não | Microrregiões, logradouros e bairros do GeoPelotas em `DADOS_DIR` (com seed sintético sem `DADOS_DIR`) e mapa Leaflet + OpenStreetMap | **Implementado** (API + painel + app) |
| RF5 | Mostrar avisos públicos do INMET para Pelotas e nível do canal | Não | APIs públicas (INMET `avisos/ativos` geocode `4314407` e nível do canal); exibe "indisponível" se fora do ar, sem inventar aviso | **Implementado** (API + painel `/admin/alertas`) |
| RF6 | Receber chamados por integração (webhook idempotente com token por fonte) e permitir abertura manual ou a partir de aviso; o chamado de fora é só entrada e não aparece no painel, no app nem na página pública | Não | `POST /api/integracoes/chamados` com token em hash e log de recebimentos; abertura manual e a partir de alerta pela Defesa Civil; listas mostram só chamados de pessoas (busca ativa ou chamado ligado a uma pessoa) | **Implementado** (API + painel) |
| RF7 | Gerar automaticamente busca ativa por proximidade (raio configurável, padrão 300 m) ou polígono (bairro/zona) | Não | Um chamado `busca_ativa` por pessoa vulnerável ativa na área, sem duplicar quem já tem busca aberta; envio automático ou com aprovação | **Implementado** (API + painel) |
| RF8 | Voluntário baixa todos os chamados abertos para consulta offline no celular | Não | SQLite local (`expo-sqlite`), ordenado por zona, busca ativa e menos interessados | **Implementado** (API + app; ensaio em emulador em andamento) |
| RF9 | Voluntário marca interesse ("Eu vou") e vê quantos já vão em cada chamado | Não | Contador por chamado, sem atribuição rígida; fila offline quando sem sinal | **Implementado** (API + app) |
| RF10 | Voluntário registra visita em **vídeo de até 1 min** (máx. 10 MB) ou "Ninguém atendeu" offline e envia quando volta o sinal | Não | Compressão em 480p no app, fila SQLite e upload em 3 passos por URL assinada (disco local ou SeaweedFS S3). "Ninguém atendeu" mantém a pessoa ativa e registra sugestão de nova visita | **Implementado** (API + app; ensaio em emulador em andamento) |
| RF11 | Transcrever localmente a fala do vídeo do relato | **Sim** | `ffmpeg` extrai a faixa de áudio do vídeo e Whisper `small` (`@huggingface/transformers`, MIT) transcreve localmente na API. Fallback: a Defesa Civil assiste ao vídeo | **Implementado e testado** na API (~8 s em CPU para vídeo de 21 s) |
| RF12 | Organizar o relato em situação, pessoas no local, necessidades, urgência e resumo | **Sim** | Qwen3 (Apache-2.0) via Ollama com saída validada por Zod + trava de urgência (IA ou palavra-chave de risco) + fallback por palavras-chave | **Implementado e medido** na API (150 falas de visita cegas) |
| RF13 | Sugerir a decisão do chamado após cada vídeo, com memória do chamado, retroalimentação das correções e taxa de concordância | **Sim** | Segunda chamada ao Qwen3 (fallback por regra) com histórico do chamado e últimas 5 correções da Defesa Civil sugere `concluido_sucesso`, `concluido_inconclusivo` ou `manter_em_andamento` com motivo; concordância em `GET /api/ia/concordancia` e cartão no painel | **Implementado e testado** (API + painel) |
| RF14 | Defesa Civil revisa vídeo, transcrição, resumo e sugestão da IA e decide concluir ou manter o chamado ativo | Não | Painel `/admin/chamados/:id` com player de vídeo, bloco "A IA sugere", botões "Concluir" e "Manter ativo" com motivo pré-preenchido editável e histórico de comentários; relato urgente tardio reabre o chamado | **Implementado** (API + painel) |
| RF15 | Página pública de transparência do NUPDEC | Não | Rota `/` sem login: o que é, como participar, totais gerais, por zona e últimos chamados (apenas categoria e zona), sem dado pessoal | **Implementado** (API + painel) |

## Métricas
| Indicador | Hoje | Com a solução | Como medimos |
|---|---|---|---|
| Acerto da IA no relato da visita | não existe | **88,0%** na decisão sugerida [81,8–92,3]; **79,2%** situação; **85,1%** necessidades; **60,3%** relato inteiro; **19/19** urgências mantidas abertas (15 falsos alarmes) | 150 falas de visita sintéticas cegas (`geral/docs/avaliacao-ia.md`), `qwen3:8b` (mediana 2,8 s) × fallback por regras (57,3% decisão; 19,2% inteiro; McNemar p < 0,001) |
| Transcrição local do vídeo (Whisper `small`) | não existe | ~8 s em CPU para vídeo de 21 s (`origem_transcricao: whisper`) | Teste ponta a ponta na API; acurácia formal em amostra rotulada a medir após o evento |
| Sugestão de decisão da IA | não existe | ~4 s por relato (`qwen3:8b`, `origem: ia`); concordância medida em `GET /api/ia/concordancia` | Cenários da demo (urgência → manter, remoção/hospital → sucesso, melhora após histórico → sucesso) + registro contínuo sugestão × decisão humana |
| Tempo para disparar a busca ativa e mobilizar voluntários | [confirmar com a Defesa Civil] | segundos (webhook → busca ativa automática) / minutos até o voluntário | Demo |
| Casas checadas depois de um evento | agosto/2026: 15 dias para ~700 casas | [estimativa] | Buscas ativas concluídas no painel |

## Próximos passos (fora do MVP, só no pitch)
- Recompensas para os voluntários: cartão da ação para compartilhar (estilo Strava), pontos ou benefício no Nota Fiscal Gaúcha [confirmar viabilidade].
- Notificação push e SMS para voluntários.
- Ajuste fino (fine-tuning) do modelo com os pares sugestão × decisão corrigidos pela Defesa Civil e modelo preditivo de prioridade de busca ativa.
- Validação dos modelos com relatos reais anonimizados dos NUPDECs e medição do `qwen3:4b` sem GPU.

## Wireframe de baixa fidelidade
Arquivo em `entregas/obrigatorias/5-wireframe.pdf` e protótipo editável no Figma em `entregas/wireframe/NUPDEC-Pelotas.fig`.

## UX/Design dos protótipos
Arquivo em `entregas/obrigatorias/6-ux-design.pdf` (com personas e guia visual).

## Opcionais
SWOT (`entregas/opcionais/matriz-swot.pdf` e `.png`) · Personas (`entregas/opcionais/personas.pdf`) · Mockup navegável (`entregas/opcionais/mockup.html`) · Fluxograma (`entregas/opcionais/fluxograma.pdf` e `.png`).
