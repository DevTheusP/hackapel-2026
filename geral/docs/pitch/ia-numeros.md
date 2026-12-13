# A IA no pitch: números e respostas

Fonte de tudo aqui: `geral/docs/avaliacao-ia.md`, seção "Visitas de busca ativa" (teste de 13/12 ~05h30, escopo atual: fala do vídeo da visita → resumo + decisão sugerida). Os números do teste antigo (93%, 15 de 15, relatos de WhatsApp) **não valem mais**. Não arredondar para cima nem tirar os "simulados".

## Slide (1 só, logo depois da demo)

Título: **A IA ouve a visita e sugere o próximo passo. A Defesa Civil decide.**

Visual: a fala transcrita do vídeo em cima e duas colunas embaixo.

> "a dona Geni tá tá precisando de luz o aparelho de oxigênio dela parou [inaudível] tá usando o cilindro pequeno"

| Só palavras-chave | Nossa IA |
|---|---|
| Inconclusivo: "não dá para confirmar a situação" ❌ | Manter em andamento: "precisa de energia para o aparelho de oxigênio" ✅ |

(Saída real dos dois para essa fala, caso v089 do teste.)

Rodapé com 3 números grandes:
- **88%** decisão sugerida certa (palavras-chave: 57%)
- **19 de 19** urgências mantidas abertas
- **~3 s** por visita, modelo aberto (Qwen3, Apache-2.0), sem nuvem paga

Nota pequena: *150 falas de visita simuladas (transcrição limpa, com ruído e visita confusa), teste cego, McNemar p < 0,001.*

## Fala (15–20 s)

"O voluntário não preenche formulário: grava um vídeo de um minuto na porta. A IA transcreve, entende como a pessoa está e sugere o que fazer com o chamado: concluir, pedir nova visita ou manter aberto. Testamos com 150 falas de visita simuladas, escritas sem ver o nosso prompt: ela acerta a sugestão em 88% das vezes, contra 57% de um sistema de palavras-chave, e manteve abertas todas as 19 urgências. E ela só sugere: quem decide é a Defesa Civil, com o vídeo do lado."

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
