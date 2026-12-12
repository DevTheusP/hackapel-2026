# Ideias do MVP: Pelotas Resiliente

Resultado da discussão de 12/12. São 4 ideias principais: 2 para antes do evento climático e 2 para depois. Durante o evento, nada (a própria Defesa Civil diz que não há o que fazer).

## Contexto
- **Tema:** Pelotas Resiliente. **Cliente:** Defesa Civil de Pelotas, com 3 áreas: monitoramento e capacitação, riscos e desastres, administrativo e gabinete.
- **Foco:** temporal, microexplosão e granizo. A enchente não é tão recorrente.
- **Entrada de dados no pós:** a Coinpel já processa as mensagens do WhatsApp com linguagem natural. A gente entra **depois** desse ponto: os pedidos chegam estruturados (endereço, tipo, quantidade). No MVP, os pedidos são simulados nesse formato.

### O que aconteceu em agosto de 2026 (imprensa local)
- Granizo na noite de 27/08: **ao menos 700 casas** com telhado perfurado. Uma reportagem posterior fala em **936 famílias** atingidas (600 no Barro Duro, 336 na Z3). Ao menos 10 famílias desabrigadas.
- A entrega de telhas começou em 29/08 e o último lote do Barro Duro terminou em **11/09 às 2h**, 15 dias depois.
- Foram cerca de 6 mil telhas em agosto e **mais duas compras** (5 mil e 6 mil). A demanda **esgotou o estoque do fornecedor**.
- Começaram pelas famílias **previamente cadastradas** e priorizaram **idosos e pessoas com deficiência**.

