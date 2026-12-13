# <Nome>: <verbo> <o quê> para <quem>   (título vale 4 pontos)

Proposta de título: **[nome]: os voluntários do NUPDEC chegam antes em quem não pode sair sozinho** [equipe decidir o nome]

Foco: **automatizar o chamado de quem não faz chamado**, fortalecendo os **NUPDECs** (Núcleos Comunitários de Proteção e Defesa Civil) de Pelotas em parceria com a Defesa Civil. Quando um chamado chega por integração (webhook de centrais como o 199) ou é aberto pela Defesa Civil, o sistema encontra automaticamente as pessoas vulneráveis cadastradas no raio ou na região atingida e dispara chamados individuais de **busca ativa** para os voluntários irem até cada casa. Contrato técnico: `geral/docs/contract.md` (v3) e funcionalidades detalhadas: `geral/docs/features.md`.

## Problema em 1 frase (com número e fonte)
A Defesa Civil depende da comunidade para chegar em cada casa, mas não tem como chamar, organizar e acompanhar os voluntários dos NUPDECs num evento: não sabe quem está disponível, nem onde, nem quem já foi checado. Enquanto isso, quem mais precisa (idoso sozinho, acamado, sem celular) não recebe alerta digital e não liga para pedir ajuda. Os endereços do Censo "não trazem idade, renda ou mobilidade dos moradores" (slide 22 da abertura), e a busca de porta em porta do granizo de agosto/2026 levou 15 dias para ~700 casas (A Hora do Sul 30/08, Radiocom 09/09). [confirmar com a Defesa Civil quantos voluntários de NUPDEC Pelotas tem hoje]

## O que é o NUPDEC (para a página de transparência e o pitch)
Grupo de voluntários da própria comunidade, formado e capacitado pela Defesa Civil municipal, que ajuda na prevenção, na preparação e na resposta a desastres. Depois da capacitação, os membros são certificados pela Defesa Civil (fonte: boas práticas de NUPDECs do Ministério da Integração, gov.br/mdr). [confirmar com a Defesa Civil de Pelotas como funcionam os núcleos locais e quantos existem]

## Personas
- **Defesa Civil (administrador):** aprova voluntários e cadastros, acompanha integrações, alertas e busca ativa no mapa, liga para o apoio da pessoa quando quiser confirmar antes de mobilizar voluntários, recebe os chamados que o voluntário marcou como **não resolvido** (encaminhados), lê o resumo da IA e o vídeo e conclui ou devolve aos voluntários; configura o raio e o período sem nova busca.
- **Voluntário do NUPDEC:** recebe as buscas ativas, marca interesse ("Eu vou"), liga antes para o apoio da pessoa (se houver; se ninguém atender, vai assim mesmo), vai até a casa, grava um **vídeo de até 1 minuto** e escolhe o resultado: **resolvido**, **não resolvido** (encaminha à Defesa Civil) ou **inconclusivo** ("Ninguém atendeu"), mesmo sem internet.
- **Família ou vizinho:** cadastra a pessoa vulnerável que não usa celular (sem precisar criar conta) para que ela entre automaticamente na busca ativa.
- **População:** vê na página pública o que é o NUPDEC, como participar e os resultados agregados por zona, sem dado pessoal.

## Objetivo geral
Prototipar uma plataforma de software livre que estende os NUPDECs (Núcleos Comunitários de Proteção e Defesa Civil) de Pelotas para fazer o chamado de quem está fora do digital: ao receber um chamado de evento climático, ela cruza o local com o endereço das pessoas que não usam celular e envia um chamado de busca ativa para cada uma, direto ao app dos voluntários e ao painel da Defesa Civil, para que essas pessoas sejam retiradas a tempo nas enchentes e checadas depois das tempestades.

