# Avaliação da IA do relato de visita

> **Atualização 13/12 ~08:20:** a IA saiu do processamento do relato (transcrição com Whisper e resumo com Qwen3). O vídeo e o texto do relato não passam mais por IA; a única IA do produto é o boletim público feito com os dados dos chamados finalizados (RF17). Os números deste documento ficam só como histórico e não devem ir para o pitch.

> **Atualização 13/12 ~08h:** a sugestão de decisão do chamado pela IA foi **retirada do produto**. Quem decide é o voluntário (resolvido, não resolvido → encaminhado à Defesa Civil, ou inconclusivo). A IA só transcreve e resume o relato. As partes deste documento sobre decisão sugerida, correções e concordância ficam só como histórico (`geral/docs/decisions.md`).

> **Avaliação atual: "Visitas de busca ativa" (13/12, ~05h30), logo abaixo.** Ela mede o escopo de hoje: fala do vídeo da visita → resumo + decisão sugerida do chamado. A avaliação antiga (relatos de WhatsApp, só o resumo) ficou no fim da página como histórico e **não vai para o pitch**.

## Visitas de busca ativa (13/12/2026)

O que a IA faz agora: o voluntário grava um vídeo de até 1 minuto na porta da pessoa; o Whisper transcreve a fala; a IA organiza em `situacao`, `pessoas_no_local`, `necessidades` e `urgencia_mencionada` e **sugere a decisão do chamado** (`concluido_sucesso`, `concluido_inconclusivo` ou `manter_em_andamento`), com motivo. A Defesa Civil confirma ou troca. Rota avaliada: `POST /api/ia/analisar`, a mesma lógica do processamento do relato, com a trava de coerência e a rede de urgência por palavra-chave.

Data: 13/12/2026 · Modelo: `qwen3:8b` (Apache-2.0, Q4_K_M) via Ollama no Colab [GPU: confirmar] · Prompts: `api/src/ia/prompt.ts` e `api/src/ia/decisao.ts`, sem mudança durante o teste · Linha de base: o fallback que roda sem IA, `decidirPorRegra(resumirPorRegra(texto))`, já com a correção de "tem água e remédio" (commit `cf4f069`, feita **antes** do teste).

### Método
1. **Regras de rótulo escritas antes**, iguais às definições dos prompts: `api/eval/regras-visita.md`.
2. **150 falas simuladas** (`api/eval/visitas.jsonl`), escritas por um gerador que **não leu nenhum arquivo do repositório** (nem prompt nem exemplos): 50 transcrições limpas, 50 ruidosas (Whisper com chuva e vento, "[inaudível]", sem pontuação) e 50 visitas confusas (autocorreção, vizinho dizendo outra coisa). Cobrem pessoa bem, falta de algo, urgência, falso alarme de urgência, resolvido na visita, removida, ninguém atendeu, fala vaga e água de enchente.
3. **Dupla rotulagem às cegas** (`visitas-rotulo1.jsonl`, `visitas-rotulo2.jsonl`): dois rotuladores que só viram as regras e as falas. Cada campo é avaliado só onde os dois concordam.
4. **Execução:** `node eval/visitas.ts --so-ia eval/visitas.jsonl` contra a API com `AI_MODE=ollama`; a saída de cada caso fica em `api/eval/resultados/visitas-ia-2026-12-13T08-34-46-248Z.json` e o relatório em `visitas-2026-12-13T08-34-49-846Z.json`. Para refazer a conta sem chamar a IA: `node eval/visitas.ts eval/visitas.jsonl eval/visitas-rotulo1.jsonl eval/visitas-rotulo2.jsonl --ia <saida>`.
5. **Estatística:** acerto com IC 95% de Wilson; McNemar exato IA × regras nos mesmos casos; kappa de Cohen entre rotuladores.

### Resultado

| Campo | n | IA | Regras | McNemar p |
|---|---|---|---|---|
| **Decisão sugerida** | 150 | **88,0%** [81,8–92,3] | 57,3% [49,3–65,0] | < 0,001 |
| Situação da pessoa | 149 | 79,2% [72,0–84,9] | 46,3% [38,5–54,3] | < 0,001 |
| Pessoas no local | 149 | 89,9% [84,1–93,8] | 65,8% [57,8–72,9] | < 0,001 |
| Necessidades (conjunto exato) | 148 | 85,1% [78,5–90,0] | 60,1% [52,1–67,7] | < 0,001 |
| Urgência | 150 | 90,0% [84,2–93,8] | 92,0% [86,5–95,4] | 0,549 |
| Relato inteiro certo (5 campos) | 146 | 60,3% [52,2–67,9] | 19,2% [13,6–26,3] | |

