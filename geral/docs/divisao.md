# Divisão do trabalho: plataforma NUPDEC (contrato v2)

> Plano de sábado (v2). O produto atual é o FarolPel: o registro da visita (vídeo ou texto) não passa por IA, e a IA só escreve o boletim público com os dados das visitas registradas pelos voluntários no app (`geral/docs/projeto.md`, RF17).

5 trilhas, uma por pessoa. **Cada trilha é dona das suas pastas**: ninguém edita pasta de outra trilha. As trilhas conversam só pelo contrato: `geral/docs/contract.md` (regras) e `geral/docs/mock/` (JSON exato de cada rota).

A atribuição continua a da v1. Troquem à vontade, mas **troquem a pessoa inteira de trilha**.

## Visão geral
| Trilha | Quem (sugestão) | Dono de | Entrega no fim |
|---|---|---|---|
| **1. Dados, zonas e alertas** | Edmar | `geral/scripts/seed.py`, `apps/api/geo/` | Banco do seed com zonas, voluntários, vulneráveis e chamados; `zona_de` e `alertas()` (INMET + canal) |
| **2. API, IA e integração** | DevTheusP | `apps/api/` (menos `geo/`), `ai/`, `geral/docs/mock/`, `geral/docs/contract.md`, `geral/scripts/smoke.py`, `geral/scripts/dev.sh` | API do contrato, regras com fallback e boletim público, tudo ligado |
| **3. Painel e transparência** | filipe | `apps/painel/` | `/admin` (voluntários, alertas, chamados, ocorrências) e `/` página pública |
| **4. App do voluntário** | Celina | `apps/campo/` | PWA offline: cadastro, ocorrências, interesse, foto + áudio, fila, cadastro de vulnerável |
| **5. Produto, pitch e entregas** | godinhojoao | `entregas/wireframe/`, `geral/docs/pitch/`, `geral/docs/projeto.md` | Wireframe, deck, roteiro, modelo de negócio, envio |

## Como as peças se encaixam
```
 trilha 4: app (:5174)                trilha 3: painel (:5173)
   IndexedDB ──relatos──┐                ┌── polling 5 s
   (ocorrências offline)▼                ▼
              trilha 2: API FastAPI (:8000)  ◄── geral/docs/mock (STUB=true)
                │            │                │
     trilha 1: geo/     api/ia/resumo.ts       SQLite + uploads/
     (zonas, INMET,
      nível do canal)     │         │
                                    Ollama (qwen3:4b)
```
**Contrato desde o primeiro minuto, em três estágios:** (1) front lê `src/mock/` com `VITE_USE_MOCK=true`; (2) a trilha 2 publica a API com `STUB=true`; (3) a trilha 2 troca rota por rota pelo cálculo real, no mesmo formato. `geral/scripts/smoke.py` garante o formato.

## Marcos (sugestão, ajustados à troca de rumo às 21h30)
| Hora | Marco | Critério objetivo |
|---|---|---|
| **sáb 23h** | Esqueletos | API stub com todas as rotas; painel e app abrem com mock; seed sintético roda; wireframe no grupo |
| **dom 0h** | **Escopo congelado** | Front falando com a API stub. Nada de feature nova depois disso |
| **dom 3h** | Integração | `STUB=false`; os 7 passos da demo rodam; `smoke.py` OK; IA com fallback |
| **dom 7h** | Demo estável | 3 execuções seguidas sem erro, inclusive com `AI_MODE=fallback`; número da IA medido; deck v1 |
| **dom 11h** | Code freeze | Só bug. Prints das telas feitos |
| **dom 14h** | 6 entregas | Plataforma mostra 6/6 |

## Padrão de qualidade (todas as trilhas de código)
- **Pronto:** funciona com o mock e com a API, `README.md` da pasta diz como rodar em até 3 linhas, sem `TODO` no fluxo da demo.
- **Tipos:** TypeScript strict, tipos da API em `src/api/tipos.ts`, copiados do contrato. Python com type hints e Pydantic nas bordas.
- **Lint:** `ruff`; `npm run build` e `tsc` sem erro.
- **Testes só onde quebra a demo** (lista no contrato) e o `smoke.py`.
- **Erros amigáveis:** mensagem em português, nunca tela branca. A API nunca devolve 500 no fluxo da demo.
- **Acessibilidade básica:** contraste alto, botões grandes no celular, `label` nos campos, legível em projetor.
- **Commits:** `<trilha>: <o quê>`; `git pull --rebase` + push a cada 30 a 45 min; só `git add <arquivos seus>`.
- **Dados:** dado real **nunca** vai para o git, o mock ou IA na nuvem. Nenhum telefone, CPF ou documento real.
- **Dependência nova:** só MIT, BSD, Apache, ISC. Confira antes.
- **Travou mais de 20 min?** Avise no grupo.

