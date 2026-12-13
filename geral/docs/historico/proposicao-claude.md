# Proposição (Claude)

Base: PDF do desafio (`conteudos-dia/`), `problema-resumo.md`, `resumo-trab.md`, `geral/docs/pitch/criterios.md` e `geral/hackapel-resumo/GUIA_HACKAPEL_2026.md`. Atores e dores estão em `atores.md`.

## O que a organização deixou claro (PDF do desafio)
- **A pergunta deles:** "Como usar dados e tecnologia para que a Defesa Civil **saiba antes quem será atingido, avise a tempo e mantenha os serviços essenciais funcionando**?" A sequência é Prevenir → Alertar → Responder → Recuperar.
- **A dica mais forte:** a água da lagoa leva **7 a 10 dias** para chegar a Pelotas, e os modelos da FURG e da UFPel previram 2024. O PDF fecha com: "usar esses dias para avisar **a pessoa certa, na rua certa**".
- **O kit de dados:** 11 arquivos com 191.829 endereços do IBGE, áreas alagadas em 2024, cotas de 0–2 m e 2–4 m, UBS, escolas e hospitais. Quem ignorar o kit perde em "resolve o problema". Quem fizer só um mapa empata com as outras 9 equipes.
- **Lacunas que eles mesmos apontam:**
  - endereço não é pessoa: não diz quem é idoso ou quem usa oxigênio;
  - faltam abrigos oficiais;
  - alagamento por esgoto ou banhado "não aparece no satélite, quem viu foi o morador, com foto".
- **Número pronto para o pitch:** cada R$ 1 investido em previsão evita **R$ 18 a 41 em perdas** (ANA 2025). 85% das casas abaixo de 4 m dependem do dique.

## Ideia proposta
A previsão já existe. O que falta é transformar "o canal vai a 2,8 m em 6 dias" em ação. A proposta é um painel para a Defesa Civil:

1. **Entrada:** o nível previsto (um controle deslizante, ou o dado do modelo). O sistema cruza com o kit e mostra quais ruas e casas ficam abaixo da cota e quantas dependem do dique.
2. **Plano:**
   - ordem de aviso, começando pelos mais vulneráveis, com um cadastro voluntário feito pelos agentes e NUPDECs;
   - escola fora de risco mais próxima como abrigo;
   - qual UBS fecha e qual assume o atendimento.
3. **IA:**
   - escreve os alertas por rua para WhatsApp ou SMS e gera listas impressas para os agentes, o que cobre o objetivo 3 (sem internet);
   - classifica a foto que o morador manda (lagoa, esgoto, banhado ou chuva), cobrindo o ponto cego do satélite.

- **Escala:** o cadastro de endereços do IBGE (CNEFE) existe para os 5.570 municípios. Basta trocar a cota e o mapa de risco.
- **Telhas e falta de energia:** ficam no slide "a mesma engine resolve também" (objetivo 1), não no MVP.

**Por que essa:** responde à pergunta literal deles, usa o kit e tem uma demo que se entende em 10 segundos (você arrasta o nível e o mapa acende). Também não compete com o WhatsApp nem com a Coinpel.

## Decisão em aberto
Nas anotações, o problema central é "ninguém consegue prever o próximo evento". O PDF diz o contrário para a cheia: há 7 a 10 dias de aviso. A imprevisibilidade vale para supercélula e granizo, que não têm nenhum dado no kit.

**Vamos atacar a cheia da lagoa** (previsível, com o kit, objetivos 2 e 3) **ou o temporal com granizo** (imprevisível, sem dados, telhas, objetivo 1)?
