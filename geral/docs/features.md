# Features

> **Foco do produto: automatizar o chamado de quem não faz chamado.**
>
> Os chamados chegam de outros sistemas por integração (webhook). Com o local do chamado (ponto, rua, bairro ou zona), o sistema acha as pessoas vulneráveis cadastradas na região, num raio configurável (padrão **300 m**), e manda sozinho um chamado de **busca ativa** para os voluntários irem até cada uma delas. Criar chamado à mão no painel existe, mas não é o foco.
>
> **O chamado de fora é só entrada (13/12).** Painel, app, mapa e página pública mostram só chamados de pessoas que não usam celular: a busca ativa ou um chamado já ligado a uma pessoa. A falta de luz, a árvore caída ou o alagamento que chegou de fora não aparece em lista nenhuma; serve só para cruzar com os endereços cadastrados e gerar as buscas.

Regras gerais:
- Voluntário que sai: os dados pessoais são apagados e a conta fica `inativo`. Os relatos feitos nas ações continuam guardados.
- Pessoa vulnerável: exclusão definitiva (hard delete).
- As regras de LGPD estão em `geral/docs/termos-de-uso.md`.
- Rotas e formatos: `geral/docs/contract.md` (v3).

## Como o chamado funciona

| Item | Regra |
|---|---|
| Origem | `integracao`: chega de outro sistema pelo webhook. É o principal |
| | `manual`: criado no painel pela Defesa Civil |
| | `busca_ativa`: criado pelo sistema, um por pessoa vulnerável achada perto de um chamado. Fica ligado ao chamado que o gerou (`chamado_origem_id`) |
| Conteúdo | `categoria`, `titulo`, `descricao` e local opcional. Pode ser ligado a uma pessoa vulnerável (`vulneravel_id`, opcional) |
| Local (tudo opcional) | Do mais preciso para o menos preciso: ponto (`lat`, `lon`), rua (+ número), bairro, zona. Sem local, o chamado vai para todos, sem busca ativa |
| Onde busca as pessoas | Ponto: círculo de raio R. Rua: faixa de R metros dos dois lados da rua. Bairro ou zona: dentro do polígono |
| Raio R | Por categoria, nas Configurações (ex.: árvore 100 m, alagamento 300 m, vendaval 500 m, falta de luz 1.000 m [estimativa]); sem raio na categoria, vale o raio geral (padrão 300 m). Cada chamado pode trazer o seu (`raio_m`) |
| Achar a rua e o bairro | Feito localmente, com as ruas (`logradouros`) e os bairros do GeoPelotas lidos via `DADOS_DIR`. Nada de geocodificador externo. Sem esses dados, só funcionam ponto e zona |
| Quem entra | Só pessoas com `status: ativo`. `visitado_inativo` fica de fora |
| Sem repetir | Se a pessoa já tem um chamado de busca ativa aguardando, em andamento ou encaminhado, o sistema não cria outro: liga o novo chamado de origem ao que já existe |
| Já atendida | Quem foi visto (resolvido ou não resolvido) há menos de `reatendimento_dias` (Configurações, padrão 7 [estimativa]) não ganha outra busca. Inconclusivo não conta. 0 desliga a regra |
| Envio | Automático por padrão. Nas Configurações, a Defesa Civil pode exigir aprovação antes de mandar para os voluntários |
| Status | `aguardando_atendimento` ao criar |
| | `em_andamento`, sozinho, no primeiro relato |
| | O **voluntário** escolhe o resultado no relato: **resolvido** → `concluido_sucesso`; **não resolvido** → `encaminhado` (vai para a Defesa Civil e sai do app); **inconclusivo** (inclusive quando ninguém atende) → `concluido_inconclusivo` (não vai para a Defesa Civil) |
| | A Defesa Civil conclui o encaminhado ou devolve aos voluntários (`em_andamento`, com comentário) |
| Apoio | Contato opcional de familiar ou vizinho. O voluntário (ou a Defesa Civil) liga antes de ir; se ninguém atender, vai. O app não liga nem avisa ninguém sozinho: o botão só abre o discador |
| IA | Não decide nada aqui. A busca ativa é regra geográfica, quem decide a visita é o voluntário e o relato não passa por IA. A IA só entra depois, no boletim público feito com os dados das visitas registradas pelos voluntários no app |

