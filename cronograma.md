# Cronograma: Equipe Quindim (Hackapel 2026)

Feito sáb 12/12 às 12h20, com base na área da equipe na plataforma, no `hackapel-resumo/entregas.md` e no `docs/BRIEFING.md`.
Tema: **Pelotas Resiliente: tecnologia para prevenir ou mitigar os efeitos dos eventos climáticos.**
Desafio do telão: a Defesa Civil saber antes quem será atingido, avisar a tempo e manter os serviços essenciais funcionando (prevenir, alertar, responder, recuperar).

## Prazo que manda em tudo
**Dom 13/12 às 15h30: as 6 entregas na plataforma** (envio aberto desde sáb 10h).
Nossa meta interna é **tudo enviado até dom 14h**, com 1h30 de folga. Pitch na tarde de domingo (horário a confirmar); premiação até 20h.

## As 6 entregas da plataforma
| # | Entrega | Formato | De onde sai | Pronta até |
|---|---|---|---|---|
| 1 | Objetivo geral e específicos | Texto | `docs/projeto.md` | v1 sáb 19h · final dom 11h |
| 2 | Apresentação de apoio ao pitch | Arquivo (PowerPoint ou Canva) | `docs/pitch/` | v1 dom 7h · final dom 12h |
| 3 | Links dos repositórios Git | Texto | GitHub | dom 12h |
| 4 | Código-fonte | **.zip único**, uma pasta por app (web, api...) | `git archive` | dom 13h |
| 5 | Wireframe de baixa fidelidade | Arquivo | `docs/wireframe/` | sáb 19h |
| 6 | UX/Design dos protótipos | Arquivo (prints das telas) | `docs/wireframe/` | dom 10h |

Também na plataforma: o campo **Nome da solução**, que a banca vê junto com o nome da equipe (o título vale 4 pontos). Preencher assim que o nome fechar.

Regras de cada entrega:
- **Objetivos:** 3 a 5, cada um começando com verbo de ação (mapear, implementar, prototipar, validar, integrar). Nada de "melhorar" ou "promover". Cada objetivo precisa de um resultado que dê para mostrar no protótipo ou no pitch, e pelo menos um tem que ser sobre a IA.
- **Links:** o repo hoje é privado. Decidir até sáb 00h se abre o repo ou se dá acesso à banca. Antes de abrir, rodar `gitleaks git .`.
- **Zip:** gerar com `git archive` para não levar `historic-data/`, `.env` nem `models/`. Os dados da organização nunca vão no zip.
- **Requisitos funcionais e uso de IA no desenvolvimento:** o edital pede, mas a plataforma não tem campo. O requisito obrigatório de IA diz para indicar nos requisitos funcionais onde a IA entra. Colocar a tabela de RFs no `README.md`, em `docs/projeto.md` e num slide; o uso de IA no desenvolvimento vai do `docs/ia-utilizada.md` para o README.

## Perguntar à organização (hoje à tarde)
- [ ] Dá para reenviar uma entrega depois de enviada? Se der, mandamos versões parciais cedo, porque o edital diz que as entregas parciais também contam.
- [ ] Onde entram os requisitos funcionais e o uso de IA no desenvolvimento?
- [ ] O link do Git precisa ser público ou basta dar acesso?
- [ ] Qual é o horário do nosso pitch?
- [ ] À Defesa Civil (do `docs/historico/ideias-dados-tempo-real.md`): existe histórico de ocorrências com data e bairro? A régua do canal em tempo real tem API?

## Sábado 12/12
| Hora | O quê | Sai daqui |
|---|---|---|
| 8h–11h | ✅ Abertura, desafio, Termo de Cessão, comunicados | |
| 12h30–13h30 | **Fechar a ideia.** Votar o eixo (`docs/challenge.md`), rodar `/grill-me` e validar com um mentor | Eixo e ideia em `docs/decisions.md` |
| 13h30–14h30 | **Fechar o escopo.** Fluxo da demo em 3 a 5 passos, recurso de IA (entrada, saída, modelo, fallback), API e portas. Dividir o trabalho em `docs/status.md` | `docs/contract.md` preenchido |
| 14h30–19h | **Bloco 1.** Esqueleto rodando de ponta a ponta com dado mock · wireframe no papel ou no Excalidraw · objetivos v1 · título provisório | |
| **19h** | **Checkpoint 1:** fluxo mock de ponta a ponta, wireframe (entrega 5) e objetivos v1 prontos | |
| 19h–20h | Jantar em revezamento | |
| 20h–0h | **Bloco 2.** IA real com fallback · dados reais do kit no lugar do mock · UI das telas principais · números de escala e de modelo de negócio | |
| **0h** | **Checkpoint 2: escopo congelado.** Daqui em diante não entra feature nova. Decidir como fica o acesso ao repo | |
| 0h–7h | **Madrugada em revezamento de sono** (dormir no local; se alguém sair do evento, só 1 por vez). Quem fica acordado faz bugs, mini-avaliação da IA (30 a 50 casos → um número para o pitch), deck v1, SWOT, personas e fluxograma (opcionais) | |

## Domingo 13/12
| Hora | O quê | Sai daqui |
|---|---|---|
| **7h** | **Checkpoint 3:** demo estável, deck v1 e número da IA | |
| 7h–9h | Polir a UI · prints das telas (entrega 6) · README com RFs, IA e "como rodar com um comando" | |
| 9h–10h | **Gravar o vídeo de reserva da demo** (60 a 90 s) · ensaio 1 cronometrado | Vídeo fora do git |
| 10h–11h | Ensaio 2 com um mentor · ajustar o deck | |
| **11h** | **Code freeze:** só correção de bug. Objetivos finais | |
| 11h–13h | Montar as entregas: texto dos objetivos, links, zip, wireframe, UX e deck · gitleaks · conferir licenças · ensaio 3 | Pasta com os 6 itens |
| 13h–14h | Almoço · **enviar as 6 entregas até 14h** · conferir na plataforma que aparece 6/6 | |
| 14h–15h30 | Folga para reenvio · ensaios 4 e 5 | |
| **15h30** | **Prazo final das entregas** | |
| Tarde | Pitch: chegar **20 min antes** do horário. Hotspot próprio, vídeo aberto em outra aba, zoom do navegador em 125% | |
| Até 20h | Premiação | |

## Trilhas em paralelo (sem papéis fixos, cada um pega uma)
| Trilha | Faz | Entrega |
|---|---|---|
| App (1 ou 2 pessoas) | Web + API, fluxo da demo, um comando para rodar | 3, 4 |
| IA | Modelo Apache/MIT com fallback, mini-avaliação | RFs, número do pitch |
| UX | Wireframe, telas, prints, visual do deck | 5, 6 |
| Pitch e negócio | Problema com número, inovação, escala, modelo de negócio, roteiro de 5 min | 1, 2 |
| Representante (João) | Prazos, perguntas à organização, envio na plataforma, presença | todas |

## Checklist final (dom 14h)
- [ ] 6/6 entregas enviadas na plataforma e nome da solução salvo
- [ ] Demo roda do início ao fim no notebook do pitch
- [ ] Vídeo de reserva gravado
- [ ] Pitch ensaiado no mínimo 3 vezes, fechando em até 4min35s
- [ ] `docs/ia-utilizada.md` com uma linha de cada pessoa
- [ ] `gitleaks git .` sem achados e licenças conferidas
- [ ] Celina presente no evento (+1 ponto)
