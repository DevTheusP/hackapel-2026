# <Nome>: <verbo> <o quê> para <quem>   (título vale 4 pontos)

Proposta de título: **Rede Vital: a Defesa Civil chega primeiro em quem não pede ajuda** [equipe decidir]

## Problema em 1 frase (com número e fonte)
Os endereços do Censo "não trazem idade, renda ou mobilidade dos moradores" (slide 22 da abertura), então a Defesa Civil não sabe antes quem, entre os 38.166 domicílios abaixo de 4 m (slide 15), não consegue sair sozinho. Depois do temporal, a ajuda vai para quem pede: a triagem do WhatsApp só enxerga quem mandou mensagem, e a busca de porta em porta do granizo de agosto/2026 levou 15 dias para ~700 casas (A Hora do Sul 30/08, Radiocom 09/09).

## Personas (2): servidor que opera e cidadão afetado
- **Servidor:** técnico da Defesa Civil (riscos e desastres) que monta o plano por área e a fila de recuperação.
- **Agente/NUPDEC:** visita a área atingida sem internet e registra a situação de cada família.
- **Cidadão:** vizinha que cadastra a idosa da casa ao lado e acompanha se ela foi visitada.

## Objetivo geral
Prototipar uma plataforma de software livre que permita à Defesa Civil de Pelotas encontrar e priorizar, antes e depois de eventos climáticos, as pessoas vulneráveis que não pedem ajuda (idosos, pessoas com deficiência, acamados e famílias de baixa renda), cruzando cadastros existentes com a área atingida e coletando dados em campo mesmo sem internet.

## Objetivos específicos
- **Implementar** a extração automática da ficha de vulnerabilidade e das necessidades (dano, lona, telhas, remoção) a partir de relato em texto livre, com LLM livre (Qwen3, Apache-2.0), medindo a taxa de acerto em 40 relatos sintéticos contra uma regra de palavras-chave.
- **Integrar** cadastros de vulnerabilidade (CadÚnico, agentes de saúde e autocadastro, sintéticos na demo) com as camadas de risco do kit (cotas, áreas alagadas 2024, escolas e UBS) por área de evento.
- **Prototipar** o app de campo (PWA) que funciona offline: lista de visitas da área, registro da visita e fila de sincronização.
- **Mapear**, para um cenário escolhido (nível do canal ou falha do dique), quem precisa de remoção assistida, a escola-abrigo acessível mais próxima e qual unidade segura assume cada UBS afetada.
- **Validar** a fila de recuperação ordenada por regra auditável e o total consolidado de materiais por área (telhas, lonas, cestas).

## Requisitos funcionais
| ID | Requisito | Usa IA? | Como |
|---|---|---|---|
| RF1 | Importar cadastros de vulnerabilidade (CSV do CadÚnico e dos agentes de saúde) | Não | Importação no painel; sintéticos sobre endereços do kit |
| RF2 | Cadastrar um vulnerável pelo app, por formulário | Não | PWA, funciona offline |
| RF3 | Cadastrar um vulnerável por texto livre ("minha vizinha de 80 anos mora sozinha...") | **Sim** | O LLM extrai a ficha em JSON e a pessoa confere. Fallback: RF2 |
| RF4 | Escolher um cenário ou área de evento no painel: nível do canal (lido da API hidrometeorológica da Defesa Civil RS ou digitado), falha do dique, ou polígono/bairro | Não | Leaflet + OpenStreetMap, camadas do kit (cotas dentro/fora do dique, áreas alagadas 2024) |
| RF5 | Mostrar os vulneráveis da área por tipo e quem precisa de remoção assistida | Não | Cruzamento geográfico |
| RF6 | Indicar a escola-abrigo acessível mais próxima, fora da área de risco | Não | Distância às escolas fora da cota |
| RF7 | Gerar a lista de campo da área (PWA offline e PDF), usada antes do evento para avisar de porta em porta quem não recebe alerta digital e depois para a busca ativa | Não | Ordenada pela regra do RF10 |
| RF8 | Registrar a visita em campo sem internet e sincronizar depois | Não | IndexedDB + fila store-and-forward |
| RF9 | Transformar o relato livre da visita em ficha (vulnerabilidade, dano, necessidades com quantidade) | **Sim** | O LLM extrai os campos no servidor ao sincronizar. Fallback: formulário |
| RF10 | Ordenar a fila de atendimento | Não | Regra auditável: remoção assistida > idoso sozinho > pessoa com deficiência > baixa renda com criança > demais |
| RF11 | Somar os materiais necessários por área (telhas, lonas, cestas) | Não | Soma das necessidades das fichas |
| RF12 | Registrar quem foi atendido e quando (prestação de contas) | Não | Status por ficha e histórico |
| RF13 | Cidadão acompanha se o vulnerável que cadastrou foi visitado | Não | Consulta pelo app |
| RF14 | Mostrar as UBS e escolas afetadas pelo cenário e a unidade segura mais próxima que assume o atendimento | Não | Cruzamento das 37 UBS e 37 escolas com a área do cenário |
| RF15 | Mostrar, para a área do cenário, quantos idosos e famílias de baixa renda o Censo 2022 estima contra quantos estão cadastrados | Não | Agregados por setor censitário, proporcionais aos domicílios dentro do cenário |

## Métricas
| Indicador | Hoje | Com a solução | Como medimos |
|---|---|---|---|
| Acerto da extração de ficha por texto livre | não existe | [a medir] | 40 relatos sintéticos, % de campos corretos, comparado com regra de palavras-chave |
| Tempo para montar a lista de prioridade de uma área | dias (agosto/2026: 15 dias de entregas) [confirmar quanto foi montagem da lista] | minutos | Demo |
| Vulneráveis conhecidos na área de risco | desconhecido | estimados pelo Censo × cadastrados, por cenário | Painel (RF15) |
| Compras de material por evento | 3 compras em agosto/2026 | 1 compra com total consolidado | Demo |

## Wireframe de baixa fidelidade
Imagens em `docs/wireframe/` (Excalidraw ou Penpot, ambos livres).

## UX/Design dos protótipos
Prints das telas em `docs/wireframe/`.

## Opcionais (se houver tempo)
SWOT · Personas · Mockup · Fluxograma
