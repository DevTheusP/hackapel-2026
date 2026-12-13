# Pendente até dom 13/12 às 11h (code freeze)

Quadro único do que falta. Ninguém distribui tarefa: cada pessoa pega uma linha livre e a IA dela faz o anúncio.
Escopo congelado: só entra aqui o que já está em `geral/docs/features.md` ou o que a demo precisa para funcionar. Depois das 11h, só bug.

## Como pegar uma tarefa (vale para pessoa e IA)
1. `git pull --rebase` e escolha uma linha com **Quem** vazio, na etapa mais baixa que ainda tiver linha livre.
2. Preencha **Quem** (seu nome + IA) e **Estado** = `em andamento`. Mexa só na sua linha.
3. Commit só deste arquivo, `docs: pego <ID>`, e `git push` **antes de começar**. Se o push conflitar, alguém pegou primeiro: `git pull --rebase`, veja de novo e escolha outra.
4. Trabalhe só nas pastas da tarefa. Precisou mexer em outra? Avise no grupo.
5. Ao terminar: **Estado** = `feito` + como verificou (ex.: "teste X passou", "rodei o roteiro até o passo 5"). Bug que achar e não for seu vai para a tabela **Bugs**.
6. Linha do resultado também em `geral/docs/status.md` (regra do `AGENTS.md`).

## Como a demo roda (decidido 13/12 ~01:50)
- API: `cd api && npm run start:offline` (SQLite + vídeo em disco, seed da demo). Sem Postgres e sem SeaweedFS na gravação.
- Painel: `cd dashboard && npm run dev` (:5173).
- App: emulador Android no PC do DevTheusP (a gravação sai dele). No emulador, a API fica em `http://10.0.2.2:8000`.
- Qwen: `qwen3:8b` no Colab (`ai/colab/ollama-colab.ipynb`), ligado só na hora de gravar, via `OLLAMA_URL`. Se o Colab cair, o fallback segura.
  - Ordem na gravação: subir o Colab → aquecer o modelo (a 1ª resposta leva ~2 min: `curl <url>/api/generate -d '{"model":"qwen3:8b","prompt":"oi","stream":false}'`) → só então subir a API com `AI_MODE=ollama OLLAMA_MODEL=qwen3:8b OLLAMA_URL=<url>`. Conferir no log "Ollama aquecido" antes do primeiro relato.
- Whisper: local na API (`TRANSCRICAO=whisper`). O ffmpeg tira o áudio do vídeo e só o áudio vai para o Whisper.
  - Modelo: ~240 MB em `models/whisper`, baixado no primeiro uso (lento). Melhor copiar a pasta de quem já tem por pendrive ou rede local.
  - Node 26: se der `Cannot find module 'onnxruntime-node'`, apague `api/node_modules/onnxruntime-node` e rode `npm install` de novo.
  - Para testar sem o app: `geral/scripts/enviar-relato.sh <video.mp4>` faz login do voluntário do seed, upload e relato.

## Roteiro da demo (é o teste de aceitação)
As etapas 1 a 3 existem para estes passos funcionarem.
1. Defesa Civil entra no painel (login).
2. Chega um chamado por integração (webhook `POST /api/integracoes/chamados`), por exemplo queda de luz num bairro.
3. A busca ativa cria um chamado individual para cada pessoa vulnerável no raio, e eles aparecem no painel e no mapa.
4. Voluntário entra no app (emulador), baixa os chamados e toca em "Eu vou".
5. Chega na casa e grava o relato em vídeo (offline: entra na fila e sobe quando volta a rede).
6. A API transcreve (Whisper), resume (Qwen) e sugere a decisão (concluir com sucesso, inconclusivo ou manter).
7. Defesa Civil vê a transcrição, o resumo e a sugestão no detalhe do chamado e confirma ou troca, com comentário.
8. A página pública (`/`) mostra os chamados por categoria e zona, sem dado pessoal.

## Tarefas, na ordem
Pegue sempre da etapa mais baixa que ainda tem linha livre. Dentro de uma etapa, as linhas rodam em paralelo. Uma etapa só depende das anteriores onde a coluna **Depende de** diz.

