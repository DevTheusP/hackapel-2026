# Resumo do trabalho: Pelotas Resiliente

Anotações da conversa com os representantes do tema, organizadas. Base: `problema.txt`.

## Eixo
**Pelotas Resiliente: tecnologia para prevenir ou mitigar os efeitos dos eventos climáticos.**

- Pelotas é a "cidade das águas": cercada por água e castigada pelo clima.
- Público principal: comunidades periféricas e ribeirinhas, em situação de emergência climática no município.
- Cliente principal: a **Defesa Civil** (servidor público).
- O pedido: dar aos gestores um jeito de juntar informação, processar e agir mais rápido. Tem que escalar e servir tanto à população (principalmente a mais pobre) quanto ao administrador público.

## Os 3 objetivos do eixo
1. Ampliar a **rastreabilidade e a transparência** na aplicação dos recursos públicos destinados à recuperação de áreas e infraestrutura.
2. Usar **dados históricos meteorológicos** para antecipar e reduzir danos à infraestrutura e à população.
3. Melhorar a **organização e a divulgação de informações** durante e depois dos eventos, inclusive para quem está sem energia elétrica ou sem internet.

## Why / How / What
- **Why (problema):** ninguém consegue prever qual será o próximo evento climático de impacto nem quando ele chega. Onde vai ser a próxima supercélula, o próximo tornado, quais pontos vão alagar. Hoje a Defesa Civil precisa acompanhar, comunicar, reagir e preparar, e falta ferramenta para isso.
- **How:** participação popular + dados (históricos **e** em tempo real) + IA, encaixado no que a Defesa Civil já usa (principalmente WhatsApp).
- **What:** ainda a definir. Ver "Ideias que apareceram".

## Como a Defesa Civil funciona
**3 setores:**
- Monitoramento e capacitação
- Riscos e desastres
- Administrativo e gabinete

**Ciclo do desastre:**

| Fase | Foco? | O que entra |
|---|---|---|
| Antes | **Sim** | Prevenção, preparação, monitoramento, planejamento, alertas |
| Durante | Não | "Não tem o que fazer" |
| Depois | **Sim** | Recuperação, reconstrução, redução de riscos futuros |

Frase deles: **quanto melhor a preparação, maior a capacidade de reduzir riscos.**

## O que eles já usam
- **WhatsApp**, e muito. **Não é para substituir.** A ideia é integrar: alertas automáticos e, quem sabe, IA (RAG) lendo as conversas em grande volume.
- **Agentes mirins** e **NUPDECs**: projetos comunitários, a população mobilizada para prevenir e se preparar para desastres.
- **Rede de monitoramento meteorológico da Defesa Civil RS**: sensores em tempo real e nível dos rios em todo o estado. Usar o histórico, se existir. Variáveis: vento, chuva, nível dos rios, supercélulas e eventos vindo para Pelotas ou já na cidade.

## Ideias que apareceram
| Ideia | Objetivo | Resumo |
|---|---|---|
| Mapa colaborativo de alagamentos | 2 e 3 | A população registra pontos de alagamento e riscos, nos moldes do Alerta Animal. Participação popular. |
| Fila justa de entrega de telhas | 1 | Telha é pesada e difícil de distribuir (rotas, veículos, tempo). Começar pelos **mais vulneráveis** (economicamente e afetados), 1 entrega por veículo, rota mais econômica. A pessoa precisa **ver que está na lista e em que posição**, para ter certeza de que vai receber. |
| Prioridade na falta de energia | 3 | Quem usa oxigênio depende de energia e da entrega de cilindros. Priorizar hospitais e esses endereços. Informar a população sobre a ordem de volta da energia e mostrar o serviço público chegando aos locais mais vulneráveis. |
| Canal com especialistas (granizo e outros) | 3 | Granizo atinge plantas, árvores e lavouras, com impacto econômico. Dois formatos: fórum de perguntas e respostas **e** canal direto por texto. |
| Alertas automáticos via WhatsApp | 3 | Usar o canal que já funciona, sem trocá-lo. |

**Descartada:** processar 2 mil mensagens em 4 horas com IA. A COINPEL já está cuidando disso, então não faz sentido a gente fazer.

## Mentores e representantes
- **Mentores:** dev, gestão de projetos, ideias, inovação. Chamar e perguntar direto: "pode usar X?", "como você faria X?", "o que acha de Y?".
- **Representantes do tema:** gente da Defesa Civil, de riscos e desastres e de monitoramento, capacitação e participação popular.
- **Sempre perguntar como eles já lidam com o problema hoje.**

## Perguntas para levar (sugestão)
- A rede de sensores da Defesa Civil RS tem histórico ou API aberta que a gente possa usar?
- Como a lista de quem recebe telha é montada hoje, e quem decide a ordem?
- Eles sabem hoje quem depende de oxigênio ou de energia em casa? Como?
- Como funcionam os grupos de WhatsApp (quem está, quantos, quem manda os alertas)?
