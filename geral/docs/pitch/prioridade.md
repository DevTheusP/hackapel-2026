# Prioridade da busca ativa: como justificar no pitch

O que está no código (U9, `api/src/chamados/prioridade.ts`): cada pessoa da busca ativa ganha uma pontuação com os motivos visíveis, e app e painel mostram todos na mesma ordem. Esta página traz a frase do pitch, a evidência **do RS e de Pelotas** por trás de cada critério e as respostas para a banca. Os pesos são **[estimativa]**. A evidência sustenta **quais** critérios usar e a **ordem** entre eles, não o número exato de pontos.

## A frase do pitch (≈ 20 s)

> "Em maio de 2024, metade dos mortos nas enchentes do Rio Grande do Sul tinha 60 anos ou mais. Muitos não conseguiam sair de casa e não tinham ninguém. Aqui no Laranjal, um morador que ajudou nos resgates encontrou idosos dormindo com a água já no colchão. Quem morre não é quem pede ajuda: é quem não consegue pedir. Por isso o NUPDEC ordena as visitas pelo risco à vida: primeiro quem relatou urgência ou não atendeu a porta, depois quem é acamado, tem dificuldade de andar ou mora sozinho. E cada nome vem com o motivo na tela."

Mostrar junto: o app com "Prioridade máxima · Ninguém atendeu há 2 horas" no topo da lista.

## Por que cada critério existe (fontes do RS)