## dashboard

### Login (Defesa Civil)
| Funcionalidade | Dados |
|---|---|
| Entrar | `email`, `senha` → `token` |
| Sair | apaga `token` |
| `/admin` só com login (sem token ou 401 → `/login`) | `token` |

### Integrações (foco)
| Funcionalidade | Dados |
|---|---|
| Cadastrar fonte de integração e gerar token. O token aparece uma vez só e fica guardado como hash | `nome`, `token`, `ativa`, `criado_em` |
| Desativar a fonte ou trocar o token | `ativa: false`, novo `token` |
| Ver os últimos chamados recebidos de cada fonte, com o resultado do processamento | `recebido_em`, `id_externo`, `status_processamento` (`ok` ou `erro`), `erro`, `chamado_id`, `busca_ativa_criados` |
| Webhook (API, chamado pelo sistema externo) | `POST /integracoes/chamados`, header `X-Integracao-Token` |
| | Corpo: `id_externo`, `categoria`, `titulo`, `descricao`, `local` (`lat`, `lon`, `rua`, `numero`, `bairro`, `zona_id`, todos opcionais), `vulneravel_protocolo` (opcional), `raio_m` (opcional), `acao` (opcional), `liberado_em` (opcional) |
| | Resposta 202: `chamado_id`, `busca_ativa_criados`, `busca_ativa_existentes` |
| Mesmo `id_externo` da mesma fonte não duplica (idempotente) | `fonte_id`, `id_externo` |
| Token inválido ou fonte desativada → 401. Corpo inválido → 422, e fica registrado no log | |

### Configurações
| Funcionalidade | Dados |
|---|---|
| Raio geral da busca ativa, em metros (padrão 300) | `busca_ativa_raio_m` |
| Raio por categoria (vazio = raio geral) | `categorias[].raio_m` |
| Dias sem nova busca para quem já foi visto (padrão 7 [estimativa]; 0 = sempre manda) | `reatendimento_dias` |
| Ação da busca ativa por categoria. Ex.: enchente → retirada antecipada; vendaval → checagem pós-evento | `categoria` → `acao` (`retirada_antecipada` ou `checagem_pos_evento`) |
| Envio automático ou com aprovação da Defesa Civil | `busca_ativa_automatica` (padrão `true`) |
| Lista de categorias | `categorias[]` (ex.: alagamento, enchente, vendaval, queda de árvore, falta de luz, deslizamento, outro) |

### Chamados
| Funcionalidade | Dados |
|---|---|
| Listar e filtrar por status, categoria e zona, **só chamados de pessoas** (busca ativa ou chamado ligado a uma pessoa) | `id`, `origem`, `categoria`, `titulo`, `status`, `zona_id`, `endereco`, `criado_em` |
| Depois de criar um chamado (formulário, alerta), o painel volta para a lista e avisa quantas pessoas entraram na busca ativa | `busca_ativa_total`, `busca_ativa_aguardando_aprovacao` |
| Aprovar o envio de cada busca ativa no próprio detalhe (só com a aprovação ligada) | `aprovado_em`, `aprovado_por` |
| Refazer a busca ativa com outro raio | `raio_m` → novos chamados `busca_ativa` |
| Criar chamado à mão (secundário) | os mesmos campos do webhook, mais `gerar_busca_ativa` |
| Ligar uma pessoa vulnerável a um chamado geral (busca por nome ou protocolo) | `vulneravel_id` |
| Abas: **Encaminhados à Defesa Civil** (o voluntário marcou não resolvido), Em campo, Sem voluntário, Encerrados, Todos | `status`, `resultado` |
| Vira "Em andamento" sozinho no primeiro relato | `status: em_andamento` |
| Concluir o encaminhado ou devolver aos voluntários com comentário | `status` (`concluido_sucesso` ou `concluido_inconclusivo`), `conclusao_observacao`, `concluido_em` · `POST /chamados/{id}/manter-ativo` |
| Chamado concluído sai do app dos voluntários na próxima atualização. Relato que ainda estava na fila offline é aceito e salvo, sem reabrir | |
| Atualização automática a cada 5 s | polling |