## Objetivos específicos
- **Implementar** o cadastro de voluntários, com aprovação e gestão pela Defesa Civil, e o cadastro de pessoas vulneráveis por familiares, vizinhos ou voluntários (sem login), organizados por zona e coordenadas geográficas, com aceite de termos e exclusão conforme a LGPD.
- **Integrar** o recebimento de chamados externos via webhook (com token por fonte) e a consulta aos avisos públicos do INMET para Pelotas e ao nível do canal, disparando automaticamente chamados individuais de busca ativa para cada pessoa vulnerável cadastrada no raio ou polígono atingido, sem repetir quem foi visto há menos de X dias; raio por categoria e X configuráveis no painel. O chamado de fora é só entrada: o painel e o app mostram só os chamados das pessoas.
- **Prototipar** o aplicativo do voluntário com funcionamento sem internet (SQLite local): ele baixa os chamados abertos, destaca as buscas ativas, mostra quantas pessoas já vão a cada casa, orienta a ligar antes para o apoio (familiar ou vizinho) quando houver e registra o relato em vídeo de até 1 minuto com o resultado escolhido pelo voluntário (resolvido; não resolvido, encaminhado à Defesa Civil; ou inconclusivo) em fila local para envio automático quando o sinal voltar.
- **Implementar e validar** a inteligência artificial que extrai a fala do vídeo e transcreve localmente (Whisper), organiza o relato em situação, pessoas no local, necessidades, urgência e resumo (Qwen3 com fallback por regras) para a Defesa Civil ler sem assistir a cada vídeo, comparando o acerto com a regra de palavras-chave em 150 falas de visita simuladas. A IA não decide o chamado: quem decide é o voluntário.
- **Prototipar** a página pública de transparência do NUPDEC, renderizada no servidor, com os resultados das visitas por zona, o que mais faltou nas casas e um boletim escrito por IA local a partir dessas estatísticas (cada número conferido pelo sistema), sem expor dados pessoais.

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
| RF7 | Cada chamado com local gera automaticamente busca ativa para pessoas vulneráveis ativas na área, priorizada por risco à vida, sem duplicar chamados abertos nem repetir quem foi visto há menos de X dias | Não | Raio por categoria (árvore 100 m, alagamento 300 m, vendaval 500 m, falta de luz 1.000 m, configurável) ou polígono para bairro/zona; pontuação auditável (“vida primeiro”) igual no app e no painel, com envio automático ou mediante aprovação | **Implementado e testado** (API + painel + app) |
| RF8 | Voluntário baixa todos os chamados abertos para consulta offline no celular | Não | SQLite local (`expo-sqlite`), ordenado por zona, busca ativa e menos interessados | **Implementado** (API + app; ensaio em emulador em andamento) |
| RF9 | Voluntário marca interesse ("Eu vou") e vê quantos já vão em cada chamado | Não | Contador por chamado, sem atribuição rígida; fila offline quando sem sinal | **Implementado** (API + app) |
| RF10 | O voluntário registra a visita em **vídeo de até 1 minuto** (máx. 10 MB) ou marca "Ninguém atendeu" sem internet, enviando quando o sinal voltar. Antes de ir, liga para o apoio da pessoa, se houver (o app não liga nem avisa ninguém sozinho) | Não | Câmera direta em 1 toque (ou texto opcional), GPS em segundo plano, compressão em 480p, tela “Relato salvo” ao vivo, fila SQLite com selos de estado e upload em 3 passos por URL assinada (disco local ou SeaweedFS S3). "Ninguém atendeu" encerra como inconclusivo | **Implementado e validado** no emulador Android (API + app) |
| RF11 | Transcrever localmente a fala do vídeo do relato | **Sim** | `ffmpeg` extrai a faixa de áudio do vídeo e Whisper `small` (`@huggingface/transformers`, MIT) transcreve localmente na API. Fallback: a Defesa Civil assiste ao vídeo | **Implementado e testado** na API (~8 s em CPU para vídeo de 21 s) |
| RF12 | **O sistema organiza o relato em situação, pessoas no local, necessidades, urgência e resumo** | **Sim** | Qwen3 (Apache-2.0) via Ollama com saída validada por Zod + trava de urgência (IA ou palavra-chave de risco). Se falhar, assume o fallback por palavras-chave | **Implementado e medido** na API (150 falas de visita cegas: situação 79,2% × 46,3%; necessidades 85,1% × 60,1%; 19/19 urgências marcadas) |
| RF13 | O voluntário decide o resultado da visita: **resolvido** (encerra), **não resolvido** (encaminha à Defesa Civil e sai do app) ou **inconclusivo** (não viu a pessoa; encerra sem encaminhar) | Não | Campo `resultado` no relato (`POST /api/relatos`), também pela fila offline; status `encaminhado` para o não resolvido. A IA não decide o chamado | **Implementado e testado** (API + app) |
| RF14 | A Defesa Civil vê os encaminhados, assiste ao vídeo, lê transcrição e resumo da IA e conclui ou devolve aos voluntários | Não | Painel `/admin/chamados` com a aba "Encaminhados à Defesa Civil", detalhe com player, resumo da IA, resultado do voluntário, apoio da pessoa e botões "Concluir" e "Devolver aos voluntários" (com comentário) | **Implementado e testado** (API + painel) |
| RF15 | Página pública de transparência do NUPDEC | Não | Rota `/` sem login: o que é, como participar, totais gerais, por zona e últimos chamados (apenas categoria e zona), sem dado pessoal | **Implementado** (API + painel) |
| RF16 | A Defesa Civil configura o raio da busca ativa (geral e por categoria) e o período em dias em que quem já foi visto (resolvido ou não resolvido) não recebe nova busca | Não | Tela Configurações (`PUT /api/configuracoes`: `busca_ativa_raio_m`, `categorias[].raio_m`, `reatendimento_dias`, padrão 7 [estimativa]); inconclusivo não conta | **Implementado e testado** (API + painel) |
| RF17 | **O sistema publica o resultado das visitas para a população, com um boletim escrito por IA local a partir das estatísticas** | **Sim** | O código calcula resultados, zonas, necessidades e tempo até a visita (`GET /api/transparencia/insights`); um Qwen3 pequeno (Apache-2.0) via Ollama escreve o boletim e o sistema confere cada número antes de publicar (se não bater, usa texto automático). Página pública renderizada no servidor (SSR) | **Implementado e testado** (API + painel) |

