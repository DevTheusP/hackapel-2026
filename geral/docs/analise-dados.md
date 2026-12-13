# Análise do kit de dados da organização

Cruzamento dos 191.829 endereços do IBGE 2022 (CNEFE) com as cotas de 2 m e 4 m (Decreto 25), os 107 bairros, as casas que alagaram em 2024, a lista de risco de 07/05/2024 e a altitude do MDT de 50 cm (2015). Escolas, UBS e hospitais também entram no cruzamento.

- **Como reproduzir:** `uv run geral/scripts/analise_dados.py`. O script lê `DADOS_DIR` (ver `geral/docs/dados.md`), leva ~1 min e imprime só agregados.
- **Privacidade:** este arquivo tem só números, nomes de bairros e de equipamentos públicos. Nenhum endereço de pessoa.
- Salvo indicação, os números são de **domicílios particulares** (165.896 do total de endereços).

## Resumo
**Os dados preveem bem quem alaga quando a lagoa sobe, mas ~40% das casas que alagaram em 2024 ficam onde esse modelo não enxerga.**

## 1. O MDT reproduz 2024 fora do dique
% de casas que alagaram em 2024, por altitude no MDT:

| Altitude | Fora do dique (cota 4 m) | Dentro do dique (cota 4 m) |
|---|---|---|
| 1,5 a 2 m | 100% (349 casas) | 2% |
| 2 a 2,5 m | 100% (1.289) | 10% |
| 2,5 a 3 m | 86% (936) | 19% |
| 3 a 3,5 m | 23% (416) | 17% |
| 3,5 a 4 m | 4% (337) | 17% |

- A água chegou a **~3 m no referencial do MDT**. Um simulador que recebe o nível previsto e lista as casas abaixo dele já está **validado com o evento real**.
- Dentro do dique, o alagamento foi pontual (10–19%): falhas locais de drenagem ou de comporta, e não a lagoa entrando.

## 2. O dique é o ponto crítico
- Na cota de 4 m há **30.756 casas**. Delas, **27.376 (89%) estão dentro do dique**, e só 13% alagaram. Fora do dique, alagaram **76%** (2.561 de 3.380).
- O **São Gonçalo** tem **13.339 casas abaixo de 3 m** e só 832 alagaram. Se o dique falhar ali, o impacto multiplica.
- Domicílios por altitude no município: 10.405 até 2 m, **28.099 até 3 m** e 38.393 até 4 m.
- O simulador precisa ter o cenário **"falha do dique"**.

## 3. ~40% das casas alagadas estão fora do alcance da cota
- **4.538 de 10.680** casas alagadas ficam **fora da cota de 4 m**.
- **1.505 alagaram acima de 4 m de altitude**: Vila Peres (712), Vila Jacob Brod (439), Fraget (149) e Padre Réus (127). Não é água da lagoa: é chuva, arroio ou drenagem.
- **2.773 casas alagadas não estavam na lista de risco** de 07/05/2024. As maiores concentrações são Vila Peres, Fraget, Vila Jacob Brod, Valverde e Santo Antônio.
- É a lacuna que o PDF do desafio aponta ("não aparece no satélite, quem viu foi o morador"), agora com número.

## 4. Os polígonos de cota são incompletos
- O **Pontal** (524 casas, 100% alagadas) não aparece na cota de 4 m. **Marina** e **Ceval** também alagaram 100% e só em parte estão na cota.
- Escolas e UBS a menos de 2 m de altitude (UBS Navegantes, UBS Balsa, Escola D. Francisco de Campos Barreto) ficam fora do polígono.
- O MDT é mais confiável que os polígonos para decidir quem está em risco.