**Campos (criar à mão)**
| Campo | Rótulo | Placeholder / ajuda | Para que serve |
|---|---|---|---|
| `categoria` | Categoria | lista das Configurações | Define a ação da busca ativa e ajuda a filtrar |
| `titulo` | Título | "Ex.: Alagamento na Rua X" | O que o voluntário vê na lista; diga o quê e onde |
| `descricao` | Descrição | "O que aconteceu, o que precisa ser feito e cuidados para quem for" | Orienta o voluntário |
| `local` | Local (opcional) | "Marque no mapa, ou informe só a rua, só o bairro ou só a zona" | Centro da busca ativa; sem local, não há busca ativa |
| `vulneravel_id` | Pessoa vulnerável (opcional) | "Busque por nome ou protocolo" | Liga o chamado a uma pessoa cadastrada |
| `gerar_busca_ativa` | Buscar pessoas vulneráveis por perto | marcado por padrão | Cria um chamado de busca ativa para cada pessoa achada |
| `raio_m` | Raio da busca (m) | "Padrão: 300" | Tamanho da área em volta de um ponto ou rua |
| `acao` | O que o voluntário deve fazer | "Retirada antecipada (antes da água chegar)" ou "Checagem pós-evento (depois da tempestade)" | Instrução da busca ativa; vem da categoria, mas dá para trocar |
| `liberado_em` | Liberado a partir de | "Data e hora em que é seguro ir. Depois de tempestade: fim do evento + período de segurança" | O app avisa o voluntário para não sair antes |
| `conclusao_observacao` | Encaminhamento e observação (ao concluir; obrigatória se inconclusivo) | "Ex.: remédio entregue pela UBS; 2 casas sem ninguém" | Registro do que foi feito e do que faltou |

### Chamado: detalhe e relatos
| Funcionalidade | Dados |
|---|---|
| Ver descrição, local, pessoa ligada, chamado de origem e interessados | `descricao`, `endereco`, `lat`, `lon`, `vulneravel{...}`, `chamado_origem{id, titulo}`, `interessados[]` (`id`, `nome`) |
| Selo "Ninguém atendeu" | `sem_atendimento` |
| Ver o registro da visita: assistir ao vídeo (até 1 min) ou ler o texto (o registro não passa por IA) | `video_url` (URL assinada, 15 min), `video_segundos`, `texto`, `voluntario_nome` ("Voluntário inativo" se saiu), `criado_em`, `sincronizado_em` |
| Ver o resultado escolhido pelo voluntário e as necessidades e a urgência achadas no texto por palavras-chave (sem IA) | `resultado`, `situacao`, `pessoas_no_local`, `necessidades`, `urgencia_mencionada`, `origem_resumo: fallback` |
| Ver o apoio da pessoa para ligar antes de mandar voluntários | `vulneravel.apoio_nome`, `vulneravel.apoio_contato` |
| "Analisando…" enquanto a regra não lê o texto (instantes) | `status: pendente` → `processado` |
| Relato é **só leitura**: o painel assiste e lê, mas não edita nem apaga vídeo ou relato | |

### Voluntários
| Funcionalidade | Dados |
|---|---|
| Listar por status (aguardando, aprovados, rejeitados, inativos) | `id`, `nome`, `contato`, `zona_id`, `status`, `criado_em`, `decidido_em` |
| Contador "N aguardando" | total de `status = pendente` |
| Aprovar | `status: aprovado` |
| Rejeitar com motivo | `status: rejeitado`, `motivo_rejeicao` |
| Desativar a pedido. Apaga `nome`, `contato`, `senha`, `lat` e `lon`, tira os interesses, e os relatos ficam | `id` → `status: inativo` |

**Campos**
| Campo | Rótulo | Placeholder / ajuda | Para que serve |
|---|---|---|---|
| `motivo_rejeicao` | Motivo da rejeição | "Ex.: não conseguimos confirmar os dados. Procure a Defesa Civil." | Aparece para o voluntário no app; escreva de forma respeitosa |