- **Decisão por estilo:** transcrição limpa 90% · ruidosa 90% · visita confusa 84% (regras: 52%, 60%, 60%). O ruído da transcrição não derrubou a IA.
- **Urgências:** as **19 de 19** foram sinalizadas e mantidas abertas (regras: 15 de 19). O preço é o falso alarme: 15 falas sem risco real foram marcadas urgentes, quase todas falsos alarmes de propósito no texto ("achei que ela tava passando mal, mas era susto"), que a rede de palavra-chave pega. É por isso que a urgência empata com as regras: a IA erra para o lado seguro.
- **Matriz da decisão** (linhas: esperado; colunas: IA):

  | | sucesso | inconclusivo | manter |
  |---|---|---|---|
  | **sucesso** (56) | 42 | 0 | 14 |
  | **inconclusivo** (25) | 1 | 22 | 2 |
  | **manter** (69) | **1** | 0 | 68 |

  O erro dominante é conservador: 14 casos de pessoa bem ficaram "manter" (a Defesa Civil revisa e conclui). **Erro perigoso** (devia ficar aberto e a IA sugeriu concluir com sucesso): **1 em 69** (v057). As regras não tiveram nenhum, mas acertam muito menos no resto.
- **Trava e fallback:** 20 das 150 sugestões vieram da regra (trava de coerência, fala sem informação ou urgência por palavra-chave); 5 resumos caíram no fallback.
- **Tempo:** mediana 2,8 s por relato (resumo + decisão), p90 3,3 s.

### O erro perigoso (v057) e o que fazer
"o seu Jorge tá bem, ele tem comida, a filha trouxe ontem, mas pera, ele disse que tá sem o remédio da pressão. então precisa só do remédio". O **resumo** da IA acertou (precisa de ajuda, falta remédio), mas a **decisão** copiou o exemplo do prompt ("O remédio que faltava foi entregue na visita") e sugeriu concluir. A trava de coerência não cobria "falta algo e sugeriu sucesso".

**Corrigido depois do teste** (`contradizResumo` em `api/src/ia/decisao.ts`): a sugestão não pode ser "concluir com sucesso" quando falta algo que o resumo da IA **e** as palavras-chave do relato apontam juntos; aí quem decide é a regra (manter em andamento). Exigir as duas fontes evita travar o que foi resolvido na visita: nas saídas salvas deste teste, a trava só com o resumo da IA teria trocado 6 acertos por "manter"; com as duas, troca 1 (v013, "a água entrou na casa", que engana as palavras-chave). **Os números acima continuam sendo os oficiais**: são de antes da correção, e medir de novo nas mesmas falas seria ajuste em cima do teste. No pitch: "depois do teste, fechamos esse caso numa trava".

### Limitações (dizer se perguntarem)
- **Falas simuladas**, não relatos reais dos NUPDECs. Validar com relatos reais é o próximo passo.
- **Gerador e rotuladores são instâncias do mesmo modelo de IA.** A concordância entre os dois rotuladores foi quase total (kappa 0,98 a 1,00; 145 de 150 linhas idênticas), mais alta do que seria entre duas pessoas. Rotulagem humana de uma amostra é o próximo passo.
- Texto escrito, não a transcrição real do Whisper: o estilo "ruidoso" imita o Whisper, mas o erro de transcrição real não foi medido.
- Um modelo só (`qwen3:8b`); o `qwen3:4b` da instalação oficial não foi medido neste escopo.

---

## Histórico: avaliação do resumo de relatos de WhatsApp (12–13/12, escopo antigo)

O que a IA faz: lê o relato livre do voluntário (texto ou áudio transcrito) e organiza em `situacao`, `pessoas_no_local`, `necessidades` e `urgencia_mencionada` (`api/src/ia/`). A IA só sugere; quem decide é a Defesa Civil. Se a IA falhar, entra o fallback por palavras-chave (`resumirPorRegra`), que também é a linha de base desta comparação.

Data: 12–13/12/2026 · Modelo: `qwen3:8b` (Apache-2.0) via Ollama em GPU L4 (Colab), `temperature 0`, `think: false`, saída com JSON schema · Prompt: `api/src/ia/prompt.ts` (definições + 5 exemplos). Urgência: IA **ou** palavra-chave de risco (`URGENCIA` em `api/src/ia/resumo.ts`).