## Métricas
| Indicador | Hoje | Com a solução | Como medimos |
|---|---|---|---|
| Acerto da IA no relato da visita | não existe | **79,2%** situação; **85,1%** necessidades; **60,3%** relato inteiro; **19/19** urgências marcadas (15 falsos alarmes) | 150 falas de visita sintéticas cegas (`geral/docs/avaliacao-ia.md`), `qwen3:8b` (mediana 2,8 s) × fallback por regras (57,3% decisão; 19,2% inteiro; McNemar p < 0,001) |
| Transcrição local do vídeo (Whisper `small`) | não existe | ~8 s em CPU para vídeo de 21 s (`origem_transcricao: whisper`) | Teste ponta a ponta na API; acurácia formal em amostra rotulada a medir após o evento |
| Tempo para disparar a busca ativa e mobilizar voluntários | [confirmar com a Defesa Civil] | segundos (webhook → busca ativa automática) / minutos até o voluntário | Demo |
| Casas checadas depois de um evento | agosto/2026: 15 dias para ~700 casas | [estimativa] | Buscas ativas concluídas no painel |

## Próximos passos (fora do MVP, só no pitch)
- Recompensas para os voluntários: cartão da ação para compartilhar (estilo Strava), pontos ou benefício no Nota Fiscal Gaúcha [confirmar viabilidade].
- Notificação push e SMS para voluntários.
- Ajuste fino (fine-tuning) do resumo com relatos reais anonimizados e modelo preditivo de prioridade de busca ativa.
- Validação dos modelos com relatos reais anonimizados dos NUPDECs e medição do `qwen3:4b` sem GPU.

## Wireframe de baixa fidelidade
Arquivo em `entregas/obrigatorias/5-wireframe.pdf` e protótipo editável no Figma em `entregas/wireframe/NUPDEC-Pelotas.fig`.

## UX/Design dos protótipos
Arquivo em `entregas/obrigatorias/6-ux-design.pdf` (com personas e guia visual).

## Opcionais
SWOT (`entregas/opcionais/matriz-swot.pdf` e `.png`) · Personas (`entregas/opcionais/personas.pdf`) · Mockup navegável (`entregas/opcionais/mockup.html`) · Fluxograma (`entregas/opcionais/fluxograma.pdf` e `.png`).