### Pessoas vulneráveis
| Funcionalidade | Dados |
|---|---|
| Listar, buscar por nome ou protocolo, filtrar por zona e por status (aguardando aprovação, ativos, visitados sem atendimento) | `id`, `nome`, `idade`, `endereco`, `lat`, `lon`, `zona_id`, `mora_sozinho`, `acamado`, `mobilidade_reduzida`, `deficiencia`, `observacao`, `apoio_nome`, `apoio_contato`, `protocolo`, `criado_em`, `status` (`pendente`, `ativo` ou `visitado_inativo`), `visitado_inativo_em`, `visitado_inativo_por` |
| Ver os chamados da pessoa | `chamados[]` (`id`, `origem`, `status`, `criado_em`) |
| Reativar quem foi marcado sem atendimento (volta ao mapa e à busca ativa) | `status: ativo` |
| Excluir a pedido (hard delete). Apaga os chamados de busca ativa dela, com interesses, relatos e vídeos. Os chamados gerais ligados a ela perdem o vínculo | `id` |

### Mapa
| Funcionalidade | Dados |
|---|---|
| Zonas e bairros, com o total de voluntários e de vulneráveis ativos | GeoJSON: `id`, `nome`, `voluntarios_aprovados`, `vulneraveis` |
| Ponto de cada vulnerável **ativo**, com popup. `visitado_inativo` não aparece | `lat`, `lon`, `nome`, `idade`, condições, `protocolo` |
| Buscas ativas abertas no mapa, no ponto da casa (o chamado de fora não aparece) | `lat`, `lon`, `status` |
| Filtrar por zona | `zona_id` |

### Alertas (opcional: só depois que o resto estiver pronto)
| Funcionalidade | Dados |
|---|---|
| Avisos do INMET para Pelotas | `codigo`, `descricao`, `severidade`, `aviso_cor`, `inicio`, `fim`, `riscos`, `instrucoes` |
| Nível do canal | `nivel_m`, `atualizado_em`, `fonte` |
| Aviso vira gatilho interno, como um chamado de integração para as zonas atingidas | `codigo` → chamado `integracao` |

### Estado do sistema
| Funcionalidade | Dados |
|---|---|
| Mostra se a API, a IA do boletim e as integrações estão no ar | `ok`, `ia`, `banco`, último recebimento por fonte |

### Página pública `/` (sem login)
| Funcionalidade | Dados |
|---|---|
| O que é o NUPDEC e como participar (link ou QR do app) | texto fixo |
| Números gerais | `voluntarios_aprovados`, `vulneraveis_cadastrados`, `chamados_aguardando`, `chamados_em_andamento`, `chamados_concluidos_sucesso`, `chamados_concluidos_inconclusivo`, `chamados_total`, `buscas_ativas_total`, `pessoas_checadas`, `atualizado_em` |
| Números por zona e últimos chamados | `por_zona[]`, `ultimos_chamados[]` |
| **Depois dos eventos (Recuperar: registrar e aprender):** boletim em 3 ou 4 frases escrito por IA local e aberta (Qwen3 via Ollama, `qwen3:4b` por padrão), a **única IA do produto**: o código calcula os números e escreve os fatos, a IA só reescreve, e o sistema confere cada número e nome de zona antes de publicar (senão, vale o texto do código); resultados das visitas (resolvidos, encaminhados, inconclusivos, esperando); o que mais faltou nas casas; visitas por zona; tempo típico até a visita. O selo diz se o texto é da IA ou do sistema | `GET /transparencia/insights` |
| **Página inicial FarolPel:** topo com o farol varrendo o bairro (as casas conectadas recebem o alerta; as de fora do digital ficam no escuro até o facho chegar), seção "Conectados e fora do digital" com o dado do IBGE (17,7 milhões sem internet em 2025, PNAD Contínua TIC), os 6 passos do chamado até a porta e o resultado para a população com a explicação de como a IA entra. Animações só em CSS, desligadas com `prefers-reduced-motion` | `dashboard/src/comum/Farol.tsx` |
| **Renderizada no servidor (SSR):** `/`, `/transparencia`, `/como-funciona` e `/participar` chegam em HTML pronto, com os números e o boletim; o navegador hidrata e segue atualizando a cada 15 s. O painel (`/admin`) segue só no navegador | middleware do Vite (`dashboard/vite.config.ts`, `src/entrada-servidor.tsx`) |
| Sem dado pessoal | só agregados |