### Resultado principal (150 relatos, teste cego)

| Campo | IA | Fallback (regras) | McNemar p |
|---|---|---|---|
| situacao | **93,2%** [88,0–96,3] | 32,4% [25,4–40,3] | < 0,001 |
| pessoas_no_local | **85,1%** [78,5–90,0] | 35,8% [28,5–43,8] | < 0,001 |
| necessidades (conjunto exato) | **91,9%** [86,4–95,3] | 53,4% [45,4–61,2] | < 0,001 |
| urgencia_mencionada | **99,3%** [96,3–99,9] | 98,0% [94,2–99,3] | 0,625 |
| **relato inteiro certo** | **75,7%** [68,2–81,9] | 10,1% [6,2–16,0] | < 0,001 |

Entre colchetes: intervalo de confiança de 95% (Wilson). n = 148 relatos (os 2 em que os rotuladores discordaram foram excluídos).

- **Necessidades, item a item:** IA com precisão 89,5%, recall 93,2%, F1 91,3%; fallback F1 43,4%.
- **Urgência:** o sistema detectou **15 de 15** urgências (sensibilidade 100% [79,6–100]) com 1 alarme falso. Só a IA, sem a palavra-chave, tinha detectado 14 de 15 (ver "Urgência: IA ou palavra-chave" abaixo).
- **Tempo:** mediana 1,7 s por relato, p95 2,1 s (inclui o túnel até o Colab). 148/148 respostas vieram da IA.
- **Por estilo de relato (relato inteiro certo):** WhatsApp 75,0% · áudio transcrito 80,0% · relatos bagunçados 72,0%. O fallback fica entre 8% e 12,5% nos três.

Frase para o pitch: *"Em 148 relatos simulados de voluntários (WhatsApp, áudio transcrito e relatos confusos), a IA acertou a situação da casa em 93% dos casos, contra 32% das regras (McNemar, p < 0,001), e o sistema sinalizou todas as 15 urgências."*

### Urgência: IA ou palavra-chave

Na 1ª rodada (prompt congelado, só IA) a IA detectou **14 de 15** urgências e deixou passar: *"sem luz, usa concentrador de oxigênio, a bateria tá acabando e ele já tá com falta de ar"*. Deixar passar uma urgência custa mais que um alarme falso, então a urgência passou a ser marcada se a IA **ou** a palavra-chave de risco marcar, e a lista de palavras foi ampliada (`falta de ar`, `dor no peito`, `desmai`, `sangr`, `urgente`, `socorro`...).

**Atenção:** a lista foi ampliada depois de ver esse erro, então o 15 de 15 não é totalmente cego. O número cego da IA sozinha é 14 de 15 (93,3% [70,2–98,8]). A palavra-chave não entende negação ("não tá mais sangrando" marca urgência): é o preço aceito por mais alarmes falsos em troca de não perder urgência.

### Como o teste foi montado

1. **Regras de rótulo escritas antes** (`regras.md` reproduzidas no fim desta página), iguais às definições do prompt.
2. **Relatos gerados por 3 agentes de IA independentes**, que **não viram o prompt, os exemplos nem os outros conjuntos**, cada um com um estilo:
   - `reais-a`: mensagem de WhatsApp às pressas (abreviação, sem pontuação, emoji, várias mensagens seguidas);
   - `reais-b`: áudio transcrito pelo Whisper (hesitação, autocorreção, `[inaudível]`, erro de transcrição);
   - `reais-c`: relatos bagunçados (várias pessoas na casa, necessidade implícita, relato de segunda mão, sarcasmo, contexto irrelevante).
   Distribuição realista, não balanceada: ~37% ok, ~33% precisa ajuda, ~11% removido, ~15% não encontrado, ~4% sem informação; urgência em ~10%.
3. **Segunda rotulagem cega:** um quarto agente rotulou os 150 textos embaralhados, sem ver os rótulos originais. Concordância: situação, necessidades e urgência 100% (kappa 1,00); pessoas no local 98,7% (kappa 0,98). A IA foi avaliada só nos 148 relatos com consenso.
4. **O prompt não foi alterado depois de ver estes resultados.** Ele foi ajustado uma única vez, sobre outro conjunto (`relatos.jsonl`, 40 casos), antes deste teste.
5. **Estatística:** acerto por campo com IC 95% de Wilson; teste exato de McNemar (bicaudal) comparando IA e fallback nos mesmos relatos; precisão, recall e F1 das necessidades; sensibilidade da urgência.

