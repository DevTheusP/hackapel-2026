# Contexto de Pelotas e padrões de solução (pesquisa pré-evento)

**[F]** = fato com fonte · **[I]** = inferência. Se um número for usar no pitch, confira a fonte antes. Números de 2025/2026 da Ouvidoria e das filas **não foram achados**.

## O que se sabe do evento
- **[F]** Patrocinadores 2026 (lista final): **Lifemed** (Cota Master; equipamentos hospitalares; também patrocinou em 2025) e **Sagres Operações Portuárias** (Cota Colaborativa). Apoio: Pelotas Parque Tecnológico, Co.place, Campello e Gausmann, Tecnosul.
- **[I]** Inferência fraca: 2025 foi Saúde e a Lifemed é da área, mas ela já patrocinou em 2025 e há patrocinador portuário (hipótese: portos/logística). Preparar Saúde, **Zeladoria/Ouvidoria** e **Clima/Drenagem**, sem apostar em um só.
- Não se sabe quais dados ou APIs a organização vai fornecer. Perguntar na abertura. Integrar com sistemas da COINPEL (Portal Pelotas, Guia do Lixo, Inovalab, Cloudpel; não achei fonte pública) pode reforçar escalabilidade e viabilidade (inferência; não há critério específico no Anexo II).

## Números de Pelotas para o pitch
**População [F]:** 325.685 (Censo 2022); 336.150 (estimativa 2025). ibge.gov.br/cidades-e-estados/rs/pelotas.html

**Saúde: filas reprimidas [F]** (Relatório Anual de Saúde 2024, SMS Pelotas, sai4.pelotas.com.br/arquivos/9607afde2f6cc9e7b7f950afa2fc94b1.pdf)

| Indicador | 2022 | 2023 | 2024 | Meta 2024 |
|---|---|---|---|---|
| Aguardando consulta com especialista | 37.621 | 58.933 | **65.093** | 28.484 |
| Aguardando exames especializados | 35.355 | 50.586 | **66.823** | 28.061 |
| Fila de ressonância | 1.158 | 3.338 | **5.064** | 947 |
| Fila de tomografia | 3.219 | 5.827 | **7.347** | 2.000 |
| Fila de ultrassonografia | 12.392 | 16.112 | **20.763** | 7.000 |
| Espera 1ª consulta oncológica (dias) | 26 | 29 | **55** | 30 |

Absenteísmo **[F]**: UBS Obelisco (Pelotas) 41–45% em pré-natal e puericultura em 2023 (uma unidade só: anais-siiepe.ufpel.edu.br/2024/CS_01254.pdf). RS, consultas reguladas Gercon ~40% em out/2025 (estado.rs.gov.br, SUS Gaúcho). Porto Alegre 13% (45.607 consultas) em 2025, só como comparação.

**Ouvidoria/156 [F]** (Relatório da Ouvidoria 2024, Observatório da Seplag: sistema.pelotas.com.br/transparencia/arquivos/Relatorio%202024%20Ouvidoria%20assinado.pdf)
- Demandas por ano: 827 (2015), 9.827 (2019, pico), 5.783 (2023), 2.655 (2024); 3.230 solucionadas em 2024 (pode incluir demandas abertas em anos anteriores; não citar os dois números como se fossem do mesmo grupo).
- 2024 por secretaria: SSUI 656, SQA 601, SMS 394, SGCMU 309, GPM 161, SANEP 158, STT 108, SMOP 101, SAS 42, SDR 33.
- **Qualidade dos dados, melhor gancho para IA** (base inteira de 2015 a 2024 do **sistema antigo**, que ganhou campos ao longo do tempo; conferido no PDF): campo "Rua" preenchido em **0,006%** (333 preenchimentos); micro/macrorregião em 23,6%; data de solução em 89%; "Tipo" é texto livre sem taxonomia. Não dizer que é só de 2024.
- **[I]** A queda em 2024 provavelmente vem de troca de sistema e da enchente. Não afirmar como fato.
- Canais: telefone 156, presencial, WhatsApp, Instagram.

**Clima e drenagem [F]**
- Enchente de maio/2024: ~100 mil moradores (quase 1/3) em área de risco; Canal São Gonçalo ~3 m, acima de 1941. Investimentos citados: R$ 25 mi dique do Laranjal, R$ 56,2 mi Novo PAC drenagem, R$ 12 mi casa de bombas Farroupilha, R$ 3 mi limpeza de canais (jornaldocomercio.com/jcsul/2025/04/1200618-pelotas-reforca-protecao-contra-cheias-um-ano-apos-tragedia-climatica.html).
- Ago/2026: força-tarefa tirou ~75 t de lixo dos canais; cada minuto de bomba parada = 150 mil litros não bombeados (jornaldocomercio.com/jornal-cidades/2026/08/1260270-forca-tarefa-em-pelotas-recolhe-75-toneladas-de-lixo-em-canais.html).
- **[I]** Narrativa forte: descarte irregular → entupimento → alagamento (liga zeladoria e clima).

**Educação [F]:** a COINPEL preparava "chamada digital" no Portal da Educação, com aviso a pais por WhatsApp para reduzir evasão (sem número de evasão na matéria). Fila de creche: sem número público.

## Padrões de solução replicáveis
Stack-base **respeitando a regra de licença do AGENTS.md** (Apache-2.0/MIT): LLM local via Ollama com Qwen3 (família toda Apache-2.0), Mistral 7B ou Phi-4-mini · embeddings `bge-m3` · Chroma ou pgvector · FastAPI + Postgres/SQLite · scikit-learn/LightGBM · Whisper (voz, MIT) · Leaflet + OpenStreetMap. O relatório sugeriu Llama 3.1 e Qwen2.5; **não usar Llama** e **confirmar a licença exata** de qualquer Qwen (alguns tamanhos do Qwen2.5 têm licença própria). YOLO (Ultralytics) é AGPL: conferir antes.

