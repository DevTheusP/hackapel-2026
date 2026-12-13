# IA que sugere a decisão e busca ativa por proximidade

> **Atualização 13/12 ~08:20:** a IA saiu do processamento do relato (transcrição com Whisper e resumo com Qwen3). O vídeo e o texto do relato não passam mais por IA; a única IA do produto é o boletim público feito com os dados dos chamados finalizados (RF17). Os números deste documento ficam só como histórico e não devem ir para o pitch.

> **Atualização 13/12 ~08h:** a sugestão de decisão do chamado pela IA foi **retirada do produto**. Quem decide é o voluntário (resolvido, não resolvido → encaminhado à Defesa Civil, ou inconclusivo). A IA só transcreve e resume o relato. As partes deste documento sobre decisão sugerida, correções e concordância ficam só como histórico (`geral/docs/decisions.md`).

Debate de 13/12 (DevTheusP). Decisões registradas em `geral/docs/decisions.md`. O que não ficar pronto até o code freeze (dom 11h) entra no pitch como próximo passo.

## 1. A IA sugere a decisão do chamado

- Todo chamado é **individual**: uma pessoa, um chamado.
- O voluntário vai ao local e grava um vídeo contando o que viu e o que foi feito. A IA transcreve a fala e organiza o relato (situação, necessidades, urgência, resumo).
- **Depois de cada vídeo processado**, a IA sugere a decisão do chamado, com um motivo curto:
  - `concluido_sucesso`: a pessoa está bem, ou foi removida para um lugar seguro, ou o que faltava foi resolvido.
  - `concluido_inconclusivo`: não dá para confirmar a situação da pessoa (ninguém atendeu, endereço não existe).
  - `manter_em_andamento`: ainda falta algo (remédio, remoção, atendimento de saúde) ou há urgência.
- **Quem conclui é sempre a Defesa Civil.** O painel mostra "a IA sugere: ..." e a Defesa Civil aceita com um clique ou escolhe outro status. Se a IA fechasse sozinha um chamado de forma errada, uma pessoa vulnerável ficaria sem atendimento.

### "Aprende com cada correção" (no lugar de "retreinamento")

O Qwen não é retreinado durante a maratona. O que existe de verdade:
1. Cada chamado concluído guarda o par **sugestão da IA × decisão da Defesa Civil**. É um exemplo rotulado por humano, sem trabalho extra.
2. As últimas correções da Defesa Civil entram como exemplos no prompt (*few-shot*). Quando a IA erra e a Defesa Civil corrige, no próximo relato parecido ela já usa a correção.
3. O painel mostra a **taxa de concordância IA × Defesa Civil**.
4. **Próximo passo (só pitch):** ajuste fino do modelo com essa base, com os relatos anonimizados antes e o uso previsto nos termos (LGPD).

Frase do pitch: "a IA sugere, a Defesa Civil decide, e cada correção ensina a IA".

## 2. Busca ativa: o chamado de quem não faz chamado

Já especificado em `geral/docs/features.md`. Quando chega um chamado com local (por integração ou à mão), o sistema acha as pessoas vulneráveis ativas por perto e cria um chamado individual de checagem para cada uma, sem repetir quem já tem um aberto. Quem decide quem é visitado é a **geografia (regra)**, não a IA, de propósito.

### Perguntas que a banca vai fazer

| Pergunta | Resposta |
|---|---|
| "Se são invisíveis, como estão no cadastro?" | São invisíveis para o sistema de chamados, não para quem mora perto. O cadastro é feito por família, vizinho e voluntário do NUPDEC. Próximo passo: agentes comunitários de saúde e CadÚnico [confirmar] |
| "Onde está a IA na busca ativa?" | Em lugar nenhum, de propósito: quem recebe visita precisa ser explicável. A IA entra depois, no relato e na sugestão de decisão |
| "De onde vêm os chamados de integração?" | Na demo, simulados pelo webhook. Fontes reais: [confirmar]. Não afirmar que alguma fonte já envia dados |
| "E se chegarem centenas de chamados de uma vez?" | Ninguém é repetido, e a fila é ordenada por prioridade (seção 4) |

## 3. "Ninguém atendeu" não tira a pessoa do mapa (aprovado)

Numa enchente, quem não atende a porta pode ser exatamente quem está preso ou desacordado. Por isso:
- "Ninguém atendeu" leva a IA a sugerir `concluido_inconclusivo` e o sistema pede **nova visita**. A pessoa continua ativa, no mapa e nos chamados novos.
- Só vira `visitado_inativo` quando a Defesa Civil marca, depois que a família ou um vizinho confirmar que a pessoa não mora mais ali.
- Substitui a regra de 12/12 ~23:58 ("Ninguém atendeu" → sai do mapa).

## 4. Raio por categoria (a pensar melhor)

Um raio fixo de 300 m não representa os eventos: falta de luz pega um bairro, queda de árvore pega uma rua, enchente segue a cota do terreno. Proposta inicial, configurável no painel. Todos os valores são **[estimativa]** e precisam ser validados com a Defesa Civil:

| Categoria | Área da busca |
|---|---|
| Queda de árvore | 100 m |
| Alagamento | 300 m |
| Vendaval, destelhamento | 500 m |
| Falta de luz | bairro ou zona (polígono); sem polígono, 1.000 m |
| Enchente | zona (polígono); próximo passo: mancha de inundação por cota |
| Outro | 300 m (padrão) |

## 5. Prioridade da fila: regra hoje, modelo de previsão amanhã

A intuição: **quanto mais chamados perto de uma pessoa vulnerável, maior a chance de ela ter sido afetada sem conseguir pedir ajuda.**

**Hoje (regra com pontuação visível).** Não é um modelo de previsão: é uma pontuação com pesos escolhidos à mão [estimativa] e mostrada ao lado de cada chamado ("3 chamados num raio de 300 m · acamada · falta de luz"):
- chamados próximos nas últimas horas, pesando mais os mais perto;
- vulnerabilidade × categoria: acamado ou dependente de aparelho em falta de luz, mobilidade reduzida em enchente ou alagamento;
- tempo desde a última visita (inconclusivo sobe na fila).

**Amanhã (modelo de previsão de verdade, só pitch).** Os relatos organizados pela IA viram o rótulo: a pessoa estava afetada (`precisa_ajuda` ou `removido`) ou não (`ok`). Com esses rótulos dá para treinar um modelo simples e explicável, como uma regressão logística, que aprende os pesos no lugar da escolha manual. Não dá para treinar com dado sintético e chamar de previsão. Sem relatos reais, o número seria inventado.

O ciclo para o pitch: **chamado → busca ativa → vídeo do voluntário → IA organiza e sugere → Defesa Civil decide → os dados melhoram a IA e a prioridade.**

## 6. O que entra no código e o que fica no pitch

| Item | Onde |
|---|---|
| Sugestão de decisão da IA após cada vídeo (com fallback por regra) | código |
| Guardar sugestão × decisão; correções entram no prompt; taxa de concordância | código |
| "Ninguém atendeu" → inconclusivo + nova visita | código |
| Webhook + busca por ponto e raio + chamado individual por pessoa | código |
| Raio por categoria | código, se der tempo |
| Prioridade por pontuação | código, se der tempo |
| Busca por rua ou bairro do GeoPelotas, mancha de inundação | pitch |
| Modelo de previsão treinado, ajuste fino do Qwen | pitch |
