# Requisitos funcionais com IA agregada

Situação do código no commit `a794ba4` (12/12, 22h57). **Parcial**: parte do requisito já está no código. **Protótipo**: só a tela, no UX/Design e no mockup navegável.

| ID | Requisito | IA? | Como | Situação |
|---|---|---|---|---|
| RF1 | O voluntário se cadastra pelo app (nome, contato, localização) | Não | A zona é calculada pela localização | Parcial: a API cadastra; faltam a zona e a tela |
| RF2 | A Defesa Civil aceita ou recusa o voluntário | Não | Painel. Só o aprovado recebe ocorrências | Protótipo |
| RF3 | Família, vizinho ou voluntário cadastra uma pessoa vulnerável | Não | Formulário no app, com a localização do celular. Gera protocolo | Protótipo |
| RF4 | O sistema organiza voluntários e pessoas por zona | Não | Zonas do NUPDEC no mapa | Protótipo |
| RF5 | O painel mostra os avisos do INMET e o nível do canal | Não | Dados públicos, com exemplo salvo se a fonte cair | Protótipo |
| RF6 | A Defesa Civil abre um chamado de retirada antecipada ou de checagem pós-evento | Não | Formulário preenchido pelo aviso. A decisão é humana | Protótipo |
| RF7 | O chamado gera uma ocorrência por pessoa vulnerável das zonas escolhidas | Não | Cruzamento por zona | Protótipo |
| RF8 | O voluntário baixa as ocorrências abertas e consulta sem internet | Não | Banco SQLite no celular | Parcial: o banco do celular existe; falta a tela |
| RF9 | O voluntário marca onde vai e vê quantos já vão a cada casa | Não | Contador por ocorrência, sem atribuição automática | Protótipo |
| RF10 | O voluntário registra foto e áudio sem internet, e o envio ocorre quando o sinal volta | Não | Fila de envio no celular | Parcial: a tabela da fila existe; faltam captura e envio |
| RF11 | **O sistema transcreve o áudio do relato** | **Sim** | Whisper `small`, local. Se falhar, a Defesa Civil ouve o áudio | Protótipo |
| RF12 | **O sistema organiza o relato em situação, pessoas no local, necessidades, urgência e resumo** | **Sim** | Qwen3 local, com resposta em formato fixo. Se falhar, regra de palavras-chave | **Implementado e medido** na API |
| RF13 | A Defesa Civil vê foto, áudio, transcrição e sugestão da IA, escreve o encaminhamento e conclui | Não | Painel, com o rótulo "A IA sugere" | Protótipo |
| RF14 | A página pública mostra o que é o NUPDEC, como participar e os totais | Não | Só números agregados, sem dado pessoal | Protótipo |
