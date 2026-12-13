HACKAPEL 2ª edição — Briefing da equipe

> Fonte: Edital 001/2026 (participação), site oficial hackapel.pelotas.rs.gov.br, edital e resultado da 1ª edição, notícias da Prefeitura/Radiocom, e os 5 áudios de um ganhador de 2025.
> Gerado em 2026-12-11 (sexta). O evento começa amanhã.

## 1. Fatos do evento

| Item | Valor |
|---|---|
| Quando | **Sáb 12/12 às 8h → Dom 13/12 às 20h** (36h contínuas) |
| Onde | Pelotas Parque Tecnológico, Av. Domingos de Almeida 1785 |
| Equipes | 10 equipes de 5 pessoas (11 inscritas segundo o site; as vagas são 10 + cadastro reserva) |
| Desafio | **Surpresa**, revelado presencialmente na abertura (Sáb 8h). Tema geral: IA na gestão pública municipal |
| Premiação | 1º R$ 10.000 · 2º R$ 5.500 · 3º R$ 2.500 (total R$ 18 mil). Pago em até 5 dias úteis, valor bruto sujeito a imposto, em conta ou PIX (**chave = CPF**) de titularidade exclusiva do participante |
| Resultado | Domingo 13/12 à noite |
| Contato | hackapel@pelotas.rs.gov.br |

## 2. Como se ganha: a ficha de avaliação (Anexo II)

Banca preenche uma ficha por equipe. Notas de 1 a 20 por critério (aceita decimal). Texto do item 9.7: "são excluídas a menor e a maior pontuação de cada avaliador". **Redação ambígua** (por critério dentro de cada jurado, ou entre jurados); ver `geral/docs/pitch/criterios.md`.

| Critério | Peso |
|---|---|
| Resolve um problema proposto | **20** |
| Inovação e criatividade ("algo diferente que exerce impacto") | **20** |
| Protótipo utilizável e testável (completude funcional) | 15 |
| Capacidade de expandir/comercializar para outras áreas/regiões (**escalabilidade**) | 15 |
| Pitch dentro do tempo, cobrindo (a) necessidade, (b) solução, (c) inovação | 15 |
| Viabilidade e sustentabilidade do modelo de negócio | 10 |
| Título contempla a proposta | 4 |
| Presença de integrante do gênero feminino durante o evento | 1 |
| Desafio Redes Sociais (só desempate) | 1 |

**Atenção:** a nota é de 1 a 20 por critério e a tabela chama o número de "peso". O edital não explica a conversão. Os pesos somam exatamente 100 (sem contar o desempate) e as notas de 2025 (78, 72,5...) são compatíveis com um total sobre 100. Tratar "15 de 100" como **estimativa**.

**Leitura estratégica:** só 15 de 100 pontos medem "o código funciona". 80 pontos dependem de problema, inovação, escala, modelo de negócio e pitch (85 com título e presença feminina). Isso bate com o que o ganhador disse nos áudios.

**Desempate** (item 10.1, critérios I–IV): relevância do problema, usabilidade/design simples, completude funcional, Desafio Redes Sociais (vale fração proporcional aos integrantes que postaram; o prazo foi 10/12).

## 3. Régua de 2025 (1ª edição)

Desafio de 2025: **Saúde** (marcação de consultas e exames, absenteísmo, divulgação preventiva). 9 equipes.

| # | Equipe | Solução | Nota |
|---|---|---|---|
| 1º | Grande Hotel | **Ageos**: fila de exames/consultas automatizada para a SMS + modelo de IA que mostra ao paciente os fatores de risco de faltar, e realoca vagas | **78** |
| 2º | Praça Coronel Pedro Osório | Match Saúde | 72,5 |
| 3º | Clube Caixeiral | MarcaAI | 67 |
| 4º | Trapiche | PeloSUS | 61,5 |
| 5º | Theatro Sete de Abril | IARASUS | 59,5 |
| 6º | Biblioteca Pública | Vitales | 53,5 |
| 7º | Theatro Guarany | Pegasus | 53 |
| 8º | (não informado) | NotificAI | 51 |
| 9º | (não informado) | NICE | 50 |

- O campeão era uma equipe com representante de doutorado em Computação da UFPel.
- Diferença entre 1º e 3º: **11 pontos**. **Inferência:** não há nota por critério publicada; a leitura de que pitch e clareza de problema decidem vem dos áudios do ganhador.
- Nome das equipes em 2026 será sorteado no dia (nomes temáticos).

## 4. Regras que podem desclassificar (leia com atenção)