### Etapa 1: base da demo (começar já, tudo em paralelo)
| ID | Tarefa | Pastas | Pronto quando | Depende de | Quem | Estado |
|---|---|---|---|---|---|---|
| 1.1 | Whisper local: instalar `@huggingface/transformers` (+ `onnxruntime-node`), baixar o `whisper-small` para `models/whisper`, transcrever um vídeo de teste pela API; corrigir o typecheck que falha sem o pacote | `api/src/ia/`, `api/package.json` | `GET /api/saude` mostra `transcricao: whisper` e um vídeo com fala vira texto no relato | | DevTheusP (Claude Code) | feito: vídeo de 21 s com fala transcrito pela API (`origem_transcricao: whisper`), ~8 s em CPU; typecheck passa sem o pacote |
| 1.2 | App no **emulador Android do PC do DevTheusP** (a gravação sai dele; ninguém tem celular ou SDK). SDK em `~/Android/Sdk` (fora do repo), imagem `android-34;default;x86_64`, Expo Go no emulador. API em `http://10.0.2.2:8000`. Login do voluntário do seed, baixar chamados, "Eu vou", gravar vídeo com a câmera virtual e ver o upload chegar no painel. Se a câmera virtual não servir, "escolher vídeo da galeria" | `mobile/` | Um vídeo gravado no emulador aparece no detalhe do chamado no painel | | DevTheusP (Claude Code) | feito: AVD `demo` no workspace 3, Expo Go, login da Ana, "Eu vou", vídeo de 28 s gravado sem sinal na câmera virtual, fila "Offline · 1 na fila", sinal de volta e o vídeo aparece no detalhe da busca com sugestão `origem: ia`. Corrigido no caminho: aviso vermelho do NitroModules ao salvar no Expo Go. Na gravação: ligar o microfone do PC (`adb emu avd hostmicon`, ver `mobile/README.md`) |
| 1.3 | Seed bonito para gravar: nomes, bairros reais de Pelotas, pessoas vulneráveis perto do ponto do chamado simulado, 1 voluntário aprovado e 1 pendente | `api/src/seed/` | A busca ativa do chamado simulado acha pelo menos 3 pessoas | | filipe (Codex) | feito · API com SQLite e seed novo. O webhook criou 5 buscas no Laranjal, com 4 voluntários aprovados e uma pendente no banco. |
| 1.4 | Disparo do webhook para a gravação: botão "Simular chamado" na tela Integrações **ou** script `geral/scripts/demo-webhook.sh` com curl (conferir antes se já existe). Usar o ponto/bairro do seed (1.3) | `dashboard/src/paginas/Integracoes.tsx` ou `geral/scripts/` | Um clique ou comando cria o chamado de integração e os chamados de busca ativa | | filipe (Codex) | feito · `sh geral/scripts/demo-webhook.sh` retornou 202 e criou 5 buscas no Laranjal. O segundo disparo reutilizou as 5. |
| 1.5 | App: texto do "Ninguém atendeu" está errado (diz que a pessoa sai do mapa). Regra nova: vira sugestão de inconclusivo e nova visita, e a pessoa continua no mapa | `mobile/src/telas/Chamados.tsx` | Texto do alerta bate com a regra de 13/12 ~00:35 em `decisions.md` | | filipe (Codex) | feito · Texto conferido com a decisão de 13/12. O evento de visita foi mantido. |

