# A IA no pitch: onde ela entra e como falar

**A única IA do FarolPel é o boletim público**, escrito a partir dos dados das visitas registradas pelos voluntários no app (RF17). O registro da visita (vídeo ou texto) não passa por IA. Números de avaliações antigas de IA **não descrevem o produto: não usar no pitch**.

## O que a IA faz (em uma frase)
Depois dos eventos, o sistema conta o que aconteceu nas visitas e uma IA local e aberta transforma esses números num boletim em linguagem simples para a população. Antes de publicar, o sistema confere cada número e cada nome de bairro do texto.

## Slide (1 só, logo depois da demo)

Título: **Quem foi decide. A IA explica o resultado para a cidade.**

Visual: à esquerda, os números calculados pelo sistema (resolvidos, encaminhados, sem ver a pessoa, o que mais faltou, zonas). À direita, o boletim da página pública com o selo "Texto escrito por IA local e aberta, conferido pelo sistema". Embaixo, a trava: "número ou bairro que não existe nos dados → o texto da IA é descartado e vale o texto do sistema".

Rodapé:
- Modelo aberto (Qwen3, Apache-2.0) rodando no servidor da própria plataforma, sem nuvem paga
- A IA só reescreve fatos que o código calculou: não inventa número
- Página renderizada no servidor: quem abre já vê o resultado

## Fala (15–20 s)

"Quem decide a visita é o voluntário que esteve na porta, não uma máquina. A IA entra depois: ela pega os números das visitas registradas pelos voluntários no app e escreve para a população, em linguagem simples, o que aconteceu no bairro. E ela não pode inventar: o sistema confere cada número e cada bairro do texto; se algum não existir nos dados, o texto da IA é descartado e vale o do sistema."

## Perguntas prováveis da banca

- **"Por que a IA não lê o registro da visita?"** Quem esteve na porta sabe melhor como a pessoa está, e a Defesa Civil vê o registro. A IA fica onde ela não decide nada sobre uma pessoa: transformar números públicos em texto.
- **"E se a IA errar?"** Ela só reescreve fatos que o código já calculou, e a conferência descarta texto com número ou bairro que não existe nos dados. No teste local com o modelo menor (`qwen3:1.7b`), o boletim acertou os números mas citou um bairro sem visitas; por isso a conferência passou a checar também os bairros e o padrão subiu para `qwen3:4b`.
- **"Quantas vezes o texto da IA é aceito?"** Ainda não medimos [confirmar]. O que garantimos é que nada fora dos dados é publicado.
- **"E se a IA cair?"** A página continua no ar com o texto escrito pelo próprio sistema, com os mesmos números.
- **"Por que não usar o ChatGPT ou o LM Studio?"** O edital exige software livre sem componente proprietário. Qwen3 é Apache-2.0 e o Ollama é MIT; o LM Studio é fechado. O boletim só usa totais: nenhum nome, endereço ou vídeo vai para a IA.
- **"Quanto custa rodar?"** O `qwen3:4b` roda em CPU num servidor comum [custo de infraestrutura: confirmar].

## Não dizer
- Que a IA lê, assiste ou resume o registro da visita: ela não faz isso.
- Os números 85%, 79%, 88% ou 19 de 19: não descrevem o produto.
- "A IA decide" ou "a IA prioriza".
- "Testado com dados reais": a demo usa dados inventados.
