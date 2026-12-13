# Central NUPDEC · Aplicativo do voluntário

**Chamadas é a tela inicial.** O voluntário aprovado encontra em um só lugar todas as chamadas abertas pela Defesa Civil para os núcleos. Cada entrada mostra categoria, bairro, ação e liberação. A lista abre com a zona do voluntário primeiro, sem esconder as demais. O horário da última atualização indica a idade da cópia local.

**Recorte da maratona.** A [demo navegável](prototipo-mobile/README.md) usa os dois [chamados de exemplo](mock/chamados.json). Em Barro Duro, a Defesa Civil pede busca ativa após o temporal. Pessoas sem celular podem ficar sem atendimento porque não conseguem pedir ajuda pelo app. A família, um vizinho ou um voluntário pode cadastrá-las antes do evento. A Defesa Civil abre a chamada e o voluntário vai até elas. No Laranjal, o exemplo é a retirada antecipada por risco de cheia.

**Classificação.** “Pessoas vulneráveis” indica o público da ação de busca ativa neste exemplo. O critério é a dificuldade de pedir ajuda, independentemente da idade. “Retirada antecipada” indica a ação para a cheia. Na integração, preservar o tipo operacional do contrato e confirmar com a trilha 2 como identificar o público de cada chamada. Não inferir falta de celular pela idade ou pelo tipo de evento. Os nomes e endereços só aparecem ao abrir uma chamada.

**Mudança de 13/12.** A [decisão da equipe](decisions.md) substitui foto e áudio avulsos por um único vídeo obrigatório na comprovação de visita. O contrato v2 e os mocks ainda descrevem o formato anterior. A proposta abaixo depende de alinhamento com a trilha 2 antes de integrar API e painel.

Este guia propõe como implementar a trilha 4 em [mobile/](../../mobile/). O [contrato v2](contract.md) define o comportamento e os [mocks](mock/) mostram os formatos. Para a tecnologia, siga a [decisão de troca de stack](decisions.md) e as [regras locais](../../mobile/AGENTS.md). As referências a PWA, Dexie, IndexedDB, porta 5174 e simulação no DevTools ficaram desatualizadas.

## 1. O que já funciona no código de 12/12

| Parte | O que existe | Próxima alteração |
|---|---|---|
| [App.tsx](../../mobile/App.tsx) | Abre `nupdec.db` com `SQLiteProvider`, conta ocorrências e consulta a saúde da API | Manter o provedor. Abrir a sessão e os dados locais antes de tentar a rede |
| [cliente.ts](../../mobile/src/api/cliente.ts) | `API_URL` e `buscarSaude()` | Adicionar funções tipadas por operação e interpretar o erro `detail` |
| [banco.ts](../../mobile/src/offline/banco.ts) | Cria `ocorrencia` e `fila_relato`. Substitui a lista em transação e conta registros | Implementar leitura ordenada, sessão, inclusão e remoção da fila |
| [API de voluntários](../../api/src/voluntarios/voluntarios.controller.ts) | Cria, lista e consulta por ID. O [serviço](../../api/src/voluntarios/voluntarios.service.ts) cria com `status: pendente` e `zona_id: null` | A aprovação pelo painel e o cálculo da zona ainda dependem da API |
| [IA](../../api/src/ia/ia.controller.ts) | `POST /api/ia/resumir` testa um texto. [Saúde](../../api/src/saude/saude.controller.ts) informa `transcricao: indisponivel` | Integrar processamento ao recebimento de relatos. A rota de teste não registra visita |

**Limite atual da integração.** Ainda faltam na API as rotas de zonas, cadastro de vulneráveis, ocorrências, interesse e envio de relatos. É possível desenvolver e testar a experiência no aparelho usando respostas simuladas. Para demonstrar a integração completa, será preciso validar essas rotas e o painel juntos.

## 2. Telas e ações

O protótipo começa com a sessão aprovada. Os cadastros pertencem à preparação anterior ao evento e ficam fora da tela de emergência.

