# A IA no pitch: números e respostas

Fonte de tudo aqui: `geral/docs/avaliacao-ia.md` (teste de 12–13/12). Não arredondar para cima nem tirar os "simulados".

## Slide (1 só, na parte de inovação ou logo depois da demo)

Título: **A IA lê o relato do voluntário. A Defesa Civil decide.**

Visual: duas colunas, mesmo relato bagunçado em cima.

> "é... a dona Maria tá sem remédio... não, pera, remédio ela tem, é a comida que acabou. e a água tá entrando, tem que tirar ela"

| Só palavras-chave | Nossa IA |
|---|---|
| remédio ❌ · água ❌ · alimento ✅ · remoção (não viu) ❌ | alimento ✅ · remoção ✅ |

(Saída real dos dois para esse texto, conferida em 13/12 ~00h.)

Rodapé com 3 números grandes:
- **93%** situação da casa certa (regras: 32%)
- **15 de 15** urgências sinalizadas
- **< 2 s** por relato, modelo aberto (Qwen3, Apache-2.0) rodando sem nuvem paga

Nota pequena: *148 relatos simulados (WhatsApp, áudio transcrito, relatos confusos), teste cego, McNemar p < 0,001.*

## Fala (15–20 s)

"Voluntário na chuva não preenche formulário: manda áudio ou mensagem do jeito que dá. A nossa IA transforma isso em situação, necessidades e urgência. Testamos com 148 relatos simulados, escritos sem ver o nosso prompt: ela acerta a situação da casa em 93% das vezes, contra 32% de um sistema de palavras-chave, e sinalizou todas as urgências. E ela só sugere: quem decide é a Defesa Civil, vendo o relato original do lado."

## Perguntas prováveis da banca

- **"Os relatos são reais?"** Não, são simulados, em três estilos (WhatsApp, áudio transcrito, relato confuso), escritos por geradores que não viram o prompt e rotulados duas vezes de forma independente. O próximo passo é validar com relatos reais dos NUPDECs.
- **"E quando a IA errar?"** Ela só sugere; o painel mostra o relato original. Se a IA cair, regras assumem na hora (o sistema nunca fica sem resposta). Para urgência erramos de propósito para o lado do alarme: IA **ou** palavra de risco marca urgente.
- **"Ela já errou alguma urgência?"** Sim, uma: falta de ar com concentrador de oxigênio sem bateria. Foi por isso que criamos a rede de segurança por palavra-chave; depois disso, 15 de 15. (Honesto: esse 15/15 veio depois do ajuste; a IA sozinha fez 14/15.)
- **"Por que não usar o ChatGPT?"** O edital exige software livre sem componente pago. Qwen3 é Apache-2.0, roda em servidor próprio da prefeitura, e o dado do cidadão não sai de lá.
- **"Quanto custa rodar?"** O modelo oficial (`qwen3:4b`) roda em servidor comum sem GPU [custo de infraestrutura: confirmar]. O teste usou o `qwen3:8b` em GPU; o 4b ainda não foi medido.
- **"Como vocês sabem que não decoraram os exemplos?"** O prompt foi congelado antes do teste e os relatos foram escritos por quem não viu o prompt. Nos casos usados para ajustar o prompt, 94%; nos cegos, 93% na situação e 76% no relato inteiro certo.

## Não dizer
- "A IA acerta 100%" ou "nunca erra".
- "Testado com relatos reais".
- Número sem a palavra "simulados".
