# Como tirar nota máxima, critério por critério

Base: rubricas reais (Hacker Cidadão/Prefeitura do Recife, YC, Sequoia, Kawasaki) + notas de jurados. O que é inferência está marcado.
O edital (item 9.7) diz que "são excluídas a menor e a maior pontuação de cada avaliador". A redação é **ambígua** (pode ser por critério dentro de cada jurado, ou entre jurados). Em qualquer leitura, notas extremas somem: **um fã não salva e um crítico não derruba**. Cada bloco do pitch deve convencer um perfil: gestor (economia e rotina), educação/inovação (impacto e novidade), técnico (funciona de verdade) e patrocinador (negócio). *(inferência)*

Modelo mental mais próximo: o hackathon municipal do Recife usa critérios quase iguais: potencial de resolver o problema **e economia para a administração pública**, usabilidade, viabilidade econômica. O pitch lá mostra nome, solução, **bases de dados usadas**, por que é inovador e a **demo executando**.

## 1. Resolve um problema (20)
- **Procuram:** encaixe explícito no desafio do edital; dor concreta de servidor ou cidadão de Pelotas, com número e economia para a prefeitura; "como se resolve hoje?".
- **Fazer:**
  1. Abrir com: "Para [servidor/cidadão], [processo] leva [N dias/R$]; nós reduzimos para [Y]."
  2. Mostrar o processo atual (papel, planilha, fila) e o novo, uma imagem de cada.
  3. Citar o desafio do edital pelo nome.
  4. Quantificar (volume, horas de servidor, custo). Se for estimativa, dizer que é.
- **Derruba:** problema genérico ("a burocracia é lenta"); "usamos IA porque é IA"; problema e solução desconectados.

## 2. Inovação, "algo diferente que exerce impacto" (20)
- **Procuram:** diferente do que já existe na prefeitura ou no mercado **e** com impacto mensurável; pedem a "razão pela qual é inovadora".
- **Fazer:**
  1. Um slide e uma frase de "existe hoje × nós fazemos diferente". Não é "usa IA": é "a IA faz [tarefa] que hoje um servidor faz à mão".
  2. Responder "por que agora?" (LLMs baratos, dados abertos, lei ou decreto recente).
  3. Cruzar bases que normalmente não conversam.
  4. Dizer qual parte é a novidade, mesmo que seja uma só.
- **Derruba:** chatbot genérico; "Uber de X"; inovação sem impacto; jargão e exagero.

## 3. Protótipo utilizável e testável (15)
- **Procuram:** um fluxo ponta a ponta rodando ao vivo; demo que roda vence projeto ambicioso só em slide.
- **Fazer:**
  1. **Um** caminho feliz completo funcionando ao vivo cedo; depois só polir.
  2. Dados pré-carregados e realistas de Pelotas (bairros, secretarias); formulários pré-preenchidos.
  3. Deixar a banca testar (QR code para o protótipo no ar ou um jurado digita um caso).
  4. Mostrar o **resultado da IA** (classificação, resumo, priorização), não a arquitetura.
- **Derruba:** demo de telas estáticas; perder tempo em diagrama de arquitetura; fluxo inacabado à mostra; ser vago sobre o que foi feito no evento; dizer "nada quebra".

## 4. Escalabilidade (15)
- **Procuram:** serve a outros municípios e secretarias sem reescrever; caminho para vender.
- **Fazer:**
  1. Dar o número: RS tem 497 municípios, Brasil ~5.570. Mesmo produto trocando só configuração e dados.
  2. Mostrar uma segunda aplicação da mesma engine ("hoje Saúde, amanhã Obras e Educação").
  3. Preferir modelo que replica barato (SaaS, padrão, selo) a modelo que depende de adesão de dois lados (marketplace). É o conselho do ganhador de 2025.
  4. Citar o caminho de compra pública: **CPSI** do Marco Legal das Startups (LC 182/2021). **Confirmar valores antes de citar** (os tetos variam entre fontes).
- **Derruba:** depender de integração com um sistema legado específico de Pelotas; só mercado top-down (preferir bottom-up: preço × clientes); escalar exigindo mão de obra proporcional.

## 5. Pitch de 5 min (15)
- **Procuram:** tempo cumprido; necessidade, solução e inovação explícitas; clareza. Repetir 3 ou 4 pontos memoráveis no fim.
- **Fazer:**
  1. 1ª frase: o que fazem e para quem. Ensaiar os 30 s iniciais em voz alta.
  2. **Um** apresentador principal; outro opera a demo.
  3. Slides com imagem e poucas palavras (o edital desaconselha texto): uma ideia por slide, 5 a 7 slides, fonte grande.
  4. Falar devagar, com pausas. Ensaio **cronometrado pelo menos 5 vezes**, fechar em **4:40**.
  5. Nomear os blocos em voz alta ("O problema…", "Nossa solução…", "O que é novo…") para o jurado marcar a ficha.
- **Derruba:** abrir com história ou tamanho de mercado; passar do tempo; ler o slide; gráfico complexo; screenshot ilegível; vários apresentadores trocando.

