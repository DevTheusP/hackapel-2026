# Ideias: dados históricos + tempo real + retroalimentação

Quem usa: **P** = população. **DC-M** = Defesa Civil, monitoramento e capacitação. **DC-R** = riscos e desastres. **DC-G** = administrativo e gabinete.
Base: `audiotexto.md`, `geral/docs/analise-dados.md`, `problemas-a-resolver.txt` e `mapa-dos-dados.md`.

## A virada: prever o impacto, não o tempo
A previsão do tempo já existe (INMET, Open-Meteo, gêmeo digital da lagoa da FURG/UFPel). Em 36h a gente não valida um modelo de previsão novo.
O que falta é dizer **o que o tempo vai fazer em cada bairro**: "80 mm em 24h → a Vila Peres alaga; a última vez foi com 60 mm".
A OMM chama isso de *previsão baseada em impacto*. É a parte nova, e cabe em 36h.

## Ideias
| # | Ideia | Quem usa | Dados | Como funciona |
|---|---|---|---|---|
| 1 | **Semáforo de impacto por bairro (72h)** | DC-M | Previsão de chuva, vento e rajada + limiar de cada bairro | Cruza a previsão com o limiar e pinta o bairro de verde, amarelo ou vermelho, com o motivo escrito |
| 2 | **Simulador da lagoa com a régua real** | DC-R | Nível do Canal São Gonçalo (tempo real) + MDT + endereços | Nível → casas, ruas, UBS que fecham e escola-abrigo. Tem o cenário "falha do dique". Já validado com 2024 (`geral/docs/analise-dados.md`) |
| 3 | **Alerta por rua** | P (gerado pela DC-R) | Saída do 1 ou do 2 + cadastro de vulneráveis | A IA escreve o aviso da rua para WhatsApp, SMS 40199/Defesa Civil Alerta (canal oficial, confirmar), roteiro de rádio e lista impressa para os agentes |
| 4 | **Morador como sensor** | P → DC-M | Foto, local e "até onde a água chegou" | A IA classifica a causa (lagoa, chuva, esgoto, arroio) e a gravidade, e o relato vira ponto no mapa na hora. Cobre os ~40% que alagaram fora da cota |
| 5 | **Aviso de temporal e granizo** | P (produtor rural) + DC-M | Previsão de rajada, CAPE e granizo (Open-Meteo) | Não acerta a rua, mas avisa a cidade e a zona rural com um checklist (prender telha, recolher animais, proteger a lavoura) e dá acesso ao canal com especialista |
| 6 | **Dano registrado → fila justa** | P + DC-G | Foto do telhado + CadÚnico + local | O relato do dano entra direto na fila das telhas, que é a ideia principal da equipe. A família vê a posição e o motivo |
| 7 | **Relatório pós-evento automático** | DC-G + DC-M | Tudo o que foi previsto, avisado, relatado e entregue | A IA monta a linha do tempo, o previsto × ocorrido e a prestação de contas. Serve para aprender e para mostrar transparência (objetivo 1) |

## Retroalimentação: cada evento deixa o sistema mais esperto
```
prever (1, 2) → avisar (3) → registrar (4, 6) → comparar previsto × ocorrido (7) → ajustar o limiar do bairro → próximo evento
```
- **Lagoa:** depois da cheia, compara as casas que o simulador disse com as que alagaram de fato e corrige o desvio entre a régua do canal e o MDT.
- **Chuva e vento:** cada ocorrência registrada (data + bairro) com a chuva daquele dia ensina o limiar do bairro. Exemplo: "Vila Peres alagou 3 vezes com mais de 60 mm".
- **Na demo:** o morador registra um alagamento na Vila Peres, o mapa atualiza e o limiar do bairro muda na tela. A banca vê o ciclo em 10 segundos.

## Fontes de dados (confirmar cada uma antes de usar)
| Fonte | O que tem | Acesso |
|---|---|---|
| Kit da organização | MDT, endereços, cotas, alagadas 2024, UBS, escolas | Já está em `dados/` |
| Open-Meteo | Previsão e histórico desde 1940: chuva, vento, rajada, CAPE | API grátis sem chave (uso não comercial; dá para hospedar próprio). Bom para a demo |
| INMET | Estação automática de Pelotas, histórico | CSV no BDMEP; a API pede token (confirmar) |
| ANA (HidroWeb/telemetria) | Nível e chuva das estações da lagoa e do canal | Web service público (confirmar a estação do São Gonçalo) |
| CEMADEN | Pluviômetros automáticos | Download no mapa interativo (confirmar se tem em Pelotas) |
| Defesa Civil RS | Rede de sensores em tempo real | **Perguntar se tem API ou CSV** |
| Gêmeo digital da lagoa (FURG/UFPel) | Previsão do nível de 7 a 10 dias | **Perguntar o acesso** |
| Ocorrências da Defesa Civil | Data + bairro + tipo de cada ocorrência | **Pedir. É o que ensina os limiares de chuva e vento** |

## O que cabe em 36h
- **Construir:** 2 (o simulador, com dado real e validado) + 3 (alerta pela IA) + 4 (registro do morador) e o ciclo de retroalimentação aparecendo na tela.
- **Simular:** a previsão do 1 (Open-Meteo de verdade, ou um controle deslizante) e o nível em tempo real (valor de 2024 se a API não responder).
- **Só no pitch:** 5, 6 e 7 como "a mesma engine também faz".
- **Pergunta para levar à Defesa Civil:** "Vocês têm o histórico de ocorrências com data e bairro? E a régua do canal em tempo real tem API?"
