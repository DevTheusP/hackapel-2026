# A IA no pitch: números e respostas

Fonte de tudo aqui: `geral/docs/avaliacao-ia.md`, seção "Visitas de busca ativa" (teste de 13/12 ~05h30: fala do vídeo da visita → resumo). Os números do teste antigo (93%, 15 de 15, relatos de WhatsApp) **não valem mais**. Não arredondar para cima nem tirar os "simulados".

**Mudança de 13/12 ~08h:** a IA **não sugere mais a decisão** do chamado. Quem decide é o voluntário que foi até a casa (resolvido, não resolvido → encaminhado à Defesa Civil, ou inconclusivo). O número "88% de decisão sugerida" **saiu do pitch**; usar só os números do resumo abaixo.

## Slide (1 só, logo depois da demo)

Título: **O voluntário decide na porta. A IA resume o vídeo para a Defesa Civil.**

Visual: a fala transcrita do vídeo em cima e o resumo da IA embaixo (situação, necessidades, urgência), com o resultado que o voluntário escolheu ao lado.

> "a dona Geni tá tá precisando de luz o aparelho de oxigênio dela parou [inaudível] tá usando o cilindro pequeno"

Rodapé com 3 números grandes:
- **85%** necessidades certas (palavras-chave: 60%)
- **19 de 19** urgências marcadas
- **~3 s** por visita, modelo aberto (Qwen3, Apache-2.0), sem nuvem paga

Nota pequena: *150 falas de visita simuladas (transcrição limpa, com ruído e visita confusa), teste cego, McNemar p < 0,001. Situação da pessoa: 79% × 46%.*

## Fala (15–20 s)

"O voluntário não preenche formulário: grava um vídeo de um minuto na porta e diz se resolveu, se precisa da Defesa Civil ou se não conseguiu ver a pessoa. Quem decide é quem esteve lá. A IA transcreve o vídeo e resume para a Defesa Civil: como a pessoa está, o que falta e se é urgente. Testamos com 150 falas de visita simuladas: ela acerta o que falta em 85% das vezes, contra 60% de um sistema de palavras-chave, e marcou todas as 19 urgências."

## Perguntas prováveis da banca

- **"Os relatos são reais?"** Não, são falas simuladas de visita em três estilos (transcrição limpa, transcrição com ruído de chuva e vento, visita confusa), escritas por um gerador que não viu o prompt e rotuladas duas vezes às cegas. O próximo passo é validar com vídeos reais dos NUPDECs.
- **"E quando a IA errar?"** Ela só sugere; o painel mostra o vídeo e a transcrição. A maioria dos erros é para o lado seguro: 14 pessoas que estavam bem ficaram como "manter aberto" e a Defesa Civil conclui com um clique. Erro perigoso (devia ficar aberto e ela sugeriu concluir): 1 em 69, e depois do teste fechamos esse caso numa trava: se a IA e as palavras-chave apontam uma falta, ela não pode sugerir concluir.
- **"E urgência?"** 19 de 19 mantidas abertas. Erramos de propósito para o lado do alarme (IA **ou** palavra de risco): 15 falsos alarmes, quase todos falas como "achei que ela tava passando mal, mas era susto". Prefiro a Defesa Civil olhando um caso a mais do que perdendo um.
- **"E se a IA cair?"** Regras assumem na hora e o sistema nunca fica sem resposta. É a coluna "palavras-chave" do slide: funciona, mas acerta 57%.
- **"Por que não usar o ChatGPT?"** O edital exige software livre sem componente pago. Qwen3 é Apache-2.0, roda em servidor próprio da prefeitura, e o dado do cidadão não sai de lá.
- **"Quanto custa rodar?"** O teste usou o `qwen3:8b` numa GPU do Colab; o `qwen3:4b` da instalação sem GPU ainda não foi medido neste escopo [custo de infraestrutura: confirmar].
- **"Quem rotulou?"** Dois rotuladores independentes seguindo regras escritas antes. Honesto: são instâncias de IA, não pessoas, e concordaram quase sempre (kappa ≥ 0,98), mais do que duas pessoas concordariam. Rotulagem humana de uma amostra é o próximo passo.

## Não dizer
- "A IA acerta 100%" ou "nunca erra".
- "Testado com relatos reais".
- Número sem a palavra "simulados".
- Os números antigos (93%, 15 de 15): eram de outro escopo.