### Termos `/termos` (sem login)
| Funcionalidade | Dados |
|---|---|
| Mostrar os termos de uso e privacidade | texto e versão de `geral/docs/termos-de-uso.md` |

## mobile

### Login (voluntário)
| Funcionalidade | Dados |
|---|---|
| Entrar | `contato`, `senha` → `token`, `voluntario_id` |
| Manter a sessão offline | `token` no `expo-secure-store` |
| Sair (apaga do celular o token, os chamados e a fila) | `token` |
| Conta inativa não entra | `status: inativo` → 401 |

### Cadastro de voluntário
| Funcionalidade | Dados |
|---|---|
| Cadastrar | `nome`, `contato`, `senha`, `lat`, `lon`, `aceite_termos` |
| Mostrar a zona pela localização | `lat`, `lon` → `zona_id` |
| Aceitar os termos (obrigatório, 18+, ciente de que os relatos ficam se sair) | `aceite_termos` → `termos_versao`, `termos_aceitos_em` |

**Campos**
| Campo | Rótulo | Placeholder / ajuda | Para que serve |
|---|---|---|---|
| `nome` | Seu nome | "Como você quer ser chamado" | A Defesa Civil vê na aprovação e nos relatos |
| `contato` | Seu telefone (WhatsApp) | "(53) 9XXXX-XXXX" | Login e contato da Defesa Civil com você |
| `senha` | Senha | "Mínimo 8 caracteres" | Entrar no app |
| `lat`, `lon` | Onde você mora ou costuma estar | "Toque em usar minha localização. Só a Defesa Civil vê." | Define a sua zona; os chamados da sua zona aparecem primeiro |

### Minha conta
| Funcionalidade | Dados |
|---|---|
| Ver o status (aguardando, aprovado, não aprovado) | `status`, `motivo_rejeicao` |
| Ver meus dados | `nome`, `contato`, `zona_id`, `termos_aceitos_em` |
| Sair da plataforma. Apaga meus dados pessoais e interesses, a conta fica inativa e os relatos que enviei ficam. Apaga tudo do celular | `voluntario_id` → `status: inativo` |

### Cadastro de pessoa vulnerável (sem login)
Feito por vizinho, familiar ou conhecido; o voluntário não cadastra. Entra `pendente` e só vai para o mapa e a busca ativa depois que a Defesa Civil aprova no painel. Recusar apaga na hora. Não guardamos quem cadastrou.

| Funcionalidade | Dados |
|---|---|
| Cadastrar | `nome`, `idade`, `endereco`, `lat`, `lon`, `mora_sozinho`, `acamado`, `mobilidade_reduzida`, `deficiencia`, `observacao`, `apoio_nome`, `apoio_contato` |
| Aceitar os termos (obrigatório) | `aceite_termos` |
| Mostrar o protocolo e a zona | `protocolo`, `zona_id` |

