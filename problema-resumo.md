# Problema: resumo

Fontes: áudio da abertura (12/12, organização e Diego da Defesa Civil) e `problema.txt` (conversa com mentores e representantes). Transcrição do áudio em `audiotexto.md`. O áudio tem muito ruído, então números e datas são aproximados.

## Tema (2ª edição do Hackapel)
**Pelotas Resiliente: tecnologia para prevenir ou mitigar os efeitos dos eventos climáticos.**

Pergunta oficial: como desenvolver soluções tecnológicas que fortaleçam a resiliência de Pelotas diante dos eventos climáticos, com foco em **prevenção, mitigação de impactos e transparência na aplicação dos recursos destinados à recuperação**?

1. **Transparência:** ampliar a rastreabilidade e a transparência na aplicação dos recursos públicos (e privados) destinados à recuperação de áreas e infraestrutura atingidas.
2. **Antecipação:** usar dados históricos e informações meteorológicas para antecipar e reduzir danos à população e à infraestrutura do município.
3. **Informação:** melhorar a organização e a disseminação de informações durante e depois dos eventos, facilitando a resposta da população **e do poder público**, inclusive sem energia elétrica ou sem internet.

Na abertura disseram que os eventos vão ser cada vez mais frequentes e intensos.

## Contexto
- Pelotas é a "cidade das águas", cercada pela Laguna dos Patos e pelo Canal São Gonçalo. A margem inteira é área de risco para eventos extremos (ex.: enchente de 2024).
- As comunidades **ribeirinhas, periféricas e mais pobres** são as mais atingidas.
- O pedido da organização: dar aos gestores um jeito de **juntar informação, processar e agir mais rápido**. Tem que escalar e servir aos dois lados: população e poder público.
- O cliente principal é a **Defesa Civil**.

## O problema, segundo a Defesa Civil
Tem muita informação, mas **ninguém consegue dizer onde e quando vem o próximo evento**: a próxima supercélula, o próximo tornado, quais pontos vão alagar. O trabalho deles é **acompanhar, comunicar, reagir e preparar**.

| Fase | Foco? | O que entra |
|---|---|---|
| Antes | **Sim** | Prevenção, preparação, monitoramento, planejamento, alertas |
| Durante | Não | "Não tem o que fazer" |
| Depois | **Sim** | Recuperação, reconstrução, redução de riscos futuros |

Frase deles: **quanto melhor a preparação, maior a capacidade de reduzir riscos.**

**Setores:**
- **Monitoramento e capacitação:** conversa com universidades, organiza demandas e cuida da participação popular.
- **Riscos e desastres:** planeja sempre para o pior e deixa planos prontos para acionar.
- **Administrativo e gabinete.**

Os setores trabalham integrados.

## O que eles já usam
- **WhatsApp:** foi o canal mais rápido nos últimos eventos. **Não é para substituir**, e sim integrar (alertas automáticos, talvez IA lendo as conversas).
- **Rede de monitoramento da Defesa Civil RS:** sensores no estado inteiro (chuva, vento, nível dos rios). Usar **dados históricos e em tempo real**.
- **Agentes mirins e NUPDECs:** população mobilizada para prevenir e se preparar.

## Casos contados na abertura
- **Agosto, tornado e granizo:** uma supercélula trouxe tornado e granizo, com cerca de mil ocorrências no mês. A previsão não acertou o lugar e a hora exatos. O granizo destruiu telhados e lavouras, com impacto econômico.
- **Enxurrada no WhatsApp:** ~2 mil mensagens em 4 horas. Isso **já está sendo tratado com a Coinpel**, então não é para a gente.
- **Entrega de telhas:** telha é pesada, cada casa precisa de uma quantidade, o caminhão tem limite de carga e são muitos endereços. É problema de dados e logística (carga, rota, ordem). E **tem que ser justo**: usar o CadÚnico para começar pelas áreas mais vulneráveis, e a pessoa precisa saber que está na fila e não vai perder a vez.
- **Setembro, falta de energia:** sem luz, as estações de bombeamento pararam e faltou água. Quem depende de oxigênio precisa de energia e da entrega de cilindros. Lição deles: a cidade é complexa e tecnológica, mas sensível. Cai uma estrutura e as outras caem junto.

## Ideias que apareceram
| Ideia | Objetivo | Resumo |
|---|---|---|
| Mapa colaborativo de alagamentos | 2 e 3 | A população registra pontos de alagamento e risco, no molde do "Alerta Animal". |
| Fila justa de entrega (telhas) | 1 | Prioridade por vulnerabilidade (CadÚnico), rota econômica, 1 entrega por veículo, e a pessoa vê sua posição na fila. |
| Prioridade na falta de energia | 3 | Priorizar hospitais e quem usa oxigênio. Informar a ordem de retorno e mostrar o serviço chegando aos locais mais vulneráveis. |
| Canal com especialistas | 3 | Orientação sobre granizo, lavouras etc. Fórum de perguntas e respostas **e** canal direto por texto. |
| Alertas automáticos via WhatsApp | 2 e 3 | Usar o canal que já funciona, alimentado pelos dados dos sensores. |

## Mentores e representantes
- **Mentores:** dev, gestão de projetos, ideias e inovação. Perguntar direto: "pode usar X?", "como faria X?", "o que acha de Y?".
- **Representantes:** Defesa Civil (riscos e desastres; monitoramento, capacitação e participação popular).
- **Sempre perguntar como eles lidam com o problema hoje.**

## Perguntas para levar
- A rede de sensores da Defesa Civil RS tem histórico ou API aberta?
- Como é montada hoje a lista de quem recebe telha, e quem decide a ordem?
- Eles sabem hoje quem depende de oxigênio ou de energia em casa?
- Como funcionam os grupos de WhatsApp (quem está neles, quantos são, quem manda alerta)?