### Histórico
| Conjunto | n | IA (campos certos) | Fallback | Observação |
|---|---|---|---|---|
| `relatos.jsonl`, prompt antigo | 40 | 59% | 61% | prompt sem definições |
| `relatos.jsonl`, prompt atual | 40 | 94% | 61% | conjunto usado para ajustar o prompt (otimista) |
| `relatos-novos.jsonl` | 30 | 96% | 50% | 1º teste cego, outro agente |
| `reais-a/b/c` (este teste) | 148 | 92% (média dos 4 campos) | 53% | teste cego, estilo realista, dupla rotulagem |

### Onde a IA erra (37 relatos com algum campo errado)

- **Mais comum (14×): `pessoas_no_local` 0 em vez de `null`** quando o voluntário não chegou à casa ("água na cintura, não deu pra chegar"). Erro de pouco impacto: nenhum dos dois diz que há alguém lá.
- **Relato sem informação** ("passei lá já", "esqueci de anotar", áudio só com ruído): a IA chuta `nao_encontrado` ou `ok` em vez de `null` (3 casos).
- **Necessidade a mais quando a pessoa diz que está bem** (3 casos de `ok` → `precisa_ajuda`), por exemplo "não precisa de nada, só de alguém pra conversar".
- **1 urgência perdida pela IA, e era a mais grave:** "sem luz, usa concentrador de oxigênio, a bateria tá acabando e ele já tá com falta de ar". Corrigido com a regra "IA ou palavra-chave" (seção acima). O painel também mostra sempre o relato original ao lado da sugestão.
- 1 alarme falso de urgência ("tem que tirar eles de casa", sem risco imediato).

### Limitações (dizer à banca se perguntarem)

- **Os relatos são sintéticos**, escritos por IA imitando voluntários. Não substituem relatos reais; o próximo passo é rodar com relatos reais dos NUPDECs (anonimizados).
- **Os dois rotuladores também são IA** (mesma família de modelo). A concordância quase perfeita mostra que as regras são claras, mas é provavelmente maior do que seria entre duas pessoas. Rotulagem humana de uma amostra é o próximo passo.
- **Geradores e rotuladores conhecem as mesmas regras**, o que pode deixar os casos mais "rotuláveis" do que a vida real.
- **Um modelo, uma configuração:** `qwen3:8b` em GPU. O `qwen3:4b` (configuração oficial sem GPU) ainda não foi medido.
- Intervalos de confiança largos na urgência (só 15 casos positivos).

### Como reproduzir

```bash
# no Colab: ai/colab/ollama-colab.ipynb (GPU L4 ou T4) → copiar o link do túnel
# api/.env: AI_MODE=ollama, OLLAMA_URL=<link>, OLLAMA_MODEL=qwen3:8b
cd api && npm run start:offline
node eval/estatistica.ts --rotulos2 eval/reais-rotulo2.jsonl eval/reais-a.jsonl eval/reais-b.jsonl eval/reais-c.jsonl
```
Arquivos: `api/eval/reais-{a,b,c}.jsonl` (relatos + rótulo 1), `api/eval/reais-rotulo2.jsonl` (rótulo 2), `api/eval/estatistica.ts` (script), `api/eval/resultados/` (saída de cada rodada com todos os erros da IA: `2026-12-13T01-55-42-339Z.json` só IA; `2026-12-13T02-03-47-944Z.json` com IA ou palavra-chave).

### Regras de rótulo usadas

- **situacao:** `ok` (encontrada, não precisa de nada) · `precisa_ajuda` (no local e precisa de algo) · `removido` (já saiu do local: equipe, abrigo, hospital ou parente; continua removido mesmo precisando de algo) · `nao_encontrado` (ninguém atendeu, endereço não existe ou não dá para confirmar onde está) · `null` (relato não permite saber).
- **pessoas_no_local:** quantas pessoas estão na casa agora; removido ou ninguém em casa = 0; `null` só se for impossível saber.
- **necessidades:** só o que falta agora. `remocao`, `remedio`, `agua` (água de enchente não conta), `alimento`, `energia`, `abrigo`, `atendimento_saude`, `outro`.
- **urgencia_mencionada:** risco imediato à vida ou à saúde (sangramento, desmaio, falta de ar, dor no peito, passando mal, ilhado com a água subindo) ou "urgente", "agora", "rápido". Faltar remédio, comida ou luz, sozinho, não é urgência.