| Tela | Conteúdo e ação principal | Resultado esperado |
|---|---|---|
| Chamadas | Categoria, bairro, ação e liberação por chamada | Abrir os atendimentos em um toque. Mostrar o atalho de envio somente com pendências |
| Voluntário | Nome, contato e localização. Pedir GPS ao tocar em **Usar minha localização**. Confirmar antes de enviar | Guardar o ID devolvido. Mostrar **Aguardando aprovação** e **Consultar situação**. Se rejeitado, exibir o motivo quando informado |
| Cadastrar alguém | Quem cadastra, nome, idade, endereço ou referência, localização da residência, condições, observação e contato de referência | Mostrar zona e protocolo devolvidos. Se a rede falhar, manter o formulário e não inventar protocolo |
| Atendimentos | Nome, endereço e interessados em cada visita | Se houver só uma ocorrência, abrir os detalhes diretamente |
| Detalhes | Endereço, condições relevantes, observação, horário, interessados e **Tenho interesse** ou **Retirar interesse** | Usar o total confirmado. Interesse é voluntário e não reserva a visita. **Registrar visita** abre o relato |
| Comprovar visita | Gravar ou escolher vídeo, assistir, trocar e **Salvar no aparelho** | Aceitar um único vídeo com duração maior que zero e até 60 s. Confirmar a pendência somente após a gravação local |
| Pendências | Ocorrência, horário, último erro, **Sincronizar agora** | Exibir **Enviando e analisando…** e depois **Recebido pela Defesa Civil** ou **Mantido no aparelho** |

No cadastro, distinguir `false` de `null` com opções **Sim**, **Não** e **Não sei**. Confirmar que o GPS corresponde à residência. Quando a localização for recusada, permitir corrigir ou tentar de novo. Reservar coordenadas simuladas para a demonstração identificada como tal.

### Exemplo da primeira tela

```text
Defesa Civil · Chamadas                         2 abertas
Atualizado às 12h35

Pessoas vulneráveis · Barro Duro
Visitar moradores sem celular após o temporal.
Liberada às 12h30

Retirada antecipada · Laranjal
Apoiar a saída de moradores antes da cheia.
Liberada ontem às 21h00
```

Usar `FlatList` com chave pelo ID da ocorrência, `Pressable` com rótulos acessíveis e `StyleSheet.create`. Deixar o botão de salvar ao alcance do polegar, respeitar a área segura e manter o texto legível com fonte ampliada. Informar os estados por escrito, inclusive sem cor. A lista e o endereço precisam funcionar sem mapa.

## 3. Implementar em pequenas etapas

1. **Primeiro teste em modo avião (RF8 e RF10).** Abrir **Chamadas → Pessoas vulneráveis**. Escolher Maria, desligar a rede, salvar o vídeo e reabrir o app. A lista e a pendência precisam continuar disponíveis.
2. **Envio confiável (RF10 a RF13).** Implementar a fila, simular perda da resposta e repetir com o mesmo ID. Conectar à rota real assim que estiver disponível. Conferir o registro no painel.
3. **Cadastros e interesse (RF1 a RF4 e RF9).** Ligar o cadastro e a consulta reais. Validar aprovação, protocolo e contadores com os exemplos até a API completar essas operações.
4. **Mídia e ensaio completo (RF10 a RF13).** Testar seleção, reprodução e envio de vídeo. Ao gravar no app nativo, mostrar o tempo e encerrar aos 60 segundos. Se o vídeo escolhido for longo demais, informar o limite e pedir outro.
5. **Se sobrar tempo**, adicionar filtro local por zona e por interesse. Manter todas as zonas no banco. Login real, recompensas, SMS e push ficam para depois do evento.

Os [requisitos funcionais](projeto.md) descrevem o escopo original. A Defesa Civil publica alertas e abre, encaminha e conclui chamados no painel. O voluntário consulta e responde pela central. A IA permanece na API.

### Organização sugerida dentro de mobile/

| Arquivo | Responsabilidade |
|---|---|
| `App.tsx` | Inicializar SQLite e restaurar a sessão. Se adotar Expo Router, configurar sua entrada e mover o provedor para `src/app/_layout.tsx` |
| `src/telas/` | Início, cadastros, lista, detalhes, relato e pendências. Começar com estado de tela simples e passar IDs |
| `src/api/tipos.ts` e `cliente.ts` | Tipar entradas e respostas em TypeScript strict, preservar `snake_case` e campos nulos |
| `src/api/simulado.ts` | Implementar as mesmas operações com dados sintéticos, incluindo falha, aprovação e repetição de ID |
| `src/offline/banco.ts` | Consultas parametrizadas, migrações e transações |
| `src/offline/sincronizar.ts` | Controlar uma execução por vez, preparar o envio e confirmar o retorno |
| `src/midia/captura.ts` | Permissões, gravação, cópia persistente e limpeza de arquivos confirmados |