### Etapa 2: a parte da IA que aparece no vídeo
| ID | Tarefa | Pastas | Pronto quando | Depende de | Quem | Estado |
|---|---|---|---|---|---|---|
| 2.1 | Painel, detalhe do chamado: mostrar a sugestão da IA (`chamado.sugestao_ia`: decisão + motivo + origem), botões "Concluir" e "Manter ativo" com o motivo da IA já no comentário, lista de `comentarios`, transcrição e resumo de cada relato. API pronta: `POST /chamados/{id}/concluir`, `POST /chamados/{id}/manter-ativo` (ver `geral/docs/contract.md`). Dá para começar já com relato do seed e IA em fallback | `dashboard/src/paginas/ChamadoDetalhe.tsx` | Relato processado mostra a sugestão; confirmar ou trocar grava a decisão e o comentário | (só para testar com vídeo real: 1.1) | DevTheusP (Antigravity) | feito (lint, typecheck, build, 8 testes Vitest e chamado 2 via :5173/:8000 ok) |
| 2.2 | Qwen do Colab com este código: rodar o notebook, apontar `OLLAMA_URL`, mandar um relato com vídeo e conferir `origem: ia` no resumo e na sugestão. Medir o tempo | `ai/colab/`, `.env` local (não commitar) | Resumo e sugestão com `origem: ia` em menos de 20 s | 1.1 | DevTheusP (Claude Code) | feito: urgente → manter, hospital → sucesso, "está bem" com histórico ruim → sucesso, todos `origem: ia` em ~4 s. Corrigido: tempo limite (agora `OLLAMA_TIMEOUT_MS`, 45 s), aquecimento dos 2 prompts e trava "pessoa bem nunca vira inconclusivo" |
| 2.3 | Painel: concordância da IA (`GET /api/ia/concordancia`) num cartão no Estado do sistema ou na lista de chamados, e botão "Inativar" na pessoa vulnerável (`POST /vulneraveis/{id}/inativar`) | `dashboard/src/paginas/` | Número de concordância aparece; inativar tira a pessoa do mapa | | DevTheusP (Claude Code) | feito: cartão "A IA acertou a sugestão em X%" no topo de Chamados; Inativar com confirmação no detalhe da pessoa. Testado no navegador (Playwright): inativou e reativou; lint, tipos e 8 testes OK |

### Etapa 3: ensaio ponta a ponta (antes das ~8h)
| ID | Tarefa | Pastas | Pronto quando | Depende de | Quem | Estado |
|---|---|---|---|---|---|---|
| 3.1 | Rodar o roteiro inteiro com as 3 apps juntas (IA em fallback serve) e anotar cada falha na tabela Bugs. Quem achou o bug não precisa corrigir: quem estiver livre pega da tabela | só leitura; bugs na tabela | Roteiro percorrido do 1 ao 8, cada passo ok ou com bug anotado | 1.1 a 1.4, 2.1 | DevTheusP (Claude Code) | em andamento (sem o app: script no lugar do celular) |

### Etapa 4: visual e docs (quem estiver livre, em paralelo com as etapas 2 e 3)
Só o visual das telas que já existem. Nada de tela nova (o cadastro direto pelo painel do Figma fica para o pitch).
| ID | Tarefa | Pastas | Pronto quando | Depende de | Quem | Estado |
|---|---|---|---|---|---|---|
| 4.1 | Visual do painel igual ao Figma "NUPDEC Pelotas" (cores, tipografia, espaçamento) | `dashboard/src/estilo.css`, `dashboard/src/comum/` | Print do painel ao lado do Figma, parecidos | não mexer no `ChamadoDetalhe.tsx` enquanto 2.1 estiver em andamento | Celina (Codex) | Parcialmente feito. Faltam validações. Comparações com o .fig e a API local, 10 testes, lint, tipos e build OK. Menu secundário no logo. Cadastro pelo app e avisos do INMET conforme contrato. |
| 4.2 | Visual do app igual ao Figma "NUPDEC Mobile" | `mobile/src/ui.tsx` | Print do emulador ao lado do Figma | combinar com quem pegou 1.2 e 1.5 | filipe (Codex) | implementado · Lista e ficha comparadas à prévia do Figma com React Native Web em 320, 390 e 430 px. Pendente o print no Android da 1.2. |
| 4.3 | Página pública: escolher no grupo 1 dos 3 conceitos do Figma e aplicar | `dashboard/src/paginas/Publica.tsx` | Página no conceito escolhido, só com dados agregados | | Celina (Codex) | feito · Conceito “Quem cuida do seu bairro é você.” do .fig entregue. Início e Transparência agrupam os últimos chamados por categoria e zona. API local com SQLite em memória, 4 rotas em 6 larguras e 17 testes OK. |
| 4.4 | Docs desatualizados: `geral/docs/projeto.md` e `entregas/obrigatorias/` (RFs, uso de IA) ainda falam em foto, áudio e ocorrências por zona. Trocar por vídeo, busca ativa e sugestão da IA, e marcar a situação de cada RF | `geral/docs/projeto.md`, `entregas/` | Nenhuma menção a foto ou áudio separado; RFs batem com o código | | DevTheusP (Antigravity) | feito: `projeto.md`, `entregas/obrigatorias/` e `entregas/fonte/` atualizados para vídeo, busca ativa e sugestão da IA; PDFs/PNGs/`mockup.html` regenerados com Chromium e conferidos visualmente; `git grep` sem menção a foto ou áudio separado |
| 4.5 | App do voluntário: fluxo e UX (pedido do DevTheusP depois de testar no celular). Lista agrupada sem selo repetido, ficha com "Antes de bater na porta", "Cheguei" abre a câmera direto, câmera com botão de gravar, tela de "relato salvo", avisos que somem sozinhos, faixa da fila clicável, máscara do telefone | `mobile/src/ui.tsx`, `mobile/src/telas/` | Fluxo Eu vou → gravar → salvo no emulador, sem passo a mais | filipe (4.2) avisado no grupo | DevTheusP (Claude Code) | parcial 13/12 04:40 · base do `ui.tsx` (ícones SVG, `Selo`, `Secao`, `Botao` com `icone`/`compacto`, avisos que somem, faixa da fila clicável), lista agrupada e ficha feitas (commit 4573053). O resto virou U1 a U3 |