---

## Trilha 1: Dados, zonas e alertas (Edmar)
**Missão:** o banco do seed e as respostas "em que zona fica este ponto" e "que alerta está valendo em Pelotas".

**Fazer, em ordem:**
1. **`geral/scripts/seed.py` sem `DADOS_DIR`:** aplica `apps/api/schema.sql` em `apps/api/nupdec.db` e cria os **dados fixos do contrato** (zonas sintéticas com Barro Duro = 1 e Laranjal = 2, voluntários 1 a 4, 12 vulneráveis, chamados 1 e 2 com as ocorrências, 4 interesses no Pedro), com `random.seed(42)`.
2. **Zonas com `DADOS_DIR`:** as microrregiões do kit viram zonas (GeoJSON simplificado, < 2 MB, em `historic-data/derivados/`). Os pontos fixos do seed (Maria, Pedro, Dona Neusa) têm de cair no Barro Duro.
3. **`apps/api/geo/`:** `zonas()`, `zona_de(lat, lon)` e `alertas()`, como no contrato. `alertas()` lê `https://apiprevmet3.inmet.gov.br/avisos/ativos`, filtra `geocodes` com `4314407`, junta o nível do canal da Defesa Civil RS, preenche `tipo_sugerido`, timeout de 5 s, cache de 5 min e mock em caso de erro. Nunca lança exceção.

**Pronto quando:** o seed roda duas vezes e dá o mesmo banco; `zona_de(-31.7765, -52.2395)` devolve 1; `alertas()` devolve o formato de `geral/docs/mock/alertas.json` com a internet ligada (`fonte: inmet`) e desligada (`fonte: mock`).

**Não fazer:** rotas FastAPI, editar `schema.sql`, commitar dado real.

**Prompt para a IA:**
> Leia `AGENTS.md`, `geral/docs/contract.md`, `geral/docs/divisao.md` (seções "Padrão de qualidade" e "Trilha 1") e `geral/docs/dados.md`. Você é a trilha 1 da plataforma NUPDEC. Implemente `geral/scripts/seed.py` e `apps/api/geo/` (funções `zonas`, `zona_de`, `alertas`) exatamente como o contrato define. Trabalhe só nesses arquivos e rode com `uv run --project apps/api`. Comece pelo seed sem `DADOS_DIR`. Nunca coloque dado real do kit no git, no mock ou no prompt. Se o contrato não cobrir algum caso, pare e me pergunte.

---

## Trilha 2: API, IA e integração (DevTheusP, dono do contrato)
**Missão:** a API do contrato de pé, a IA com fallback e tudo ligado.

**Fazer, em ordem:**
1. **API stub (push imediato):** `apps/api/` com `pyproject.toml` (todas as dependências, inclusive `python-multipart`, geopandas, shapely, httpx), `config.py`, `main.py` com CORS, `schema.sql`, `modelos.py` e `stub/` que devolve `geral/docs/mock/` com `STUB=true`.
2. **`geral/scripts/smoke.py`:** chama todas as rotas e compara chaves e tipos com `geral/docs/mock/`.
3. **`api/src/ia/resumo.ts`:** regra por palavras-chave no texto do registro; nunca lança exceção.
4. **Rotas reais:** voluntários (403 para não aprovado), vulneráveis (cria ocorrência em chamado aberto da zona), chamados (gera ocorrências), ocorrências do voluntário (ordem do contrato), interesse, `/relatos` multipart idempotente, `/arquivos`, `/transparencia` (só agregados), `/alertas` e `/zonas` chamando `geo/`.
5. **Testes:** relato idempotente, 403, ocorrências criadas pelo chamado, fallback da IA com Ollama desligado.
6. **Testes das regras:** relatos sintéticos para conferir as palavras-chave.
7. **`geral/scripts/dev.sh`** e conduzir a integração.

**Pronto quando:** `smoke.py` OK com `STUB=false`; pytest verde; com `AI_MODE=fallback` a demo funciona; o eval imprime o número.

**Prompt para a IA:**
> Leia `AGENTS.md`, `geral/docs/contract.md`, `geral/docs/mock/` e `geral/docs/divisao.md` (trilha 2). Você é a trilha 2 da plataforma NUPDEC e dona do contrato. Passo 1: API stub em `apps/api/` (uv, FastAPI, Pydantic v2, CORS para :5173 e :5174, `STUB=true` devolvendo `geral/docs/mock/` em todas as rotas) e me avise para eu fazer push. Depois siga a ordem da trilha 2. O registro da visita não passa por IA; a IA só escreve o boletim público com os dados das visitas registradas pelos voluntários no app, nunca decide nem prioriza. Não edite `apps/api/geo/`, `apps/painel/`, `apps/campo/` nem `geral/scripts/seed.py`.

