# Contrato entre as partes (v3: busca ativa automática)

O que o produto faz, tela por tela: `geral/docs/features.md`. Este arquivo diz como as três apps conversam. A v2 (ocorrências por zona, foto e áudio) foi substituída em 13/12 (`geral/docs/decisions.md`) e continua no histórico do git.

**Fonte única de verdade:** a API (`api/src/**`). Os tipos espelhados ficam em `dashboard/src/api/tipos.ts` e `mobile/src/api/tipos.ts`. Mudou rota, campo ou valor? Atualize a API, os dois espelhos e este arquivo no mesmo commit e avise no grupo. Campo opcional novo não quebra ninguém.

## Fluxo da demo
1. **Chega um chamado** de outro sistema (webhook). Exemplo: "sem luz" num ponto do Laranjal. Para disparar na hora, use o `curl` da tela Integrações ou do `api/README.md`.
2. **O sistema cruza o local com quem está fora do digital** (raio por categoria ou polígono, configuráveis) e cria um chamado de busca ativa por pessoa, direto no app e no painel. Quem foi visto há menos de `reatendimento_dias` não entra.
3. **O voluntário** vê a busca ativa no app. Se a pessoa tem apoio (familiar ou vizinho), liga antes; se ninguém atender, vai. Marca "Eu vou", fica sem sinal, faz o registro da visita (vídeo curto ou texto) e marca o resultado: **resolvido**, **não resolvido** (encaminha à Defesa Civil) ou **inconclusivo**. Fica "Offline · 1 na fila".
4. **O sinal volta:** o vídeo sobe e a Defesa Civil assiste. O texto opcional do voluntário passa por uma regra de palavras-chave (sem IA), que marca necessidades e urgência.
5. **A Defesa Civil** vê os encaminhados (não resolvidos), conclui ou devolve aos voluntários. A página pública soma, sem dado pessoal.

Exemplo de observação escrita: `Dona Maria está bem, mas caiu uma árvore no pátio, a luz está cortada e ela está sem o remédio da pressão, precisa que alguém traga hoje` (a regra marca `energia`, `remedio`).

## Convenções
- JSON em `snake_case`, rotas com prefixo `/api`. Datas ISO 8601 com fuso. `lat`/`lon` em WGS 84; em GeoJSON, `[lon, lat]`.
- `id` é inteiro, menos o do relato e o do "Ninguém atendeu": UUID gerado no celular.
- Campo desconhecido é `null`; lista vazia é `[]`.
- Erro: `{"detail": "mensagem em português"}`. 401 sem login, 403 sem permissão, 404 não existe, 409 conflito, 413 grande demais, 422 entrada inválida.
- Login: `Authorization: Bearer <token>`. Toda rota exige Defesa Civil (`admin`), menos as marcadas.
- O painel chama `/api/...` (proxy do Vite). O app usa `EXPO_PUBLIC_API_URL`. Sem essa variável, o Android em desenvolvimento usa `http://10.0.2.2:8000` para acessar a API do computador pelo emulador. Nas demais plataformas o padrão é `http://localhost:8000`.
- Nenhum dado pessoal real no seed, nos testes ou no git.