| # | Padrão | IA | Métrica | Receita |
|---|---|---|---|---|
| 1 | **Triagem do 156/Ouvidoria** (texto livre, encaminhamento manual, sem endereço) | LLM extrai secretaria, categoria, urgência, endereço; geocodifica (Nominatim); detecta duplicatas por similaridade | % encaminhado certo de 1ª, tempo até solução, % com endereço (hoje 0,006%) | SaaS por habitante ou por protocolo |
| 2 | **Absenteísmo** com realocação de vagas (é o padrão do Ageos, **diferenciar**) | Gradient boosting + confirmação ativa por WhatsApp | taxa de falta, vagas reaproveitadas | valor da consulta perdida × faltas evitadas |
| 3 | **Priorização da fila reprimida** (65 mil consultas, 66 mil exames) | LLM lê o encaminhamento, sinaliza casos graves e duplicados/resolvidos. Não decide, o regulador decide | fila limpa, tempo dos casos vermelhos | economia de gestão |
| 4 | **Assistente do cidadão** (WhatsApp/web) com RAG sobre carta de serviços, leis, editais | RAG | deflexão de ligações, CSAT | SaaS. Precedente (jornaldocomercio.com/colunas/mercado-digital/2026/11/1269921-porto-alegre-lanca-ia-para-atendimento-no-156.html): Porto Alegre lançou IA no 156 em nov/2026 |
| 5 | **Solicitação por foto** (buraco, lixo, poste) | VLM aberto ou classificador de imagem; GPS do EXIF | tempo de abertura, % classificado certo | SaaS. Precedente (prefeitura.sp.gov.br, notícia do SP156): SP156 "Solicitação Inteligente" |
| 6 | **Prioridade de manutenção e drenagem** | Score de risco por microbacia: chuva prevista (INMET), nível do canal (ANA), denúncias, histórico | alagamentos evitados, horas de bomba parada | Defesa Civil, Novo PAC |
| 7 | **Linguagem simples e acessibilidade** | LLM reescreve editais e notificações; TTS (Piper: a versão atual é GPL-3.0, fora da regra Apache/MIT; conferir licença da voz) | legibilidade, queda de dúvidas no 156 | SaaS |
| 8 | **Busca ativa de evasão escolar** | Modelo de risco sobre frequência da chamada digital | % recuperados | programas MEC/FNDE (confirmar elegibilidade) |
| 9 | **Copiloto do servidor** (resumo de processo, rascunho de resposta, prazos da LAI) | LLM | tempo por processo | SaaS |
| 10 | **Painel de participação cidadã** (agrupa e resume manifestações por bairro) | LLM + clustering | % de manifestações tratadas | SaaS |

## Sustentabilidade e adoção (para o critério de negócio)
- **[I]** Coerente com o Termo de Cessão (direitos patrimoniais da COINPEL): **open source + serviço** (implantação, hospedagem, suporte) por município, faixa por população; a **COINPEL como canal** de implantação. Evitar dizer que a equipe "vende o software".
- **[F]** Consórcio intermunicipal: o CIGA/SC chegou a 329 consorciados em 2021 (consorciociga.gov.br, relatório 2021), adesão aprovada na Câmara.
- **[F]** **CPSI** (LC 182/2021, art. 14): até R$ 1,6 mi por contrato (o edital do CPSI pode fixar menos), 12 meses prorrogáveis por mais 12, por **chamada pública própria** (art. 13). Se der certo, pode virar fornecimento sem nova licitação (art. 15; limite de 5× o teto, cerca de R$ 8 mi: **este valor não foi confirmado, não citar**).
- **Lições de govtech [F/I]:** Colab (100+ prefeituras; startupi.com.br e exame.com, datas variadas): mesmo produto configurado por cidade. SP156: piloto pequeno (6 serviços) e mensurável. Porto Alegre: decisão especializada continua com humano. No pitch, diga que há **humano no circuito**.
- **LGPD, argumento forte [I]:** o modelo roda **on-premise** na COINPEL (Ollama) e nenhum dado sai do município; pseudonimizar CPF e nome antes do LLM; log de decisões para auditoria. Base legal para dado de saúde: art. 11, II, "b" + art. 23 (dado não sensível: art. 7º, III).

## Dados abertos e APIs grátis
- ✓ IBGE Localidades: `servicodados.ibge.gov.br/api/v1/localidades/municipios/4314407` (código IBGE de Pelotas **4314407**; DataSUS usa **431440**).
- ✓ Dados Abertos Saúde (CNES): `apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_municipio=431440`. OpenDataSUS: opendatasus.saude.gov.br
- ✓ BrasilAPI (CEP, municípios, feriados): brasilapi.com.br
- ✓ Querido Diário: **Pelotas não está coberta** (0 diários). Oportunidade, mas exigiria coleta manual.
- INEP (Censo Escolar, IDEB, rendimento/abandono por escola). Clima: INMET, ANA HidroWeb, Open-Meteo (sem chave). Mapas: OpenStreetMap (Overpass, Nominatim).
- Portal da Transparência de Pelotas: tem PDFs (RAG, Ouvidoria, Plano de Resíduos); sem API nem portal de dados abertos achado.
- **Cuidado:** Base dos Dados roda em BigQuery (proprietário): só para baixar CSV, nunca como dependência do protótipo.

## Preparação sem violar o espírito do evento
Antes da abertura, vale: baixar modelos (Ollama), datasets públicos acima, imagens Docker e dependências. **Não escrever código da solução antes do sábado 8h**: a banca pergunta o que foi feito no evento × o que já existia (pergunta 6 em `pitch/criterios.md`).