- **Pedir apoio a qualquer pessoa fora do evento = desclassificação.** Nada de ligar para amigo, professor ou o ganhador durante a maratona. As IAs são ferramenta, não pessoas.
- Fair play e não causar tumulto.
- Todos assinam o **Termo de Cessão de Direitos** (impresso, no credenciamento). Sem assinatura de qualquer integrante = desclassifica a equipe. Os direitos patrimoniais da solução vão para a COINPEL.
- **Software livre (item 7.4):** exige código-fonte aberto, liberdade de uso, distribuição e modificação, e execução completa "sem a necessidade de **aquisição** de qualquer biblioteca ou componente proprietário". O edital não fala de licença de modelo nem de nomes de serviços; o resto é **política da equipe**. Usar API de LLM comercial dentro do produto pode ser lido como componente proprietário (interpretação nossa). Plano da equipe: modelo com licença **Apache-2.0/MIT** (Qwen3, Phi-4-mini, Mistral 7B, bge-m3, scikit-learn) **com fallback**. Llama e Gemma têm licença própria, evitar.
- **Termo de Cessão x licença:** o Termo (12.6–12.8 e Anexo I, cláusulas 2.1–2.4) passa os direitos patrimoniais à COINPEL e a equipe garante originalidade e não violação de terceiros (vale para código gerado por IA e dependências). Manter licença livre e checar as licenças das dependências.
- Entregas parciais "ao longo do dia da maratona" também são avaliadas. Forma e prazo serão ditos no evento.

## 5. Entregas OBRIGATÓRIAS

1. Objetivo geral
2. Objetivos específicos
3. Requisitos funcionais com IA agregada
4. "Utilização de uma IA no desenvolvimento" (texto literal do 7.2). **Interpretação:** cobrir os dois sentidos: declaração das ferramentas usadas (`geral/docs/ia-utilizada.md`) e IA dentro do produto
5. Wireframe de baixa fidelidade
6. UX/Design dos protótipos
7. Software livre (código aberto com licença MIT, disponibilizado na forma que a organização pedir, itens 7.3/7.4)
8. Apresentação de apoio ao pitch (PowerPoint ou Canva, sugestão do edital)

**Opcionais:** matriz SWOT, personas, mockup, fluxograma. Valem a pena, são baratos e dão evidência.

## 6. Pitch

- **5 minutos** (7 se tiver intérprete de Libras). Estourar o tempo perde pontos.
- Chegar **20 min antes** do horário do pitch.
- O edital **não recomenda texto nos slides**. Imagens, demo, frases curtas.
- Deve cobrir: relevância/necessidade, solução, inovação. Pode somar escalabilidade, riscos, viabilidade financeira.
- Quem apresenta pode ser uma pessoa ou várias.

## 7. Dicas do ganhador de 2025 (5 áudios, resumidas)

1. **Produto 100% funcionando não faz ganhar.** O que ganha é pitch bem estruturado, dentro do tempo, com todos os requisitos explicados com clareza.
2. **Mínimo produto possível.** Ter algo **melhor que um mockup**, mas não precisa ser o melhor produto do mundo.
3. No dia, a organização apresenta vários eixos de problema (na edição dele: problema 1, 2, 3). A equipe escolhe resolver um, dois ou três.
4. **Não gastar tempo com segurança, regulamentação, restrições.** Só saber que existem (ex.: LGPD, se perguntarem), sem implementar no código.
5. **Pitch:** escolher quem **melhor se comunica**. Deve deixar claros: problema atacado, como resolve, público-alvo, **como ganha dinheiro**, noção de custos/infra. Tem gente que pega 3º lugar por causa do pitch bom.
6. Estudar os **critérios de avaliação de pitch** e "tirar 10 em todos".
7. **Escalabilidade é critério forte.** Exemplo dele: marketplace e carrinho de pipoca dependem de gente aderindo (escala custosa); um **selo de qualidade** só depende de ser replicado (escala barata). Pensar numa solução que se replica sem esforço linear.

## 8. Resumo estratégico

1. Domingo de manhã já temos que ter: **demo estável + pitch ensaiado 3 vezes cronometrado**. Sábado à noite é para congelar escopo.
2. Escolher o eixo do desafio por **impacto + replicabilidade**, não por facilidade técnica.
3. Construir 1 fluxo ponta a ponta que funcione, com dados simulados bem feitos e **1 recurso de IA real** (o requisito "IA agregada").
4. Narrativa: problema com número → solução → público → escala (replicar em outros municípios/secretarias) → modelo de receita e custo.
5. Documentar tudo o que o edital exige enquanto desenvolve (não deixar para domingo).

## Fontes

- Edital 001/2026 (participação): site oficial, hackapel.pelotas.rs.gov.br
- Lista final das equipes vencedoras 2025: hackapel.pelotas.rs.gov.br/documentos/edital-lista-das-equipes-vencedoras.pdf
- Prefeitura de Pelotas, 01/12/2025: pelotas.com.br/noticia/prefeitura-premia-vencedores-do-hackapel
- Radiocom, 08/01/2026