## Valores permitidos
| Campo | Valores |
|---|---|
| `chamado.origem` | `integracao` · `manual` · `busca_ativa` |
| `chamado.acao` | `retirada_antecipada` (antes do evento) · `checagem_pos_evento` (depois) |
| `chamado.status` | `aguardando_atendimento` → `em_andamento` (primeiro relato ou "Eu vou") → pelo `resultado` do voluntário: `concluido_sucesso` (resolvido), `encaminhado` (não resolvido: vai para a Defesa Civil e sai do app) ou `concluido_inconclusivo` (inconclusivo ou "Ninguém atendeu"). A Defesa Civil conclui (`concluido_*`) ou devolve (`em_andamento`) |
| `relato.resultado` · `chamado.resultado` | `resolvido` · `nao_resolvido` · `inconclusivo` (quem escolhe é o voluntário; a IA não decide). Resolvido e não resolvido gravam `chamado.atendido_em` |
| `chamado.local_tipo` | `ponto` · `rua` · `bairro` · `zona` · `null` |
| `voluntario.status` | `pendente` · `aprovado` · `rejeitado` · `inativo` |
| `vulneravel.status` | `pendente` (aguarda a Defesa Civil; fora do mapa e da busca ativa) → `ativo` · `visitado_inativo`. Recusar apaga o cadastro na hora |
| `relato.status` | `pendente` (a regra de palavras-chave ainda vai ler o texto) · `processado` |
| `relato.origem_resumo` | `fallback` (regra de palavras-chave sobre o texto, sem IA) · `null` (sem texto) |
| `resumo.situacao` | `ok` · `precisa_ajuda` · `removido` · `nao_encontrado` · `null` |
| `resumo.necessidades[]` | `remocao` · `remedio` · `agua` · `alimento` · `energia` · `abrigo` · `atendimento_saude` · `outro` |
| `alertas.fonte` | `inmet` · `indisponivel` (nunca inventamos aviso) |
| `saude.ia` / `saude.banco` | `ollama`, `fallback` (estado da IA do boletim público) / `postgres`, `sqlite` |

## Receber um chamado (webhook)
```http
POST /api/integracoes/chamados
X-Integracao-Token: <token da fonte>
Content-Type: application/json

{
  "id_externo": "199-2026-0042",
  "categoria": "falta de luz",
  "titulo": "Poste caído",
  "descricao": "Quarteirão sem luz desde as 22h",
  "local": { "lat": -31.7665, "lon": -52.233 },
  "raio_m": 300
}
```
Resposta **202**: `{"chamado_id": 12, "busca_ativa_criados": 5, "busca_ativa_existentes": 0, "avisos": []}`

- Obrigatórios: `id_externo`, `categoria`, `titulo`. Opcionais: `descricao`, `local`, `raio_m`, `acao`, `liberado_em`, `vulneravel_protocolo`.
- `local` aceita `lat`+`lon`, `rua` (e `numero`), `bairro` ou `zona_id`. Ponto e rua usam o raio; bairro e zona usam o polígono. Sem `raio_m`, o raio vem da categoria [estimativa]: queda de árvore 100 m, alagamento 300 m, vendaval 500 m, falta de luz 1.000 m; as outras usam `busca_ativa_raio_m` (13/12, U9). Ruas e bairros vêm do GeoPelotas em `DADOS_DIR`, sem geocodificador externo.
- **Repetir o mesmo `id_externo` não duplica** nada.
- Local não achado, categoria desconhecida (vira `outro`) ou protocolo inexistente: o chamado entra do mesmo jeito e o problema vai em `avisos`.
- O token aparece **uma vez**, ao criar a fonte ou gerar outro. No banco fica só o hash.

## Busca ativa
- **O chamado de fora é só entrada (13/12).** Painel, app, mapa e página pública mostram só chamados de pessoa: a busca ativa (`origem=busca_ativa`) ou um chamado já ligado a uma pessoa (`vulneravel_id`). O chamado recebido por integração, alerta ou formulário, sem pessoa, fica no banco, gera as buscas e não aparece em lista nenhuma. O registro dele fica no log da integração (`/integracoes/{id}/recebimentos`).
- Um chamado por pessoa `ativa` dentro da área. Quem já tem busca ativa aberta não ganha outra: o chamado novo é ligado ao que existe.
- A pessoa ligada ao próprio chamado de origem não entra na busca dele.
- `busca_ativa_automatica: true` envia na hora. Com `false`, espera `POST /chamados/{id}/aprovar`, que o painel chama na própria busca ativa (aprova só ela).
- A ação vem da categoria (Configurações), se o chamado não disser qual é.
- Quem foi cadastrado depois do chamado não entra sozinho: use "Buscar de novo" (`POST /chamados/{id}/busca-ativa`).