Manter os testes ao lado dos módulos. Para os mocks, usar cópias de teste dos JSON necessários dentro do app e comparar com os originais quando o contrato mudar. Selecionar explicitamente o cliente simulado na inicialização e exibir **Demonstração com dados simulados**. Nunca trocar para ele automaticamente após falha real, pois isso poderia remover um relato sem ter sido recebido. Isolar o banco de simulação do banco real.

## 4. Integração com a API

Usar `EXPO_PUBLIC_API_URL` sem o sufixo `/api`. O cliente acrescenta `/api` uma vez antes dos caminhos abaixo. Datas em ISO 8601 com fuso e coordenadas em `lat` e `lon`. Não fixar IDs do roteiro no código.

| Operação | Como implementar | Referência |
|---|---|---|
| `GET /saude` | Diagnóstico de IA, banco e transcrição. Falha não impede abrir dados locais | [Resposta](mock/saude.json) |
| `POST /voluntarios` e `GET /voluntarios/{id}` | Enviar nome, contato e coordenadas. Salvar o ID e consultar ao voltar ao app ou atualizar | [Entrada](mock/voluntario-entrada.json) e [resposta](mock/voluntario.json) |
| `GET /zonas/de?lat=…&lon=…` | Prévia de zona. Se vier `null`, pedir revisão da posição. O servidor calcula a zona final | [Zona](mock/zona-de.json) |
| `POST /vulneraveis` | Enviar `cadastrado_por` como `familia`, `vizinho` ou `voluntario` e os campos do formulário | [Entrada](mock/vulneravel-entrada.json) e [protocolo](mock/vulneravel-criado.json) |
| `GET /chamados?status=aberto` | Proposta para o app. Consultar as chamadas abertas de todas as zonas, com uma entrada por ID, inclusive sem ocorrência associada. O contrato atual prevê esse consumo pelo painel. | [Chamadas](mock/chamados.json) |
| `GET /ocorrencias?voluntario_id=…` | Agrupar por `chamado_id` em todas as zonas. Usar o objeto `vulneravel` dentro de cada ocorrência para abrir detalhes offline | [Lista do app](mock/ocorrencias.json) |
| `PUT /ocorrencias/{id}/interesse` | Mandar `voluntario_id` e `interesse` booleano. Atualizar `interessados` e `eu_tenho_interesse` no SQLite e na tela | [Retorno](mock/interesse.json) |
| `POST /relatos` | Proposta de envio de vídeo em `FormData`. Validar o UUID e o estado da resposta | [Mock anterior](mock/relato.json), pendente de atualização pela trilha 2 |

**Proposta para o MVP.** Cadastros e mudanças de interesse exigem conexão. Sem rede, mostrar o último total com horário e manter a consulta e o registro de visita disponíveis para a sessão aprovada. Antes de `liberado_em`, mostrar quando o chamado será liberado e bloquear a visita. Comparar instantes com fuso. Confirmar com a trilha 2 se também deve bloquear o interesse antecipado.

## 5. Como garantir que o relato sobreviva à perda de sinal

### Baixar e consultar

- Guardar no SQLite o ID do voluntário, último estado confirmado, dono da lista e data da última atualização, inclusive quando a resposta for `[]`. Só reutilizar a lista para o mesmo voluntário aprovado. Em caso de 403, bloquear dados de campo e reconsultar o cadastro sem apagar pendências.
- Ampliar `BancoOffline` com `getAllAsync` e atualizar os testes. Acrescentar uma coluna de posição à tabela `ocorrencia` por migração versionada. Preservar a ordem da resposta com `ORDER BY posicao`. O ID sozinho perde a preferência por zona e menor número de interessados.
- Validar a resposta inteira antes de chamar `salvarOcorrencias`. Gravar a posição e os metadados na mesma transação da substituição. Em falha, continuar com a última cópia. Uma lista vazia válida substitui a anterior. A atualização jamais limpa `fila_relato`.

### Capturar e salvar

1. Gerar um UUID v4 uma única vez e registrar `criado_em` no momento da visita. Bloquear toque duplo durante o salvamento.
2. Pedir câmera e microfone ao gravar. Oferecer seleção de vídeo se a câmera estiver indisponível. Validar duração e reprodução, salvar uma cópia persistente por UUID e verificar o arquivo antes de confirmar. Se faltar espaço, manter a visita aberta para nova tentativa.
3. Inserir em `fila_relato(id, dados, criado_em)` os IDs da ocorrência e do voluntário, coordenadas da visita, caminho do vídeo, duração e tipo de mídia. O binário fica fora do JSON.
4. Mostrar o contador após a gravação. Se houver conexão, iniciar o mesmo processo de envio usado pelo botão manual.