Fontes: [A Hora do Sul 30/08](https://ahoradosul.com.br/conteudos/2026/08/30/prefeitura-distribui-telhas-apos-granizo-atingir-cerca-de-700-casas-em-pelotas/), [Radiocom 31/08](https://www.radiocom.org.br/2026/08/31/reconstrucao-apos-temporal-de-granizo-comeca-com-entrega-de-telhas-na-z3-e-no-barro-duro/), [Radiocom 09/09](https://www.radiocom.org.br/2026/09/09/entrega-de-telhas-a-familias-do-barro-duro-deve-terminar-ate-quinta-feira/), [Radiocom 14/09](https://www.radiocom.org.br/2026/09/14/voluntarios-ajudam-defesa-civil-a-distribuir-telhas-antes-de-nova-chuva-atingir-o-barro-duro/), [Acústica FM](https://acusticafm.com.br/temporal-de-granizo-deixa-ao-menos-10-familias-desabrigadas-em-pelotas/).

### O que já existe hoje (para não reinventar)
- **Alertas genéricos:** SMS 40199 (cadastro por CEP), cadastro por WhatsApp e Cell Broadcast (chega a todo celular da área de risco, mesmo sem cadastro). O alerta é **igual para todos**.
- Não encontramos nenhum alerta ou contato **personalizado** pela vulnerabilidade da pessoa.
- **PL 7201/25 e PL 1274/24** (aprovados em comissão, ainda não são lei) preveem que a Defesa Civil cadastre pessoas com deficiência em área de risco, com as necessidades de cada uma.

Fontes: [Estado do RS: cadastro de alertas](https://estado.rs.gov.br/como-se-cadastrar-para-receber-avisos-e-alertas-da-defesa-civil-no-celular), [NC News 01/11](https://ncnews.com.br/2026/11/01/defesa-civil-alerta-para-temporais-no-rs-alertas-chegam-pelo-celular/), [Brasil em Folhas 12/2026](https://brasilemfolhas.com.br/2026/12/comissao-aprova-inclusao-de-pessoas-com-deficiencia-na-gestao-de-desastres/).

---

## Antes do evento

### Ideia 1: aviso personalizado por vulnerabilidade
**Problema:** os alertas de hoje não são pessoais. A pessoa que usa oxigênio, o acamado e o idoso sozinho recebem o mesmo texto que todo mundo, quando recebem.

**Proposta:** quando chega um alerta oficial (Defesa Civil RS ou INMET) para uma área, o sistema cruza a área com os dados de vulnerabilidade e gera **um aviso individual**, de acordo com a necessidade específica de cada pessoa.

**Dados de vulnerabilidade:**
- **CadÚnico:** renda, composição da família, pessoa com deficiência.
- **Agentes de saúde (e-SUS):** acamados, idosos sozinhos, doentes crônicos.
- **Melhor em Casa:** pacientes com oxigênio e home care.
- **Concessionária de energia:** lista de quem depende de equipamento vital, se ela compartilhar.
- **Autocadastro e NUPDECs:** como complemento.

**Quem recebe:**
- a própria pessoa;
- o **contato de referência** dela (vizinho ou parente), que cobre quem não tem WhatsApp ou tem dificuldade de comunicação.

**Exemplo:**
- Para quem usa oxigênio: "Alerta de temporal no seu bairro nas próximas 6 h. Carregue o concentrador e deixe o cilindro reserva perto."
- Para o contato de referência de um acamado: "Alerta de temporal. O Seu João pode ficar sem energia. Combine quem vai verificar ele depois do temporal."

**IA:** um LLM local (Qwen3, Apache-2.0) escreve o aviso para cada perfil e situação. Fallback: template fixo por perfil.

**No MVP:** cadastro sintético de vulneráveis sobre endereços reais do kit, uma tela para marcar a área do alerta e a lista de avisos gerados.

### Ideia 2: previsão da necessidade de estoque por tipo de recurso
**Problema:** em agosto a prefeitura descobriu o tamanho da demanda comprando telha em três lotes, e o estoque do fornecedor esgotou. No pós já é tarde para comprar.

**Proposta:** usar o **histórico de eventos climáticos e da demanda que cada um gerou** para estimar, **antes** do evento, quanto ter em estoque de cada tipo de recurso: telha, lona, cesta básica, colchão, água e outros.

**Dados:**
- histórico de eventos (tipo, intensidade, época do ano, região);
- demanda de cada evento (quantidade de cada recurso pedida e entregue).

**IA:** modelo preditivo treinado no histórico, que estima a demanda por recurso.

**No MVP:** depende de existir histórico de demanda (ver perguntas). Sem ele, histórico sintético calibrado com os números públicos de agosto.

---

## Depois do evento

### Ideia 3: logística de caminhões e recursos
**Problema:** a prefeitura tem caminhões e recursos (telhas, lonas e outros). Depois do temporal é difícil saber:
- a melhor rota, com vias bloqueadas por árvore ou alagamento;
- quais recursos ela realmente tem disponíveis;
- o que colocar em cada caminhão, e se precisa dividir a carga em mais caminhões.

**Proposta:** a partir dos pedidos já estruturados (Coinpel), do estoque disponível e da frota (quantidade e capacidade de carga), o sistema monta:
- a **carga de cada caminhão**;
- a **quantidade de caminhões** necessária;
- a **rota** de cada um, evitando as vias bloqueadas.

**Mapa e rotas:** Leaflet com OpenStreetMap, ou Google Maps se o instrutor confirmar que pode (ver perguntas).

### Ideia 4: transparência do tempo de atendimento
**Problema:** quem pediu ajuda não sabe quando vai ser atendido. A Defesa Civil citou isso como dor ("a pessoa precisa saber que vai receber").

**Proposta:** a pessoa não vê a posição na fila, e sim **uma estimativa de quando vai ser atendida**, dividida por **categoria** de atendimento (telha, lona, árvore, cesta etc.).
- A estimativa sai do plano de logística da ideia 3: carga, caminhões e rotas.
- Exemplo: "Telhas para o Barro Duro: previsão entre quinta e sexta. Lona: amanhã."

**Quem usa:** a população consulta, e a Defesa Civil e o gabinete usam para prestar contas.

---

## Problemas por área da Defesa Civil
Na abertura, a Defesa Civil descreveu 3 áreas que trabalham integradas. As descrições abaixo vêm da fala da abertura e das conversas com os representantes. A divisão das tarefas entre as áreas é a nossa leitura [confirmar com a Defesa Civil].

### Monitoramento e capacitação
**O que faz:** acompanha a rede de monitoramento (sensores da Defesa Civil RS), conversa com as universidades, organiza as demandas e cuida da participação popular (NUPDECs, agentes mirins).

| Problema | Ideia que resolve |
|---|---|
| O alerta chega igual para todos e não considera quem é vulnerável | 1. Aviso personalizado |
| Não se sabe onde moram as pessoas vulneráveis (oxigênio, acamado, idoso sozinho) | 1. Aviso personalizado (cruza CadÚnico, Saúde e autocadastro) |
| Quem não tem WhatsApp ou tem dificuldade de comunicação fica sem aviso | 1. Aviso personalizado (contato de referência) |

### Riscos e desastres
**O que faz:** planeja sempre para o pior, deixa planos prontos para acionar e executa a resposta e a recuperação (entrega de telhas, lonas e outros recursos).

| Problema | Ideia que resolve |
|---|---|
| Só descobre o tamanho da demanda depois do evento, e o estoque não dá conta (em agosto foram 3 compras e o fornecedor esgotou) | 2. Previsão de estoque |
| Não sabe o que colocar em cada caminhão nem quantos caminhões usar | 3. Logística |
| Rota difícil depois do temporal, com vias bloqueadas e muitos endereços | 3. Logística |
| Entrega demorada (15 dias em agosto, até 2h da manhã no último lote) | 3. Logística |

### Administrativo e gabinete
**O que faz:** administração, compras e prestação de contas (prefeito, imprensa e população).

| Problema | Ideia que resolve |
|---|---|
| Comprar o estoque certo antes do evento, sem depender de compra emergencial | 2. Previsão de estoque |
| A população que pediu ajuda não sabe quando vai ser atendida | 4. Tempo de atendimento |
| Falta transparência sobre o atendimento e o uso dos recursos (objetivo 1 do desafio) | 4. Tempo de atendimento |

### Resumo: ideias × áreas
| Ideia | Quem opera | Quem é atendido |
|---|---|---|
| 1. Aviso personalizado | Monitoramento e capacitação | Pessoas vulneráveis e seus contatos de referência |
| 2. Previsão de estoque | Riscos e desastres, e o gabinete (compras) | A própria prefeitura |
| 3. Logística | Riscos e desastres | Famílias atingidas |
| 4. Tempo de atendimento | Gabinete (prestação de contas) | População que pediu ajuda |

## Como as 4 se ligam
1. **Antes:** os dados de vulnerabilidade geram o aviso individual (ideia 1).
2. **Antes:** o histórico gera o estoque recomendado (ideia 2).
3. **Depois:** o estoque, a frota e os pedidos geram o plano de caminhões (ideia 3).
4. **Depois:** o plano gera a estimativa de atendimento por categoria (ideia 4).

## Outras ideias discutidas, fora das 4 principais
- Previsão de onde cai o temporal: a Defesa Civil diz que não dá. Fora.
- Ordem de religação da energia: é obrigação da CEEE. A prefeitura pode mitigar (cilindro, gerador, caminhão-pipa) e mandar a lista de endereços críticos.
- Check-in depois do temporal ("tudo bem aí?"), com contato de quem não responder.
- Retroalimentação: previsto × ocorrido, linha do tempo e prestação de contas (objetivo 1).
- Mapa de ajuda entre moradores e relato de árvores e danos físicos.
- Triagem das mensagens do WhatsApp: já é da Coinpel.

---

## Perguntas para o instrutor e a Defesa Civil
Cada pergunta traz o contexto: por que perguntamos e o que já sabemos. Anote a resposta e quem respondeu.

Links das notícias citadas:
- **[HS 30/08]** [A Hora do Sul: Prefeitura distribui telhas após granizo atingir cerca de 700 casas](https://ahoradosul.com.br/conteudos/2026/08/30/prefeitura-distribui-telhas-apos-granizo-atingir-cerca-de-700-casas-em-pelotas/)
- **[RC 31/08]** [Radiocom: Reconstrução começa com entrega de telhas na Z3 e no Barro Duro](https://www.radiocom.org.br/2026/08/31/reconstrucao-apos-temporal-de-granizo-comeca-com-entrega-de-telhas-na-z3-e-no-barro-duro/)
- **[RC 09/09]** [Radiocom: Entrega de telhas no Barro Duro deve terminar até quinta](https://www.radiocom.org.br/2026/09/09/entrega-de-telhas-a-familias-do-barro-duro-deve-terminar-ate-quinta-feira/)
- **[RC 14/09]** [Radiocom: Voluntários ajudam a distribuir telhas antes de nova chuva](https://www.radiocom.org.br/2026/09/14/voluntarios-ajudam-defesa-civil-a-distribuir-telhas-antes-de-nova-chuva-atingir-o-barro-duro/)
- **[RS alertas]** [Estado do RS: como se cadastrar para receber alertas](https://estado.rs.gov.br/como-se-cadastrar-para-receber-avisos-e-alertas-da-defesa-civil-no-celular)
- **[PL]** [Brasil em Folhas: comissão aprova inclusão de pessoas com deficiência na gestão de desastres](https://brasilemfolhas.com.br/2026/12/comissao-aprova-inclusao-de-pessoas-com-deficiencia-na-gestao-de-desastres/)

### Gerais
**1. Que dados a Coinpel vai extrair das mensagens do WhatsApp (endereço, tipo de pedido, quantidade, urgência)? Podemos assumir esse formato como entrada?**
- *Contexto:* na abertura disseram que a triagem das cerca de 2 mil mensagens em 4 h já está sendo feita com a Coinpel, e o instrutor confirmou que a Coinpel trabalha no processamento das mensagens. A nossa ideia é entrar depois desse ponto. As ideias 3 e 4 partem dos pedidos já estruturados, então precisamos saber quais campos vêm prontos.
- *Resposta:*

**2. Podemos usar a API do Google Maps no produto, ou tem que ser só software livre (OpenStreetMap)?**
- *Contexto:* a Defesa Civil usa um mapa no Google My Maps. O item 7.4 do edital exige que o sistema rode "sem a necessidade de aquisição de qualquer biblioteca ou componente proprietário", e a API do Google exige chave e cobrança. Afeta as rotas da ideia 3.
- *Resposta:*

**2b. Qual área da Defesa Civil cuida de cada tarefa: alerta, cadastro de vulneráveis, compra e estoque, entrega e logística, atendimento à população?**
- *Contexto:* na abertura citaram 3 áreas (monitoramento e capacitação, riscos e desastres, administrativo e gabinete), mas não como as tarefas se dividem. Define o usuário de cada ideia (seção "Problemas por área da Defesa Civil").
- *Resposta:*

### Ideia 1: aviso personalizado
**3. Como vocês mandam o alerta hoje (grupo de WhatsApp, SMS 40199, Cell Broadcast, rádio)? Existe algum alerta diferente para pessoas vulneráveis?**
- *Contexto:* o Estado do RS tem alertas por SMS 40199, WhatsApp e Cell Broadcast, mas o texto é igual para todos **[RS alertas]**. Não encontramos nada personalizado por vulnerabilidade. Se já existir, a ideia 1 perde a novidade.
- *Resposta:*

**4. Que cadastro é esse das "famílias previamente cadastradas" de agosto? CadÚnico, cadastro da Defesa Civil ou lista feita na hora?**
- *Contexto:* a notícia da entrega diz que "o atendimento começou por famílias previamente cadastradas" e que a ação priorizou idosos e pessoas com deficiência **[RC 31/08]**, **[RC 09/09]**. Se já existe um cadastro de vulneráveis, a ideia 1 usa ele em vez de criar outro. Se não existe, é uma lacuna a cobrir.
- *Resposta:*

**5. A Defesa Civil tem acesso ao CadÚnico, ou consegue esse acesso pela Assistência Social?**
- *Contexto:* o CadÚnico é a fonte principal de vulnerabilidade da ideia 1 (renda, composição da família, pessoa com deficiência). Na abertura, a própria Defesa Civil citou o CadÚnico como critério justo para a entrega de telhas.
- *Resposta:*

**6. Os agentes de saúde ou o Melhor em Casa compartilham a lista de acamados e de quem usa oxigênio?**
- *Contexto:* na abertura contaram que, na falta de energia de setembro, quem depende de oxigênio precisou de energia e da entrega de cilindros. Essas pessoas são o caso mais grave da ideia 1, e quem sabe onde elas moram é a Saúde.
- *Resposta:*

**7. Vocês recebem da CEEE a lista de quem depende de equipamento vital?**
- *Contexto:* a regra da ANEEL obriga a distribuidora a manter um cadastro de quem depende de equipamento elétrico vital (a confirmar). A lista talvez já exista e só não chegue à Defesa Civil.
- *Resposta:*

**8. Quais vulnerabilidades mais preocupam vocês num temporal?**
- *Contexto:* define os perfis de aviso da ideia 1. Os projetos de lei PL 7201/25 e PL 1274/24, aprovados em comissão, preveem cadastrar pessoas com deficiência em área de risco com as necessidades de cada uma **[PL]**.
- *Resposta:*

### Ideia 2: previsão de estoque
**9. Existe registro da demanda de eventos anteriores, ou seja, quantas telhas, lonas, cestas e colchões foram pedidos e entregues em cada evento? Em que formato (planilha, papel, sistema)?**
- *Contexto:* é o dado de treino da ideia 2. Sem ele, o modelo fica todo sintético. Em agosto a imprensa publicou só os totais de telhas (cerca de 6 mil e mais duas compras) **[HS 30/08]**.
- *Resposta:*

**10. Quantos anos de histórico existem? Inclui o tipo de evento e o bairro?**
- *Contexto:* para prever por tipo de recurso, o modelo precisa de vários eventos, não só um. Saber o tipo de evento (granizo, vendaval, enchente) e o bairro permite prever por cenário.
- *Resposta:*

**11. A prefeitura mantém estoque desses recursos? Quanto tem hoje?**
- *Contexto:* a ideia 2 recomenda quanto ter em estoque. Precisamos saber se existe estoque e qual é o ponto de partida.
- *Resposta:*

**12. Como é a compra emergencial (licitação, ata de registro de preços)? Quanto tempo o fornecedor leva para entregar?**
- *Contexto:* em agosto foram três compras de telha (cerca de 6 mil, 5 mil e 6 mil), e a demanda esgotou o estoque do fornecedor **[HS 30/08]**, **[RC 14/09]**. O prazo de compra mostra quanto antes a previsão precisa sair.
- *Resposta:*

**13. Os registros do S2iD de eventos anteriores, com casas danificadas, são acessíveis?**
- *Contexto:* o S2iD é o sistema federal onde o município registra o desastre para pedir recurso. O histórico de danos pode ser uma fonte de dados para a ideia 2. Agosto entrou no decreto de situação de emergência de 17/08 **[HS 30/08]**.
- *Resposta:*

### Ideia 3: logística
**14. Quantos caminhões a prefeitura usou em agosto, e qual a capacidade de carga de cada um?**
- *Contexto:* na abertura disseram que a telha é pesada, cada casa precisa de uma quantidade, o caminhão tem limite de carga e os endereços são muitos. São as restrições do cálculo da ideia 3.
- *Resposta:*

**15. Quem decide hoje o que vai em cada caminhão e a ordem das entregas? Como é feito (planilha, papel, de cabeça)?**
- *Contexto:* a entrega levou 15 dias (29/08 a 11/09), e o último lote terminou às 2h da manhã, com voluntários correndo antes de uma nova chuva **[RC 09/09]**, **[RC 14/09]**. Queremos entender onde está o gargalo.
- *Resposta:*

**16. Como vocês ficam sabendo de vias bloqueadas depois do temporal?**
- *Contexto:* a rota da ideia 3 precisa evitar vias com árvore caída ou alagamento. Se os moradores já avisam pelo WhatsApp, isso pode vir dos pedidos da Coinpel.
- *Resposta:*

**17. Além de telha e lona, que outros recursos saem de caminhão no pós (cesta, colchão, água, remédio)?**
- *Contexto:* define as categorias de carga da ideia 3 e de estoque da ideia 2.
- *Resposta:*

### Ideia 4: tempo de atendimento
**18. Hoje vocês informam a quem pediu ajuda quando vai ser atendido? Como?**
- *Contexto:* na abertura, a Defesa Civil disse que a pessoa precisa saber que está na lista e que não vai perder a vez. Em agosto, a comunicação pública foi pela imprensa, com prazo por região ("deve terminar até quinta-feira") **[RC 09/09]**.
- *Resposta:*

**19. Houve reclamação de demora ou de falta de informação em agosto?**
- *Contexto:* é a evidência do problema da ideia 4 para o pitch. A banca dá 20 pontos para "resolve um problema proposto".
- *Resposta:*

**20. Quais categorias de atendimento fazem sentido (telha, lona, árvore, cesta)? Cada uma é de um órgão diferente?**
- *Contexto:* a ideia 4 mostra a estimativa de atendimento por categoria. Se cada categoria é de um órgão (Defesa Civil, Serviços Urbanos, Assistência Social), a estimativa depende de cada um.
- *Resposta:*

**21. Quantos pedidos chegaram em agosto, e quanto tempo levou entre o pedido e a entrega?**
- *Contexto:* a imprensa fala em ao menos 700 casas e 936 famílias atingidas **[HS 30/08]**, **[RC 09/09]**, mas não diz quantos pediram nem quanto cada um esperou. Esse número calibra a estimativa da ideia 4 e vira o slide do problema.
- *Resposta:*