## Prioridade (vida primeiro, 13/12, U9)
Todo chamado da lista do voluntário, da lista do painel e de `vulneraveis` no detalhe traz `prioridade: {pontos, nivel, motivos}`. Pesos em `api/src/chamados/prioridade.ts`, todos [estimativa]. A lista do painel e o detalhe também trazem `pessoa: {idade, acamado, mobilidade_reduzida, mora_sozinho, deficiencia} | null` (campos fixos do cadastro), para o painel mostrar sempre as mesmas etiquetas na mesma ordem. E `ultima_visita_em` (ISO ou null): a hora em que o voluntário tocou em salvar o último registro de visita, no relógio do celular (`criado_em` do relato). Sem sinal, o envio chega depois, mas vale a hora da visita.
- `nivel`: `vida` (urgência no último relato ou ainda pendente após vídeo sem texto legível, "Ninguém atendeu" sem relato depois, ou relatos que divergem) · `alta` (60 pontos ou mais) · `normal` · `baixa` (último relato diz que está bem ou já saiu de casa, sem necessidade: vai para o fim, nunca some).
- Pontos: urgência +100; "Ninguém atendeu" +60 e +10 por hora (até 6 h); relatos divergem +40; precisa de ajuda +30; acamada +30 (+20 em falta de luz ou enchente); dificuldade para andar +20 (+10 em alagamento, enchente ou deslizamento); mora sozinha +15; deficiência +10; 80+ anos +10, 70+ +5; outros chamados a até 1 km nas últimas 6 h +10 cada (até 3, só com pessoa); ninguém indo +10, e mais +10 depois de 30 min.
- `motivos`: frases curtas, da mais grave para a menos ("Ninguém atendeu há 2 horas", "Acamada em falta de luz", "Ninguém vai há 45 min").
- Ordem: lista do painel = abertos por nível e pontos, depois encerrados do mais novo. Lista do voluntário = `vida` primeiro, depois minha zona, busca ativa, nível e pontos, menos interessados. `vulneraveis` do detalhe = abertas por prioridade, encerradas no fim.

## Rotas

### Login
| Rota | Quem | Entrada → saída |
|---|---|---|
| `POST /auth/admin` | público | `{email, senha}` → `{token, nome}` (24 h) |
| `POST /auth/voluntario` | público | `{contato, senha}` → `{token, voluntario_id}` (90 dias) |
| `GET /auth/eu` · `POST /auth/sair` | logado | quem é · 204 |

### Públicas
| Rota | Entrada → saída |
|---|---|
| `GET /saude` | `{ok, ia, banco}` |
| `GET /transparencia` | números gerais, por zona e os últimos chamados de pessoa (só categoria e zona) |
| `GET /transparencia/insights` | resultado das visitas para a população: `visitas`, `resolvidos`, `encaminhados`, `inconclusivos`, `em_aberto`, `pct_*`, `urgencias`, `horas_ate_visita` (mediana), `por_zona[]`, `por_categoria[]`, `necessidades[]` (pessoas por necessidade, da IA do relato), `necessidades_por_zona[]` e `boletim {texto, origem: ia\|regra, modelo}`. **O código calcula; a IA local (`OLLAMA_MODELO_BOLETIM`) só escreve o boletim**, e o texto só vale se todo número citado existir nas estatísticas (senão, texto da regra). A rota nunca espera a IA: devolve o último boletim para os mesmos números, ou o da regra com `boletim_atualizando: true`, e gera o novo em segundo plano. Sem nome, endereço ou texto livre |
| `GET /zonas/de?lat=&lon=` | `{zona: {id, nome} \| null, rua, bairro}`: `rua` é a mais perto (até 80 m) e `bairro` o que contém o ponto, do GeoPelotas; nulos sem `DADOS_DIR`. O app usa para preencher o endereço pelo GPS |
| `GET /zonas/rua?nome=` | `{ponto: {lat, lon} \| null, zona}`: ponto da rua (a do CEP), para o mapa do cadastro abrir perto da casa |
| `POST /voluntarios` | `nome, cpf, contato, senha (≥ 8), lat, lon, aceite_termos: true` + `endereco` (≤ 300, rua, número, bairro e CEP; só o painel vê) → 201, `pendente`. 409 se o telefone ou o CPF já existe |
| `POST /vulneraveis` | sem login, feito por vizinho, familiar ou conhecido (voluntário não cadastra). `nome, cpf, endereco, lat, lon, aceite_termos: true` + `idade, mora_sozinho, acamado, mobilidade_reduzida, deficiencia, observacao (≤ 300), apoio_nome (≤ 120), apoio_contato (≤ 40)` → 201 `{id, protocolo, zona_id, zona_nome}`, `pendente`. Não guarda quem cadastrou. Apoio é opcional: sem ele, painel e app mostram "Sem apoio". 409 se o CPF já tem cadastro. **Erro 422:** `detail` com o nome do campo como no formulário (`"CPF: os números não batem…; Telefone: …"`). **CEP:** o app confere no ViaCEP (público, sem chave) e, sem internet, aceita CEP de Pelotas (960…); o endereço vai montado em `endereco`. **CPF:** obrigatório nos dois cadastros, com ou sem pontuação, dígitos verificadores conferidos (422 se inválido), guardado só com os 11 dígitos. Só o painel recebe o CPF; o app do voluntário nunca |
| `POST /integracoes/chamados` | webhook, com o token da fonte |