**Campos**
| Campo | Rótulo | Placeholder / ajuda | Para que serve |
|---|---|---|---|
| `nome` | Nome da pessoa | "Ex.: Maria" | Para o voluntário chamar pelo nome ao chegar |
| `idade` | Idade | "Ex.: 82" | Ajuda a Defesa Civil a ver quem precisa de mais cuidado |
| `endereco` | Endereço ou referência | "Ex.: Rua X, 123, casa dos fundos, portão azul" | Para o voluntário achar a casa |
| `lat`, `lon` | Localização | "Use o GPS estando na casa da pessoa, ou arraste o ponto no mapa" | É o ponto usado na busca ativa: sem localização certa, a pessoa não é achada |
| `mora_sozinho` | Mora sozinha? (sim, não, não sei) | "Sim se passa a maior parte do dia sem ninguém em casa" | Quem mora só não tem quem ajude a sair |
| `acamado` | Fica acamada? (sim, não, não sei) | "Sim se passa a maior parte do tempo na cama" | Pode precisar de mais pessoas ou maca para sair |
| `mobilidade_reduzida` | Tem dificuldade para andar? (sim, não, não sei) | "Usa bengala, andador, cadeira de rodas ou não consegue subir escada" | Precisa de ajuda para sair de casa |
| `deficiencia` | Tem alguma deficiência? (sim, não, não sei) | "Visual, auditiva, intelectual ou outra que dificulte entender um aviso ou sair sozinha" | O voluntário sabe como se aproximar e se comunicar |
| `observacao` | Cuidados importantes no atendimento (opcional, máx. 300 caracteres) | "Ex.: usa oxigênio em casa; toma remédio de pressão todo dia; não ouve bem, bata forte na porta; tem cachorro bravo. Escreva só o que ajuda no atendimento. Não coloque diagnóstico detalhado, CPF ou documentos." | Dado de saúde (sensível pela LGPD): só a Defesa Civil e os voluntários do chamado veem |
| `apoio_nome` | Nome do apoio (opcional) | "Ex.: Rosa, vizinha da frente". Vizinho, familiar ou conhecido; pode ser quem está cadastrando | A Defesa Civil sabe a quem perguntar pela pessoa. Sem apoio, painel e app mostram "Sem apoio" |
| `apoio_contato` | Telefone do apoio (opcional) | "(53) 99999-9999. Peça permissão a essa pessoa antes." | Para confirmar se a pessoa saiu ou avisar a família |

### Chamados (só aprovado)
| Funcionalidade | Dados |
|---|---|
| Baixar para o SQLite todos os chamados aguardando atendimento ou em andamento | `id`, `origem`, `categoria`, `titulo`, `descricao`, `acao`, `endereco`, `lat`, `lon`, `zona_id`, `liberado_em`, `status`, `vulneravel` (opcional: `nome`, `idade`, `endereco`, `lat`, `lon`, condições, `observacao`, `apoio_nome`, `apoio_contato`), `chamado_origem_titulo`, `interessados`, `eu_tenho_interesse` |
| Selo **"Busca ativa: esta pessoa não pediu ajuda"** | `origem: busca_ativa` |
| Chamado sem endereço mostra a descrição e a zona | `descricao`, `zona_id` |
| Ordem: primeiro a zona do voluntário, depois a busca ativa, depois quem tem menos interessados | |
| Ver a lista sem sinal | SQLite `chamado` (`id`, `dados`, `baixado_em`) |
| Aviso "liberado a partir de" | `liberado_em` |
| **Antes de ir:** com apoio, "Ligue para o apoio antes de ir. Se ninguém atender, vá até a casa." e o botão "Ligar para o apoio" (só abre o discador). Sem apoio, "Sem apoio: vá direto até a casa." | `vulneravel.apoio_nome`, `vulneravel.apoio_contato` |
| **Rota até a casa, sem internet:** mapa de Pelotas em tela cheia, caminho pelas ruas (a pé ou de carro) calculado no celular, posição ao vivo pelo GPS, quanto falta e nova rota quando a pessoa sai do caminho. O mapa não sabe quais ruas estão alagadas (a tela avisa). Fora de Pelotas, oferece abrir outro app de mapas | `lat`, `lon` da casa, GPS e as ruas embutidas no app |
| Chamado com resultado (ou concluído, encaminhado, pessoa `visitado_inativo`) some da lista | a lista inteira é trocada no SQLite |

### Interesse
| Funcionalidade | Dados |
|---|---|
| Marcar ou desmarcar interesse | `chamado_id`, `voluntario_id`, `interesse` |
| Ver quantos já vão | `interessados`, `eu_tenho_interesse` |
| Sem sinal, vai para a fila | SQLite |

### Relato (vídeo)
| Funcionalidade | Dados |
|---|---|
| **Registro da visita: vídeo curto ou texto.** "Cheguei: registrar a visita" abre a câmera, com "Escrever em vez de gravar" ao lado. Vídeo de até 1 min, com contagem regressiva; para sozinho em 60 s | `expo-camera`: `maxDuration: 60`, `videoQuality: '480p'` |
| Comprimir antes de salvar: alvo 480p, H.264 ~800 kbps, áudio AAC mono 64 kbps (≈ 6,5 MB/min). Se passar de 10 MB, comprime de novo | `react-native-compressor` (MIT) [confirmar licença; precisa de build de desenvolvimento, **não roda no Expo Go**; ver `mobile/AGENTS.md`] |
| Rever o vídeo e regravar antes de salvar | arquivo local |
| Texto opcional | `texto` |
| **Como foi a visita?** (obrigatório para salvar): Resolvido · Não resolvido, encaminhar à Defesa Civil · Inconclusivo, não consegui ver a pessoa | `resultado` |
| Registrar GPS e hora | `lat`, `lon`, `criado_em` |
| Salvar na fila offline. O vídeo fica na pasta do app até o envio | `id` (UUID), `chamado_id`, `voluntario_id`, `video_local`, `video_segundos` → SQLite `fila_relato` |

