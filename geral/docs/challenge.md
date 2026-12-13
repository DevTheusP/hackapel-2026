# Desafio (registrado na abertura, sáb 12/12)

Fonte: slides "HACKAPEL 2026 – Desafio Pelotas Resiliente" (COINPEL, Prefeitura de Pelotas, UFPel) e fala da Defesa Civil.

## Pergunta do desafio
"Como usar dados e tecnologia para que a Defesa Civil saiba **antes** quem será atingido, avise a tempo e mantenha os serviços essenciais funcionando?"

## Eixos
| Eixo | Descrição do slide |
|---|---|
| Prevenir | Saber quem está exposto |
| Alertar | Pessoa certa, hora certa |
| Responder | Abrigos, saúde, logística |
| Recuperar | Registrar e aprender |

## Objetivos do eixo
- Ampliar a rastreabilidade e a transparência na aplicação dos recursos públicos (e privados) destinados à recuperação.
- Usar dados históricos e meteorológicos para antecipar e reduzir danos à população e à infraestrutura.
- Melhorar a organização e a disseminação de informações durante e depois dos eventos, inclusive sem energia elétrica ou sem internet.

## O que a Defesa Civil disse
- Atua antes (prevenção, preparação, monitoramento, alertas) e depois (recuperação). "Durante não tem o que fazer."
- Não tem estrutura fixa: mobiliza caminhões e recursos por demanda.
- Ênfase em falta de internet e de energia durante e depois dos eventos.
- Cascata de falhas: sem energia, param as bombas e falta água; quem depende de oxigênio precisa de energia e de cilindros.
- Quer algo que sirva à população (ribeirinhas, periféricas, pobres) e ao poder público, e que escale.

## Números dos slides
- Maio/2024: Canal São Gonçalo ≈ 3,13 m; ~100 mil moradores em área de risco; ao menos 2 mil pessoas fora de casa; ~8 mil inscrições no Auxílio Reconstrução.
- A água da Lagoa dos Patos leva **7 a 10 dias** para chegar a Pelotas. "A pergunta é usar esses dias para avisar a pessoa certa, na rua certa."
- 165.896 domicílios; 10.680 em áreas alagadas em 2024; 29.651 no mapa de risco; 38.166 abaixo de 4 m, 85% deles dependendo do dique.
- **7 UBS e 6 escolas municipais** abaixo de 4 m.
- Endereços do IBGE "contam endereços, não pessoas. **Não trazem idade, renda ou mobilidade dos moradores**."
- Parte do alagamento "não aparece em drone ou satélite. Quem viu foi o morador."

## O que já existe (não repetir)
- Alertas genéricos: SMS 40199, WhatsApp, Cell Broadcast.
- Triagem das mensagens de WhatsApp da Defesa Civil com IA (COINPEL).
- Canal de relato de problemas pelo cidadão, com foto.
- Mapa da Defesa Civil no Google My Maps.

## Dados fornecidos
Kit com 11 arquivos + MDT de 50 cm (ver `geral/docs/dados.md` e `geral/docs/analise-dados.md`). Públicos: API GraphQL da rede hidrometeorológica da Defesa Civil RS, Cemaden, INMET, boletins da FURG.

## Eixo escolhido
**Rede Vital**: busca ativa de vulneráveis antes e depois do evento. Cobre os 4 eixos: Prevenir (quem está exposto), Alertar (lista de porta em porta para quem não recebe alerta digital), Responder (remoção assistida, abrigos, UBS que assume) e Recuperar (fila de atendimento, materiais, registro). Ver `geral/docs/projeto.md`.