---

## Trilha 3: Painel e transparência (filipe)
**Missão:** a tela da Defesa Civil e a página pública. Vai ser projetada para a banca: legibilidade acima de tudo.

**`/admin` (desktop, barra lateral):**
1. **Voluntários:** abas "Aguardando" / "Aprovados" / "Rejeitados"; botões **Aprovar** e **Rejeitar** (com motivo). Contador "1 cadastro aguardando" em destaque.
2. **Mapa:** Leaflet direto (sem `react-leaflet`) + OSM; zonas (`/zonas`) com contagem de voluntários e vulneráveis; vulneráveis como pontos.
3. **Alertas:** cartões dos avisos do INMET para Pelotas (cor, severidade, início, fim, riscos, "Fonte: INMET" ou "dados de exemplo") e o nível do canal. Botão **Abrir chamado** pré-preenchido (tipo sugerido, título, zonas, `liberado_em`), que a Defesa Civil confere e confirma.
4. **Chamados e ocorrências:** lista de chamados com totais; ao abrir, tabela das ocorrências com vulnerável, interessados, status e selo do relato. **Detalhe:** o registro da visita (vídeo ou texto), o resultado marcado pelo voluntário, campo de encaminhamento e botão **Concluir**. Polling de 5 s com destaque de 3 s na linha que mudou.

**`/` (pública, sem login):** o que é o NUPDEC, como funciona, como participar (link/QR para o app), e os números de `/transparencia` (voluntários, pessoas cadastradas, chamados, ocorrências atendidas, por zona). Nenhum nome ou endereço.

**Pronto quando:** os passos 1, 2, 4 e 7 da demo rodam com mock, stub e API real; build e `tsc` limpos; legível em 1366×768 com zoom de 125%.

**Prompt para a IA:**
> Leia `AGENTS.md`, `geral/docs/contract.md`, `geral/docs/mock/`, `entregas/wireframe/` (se existir) e `geral/docs/divisao.md` (trilha 3). Você é a trilha 3 da plataforma NUPDEC. Crie `apps/painel/` com React + Vite + TypeScript strict + Leaflet direto, **sem `react-leaflet`** (porta 5173, `envDir: '../../'`, proxy de `/api` para `http://localhost:8000`). Copie `geral/docs/mock/*.json` para `src/mock/`; crie `src/api/tipos.ts` (espelho do contrato) e `src/api/cliente.ts` (mock com `VITE_USE_MOCK=true`, senão `/api/...`). Faça `/admin` (voluntários, mapa, alertas com "Abrir chamado", chamados e detalhe da ocorrência com o registro da visita e o resultado marcado pelo voluntário) e `/` (página pública de transparência). Português, alto contraste, legível em projetor. Só em `apps/painel/`, só dependências MIT, BSD ou Apache.

---

## Trilha 4: App do voluntário (Celina)
**Missão:** o celular que funciona sem internet. É o "offline" que a banca vai querer ver ao vivo.

**Telas (celular, PWA instalável):**
1. **Entrar como voluntário:** cadastro (nome, contato, "usar minha localização") → `POST /voluntarios` → guarda o id no `localStorage`. Tela de status: "Aguardando aprovação da Defesa Civil" / "Aprovado" / "Não aprovado".
2. **Ocorrências:** "Atualizar" baixa `GET /ocorrencias?voluntario_id=` e grava **a lista inteira** no IndexedDB (Dexie): "Disponível offline · 7 ocorrências · baixado às 12h40". Cada cartão: nome, idade, condições, endereço, tipo do chamado, "liberado a partir de 12h30" (aviso visível se ainda não liberado), **"N interessados"** e botão **"Tenho interesse"** (alterna; offline entra na fila e envia depois).
3. **Relato:** na ocorrência, **Tirar foto** (`<input type="file" accept="image/*" capture="environment">`, reduz para ~1280 px JPEG), **Gravar áudio** (MediaRecorder, botão grande, mostra o tempo), texto opcional, GPS automático, **Salvar**. Entra na fila com `crypto.randomUUID()`.
4. **Fila de envio:** indicador fixo "● Offline · 1 relato aguardando sinal". No evento `online` e no botão "Enviar agora", envia um relato por vez (`POST /relatos` multipart, timeout 120 s, "Enviando e analisando…"). Só remove o que voltou `processado` e mostra "A IA entendeu: precisa de ajuda · remédio".
5. **Cadastrar pessoa vulnerável** (sem precisar ser voluntário): "Estou na casa da pessoa" → formulário (nome, idade, mora sozinha, acamada, mobilidade, deficiência, observação, contato de referência, quem cadastra: família / vizinho / voluntário) + localização do GPS (na demo, a coordenada fixa da Dona Neusa) → `POST /vulneraveis` → protocolo grande.