## 6. Viabilidade e modelo de negócio (10)
- **Procuram:** quem paga, quanto, por qual instrumento, quanto custa operar a IA.
- **Fazer:**
  1. Modelo simples: assinatura por município, faixa por população, com custo de IA por atendimento.
  2. ROI: horas de servidor economizadas × custo/hora contra o preço.
  3. Como se contrata: CPSI, piloto ou parceria com a COINPEL.
  4. LGPD e operação em 1 frase: onde ficam os dados, anonimização, quem mantém.
- **Derruba:** "vamos vender anúncio"; ignorar custo de IA; ignorar que prefeitura compra por licitação.

## 7. Título (4)
- Nome + subtítulo de uma linha: **"[Nome]: [verbo] [o quê] para [quem]"**. O 1º slide é só isso.
- Derruba: nome bonito e opaco, sem descritor. Pontos baratos de perder.

---

## Pitch de 5:00 (roteiro-base)
| Tempo | Bloco | Falar | Mostrar |
|---|---|---|---|
| 0:00–0:20 | Título + frase-âncora | "Somos X. Fazemos Y para Z." | Nome e subtítulo |
| 0:20–1:05 | **Necessidade** | Personagem real, processo atual, 1–2 números, desafio do edital | Processo atual + número grande |
| 1:05–1:35 | **Solução** | O que muda, em uma frase | Antes → depois |
| 1:35–3:00 | **Demo ao vivo** | Narrar o caso do personagem, sem falar de código | Fluxo real com dado de Pelotas |
| 3:00–3:30 | **Inovação** | "Existe hoje × nós" e o "por que agora" | Comparativo visual |
| 3:30–4:10 | Escala + negócio | Outras secretarias e municípios, preço, ROI, CPSI | Mapa RS/Brasil + 1 número de ROI |
| 4:10–4:40 | Impacto e próximos passos | Piloto de 90 dias em Pelotas | Linha do tempo |
| 4:40–5:00 | Fecho | Repetir os 3 pontos e o nome | Slide do título |

## 8 perguntas difíceis (respostas-modelo; troquem X/Y/Z por números reais)
1. **"A IA erra. E quando errar?"** Humano no ciclo: a IA sugere, o servidor decide. Mostramos a confiança e registramos as correções.
2. **"E a LGPD?"** Só dados necessários e anonimizados, base legal de execução de política pública (art. 7º, III). Pode rodar na infraestrutura da COINPEL.
3. **"Quanto custa rodar?"** R$ X por atendimento, R$ Y/mês para Pelotas; economiza Z horas de servidor, que valem W. (Conta pronta antes.)
4. **"Como a prefeitura contrata?"** Piloto via CPSI (LC 182) ou parceria; se der certo, fornecimento sem nova licitação.
5. **"Por que isso não existe?"** O custo dos modelos caiu, os dados X ficaram abertos, as soluções atuais são caras ou genéricas.
6. **"O que fizeram aqui × o que já tinham?"** Transparência total: "Tudo que roda foi feito nas 36 h; mockamos só X."
7. **"O que quebra primeiro?"** "A integração com o sistema Y, que simulamos. O próximo passo é a API."
8. **"E se o servidor não quiser usar?"** Fica dentro do fluxo que ele já usa, economiza tempo dele, treinamento de 15 min.

## Demo ao vivo: plano B
- **Vídeo de 60–90 s** do fluxo gravado aberto em outra aba; narrar ao vivo se precisar.
- **Hotspot próprio.** Não depender do wi-fi do evento.
- Respostas de IA **cacheadas** ou modo "demo" com seed fixa; pré-preencher o que der.
- Plano C: screenshots em sequência dentro do deck.
- Se falhar: uma frase calma ("vou mostrar a gravação do mesmo fluxo") e seguir.
- Ensaio geral no notebook e cabo que vão usar; zoom do navegador em 125–150%; logins abertos, abas na ordem, notificações desligadas. *(inferência)*

## Fontes
- Recife, Regulamento Hacker Cidadão 13.0: hackercidadao.recife.pe.gov.br (PDF do regulamento)
- YC, Guide to Demo Day Pitches: ycombinator.com/blog/guide-to-demo-day-pitches
- YC, How to Design a Better Pitch Deck: ycombinator.com/blog/how-to-design-a-better-pitch-deck
- Sequoia, Writing a Business Plan: sequoiacap.com/article/writing-a-business-plan
- Kawasaki, regra 10/20/30: guykawasaki.com/the_102030_rule
- Notas de um ano julgando hackathons: dev.to/kurbaitaev/what-judges-actually-score-notes-from-a-year-of-hackathon-judging-3p4l
- CPSI/LC 182/2021: portal.tcu.gov.br (CPSI), effecti.com.br/contrato-publico-startup-cpsi
- GovHack: govhack.org/?p=1164
- Dicas de demo: angelhack.com/blog/10-tips-to-help-you-rock-your-next-hackathon-demo