| Critério no código | Evidência | Fonte |
|---|---|---|
| Idade (80+ +10, 70+ +5) | 51,4% dos mortos nas enchentes de 2024 tinham 60 anos ou mais (levantamento feito quando eram 161 mortes) | GZH, com dados da Defesa Civil do RS, citado pela [Jovem Pan](https://jovempan.com.br/noticias/brasil/rio-grande-do-sul-tem-161-mortos-e-ainda-procura-por-82-desaparecidos.html) [confirmar no boletim oficial] |
| Dificuldade para andar (+20, +10 na água) e mora sozinha (+15) | A maioria dos mortos tinha 60 anos ou mais, "muitas delas com mobilidade reduzida e sem suporte familiar ou social adequado" | Editorial da Rev. Epidemiol. Controle Infecç. (UNISC) ([link](https://seer.unisc.br/index.php/epidemiologia/article/view/20542/12944)) |
| Acamada (+30) e "Ninguém atendeu" (+60, +10 por hora) | No Laranjal, um morador que remou mais de 6 horas nos resgates achou idosos dormindo, com risco de hipotermia porque a água já tinha chegado aos colchões. Quem não sai da cama não abre a porta nem pede ajuda | Relato publicado pela UFPel ([Reportagem em Curso](https://wp.ufpel.edu.br/reportagememcurso/2025/04/01/laranjal-primeiro-veraneio-pos-enchente-de-2024/)). É depoimento, não estatística |
| Acamada em falta de luz (+20 a mais) | No pico das enchentes, mais de 500 mil unidades ficaram sem luz no RS (RGE 315 mil, CEEE Equatorial 206 mil). A regra da ANEEL que vale para a CEEE e a RGE já manda cadastrar quem usa aparelho vital à vida que depende de energia | [Jornal do Comércio](https://www.jornaldocomercio.com/economia/2024/05/1155494-mais-de-500-mil-clientes-chegaram-a-ficar-sem-energia.html) (dados da Aneel); ANEEL REN 1.000/2021 ([texto](https://sema.rs.gov.br/upload/arquivos/202501/24140257-resolucao-aneel-1000.pdf)) |
| Peso da idade faz sentido aqui | O RS tem 20,2% da população com 60 anos ou mais, entre os maiores do país, e mais idosos que crianças de até 14 anos | IBGE, Censo 2022 ([RS](https://biblioteca.ibge.gov.br/visualizacao/periodicos/3102/cd_2022_populacao_idade_sexo_rs.pdf)) |
| Urgência no relato (+100) e relatos que divergem (+40) | Sinal direto de quem esteve na casa. Divergência quer dizer que alguém pediu ajuda e o relato seguinte não confirmou que foi resolvido | Regra da equipe; a urgência vem da IA **ou** de palavra-chave (`geral/docs/avaliacao-ia.md`: 15/15 urgências achadas) |
| Último relato "está bem" vai para o fim (nunca some) | Libera o voluntário para quem ainda não foi visto, sem apagar ninguém | Regra da equipe |

Contexto de Pelotas para abrir o pitch: cerca de 100 mil moradores estavam em áreas de risco em maio de 2024, incluindo o Laranjal ([Jornal do Comércio](https://www.jornaldocomercio.com/jcsul/2025/04/1200618-pelotas-reforca-protecao-contra-cheias-um-ano-apos-tragedia-climatica.html)). No estado, 184 mortes foram confirmadas pela Defesa Civil até abril de 2025 ([Revista Oeste](https://www.revistaoeste.com/brasil/rio-grande-do-sul-confirma-184-vitima-das-enchentes-de-2024/)) [confirmar no boletim oficial]. Só havia 2 abrigos exclusivos para idosos no RS ([Brasil de Fato](https://www.brasildefato.com.br/2024/05/23/com-maior-proporcao-de-idosos-do-pais-rs-so-tem-dois-abrigos-exclusivos/)).

## Por que uma regra e não um modelo de IA (aqui a banca vai apertar)

- **Não existe dado rotulado de quem foi afetado em Pelotas.** Treinar um modelo com dado sintético e chamar de previsão seria inventar número (`ia-decisao-e-busca-ativa.md`, seção 5).
- **A regra é explicável.** A Defesa Civil vê "Acamada em falta de luz", e não "score 0,83". Ela pode discordar e mudar a ordem, porque quem decide é ela.
- **A IA já está no ciclo.** É ela que lê o vídeo e detecta urgência e necessidade, e esses sinais alimentam a pontuação. Cada visita gera um rótulo (afetado ou não). Com relatos reais, a próxima versão troca os pesos à mão por uma regressão logística treinada, que continua explicável.
- **Frase:** "Hoje a regra vem do que aprendemos em 2024. Amanhã os pesos vêm dos relatos de Pelotas."

## Perguntas prováveis da banca

| Pergunta | Resposta curta |
|---|---|
| "De onde vieram esses pesos?" | A ordem dos critérios vem do perfil das vítimas de 2024 no RS. Os números são estimativa nossa, configuráveis, e vão ser validados com a Defesa Civil. Com relatos reais, um modelo aprende os pesos. |
| "E se o algoritmo deixar alguém para trás?" | Ninguém sai da lista: quem está bem só desce. "Ninguém atendeu" sobe com o tempo. A pessoa mais grave de **qualquer** zona aparece para todos os voluntários. |
| "Isso não é discriminar por idade?" | É priorizar pela vulnerabilidade, como triagem de emergência. Todos são visitados; muda só a ordem. O motivo aparece na tela, e a Defesa Civil pode trocar. |
| "E a LGPD? Acamado é dado de saúde." | Dado sensível com base legal na proteção da vida (LGPD, art. 11, II, "e"). Cadastro com aceite de termos, exclusão definitiva pelo painel e página pública só com números agregados. |
| "Por que o raio muda por categoria?" | Árvore caída afeta uma rua, falta de luz afeta o bairro. O raio por categoria (100 m a 1 km) é estimativa nossa e configurável. |

## O que não dizer

- "A IA decide quem é atendido primeiro." Errado: é uma regra explicável que usa sinais lidos pela IA, e quem decide é a Defesa Civil.
- O depoimento do Laranjal como estatística ("os idosos do Laranjal..."). É o relato de um morador.
- "Validado com a Defesa Civil" (ainda não foi).
- Exemplos de fora do RS: a banca é de Pelotas, o foco é 2024 aqui.