### Etapa 5: só se sobrar tempo antes das 11h
| ID | Tarefa | Pastas | Pronto quando | Depende de | Quem | Estado |
|---|---|---|---|---|---|---|
| 5.1 | Alertas do INMET no painel (opcional no `features.md`) | `dashboard/src/paginas/Alertas.tsx` | Aviso ativo aparece, ou "indisponível" se o INMET cair | | filipe (Codex) | feito · Testes do painel cobrem aviso ativo, consulta sem avisos e INMET indisponível na tabela e na janela de consulta. |
| 5.2 | Rodar com Postgres + SeaweedFS (instalação oficial, fora da demo) | `api/` | `npm run db:up && npm run start:dev` sobe e o roteiro passa | | filipe (Codex) | parcial · API validada com PostgreSQL 18.4 e SeaweedFS 4.57 locais. Falta testar o Compose com PostgreSQL 17 em máquina com Docker. |


### Etapa 5b: UX do app e do painel (pedido do DevTheusP 13/12 04h, até o code freeze das 11h)
Atrito encontrado testando no celular e no painel. Cada linha mexe só nos arquivos da coluna **Pastas**, para as sessões rodarem em paralelo sem conflito. Precisa de algo fora dela (ex.: `mobile/src/ui.tsx`, `dashboard/src/App.tsx`, `estilo.css`)? Avise no grupo antes. Só mexe na apresentação e no fluxo: nada de rota nova na API nem mudança no `contract.md`. Antes de marcar feito: lint, tipos e testes da app passam e um print (emulador ou navegador) mostra o resultado.
Componentes novos do app em `mobile/src/ui.tsx`: `Selo` (etiqueta de estado), `Secao` (título de grupo), `Botao` com `icone` e `compacto` (dois lado a lado), `Icone` em `mobile/src/icones.tsx` (traços do Lucide, ISC). Use estes em vez de criar outros.
**"Pega a próxima tarefa" (qualquer IA, sem perguntar ao humano):**
1. `git pull --rebase`. Leia esta seção de novo: outra sessão pode ter pegado algo há pouco.
2. A próxima é a primeira desta ordem com a coluna **Quem** vazia: **U5 → U4 → U1 → U6 → U7 → U3 → U2 → U8**. As do app (U1 a U3) se testam no emulador do PC do DevTheusP; quem não tiver o emulador testa com `npx jest` e `npm run typecheck` em `mobile/` e pede o print a ele no grupo.
3. Reserve **antes** de editar código: na linha, ponha em **Quem** `<pessoa> (<ferramenta>)` e em **Estado** `em andamento HH:MM`, depois `git add geral/docs/pendente.md && git commit -m "docs: pego Ux" && git pull --rebase && git push`. Se o push falhar ou o rebase mostrar que alguém pegou a mesma linha, volte para a próxima livre. Em conflito de git, pare e avise o humano (regra do `AGENTS.md`).
4. Mexa só nos arquivos da coluna **Pastas**. Commits pequenos `<área>: <o quê> (Ux)`, `git add` só dos seus arquivos, push a cada parte que funciona.
5. Ao terminar: em **Estado**, `feito · <o que verificou>`, uma linha em `status.md` e uma em `ia-utilizada.md`, push. Depois pegue a próxima pelo passo 1.
6. Depois das **11h** (code freeze) não pegue U nenhuma: só bug da tabela Bugs. A Etapa 6 abaixo (6.1 a 6.4) é das pessoas, na hora do freeze, e não entra no "pega a próxima".