### Sincronizar

Ler a fila do voluntário em ordem de criação. A cada retorno ao primeiro plano, reconexão detectada ou toque em **Sincronizar agora**, iniciar uma rodada se nenhuma estiver ativa. Processar cada item no máximo uma vez por rodada.

| Resultado | Ação local |
|---|---|
| HTTP 2xx, mesmo UUID e `status: processado` | Remover apenas essa linha, depois limpar seus anexos. Atualizar lista e contador |
| Sem rede, limite de 120 s atingido ou erro 5xx | Preservar tudo e interromper a rodada. Repetir com o UUID original |
| `pendente`, resposta inválida ou UUID divergente | Manter o registro e sinalizar que falta confirmação |
| 403 | Pausar a fila e verificar aprovação |
| 422 ou arquivo ausente | Mostrar o motivo e permitir revisão. Não descartar o registro nem travar os demais |

**Proposta para a trilha 2.** Manter os identificadores, horário e coordenadas do multipart. Receber um arquivo `video`, validar novamente sua duração no servidor e devolver `video_url` para reprodução no painel. Combinar formatos de mídia e limites de tamanho com o time. Essa proposta ainda não altera as rotas compartilhadas.

O servidor deve devolver o mesmo resultado para UUID repetido. Se houver fala, extrair a faixa de áudio do vídeo e encaminhar a transcrição ao resumidor. Sem fala ou em falha de transcrição, manter o vídeo para revisão humana e deixar o resumo vazio. Somente a Defesa Civil conclui a ocorrência.

## 6. Executar e verificar

Usar Node 24 e dois terminais PowerShell a partir da raiz. Os comandos iniciam o esqueleto atual.

```powershell
# Terminal 1
Set-Location api
npm ci
npm run start:offline
```

```powershell
# Terminal 2, emulador Android
Set-Location mobile
npm ci
$env:EXPO_PUBLIC_API_URL = 'http://10.0.2.2:8000'
npx expo start
```

No aparelho físico, substituir `10.0.2.2` pelo IP local do computador na mesma rede. Verificar `http://<IP>:8000/api/saude` no aparelho. O modo offline da API usa SQLite no computador. Para testar a perda de sinal, desconectar o aparelho.

O [package.json](../../mobile/package.json) já inclui Expo 58 e SQLite. Para GPS, câmera, vídeo, arquivos e UUID, avaliar `expo-location`, `expo-camera`, `expo-video`, `expo-file-system` e `expo-crypto`. Conferir licença e compatibilidade na [referência do SDK 58](https://docs.expo.dev/versions/v58.0.0/) antes de adicionar cada módulo com `npx expo install`. Configurar permissões em `app.json`. Usar build local para o ensaio de reabertura sem rede, evitando depender do servidor de desenvolvimento.

### Critérios de aceite

Executar em `mobile/` após implementar cada etapa.

```powershell
npm run lint
npm run typecheck
npm test -- --runInBand
```

- [ ] **Sessão.** Cadastro pendente ou rejeitado não abre a lista. Aprovação permite baixar. Trocar de voluntário não expõe a cópia anterior.
- [ ] **Cadastro assistido.** Uma vizinha cadastra Neusa, recebe protocolo e vê Barro Duro. A próxima atualização inclui Neusa no chamado aberto da zona.
- [ ] **Distribuição.** No cenário sintético, Maria começa com zero interessados e Pedro com quatro. Marcar duas vezes o mesmo interesse mantém Maria com um. Retirar volta a zero.
- [ ] **Persistência.** Salvar um vídeo de 60 s, reabrir sem rede e reproduzi-lo em **Chamadas → Retomar envio → Revisar vídeo**. Recusar vídeo de 61 s. A recusa de permissão ou um arquivo inválido não pode gerar comprovação.
- [ ] **Falha durante o envio.** Simular resposta perdida após gravação no servidor. Reenviar e conferir um único UUID no servidor e zero pendências. Repetir com dois relatos e confirmar que o sucesso de um não apaga o outro.
- [ ] **Ponta a ponta.** Gravar o [texto de exemplo da Carla](contract.md) no vídeo. Conferir no painel a reprodução e a sugestão de ajuda quando a fala puder ser transcrita. A decisão é humana.

**Meta do ensaio** — três execuções consecutivas com dados sintéticos, sem perda nem duplicação. Registrar separadamente o que rodou com mocks e o que foi confirmado na API. Uma simulação local valida a interface e a fila, mas a última verificação depende da integração real.