### Voluntário (app)
| Rota | O que faz |
|---|---|
| `GET /voluntarios/eu` | meus dados e status |
| `DELETE /voluntarios/eu` | sair da plataforma: apaga os dados pessoais, conta `inativo`, relatos ficam. 204 |
| `GET /chamados/voluntario` | chamados abertos, já ordenados (ver Prioridade): risco à vida, minha zona, busca ativa, prioridade, menos interessados. Cada um com `prioridade`. 403 se não aprovado |
| `PUT /chamados/{id}/interesse` | `{interesse: true\|false}` → total atualizado |
| `POST /chamados/{id}/ninguem-atendeu` | `{id: uuid, criado_em}`. Encerra como `concluido_inconclusivo` (resultado `inconclusivo`), sem encaminhar; a pessoa continua ativa e pode ganhar outra busca. Reenviar o mesmo `id` não repete. Se já existe relato no mesmo instante ou depois, só registra |
| `POST /relatos/{id}/upload` | passo 1: `{chamado_id, content_type: "video/mp4", bytes, segundos}` → `{url, chave}` |
| `PUT <url>` | passo 2: o arquivo, com `Content-Type: video/mp4`. URL assinada, vale 15 min. Se começar com `/`, é relativa ao endereço da API (modo disco) |
| `POST /relatos` | passo 3: `{id, chamado_id, criado_em, lat, lon, texto (≤ 500), video_chave, video_segundos, resultado}` → **202** `{id, status}`. `resultado`: `resolvido` · `nao_resolvido` · `inconclusivo` (o app sempre manda). Precisa de texto ou vídeo. 409 se o vídeo não chegou ou se o `id` é de relato de outra pessoa (o `detail` diz qual) |

No painel, `sem_atendimento` indica uma visita sem resposta ainda sem relato processado do mesmo instante ou posterior. O selo segue a mesma regra da prioridade, inclusive quando a fila offline chega fora de ordem.

Vídeo: 1 por relato, até **60 s** e **10 MB**, MP4. Repetir o mesmo `id` não duplica.

### Defesa Civil (painel)
| Rota | O que faz |
|---|---|
| `GET /chamados?origem=&status=&categoria=&zona_id=` | só chamados de pessoa (ver Busca ativa). `origem` e `status` aceitam vários, separados por vírgula |
| `GET /chamados/mapa` · `GET /chamados/{id}` | buscas ativas abertas no ponto da casa (`area_geojson` nulo) · detalhe com pessoas achadas, interessados e relatos |
| `POST /chamados` | chamado manual: campos do webhook, sem `id_externo`, + `vulneravel_id` e `gerar_busca_ativa` |
| `PATCH /chamados/{id}` | `{vulneravel_id}`: liga ou desliga uma pessoa |
| `POST /chamados/{id}/concluir` | `{status, conclusao_observacao}`; vale também para `encaminhado` |
| `POST /chamados/{id}/manter-ativo` | `{comentario}`: "Devolver aos voluntários". O chamado volta a `em_andamento` (aparece de novo no app) e o comentário entra no histórico |