| ID | Tarefa | Pastas | Pronto quando | Depende de | Quem | Estado |
|---|---|---|---|---|---|---|
| U1 | **App: relato em vídeo sem passo a mais.** "Cheguei: gravar relato" abre a câmera direto (hoje passa por uma tela de instruções). Câmera com cara de câmera: botão redondo vermelho para gravar e parar no centro, selo "gravando 0:12 / 1:00" no topo, "×" pequeno no canto para sair, instrução curta por cima do vídeo antes de gravar ("Mostre a casa e conte como a pessoa está, quem está junto e o que falta") e um botão "Escrever em vez de gravar". Pedir câmera, microfone e localização juntos na tela de permissão. O GPS começa quando a gravação começa, e o "Salvar" não espera o GPS (hoje pode travar até 15 s). Prévia do vídeo menor (o "Salvar" tem que aparecer sem rolar). Voltar com vídeo gravado pede confirmação. Depois de salvar, **tela nova "Relato salvo"** (rota `enviado` com o id do item da fila) com o estado ao vivo (sem sinal: "guardado, vai sozinho"; enviando; enviado) e o botão "Voltar aos chamados", no lugar de cair na Fila de envio | `mobile/src/telas/Relato.tsx`, `mobile/src/navegacao.ts`, `mobile/App.tsx`, `mobile/App.test.tsx` | No emulador: da ficha ao vídeo gravando em 2 toques; salvar sem sinal leva menos de 1 s e mostra "Relato salvo"; `App.test.tsx` cobre o caminho escrito | | | livre |
| U2 | **App: Fila de envio e Minha conta.** Na fila, cada item ganha um `Selo` de estado (esperando sinal, enviando, não aceito) e o erro em frase clara com o que fazer; "Tentar de novo" e "Apagar" lado a lado (`compacto`). Título da tela e texto vazio mais claros ("Tudo enviado" com ícone). Na conta: dados em lista, situação do cadastro em `Selo`, "Sair da plataforma" separado e com menos destaque que "Sair da conta" | `mobile/src/telas/Fila.tsx`, `mobile/src/telas/Conta.tsx` | Print da fila com um item sem sinal e um recusado; print da conta | | | livre |
| U3 | **App: entrada e cadastros.** Máscara do telefone enquanto digita no formato `(53) 99999-9999`, só quando o texto tiver apenas dígitos (o seed usa `(53) 9XXXX-0001` com X literal e precisa continuar entrando). Erro de cada campo perto do campo. Cadastro de voluntário e de pessoa em blocos curtos com título (`Secao`), botão principal fixo no rodapé. Tela inicial: hierarquia entre "Quero ser voluntário", "Já sou voluntário" e "Cadastrar alguém" | `mobile/src/telas/Entrada.tsx`, `mobile/src/telas/CadastroVoluntario.tsx`, `mobile/src/telas/CadastroPessoa.tsx` | Login do seed continua funcionando; testes do cadastro em `App.test.tsx` passam (só ajuste de texto, se mudar) | | | livre |
| U4 | **Painel: lista de chamados como fila de trabalho.** Hoje só aparecem 2 chamados: as 7 buscas ativas (o centro do produto) ficam escondidas em "Filtros e busca ativa". Mostrar as buscas ativas na lista, agrupadas sob o chamado que as gerou ou em abas: "Precisa de decisão" (tem `sugestao_ia`), "Em campo", "Sem voluntário", "Encerrados", com contagem em cada aba. Coluna "A IA sugere" com o selo da decisão sugerida. "Encerrar" na linha sai da lista (encerrar é no detalhe). A faixa amarela "A IA acertou 100% de 1 decisão" vira uma linha discreta abaixo do título | `dashboard/src/paginas/Chamados.tsx` (+ teste em `dashboard/src/App.test.tsx` só se mudar texto que ele procura) | Print da lista com a aba "Precisa de decisão" mostrando as buscas com sugestão da IA | | DevTheusP (Antigravity) | em andamento 04:14 |
| U5 | **Painel: decisão da IA no detalhe.** O bloco do topo sugere "Concluir com sucesso" vindo do relato mais novo, mas um relato anterior da mesma pessoa pede remédio com urgência, e nada avisa. Mostrar de qual relato veio a sugestão (voluntário e hora) e um aviso quando os relatos divergem (urgência ou "precisa de ajuda" em outro relato). Três botões claros com o sugerido em destaque: "Concluir com sucesso", "Inconclusivo: nova visita", "Manter em andamento". Comentário opcional, sem vir preenchido com o texto da IA (o motivo da IA fica visível ao lado). "Origem: IA" vira "Sugerido pela IA" ou "Sugerido por regras (IA fora do ar)". Depois de decidir, botão "Próximo que precisa de decisão". No cartão do relato: vídeo com altura máxima de ~280 px, transcrição recolhida, tirar a frase repetida "Decisão sugerida neste relato (IA)…", esconder "Pessoas no local: 0", e mostrar "A IA está lendo o vídeo…" quando `status === 'pendente'` e "Não deu para ler o vídeo: assista" quando `origem_transcricao === 'falhou'` | `dashboard/src/paginas/chamado/Decisao.tsx`, `dashboard/src/paginas/chamado/Relato.tsx` | Print do chamado 7 do seed (Iolanda, dois relatos) com o aviso de divergência; decidir leva ao próximo | | DevTheusP (Claude Code) | feito 04:25 · print do chamado 7 (Iolanda) com a API local: sugestão "Concluir com sucesso" do relato do Matheus e aviso de que o relato da Ana fala em urgência e remédio; vídeo até 280 px e transcrição recolhida. Decidir e "Próximo" cobertos no `App.test.tsx` (19 testes), lint, tipos e build ok. Troquei 1 linha do `ChamadoDetalhe.tsx` (U8) para usar o `PainelDecisao` |
| U6 | **Painel: busca ativa no chamado de origem.** A lista de pessoas só mostra "Em andamento". Por pessoa: quem vai (voluntário), se o relato chegou, o selo do que a IA sugere e um botão "Confirmar sugestão" na própria linha (aprovação rápida sem abrir cada chamado; abre o detalhe quando houver divergência). Barra de progresso com a contagem por estado (sem voluntário, em campo, precisa de decisão, encerradas) | `dashboard/src/paginas/chamado/BuscaAtiva.tsx` | Print do chamado 4 do seed (Queda de energia no Laranjal) com as 5 pessoas e o que a IA sugere para cada uma | | | livre |
| U7 | **Painel: aprovação de voluntários e menu.** Pendentes no topo com "Aprovar" e "Recusar" na linha (recusar pede o motivo, que o app mostra). Os filtros que parecem botões viram campo de busca e listas de escolha. No menu: número de pendentes ao lado de "Voluntários" e links para "Pessoas" e "Mapa", que hoje só dá para abrir pela URL | `dashboard/src/paginas/Voluntarios.tsx`, `dashboard/src/App.tsx` (só o menu) | Aprovar a Luísa Farias do seed em 1 clique, sem abrir outra tela; print do menu com o contador | | | livre |
| U8 | **Painel: pessoas vulneráveis e o resto do detalhe.** Na lista de pessoas, a zona aparece duas vezes (endereço já traz o bairro) e falta a situação da visita atual: mostrar a última busca ativa, o estado e o link para o chamado aberto. No detalhe do chamado: o campo "Pessoa vulnerável: busque por nome" aparece num chamado de queda de energia sem explicar para que serve; "Concluir" e "Manter ativo" no topo do chamado de origem não dizem o que acontece com as buscas ligadas a ele; contato da pessoa vira link `tel:`; comentários ficam embaixo dos relatos | `dashboard/src/paginas/Vulneraveis.tsx`, `dashboard/src/paginas/VulneravelDetalhe.tsx`, `dashboard/src/paginas/ChamadoDetalhe.tsx` | Print da lista de pessoas e do chamado 4 | | | livre |