## 5. Bairros onde concentrar o aviso
| Macro | Bairro | Casas | Alagaram | % |
|---|---|---|---|---|
| Laranjal | Valverde | 2.282 | 2.282 | 100% |
| Fragata | Simões Lopes | 2.511 | 1.193 | 48% |
| Laranjal | Santo Antônio | 1.469 | 972 | 66% |
| Fragata | Fraget | 3.206 | 841 | 26% |
| Três Vendas | Vila Peres | 1.002 | 712 | 71% |
| Centro | Doquinhas | 886 | 568 | 64% |
| Laranjal | Pontal | 524 | 524 | 100% |
| Três Vendas | Vila Jacob Brod | 1.097 | 439 | 40% |
| São Gonçalo | Balsa | 1.481 | 308 | 21% |
| Fragata | Ceval | 266 | 266 | 100% |
| São Gonçalo | Marina | 183 | 183 | 100% |

Por macrorregião, as que mais alagaram foram Laranjal (3.932), Fragata (2.722) e Três Vendas (1.151). O maior risco de consequência é o São Gonçalo (13.339 casas abaixo de 3 m).

## 6. Escolas, UBS e hospitais
| Tipo | Total | Na cota 4 m | Abaixo de 3 m |
|---|---|---|---|
| Escola estadual | 49 | 10 | 7 |
| Escola municipal | 37 | 5 | 4 |
| Escola particular | 16 | 1 | 0 |
| UBS | 37 | 5 | 6 |
| Hospital | 6 | 0 | 0 |

- **24 equipamentos** estão na cota de 4 m ou abaixo de 3 m. Os mais críticos:
  - UBS Simões Lopes: 2,9 m e 1.060 casas alagadas num raio de 500 m;
  - Escola D. Francisco de Campos Barreto: 1,6 m e 1.162 casas alagadas a 500 m;
  - Escola Estadual Dr. Augusto Simões Lopes: 3,4 m e 1.025 casas alagadas a 500 m;
  - UBS Dr. Breno A. Nunes: 2,2 m e 760 casas alagadas a 500 m;
  - UBS Balsa: 2,0 m e 500 casas alagadas a 500 m.
- **80 de 102 escolas** ficam fora da cota e acima de 5 m, então servem como **candidatas a abrigo**. Da casa em risco até a mais próxima, a mediana é **776 m** e o p90 é 1.590 m.
- Na cota de 4 m também ficam **31 domicílios coletivos** (asilos e similares) e **68 estabelecimentos de saúde**, que devem ter prioridade no aviso.

## Propostas que os dados sustentam
1. **Simulador "nível → quem é atingido".** O operador arrasta o nível e vê casas, bairros, UBS que fecham e escolas-abrigo mais próximas. Inclui o cenário de falha do dique. Para o pitch: validado com 2024, com 100% de acerto nas casas fora do dique abaixo de 2,5 m.
2. **Camada do que o modelo não vê.** O morador manda foto e local, e a IA classifica o tipo de alagamento (lagoa, chuva, esgoto ou arroio). A demo começa pela Vila Peres e pela Jacob Brod: "1.151 casas alagaram onde nenhum mapa de cota dizia".
3. **Plano de abrigo e saúde pronto por nível.** Para cada faixa: qual UBS fecha, qual assume, qual escola vira abrigo e a ordem de aviso por bairro. A IA gera a mensagem por rua para WhatsApp ou SMS e a lista impressa para os agentes, cobrindo o cenário sem internet.

## Cuidados
- O **MDT é de 2015**, e o referencial vertical dele pode não bater com a régua do Canal São Gonçalo. Perguntar à Defesa Civil como converter "nível na régua" para a altitude do MDT.
- **13.922 endereços** (quase todos rurais) ficam fora da área do MDT.
- A lista de risco é de **07/05/2024**, ou seja, foi feita durante o evento.
- **Não há dado por pessoa**: idoso, oxigênio e acamado continuam sendo uma lacuna. Os substitutos disponíveis são os domicílios coletivos e os estabelecimentos de saúde.
- "Alagou em 2024" vem da planilha `residencias_areas_alagadas.xlsx`, que pode não estar completa.