| `POST /chamados/{id}/aprovar` · `/busca-ativa` | numa busca ativa, envia só ela (409 se já foi); num chamado de origem, envia todas as buscas dele aguardando aprovação · busca de novo com `{raio_m}` (opcional; bairro e zona ignoram o raio). Quem já teve busca deste chamado, aberta ou concluída, não ganha outra |
| `GET /voluntarios?status=` · `GET /voluntarios/{id}` | lista e ficha |
| `PATCH /voluntarios/{id}` · `POST /voluntarios/{id}/desativar` | aprovar ou rejeitar (`motivo_rejeicao`) · apagar dados a pedido |
| `GET /vulneraveis?busca=&zona_id=&status=` · `GET /vulneraveis/{id}` | `busca` procura nome e protocolo |
| `POST /vulneraveis/{id}/inativar` · `/reativar` · `DELETE /vulneraveis/{id}` | sai da busca ativa (só a Defesa Civil, depois que família ou vizinho confirmou) · volta para a busca ativa · exclusão definitiva, com chamados, relatos e vídeos |
| `POST /vulneraveis/{id}/aprovar` · `POST /vulneraveis/{id}/recusar` | aprovar: `pendente` → `ativo` (entra no mapa e na busca ativa). Recusar: exclusão definitiva, 204. 409 se não estiver `pendente` |
| `GET` e `POST /integracoes` · `PATCH /integracoes/{id}` | fontes; criar devolve o token · `{ativa}` |
| `POST /integracoes/{id}/token` · `GET /integracoes/{id}/recebimentos` | gera outro token (o antigo para de valer) · últimos recebimentos, com erro |
| `GET` e `PUT /configuracoes` | `{busca_ativa_raio_m, busca_ativa_automatica, reatendimento_dias, categorias: [{nome, acao, raio_m}]}`. `raio_m` da categoria vale para ponto e rua (nulo = raio geral). `reatendimento_dias` (0 a 365, padrão 7 [estimativa]): quem foi visto (resolvido ou não resolvido) há menos que isso não ganha outra busca; 0 desliga |
| `GET /zonas` | polígonos e contagens |
| `GET /locais?busca=` | `{ruas, bairros}`. A API remove espaços das pontas. Se `busca` faltar ou tiver menos de 2 caracteres, devolve duas listas vazias. Se aparecer mais de uma vez, devolve 422. |
| `GET /alertas` | avisos do INMET para Pelotas e nível do canal |
| `POST /alertas/chamado` | `{codigo, zona_id}`: abre um chamado a partir do aviso. Decisão humana, nunca automática |

## IA
**A IA só entra no boletim público, com os dados das visitas registradas pelos voluntários no app** (`GET /transparencia/insights`, RF17). O registro da visita (vídeo curto ou texto) **não passa por IA**: a Defesa Civil vê o registro. A IA não decide o chamado (quem decide é o voluntário), não prioriza e não conclui. Nunca lança exceção.
- **Observação escrita do voluntário:** regra de palavras-chave, sem IA (`api/src/ia/resumo.ts`), no formato abaixo. Alimenta a prioridade (urgência) e o "o que mais faltou" da página pública.
```json
{
  "situacao": "precisa_ajuda",
  "pessoas_no_local": 1,
  "necessidades": ["remedio"],
  "urgencia_mencionada": false,
  "resumo": "..."
}
```
- **Boletim público** (`AI_MODE=ollama`, `OLLAMA_URL`, `OLLAMA_MODELO_BOLETIM`, padrão `qwen3:4b`, Apache-2.0, via Ollama, MIT; LM Studio descartado por ser fechado, edital 7.4): o código calcula as estatísticas e escreve os fatos; a IA só reescreve esses fatos em 3 ou 4 frases simples. O sistema confere cada número e cada nome de zona citados; se algo não bater, publica o texto do código (`origem: regra`). A rota nunca espera a IA: gera em segundo plano e guarda o texto para os mesmos números.
- **Qualidade:** a taxa de boletins aceitos pela conferência ainda não foi medida [confirmar].