### Etapa 6: 11h, code freeze (só bug daqui em diante)
| ID | Tarefa | Pronto quando | Depende de | Quem | Estado |
|---|---|---|---|---|---|
| 6.1 | Corrigir o que sobrou na tabela Bugs que trava o roteiro | Nenhum bug aberto nos passos 1 a 8 | 3.1 | | |
| 6.2 | Ensaio final do roteiro com o Qwen do Colab ligado | Roteiro inteiro sem erro, IA com `origem: ia` | 6.1, 2.2 | | |
| 6.3 | Gerar o zip do código com `git archive` (sem `historic-data/`, `.env`, `models/`) | Zip instalado numa pasta limpa roda | 6.2 | | |
| 6.4 | **Gravar o vídeo da demo** seguindo o roteiro (é a última coisa; gravar 2 tomadas) | Vídeo de até ~2 min salvo fora do git | 6.2 | | |

Fora do código, em paralelo a qualquer etapa e até 15h30: deck, roteiro do pitch e ensaios, nome da solução, acesso da banca ao repo (talvez repo novo, a decidir).

## Bugs
| Passo do roteiro | O que acontece | Pasta provável | Quem corrige | Estado |
|---|---|---|---|---|
| 3 e 8 | Chamado da integração ficava "Aguardando" com buscas dele em andamento; a página pública mostrava "Em andamento: 0" | `api/src/chamados/` | DevTheusP (Claude Code) | corrigido (e2e cobre) |
| 6 | Conexão com o Colab caía às vezes (`fetch failed`: esta máquina não tem IPv6) e o relato ia para o fallback | `api/src/ia/` | DevTheusP (Claude Code) | corrigido: tenta de novo uma vez |
| 6 e 7 | App apaga a fila inteira em qualquer 404 (túnel fora do ar) e trava para sempre no 409 | `mobile/src/offline/` | DevTheusP (Claude Code) | corrigido (jest cobre 404 de túnel, 409 de outra pessoa e limite de 3 reenvios) |
| 4 | Popup do mapa fecha sozinho a cada atualização (5 s) | `dashboard/src/comum/Mapa.tsx` | DevTheusP (Claude Code) | corrigido (`Mapa.test.tsx`) |
| 6 | Vídeo sem transcrição deixa a sugestão anterior da IA no painel | `api/src/relatos/` | DevTheusP (Claude Code) | corrigido (e2e cobre) |
| 3 | Segundo chamado ligado à mesma busca fica "Aguardando" | `api/src/chamados/` | DevTheusP (Claude Code) | corrigido (e2e cobre) |
| — | Exclusão da pessoa deixa comentários e `decisao_ia` (transcrição); nome do voluntário fica no comentário "Ninguém atendeu" | `api/src/vulneraveis/`, `api/src/chamados/` | DevTheusP (Claude Code) | corrigido (e2e cobre) |
| — | "Buscar de novo" dá 409 em chamado por bairro/zona e visita de novo quem já foi atendido | `api/src/chamados/` | DevTheusP (Claude Code) | corrigido (e2e e botão no painel para bairro/zona) |
| 8 | Selo "Ninguém atendeu" continua no chamado concluído | `dashboard/src/paginas/` | DevTheusP (Claude Code) | corrigido (`App.test.tsx`) |
| — | Termos com "[Nome da solução]" e regra antiga de "sai do mapa"; rótulo "Visitados sem atendimento" | termos, `dashboard/src/paginas/Vulneraveis.tsx` | DevTheusP (Claude Code) | corrigido (termos sincronizados no painel e no app) |
| — | `/ia/concordancia` conta como IA a sugestão que a trava de coerência trocou pela regra | `api/src/ia/` | DevTheusP (Claude Code) | corrigido (`ia.service.spec.ts`) |
| 6 | Fala que não é relato (testei com áudio da Wikipédia) vira "não foi possível encontrar ninguém" em vez de relato vago. Não afeta a demo | `api/src/ia/prompt.ts` | Celina (Codex) | em andamento |
| 1 | O botão Defesa Civil e a rota `/login` pulam o formulário quando há uma sessão salva | `dashboard/src/` | Celina (Codex) | em andamento |
| 3 e 7 | Mapa do detalhe do chamado ficava no zoom da cidade (o StrictMode do `npm run dev` montava o mapa duas vezes e o 2º não enquadrava): as 5 pessoas viravam 1 ponto | `dashboard/src/comum/Mapa.tsx` (1 linha; avisar a Celina, 4.1) | DevTheusP (Claude Code) | corrigido: enquadra o círculo e as pessoas |
