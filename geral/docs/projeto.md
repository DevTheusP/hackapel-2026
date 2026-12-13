# <Nome>: <verbo> <o quê> para <quem>   (título vale 4 pontos)

Proposta de título: **[nome]: os voluntários do NUPDEC chegam antes em quem não pode sair sozinho** [equipe decidir o nome]

Foco: fortalecer os **NUPDECs** (Núcleos Comunitários de Proteção e Defesa Civil) de Pelotas, em parceria com a Defesa Civil. Os idosos e as pessoas com deficiência que não usam celular são o caso que mostra o valor dos voluntários, não o foco do produto. Contrato técnico: `geral/docs/contract.md`.

## Problema em 1 frase (com número e fonte)
A Defesa Civil depende da comunidade para chegar em cada casa, mas não tem como chamar, organizar e acompanhar os voluntários dos NUPDECs num evento: não sabe quem está disponível, nem onde, nem quem já foi checado. Enquanto isso, quem mais precisa (idoso sozinho, acamado, sem celular) não recebe alerta digital e não pede ajuda. Os endereços do Censo "não trazem idade, renda ou mobilidade dos moradores" (slide 22 da abertura), e a busca de porta em porta do granizo de agosto/2026 levou 15 dias para ~700 casas (A Hora do Sul 30/08, Radiocom 09/09). [confirmar com a Defesa Civil quantos voluntários de NUPDEC Pelotas tem hoje]

## O que é o NUPDEC (para a página de transparência e o pitch)
Grupo de voluntários da própria comunidade, formado e capacitado pela Defesa Civil municipal, que ajuda na prevenção, na preparação e na resposta a desastres. Depois da capacitação, os membros são certificados pela Defesa Civil (fonte: boas práticas de NUPDECs do Ministério da Integração, gov.br/mdr). [confirmar com a Defesa Civil de Pelotas como funcionam os núcleos locais e quantos existem]

## Personas
- **Defesa Civil (administrador):** aprova voluntários, acompanha os alertas, abre chamados e decide o encaminhamento de cada relato.
- **Voluntário do NUPDEC:** marca interesse nas ocorrências, vai até a casa e manda foto e áudio, mesmo sem internet.
- **Família ou vizinho:** cadastra a idosa que não usa celular para ela não ser esquecida.
- **População:** vê na página pública o que o NUPDEC faz e como participar.

## Objetivo geral
Prototipar uma plataforma de software livre que ajude a Defesa Civil de Pelotas a mobilizar e coordenar os voluntários dos NUPDECs antes e depois de eventos climáticos, para que as pessoas vulneráveis que não usam celular sejam retiradas a tempo nas enchentes e checadas depois das tempestades.

## Objetivos específicos
- **Implementar** o cadastro de voluntários com aprovação pela Defesa Civil e o cadastro de pessoas vulneráveis por família, vizinhos ou voluntários, organizados por zona.
- **Integrar** os avisos públicos do INMET para Pelotas e o nível do canal da Defesa Civil RS ao painel, para a Defesa Civil abrir chamados de retirada antecipada (enchente) ou de checagem pós-evento (tempestade).
- **Prototipar** o app do voluntário que funciona offline: baixa todas as ocorrências abertas, marca interesse vendo quantos já vão a cada casa e registra foto e áudio para enviar quando voltar o sinal.
- **Implementar** a IA que transcreve o áudio do voluntário (Whisper, MIT) e organiza o relato em situação, necessidades e resumo (Qwen3, Apache-2.0), medindo a taxa de acerto em 40 relatos sintéticos contra uma regra de palavras-chave. A IA sugere; a Defesa Civil decide.
- **Prototipar** a página pública de transparência do NUPDEC, com o que é, como participar e os resultados (voluntários, pessoas cadastradas, chamados e ocorrências atendidas).

## Requisitos funcionais
| ID | Requisito | Usa IA? | Como |
|---|---|---|---|
| RF1 | Voluntário se cadastra pelo app (nome, contato, localização) | Não | PWA; zona calculada pela localização |
| RF2 | Defesa Civil aceita ou rejeita o voluntário | Não | Painel `/admin`; só aprovado recebe ocorrências |
| RF3 | Família, vizinho ou voluntário cadastra pessoa vulnerável (idade, mora sozinha, acamada, mobilidade, deficiência) | Não | Formulário no app, localização pelo GPS; gera protocolo |
| RF4 | Organizar voluntários e vulneráveis por zona | Não | Microrregiões do kit como zonas do NUPDEC |
| RF5 | Mostrar os avisos do INMET para Pelotas e o nível do canal | Não | APIs públicas (INMET `avisos/ativos`, Defesa Civil RS), com mock se caírem |
| RF6 | Defesa Civil abre chamado de retirada antecipada (enchente) ou checagem pós-evento (tempestade), escolhendo zonas e o horário de liberação | Não | Formulário pré-preenchido pelo aviso; a decisão é humana |
| RF7 | O chamado gera uma ocorrência por pessoa vulnerável das zonas | Não | Cruzamento por zona |
| RF8 | Voluntário baixa todas as ocorrências abertas para o celular | Não | IndexedDB; funciona em modo avião |
| RF9 | Voluntário marca interesse e vê quantos já marcaram em cada ocorrência | Não | Contador por ocorrência, sem atribuição automática |
| RF10 | Voluntário registra foto e áudio da ocorrência offline e envia quando voltar o sinal | Não | Fila store-and-forward |
| RF11 | Transcrever o áudio do relato | **Sim** | Whisper `small` local. Fallback: a Defesa Civil ouve o áudio |
| RF12 | Organizar o relato em situação, pessoas no local, necessidades e resumo | **Sim** | Qwen3 4B local com JSON schema. Fallback: palavras-chave. O painel mostra "a IA sugere" |
| RF13 | Defesa Civil vê foto, áudio, transcrição e resumo e conclui a ocorrência com o encaminhamento | Não | Painel |
| RF14 | Página pública de transparência: o que é o NUPDEC, como participar e os números | Não | Só agregados, sem dado pessoal |

## Métricas
| Indicador | Hoje | Com a solução | Como medimos |
|---|---|---|---|
| Acerto da IA ao organizar o relato | não existe | [a medir] | 40 relatos sintéticos, % de campos corretos, comparado com a regra de palavras-chave |
| Acerto da transcrição | não existe | [a medir] | 5 áudios gravados pela equipe com texto de referência |
| Tempo para chamar e distribuir voluntários numa zona | [confirmar com a Defesa Civil] | minutos | Demo |
| Casas checadas depois de um evento | agosto/2026: 15 dias para ~700 casas | [estimativa] | Ocorrências concluídas no painel |

## Próximos passos (fora do MVP, só no pitch)
- Recompensas para os voluntários: cartão da ação para compartilhar (estilo Strava), pontos ou benefício no Nota Fiscal Gaúcha [confirmar viabilidade].
- Login, notificação push e SMS para o voluntário.

## Wireframe de baixa fidelidade
Imagens em `geral/docs/wireframe/` (Excalidraw ou Penpot, ambos livres).

## UX/Design dos protótipos
Prints das telas em `geral/docs/wireframe/`.

## Opcionais (se houver tempo)
SWOT · Personas · Mockup · Fluxograma