## Alertas
- INMET `https://apiprevmet3.inmet.gov.br/avisos/ativos`, filtrando o geocode `4314407` (Pelotas). Citar a fonte.
- A API consulta o INMET e a FURG / Portos RS em paralelo. O painel espera até 2 s pelas fontes. Se o INMET não responder a tempo, recebe `fonte: indisponivel` e `avisos: []`. Se a medição do canal atrasar, recebe `nivel_canal: null`. A outra fonte continua disponível.
- Cada consulta externa pode continuar por até 8 s. Uma resposta que chegar depois dos 2 s fica disponível na próxima leitura. A API guarda cada resultado por 5 min. Se a consulta falhar, tenta novamente na primeira leitura após 30 s. Sem resposta do INMET, `POST /alertas/chamado` devolve 502 e não cria chamado.

## Portas e variáveis
| Serviço | Porta |
|---|---|
| API | 8000 |
| painel (`/` pública, `/admin` Defesa Civil) | 5173 |
| Postgres · SeaweedFS (Docker, opcionais) | 5432 · 8333 |
| Ollama (opcional) | 11434 |

Variáveis da API, com explicação: `api/.env.example`. No celular de verdade, `EXPO_PUBLIC_API_URL` usa o IP do notebook e, se os vídeos forem para o S3, `S3_PUBLIC_ENDPOINT` também.

## Dados do seed (`SEED=demo`, só em banco vazio, tudo inventado)
| O quê | Valor |
|---|---|
| Defesa Civil | `ADMIN_EMAIL` e `ADMIN_SENHA` do `.env.example` |
| Voluntários | 4 aprovados, contatos de `(53) 90000-0001` a `0004` (faixa que não existe no Brasil), senha `voluntario-local` |
| Voluntária pendente | 1 cadastro adicional, de Luísa Farias, para testar a aprovação no painel |
| Pessoas vulneráveis | 12 no Laranjal, Areal, Centro e Fragata, sendo 5 a menos de 300 m do ponto da demo (`-31.7665, -52.233`) e mais 2 a menos de 600 m |
| Fonte | "Central 199 (exemplo)", token `token-local-de-exemplo` |
| Chamados | 4 recebidos por integração, todos de hoje, que só aparecem pelas buscas ativas que geraram: falta de luz no Areal e árvore no Centro (por ponto), **vendaval no Centro** (zona, concluído: reaproveita a busca da Cecília e abre a do Rubens, já concluída) e **alagamento na Fragata** (zona, pendente: busca da Alzira sem voluntário). Um em cada aba do painel: **em campo** (Neli, Diego a caminho), **encaminhado** (Valdir: o Diego marcou não resolvido, falta remédio) e **encerrados** (Cecília e Rubens, resolvidos pela Elisa). O Laranjal fica livre para o chamado ao vivo |
| Massa (`SEED_MORADORES`, padrão 140; `0` desliga) | 140 moradores fora do digital em 15 grupos pelas 7 macrorregiões (longe dos casos acima e do Laranjal ao vivo), 8 voluntários a mais (`(53) 90000-0020` a `0027`), um em cada zona e dois em Três Vendas, 15 eventos de fora dos últimos 10 dias e visitas com resultados variados (cerca de 55 resolvidas, 45 encaminhadas à Defesa Civil, 10 sem encontrar o morador e 25 esperando). Sorteio com semente fixa: sai igual toda vez |

Recomeçar do zero: `npm run demo:zerar` na `api/`. Para ver a página pública e o boletim mudarem ao vivo: `node geral/scripts/simular-visitas.mjs` (uma visita a cada 15 s; `INTERVALO=5` para mais rápido).