**Campos**
| Campo | Rótulo | Placeholder / ajuda | Para que serve |
|---|---|---|---|
| `video` | Vídeo (até 1 min) | "Mostre a situação da casa e conte como a pessoa está, quem está com ela e o que está faltando agora. Mostre o rosto das pessoas só se ajudar no atendimento." | A Defesa Civil assiste. O vídeo não passa por IA |
| `texto` | Texto (máx. 500 caracteres; sozinho já vale como registro) | "Ex.: precisa de remédio hoje; árvore caída bloqueando a rua" | Complementa o vídeo, ou substitui quando não dá para falar |

### Sincronização offline
| Funcionalidade | Dados |
|---|---|
| Tudo que o voluntário faz sem sinal vai para a fila: relato e interesse | SQLite `fila_relato` e fila de ações |
| Envia sozinha quando o sinal volta, ou em "Enviar agora". Um item por vez, na ordem | conexão |
| Envio do vídeo em 3 passos: 1) pede a URL assinada; 2) sobe o vídeo direto para o storage (PUT, timeout 300 s); 3) manda os metadados do relato | `POST /relatos/{id}/upload` → `url`, `chave`; `PUT` no storage; `POST /relatos` com `video_chave` |
| Se cair no meio, recomeça do passo que falhou. O mesmo `id` não duplica (idempotente) | `id` |
| Tira da fila quando a API confirma o recebimento e apaga o vídeo local | `status: pendente` ou `processado` |
| Mostra "Enviado. A Defesa Civil vai analisar." | |
| Chamado ou pessoa excluída (404): tira da fila, apaga o vídeo local e avisa | status HTTP |
| Indicador "offline · N na fila", com o tamanho total pendente | conexão, total da fila, MB |

### Termos
| Funcionalidade | Dados |
|---|---|
| Ler os termos sem sinal | texto embutido de `geral/docs/termos-de-uso.md` |

## Vídeos (storage)
| Item | Regra |
|---|---|
| Onde | Storage de objetos compatível com S3, **fora do banco SQL**: SeaweedFS (Apache-2.0) no `docker-compose` da API [confirmar licença e imagem antes de adotar]. A API usa `@aws-sdk/client-s3` (Apache-2.0), então dá para trocar por qualquer storage S3 sem mudar código |
| Sem Docker | `ARQUIVOS_DRIVER=disco` grava em `api/data/arquivos/`, com as mesmas chaves |
| No banco SQL | Só os metadados: tabela `arquivo` (`id`, `relato_id`, `chave`, `content_type`, `bytes`, `segundos`, `criado_em`) |
| Chave | `relatos/{relato_id}/video.mp4` |
| Limites | 1 vídeo por relato, máx. **60 s** e **10 MB**, `video/mp4` (H.264 + AAC). Fora disso: 413 (grande demais) ou 422 (tipo ou duração errados) |
| Upload | Direto do celular para o storage, com URL assinada (PUT, válida por 15 min). A API não recebe o arquivo |
| IA | Nenhuma: o vídeo é só guardado e assistido pela Defesa Civil |
| Leitura | O painel recebe uma URL assinada válida por 15 min e assiste direto do storage. O painel só lê |
| Exclusão | Excluir pessoa vulnerável apaga os vídeos do storage e as linhas de `arquivo`. Voluntário inativo e pessoa `visitado_inativo` não apagam nada |
| Escala | Vídeo de 30 a 60 s ≈ 3 a 7 MB, então 10 mil relatos ≈ 30 a 70 GB [estimativa] |
