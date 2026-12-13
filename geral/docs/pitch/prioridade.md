# Prioridade da busca ativa: como justificar no pitch

O que está no código (U9, `api/src/chamados/prioridade.ts`): cada pessoa da busca ativa ganha uma pontuação com os motivos visíveis, e app e painel mostram todos na mesma ordem. Esta página traz a frase do pitch, a evidência por trás de cada critério e as respostas para a banca. Os pesos são **[estimativa]**. A evidência sustenta **quais** critérios usar e a **ordem** entre eles, não o número exato de pontos.

## A frase do pitch (≈ 20 s)

> "Numa enchente, quem morre não é quem pede ajuda: é quem não consegue pedir. Em Chicago, em 1995, ficar acamado multiplicou por 8 o risco de morrer na onda de calor, e morar sozinho mais que dobrou. No Katrina, metade dos mortos tinha 75 anos ou mais. Por isso o NUPDEC ordena as visitas pelo risco à vida: primeiro quem relatou urgência ou não atendeu a porta, depois quem é acamado, tem dificuldade de andar ou mora sozinho. E cada nome vem com o motivo na tela, sem caixa-preta."

Mostrar junto: o app com "Prioridade máxima · Ninguém atendeu há 2 horas" no topo da lista.

## Por que cada critério existe

| Critério no código | Evidência | Fonte |
|---|---|---|
| Acamada (+30, +20 em falta de luz ou enchente) | Ficar acamado foi o maior fator de risco de morte na onda de calor de Chicago (razão de chances 8,2) | Semenza et al., NEJM 1996 ([PubMed](https://pubmed.ncbi.nlm.nih.gov/8649494/)) |
| Mora sozinha (+15) | Morar sozinho: razão de chances 2,3 no mesmo estudo. A CDC repetiu o achado nas ondas de calor de 1995 e 1999 | Semenza 1996; [CDC MMWR](https://www.cdc.gov/mmwr/preview/mmwrhtml/mm5226a2.htm) |
| Idade (80+ +10, 70+ +5) | 49% dos mortos do Katrina na Louisiana tinham 75 anos ou mais | Brunkard, Namulanda e Ratard, *Disaster Med Public Health Prep* 2008 ([PubMed](https://pubmed.ncbi.nlm.nih.gov/18756175/)) |
| Dificuldade para andar (+20, +10 na água) | Nas enchentes do RS em 2024, a maioria dos mortos tinha 60 anos ou mais, muitos com mobilidade reduzida e sem apoio familiar | Editorial da Rev. Epidemiol. Controle Infecç. (UNISC) ([link](https://seer.unisc.br/index.php/epidemiologia/article/view/20542/12944)). Sem percentual oficial: **não citar número** |
| Peso maior em falta de luz | Os EUA usam dados do Medicare para achar, por CEP, quem depende de aparelho elétrico antes de uma queda de energia (HHS emPOWER) | [HHS emPOWER](https://empowerprogram.hhs.gov/about.html) |
| "Ninguém atendeu" é risco à vida (+60, +10 por hora) | Quem não abre a porta pode estar preso, caído ou desacordado. É a mesma lógica de Chicago: o isolamento matou mais. A pessoa **nunca** sai do mapa por isso (decisão de 13/12 00:35) | Raciocínio da equipe, apoiado em Semenza 1996 |
| Urgência no relato (+100) e relatos que divergem (+40) | Sinal direto de quem esteve na casa. Divergência quer dizer que alguém pediu ajuda e o relato seguinte não confirmou que foi resolvido | Regra da equipe; a urgência vem da IA **ou** de palavra-chave (`geral/docs/avaliacao-ia.md`: 15/15 urgências achadas) |
| Último relato "está bem" vai para o fim (nunca some) | Libera o voluntário para quem ainda não foi visto, sem apagar ninguém | Regra da equipe |

Contexto de Pelotas para abrir o pitch: o RS tem a maior proporção de idosos do país e, em maio de 2024, só tinha 2 abrigos exclusivos para idosos ([Brasil de Fato](https://www.brasildefato.com.br/2024/05/23/com-maior-proporcao-de-idosos-do-pais-rs-so-tem-dois-abrigos-exclusivos/)). Total de mortes das enchentes de 2024: 184 confirmadas pela Defesa Civil até abril de 2025 ([Revista Oeste](https://www.revistaoeste.com/brasil/rio-grande-do-sul-confirma-184-vitima-das-enchentes-de-2024/)) [confirmar no boletim oficial antes de usar].

## Por que uma regra e não um modelo de IA (aqui a banca vai apertar)

- **Não existe dado rotulado de quem foi afetado em Pelotas.** Treinar um modelo com dado sintético e chamar de previsão seria inventar número (`ia-decisao-e-busca-ativa.md`, seção 5).
- **A regra é explicável.** A Defesa Civil vê "Acamada em falta de luz", e não "score 0,83". Ela pode discordar e mudar a ordem, porque quem decide é ela.
- **A IA já está no ciclo.** É ela que lê o vídeo e detecta urgência e necessidade, e esses sinais alimentam a pontuação. Cada visita gera um rótulo (afetado ou não). Com relatos reais, a próxima versão troca os pesos à mão por uma regressão logística treinada, que continua explicável.
- **Frase:** "Hoje a regra vem da literatura de desastres. Amanhã os pesos vêm dos relatos de Pelotas."

## Perguntas prováveis da banca

| Pergunta | Resposta curta |
|---|---|
| "De onde vieram esses pesos?" | A ordem dos critérios vem de estudos de desastres (Chicago, Katrina, RS). Os números são estimativa nossa, configuráveis, e vão ser validados com a Defesa Civil. Com relatos reais, um modelo aprende os pesos. |
| "E se o algoritmo deixar alguém para trás?" | Ninguém sai da lista: quem está bem só desce. "Ninguém atendeu" sobe com o tempo. A pessoa mais grave de **qualquer** zona aparece para todos os voluntários. |
| "Isso não é discriminar por idade?" | É priorizar pela vulnerabilidade, como triagem de emergência. Todos são visitados; muda só a ordem. O motivo aparece na tela, e a Defesa Civil pode trocar. |
| "E a LGPD? Acamado é dado de saúde." | Dado sensível com base legal na proteção da vida (LGPD, art. 11, II, "e"). Cadastro com aceite de termos, exclusão definitiva pelo painel e página pública só com números agregados. |
| "Por que o raio muda por categoria?" | Árvore caída afeta uma rua, falta de luz afeta o bairro. O raio por categoria (100 m a 1 km) é estimativa nossa e configurável. |

## O que não dizer

- "A IA decide quem é atendido primeiro." Errado: é uma regra explicável que usa sinais lidos pela IA, e quem decide é a Defesa Civil.
- Nenhum percentual de mortes de idosos no RS (não há número oficial nas fontes achadas).
- "Validado com a Defesa Civil" (ainda não foi).