**Pronto quando:** com o DevTools em **Offline**, registra foto + áudio e, ao voltar a rede, o relato aparece no painel; fechar e reabrir offline não perde nada (ocorrências e fila); build e `tsc` limpos; instala como PWA.

**Prompt para a IA:**
> Leia `AGENTS.md`, `geral/docs/contract.md`, `geral/docs/mock/`, `entregas/wireframe/` (se existir) e `geral/docs/divisao.md` (trilha 4). Você é a trilha 4 da plataforma NUPDEC. Crie `apps/campo/` com React + Vite + TypeScript strict + `vite-plugin-pwa` + Dexie (porta 5174, `envDir: '../../'`, proxy de `/api` para `http://localhost:8000`, script `dev:https` com `--host` + `@vitejs/plugin-basic-ssl`), mobile-first, português, botões grandes. Copie `geral/docs/mock/*.json` para `src/mock/`; crie `src/api/tipos.ts` e `src/api/cliente.ts`. Implemente: cadastro e status do voluntário, download de todas as ocorrências para o IndexedDB, interesse com contador, relato com foto (comprimida) + áudio (MediaRecorder) + GPS + UUID, fila store-and-forward que envia `POST /api/relatos` multipart no evento `online` e só remove o que voltou `processado`, e cadastro de pessoa vulnerável com GPS. Service worker com cache do app. Só em `apps/campo/`, só dependências MIT, BSD ou Apache.

---

## Trilha 5: Produto, pitch e entregas (godinhojoao, representante)
**Missão:** os 80 pontos que não são código, e o envio das 6 entregas.

**Fazer, em ordem:**
1. **Wireframe de baixa fidelidade** das telas das trilhas 3 e 4 em `entregas/wireframe/` (entrega 5). Mande no grupo.
2. **Nome da solução** e revisão dos objetivos em `geral/docs/projeto.md` (entrega 1).
3. Perguntar à Defesa Civil/organização: quantos NUPDECs e voluntários Pelotas tem, como funcionam hoje, cota de alerta do canal, e o acesso ao repo (entrega 3).
4. **Roteiro** em `geral/docs/pitch/roteiro.md`, seguindo `geral/docs/pitch/criterios.md`:
   - problema: a Defesa Civil não consegue mobilizar e coordenar a comunidade; quem não usa celular fica esquecido (slide 22, agosto/2026: 15 dias para ~700 casas);
   - solução: os 7 passos da demo;
   - inovação: voluntário escolhe onde ir vendo quantos já vão; funciona sem internet; quem foi decide o resultado e a IA escreve o boletim público com as visitas registradas pelos voluntários no app;
   - escala: NUPDEC é modelo nacional de Defesa Civil [confirmar número de municípios com NUPDEC];
   - modelo de negócio: licença/suporte por município + CPSI, valores [estimativa];
   - próximos passos: recompensas (cartão estilo Strava, Nota Fiscal Gaúcha), login, push.
5. **Deck** (entrega 2), pouco texto, número da IA vindo da trilha 2.
6. Domingo: prints (entrega 6), zip com `git archive` (entrega 4), `gitleaks`, envio até 14h, 3 ensaios cronometrados, vídeo de reserva da demo.

**Pronto quando:** a plataforma mostra 6/6 e o pitch fecha em até 4min35s em 3 ensaios seguidos.

**Prompt para a IA:**
> Leia `AGENTS.md`, `geral/docs/projeto.md`, `geral/docs/challenge.md`, `geral/docs/contract.md` (fluxo da demo), `geral/docs/pitch/criterios.md`, `geral/cronograma.md` e `geral/docs/divisao.md` (trilha 5). Você é a trilha 5 da plataforma NUPDEC. Primeiro o wireframe de baixa fidelidade das telas das trilhas 3 e 4. Depois `geral/docs/pitch/roteiro.md`: 5 min, bloco a bloco, com tempo, fala e tela, fechando em 4min35s. Não invente número: sem fonte leva [estimativa] ou [confirmar]. Só em `entregas/wireframe/`, `geral/docs/pitch/` e `geral/docs/projeto.md`.
