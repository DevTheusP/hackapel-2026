# Divisão do trabalho: Rede Vital

5 trilhas, uma por pessoa. **Cada trilha é dona das suas pastas**: ninguém edita pasta de outra trilha. As trilhas conversam só pelo contrato: `docs/contract.md` (regras) e `docs/mock/` (JSON exato de cada rota).

A atribuição abaixo é uma sugestão a partir do que cada um já fez no repo. Troquem à vontade, mas **troquem a pessoa inteira de trilha**, sem dividir trilha entre duas pessoas.

## Visão geral
| Trilha | Quem (sugestão) | Dono de | Entrega no fim |
|---|---|---|---|
| **1. Dados e geo** | Edmar | `scripts/seed.py`, `apps/api/geo/` | Banco com pessoas sintéticas sobre o kit; cenário, abrigos e UBS que assume |
| **2. API, IA e integração** | DevTheusP | `apps/api/` (menos `geo/`), `ai/`, `docs/mock/`, `docs/contract.md`, `scripts/smoke.py`, `scripts/dev.sh` | API do contrato, IA com fallback e número de acerto, tudo ligado |
| **3. Painel da Defesa Civil** | filipe | `apps/painel/` | Mapa, cenário, resumo, lista de campo, fila e materiais |
| **4. App de campo e cidadão** | Celina | `apps/campo/` | PWA offline: lista, visita, fila, sync, cadastro e acompanhamento |
| **5. Produto, pitch e entregas** | godinhojoao | `docs/wireframe/`, `docs/pitch/`, `docs/projeto.md` | Wireframe, deck, roteiro, modelo de negócio, envio na plataforma |

## Como as peças se encaixam
```
 trilha 4: campo (:5174)            trilha 3: painel (:5173)
   IndexedDB ──sync──┐                 ┌── polling 5 s
                     ▼                 ▼
              trilha 2: API FastAPI (:8000)  ◄── docs/mock (STUB=true)
                │           │            │
        trilha 1: geo/   ai/ficha.py   SQLite (criado pelo seed da trilha 1)
                            │
                         Ollama
```
**Estratégia: o contrato existe desde o primeiro minuto, em três estágios.** Ninguém espera ninguém:
1. **Mock no front:** painel e campo começam lendo `src/mock/` (cópia de `docs/mock/`) com `VITE_USE_MOCK=true`.
2. **API stub:** em até 45 min, a trilha 2 publica a API com `STUB=true`, devolvendo `docs/mock/` em todas as rotas. O front troca para `VITE_USE_MOCK=false` e já fala com a API de verdade: CORS, URLs e tipos ficam testados cedo.
3. **API real:** a trilha 2 troca rota por rota o stub pelo cálculo real, com o mesmo formato. O front não muda nada. O `scripts/smoke.py` garante que o formato não mudou.

## Marcos
Sem reunião. Cada um confere o seu e marca ✅ na tabela de trilhas do `docs/status.md`.

| Hora | Marco | Critério objetivo |
|---|---|---|
| **sáb 21h** | Esqueletos | API stub no ar (`/api/saude` e todas as rotas com mock); painel e campo abrem com mock; seed sintético roda; wireframe no grupo |
| **sáb 22h30** | Front na API stub | Painel e campo com `VITE_USE_MOCK=false` funcionando contra a API stub |
| **dom 0h** | **Escopo congelado. Integração** | `STUB=false`; a demo (4 passos do contrato) roda de ponta a ponta; `smoke.py` OK; IA com fallback |
| **dom 7h** | Demo estável | 3 execuções seguidas da demo sem erro, inclusive com o Ollama desligado; número da IA medido; deck v1 |
| **dom 11h** | Code freeze | Só bug. Prints das telas (UX) feitos |
| **dom 14h** | 6 entregas | Plataforma mostra 6/6 |

**Integração de domingo 0h (30 min, as trilhas 1 a 4 juntas):** a trilha 2 conduz. Na ordem: `seed.py` → `dev.sh` → `smoke.py` → os 4 passos da demo no notebook (campo no DevTools em Offline) → se der tempo, o mesmo com um celular de verdade via HTTPS. Cada falha vira uma linha em `docs/status.md` com o dono e a correção.

## Padrão de qualidade (vale para todas as trilhas de código)
- **Definição de pronto:** funciona com o mock e com a API, passa nos critérios da trilha, `README.md` da pasta diz como rodar em até 3 linhas, sem `TODO` no fluxo da demo.
- **Tipos:** TypeScript strict; os tipos da API ficam em `src/api/tipos.ts`, copiados fielmente do contrato. Python com type hints e Pydantic nas bordas.
- **Lint:** `ruff` no Python; `npm run build` e `tsc` sem erro no front.
- **Testes onde quebra a demo:** prioridade, junção da visita, fallback da IA (pytest) e o `smoke.py`. Nada além disso. Não é hora de cobertura.
- **Erros visíveis e amigáveis:** o front mostra mensagem em português quando a API falha e nunca tela branca. A API nunca devolve 500 no fluxo da demo.
- **Acessibilidade básica:** contraste alto, botões grandes no celular, `label` nos campos, tudo legível num projetor.
- **Commits:** pequenos, `<trilha>: <o quê>` (ex.: `campo: fila offline`); `git pull --rebase` + push a cada 30 a 45 min; só `git add <arquivos seus>`.
- **Dados:** dado real do kit **nunca** vai para o git, para o mock ou para IA na nuvem. Mock e seed sem `DADOS_DIR` são 100% inventados.
- **Dependência nova:** só com licença livre (MIT, BSD, Apache, ISC). Confira antes.
- **Mudança no contrato:** só pela trilha 2 (ver topo do `docs/contract.md`).
- **Travou mais de 20 min?** Avise no grupo.

---

## Trilha 1: Dados e geo (Edmar)
**Missão:** transformar o kit em dados que a API usa e responder "quem é atingido neste cenário".

**Fazer, em ordem:**
1. **`scripts/seed.py` sem `DADOS_DIR`** (até 21h): aplica `apps/api/schema.sql` num banco novo (`apps/api/rede_vital.db`), cria os **dados fixos do contrato** (cenários 1 e 2, pessoas 1 a 6, protocolos) e ~3.000 pessoas sintéticas, com `random.seed(42)`. Se o `schema.sql` da trilha 2 ainda não existir, use o SQL do contrato, idêntico.
2. **Seed com `DADOS_DIR`:** sorteia as pessoas sobre domicílios reais do kit, com idade e baixa renda seguindo a proporção real do setor censitário (Censo 2022, já baixado pelo `scripts/baixar_dados_publicos.py`), calcula `altitude_m` (MDT: recorte ou `.ovr`, nunca o arquivo inteiro na memória) e `dentro_dique` (campo "Local" das cotas). Gera os equipamentos e as camadas simplificadas em `historic-data/derivados/`. O cenário 2 usa o polígono real do Barro Duro.
3. **`resumo_cenario` com `estimativa_censo`:** estimados pelo Censo × cadastrados na área, com o cálculo descrito no contrato. Confira os códigos das variáveis de idade e renda no dicionário do IBGE.
4. **`apps/api/geo/`:** as 6 funções da "Interface da trilha 1" do contrato (inclui `enriquecer_local`, usada quando alguém é cadastrado depois do seed, e `abrigo_mais_proximo`, usada no acompanhamento do cidadão), puras e com type hints. Inclui `geo/sintetico/` com camadas inventadas para rodar sem o kit.
5. **`nivel_canal()`:** lê a API GraphQL da rede hidrometeorológica da Defesa Civil RS. Se der erro ou demorar mais de 5 s, devolve o mock com `fonte: "mock"`. Nunca lança exceção.

**Pronto quando:**
- o seed roda sem e com `DADOS_DIR`, e rodar duas vezes dá o mesmo banco;
- `resumo_cenario` do cenário 1 devolve o formato exato de `docs/mock/cenario-resumo.json`, com números coerentes com `docs/analise-dados.md`;
- a Maria (pessoa 1) cai dentro do cenário 2 e fora do cenário 1, e começa na prioridade 5; o ponto da Dona Neusa cai dentro do cenário 2;
- `enriquecer_local` devolve `null` nos campos em vez de lançar exceção quando não sabe;
- `abrigo_mais_proximo` para o ponto da Dona Neusa no cenário 2 devolve uma escola acessível fora do polígono;
- `estimativa_censo` do cenário 1 tem ordem de grandeza coerente com a população da área (confira um setor à mão).

**Não fazer:** rotas FastAPI (trilha 2), editar `schema.sql` ou commitar endereço real.

**Prompt para a IA:**
> Leia `AGENTS.md`, `docs/contract.md`, `docs/divisao.md` (seções "Padrão de qualidade" e "Trilha 1"), `docs/dados.md`, `docs/dados-publicos.md` e `docs/analise-dados.md`. Você é a trilha 1 da Rede Vital. Implemente `scripts/seed.py` e o pacote `apps/api/geo/` exatamente como o contrato define: schema, dados fixos do seed e a interface das 6 funções. Trabalhe só em `scripts/seed.py` e `apps/api/geo/`. Use geopandas, shapely e rasterio, que já estão no `apps/api/pyproject.toml`; rode com `uv run --project apps/api`. Comece pelo seed sem `DADOS_DIR` e me mostre o resultado antes de usar o kit. Nunca coloque dado real do kit no git, no mock ou no prompt: leia só nomes de colunas e contagens. Se o contrato não cobrir algum caso, pare e me pergunte em vez de inventar.

---

## Trilha 2: API, IA e integração (DevTheusP, dono do contrato)
**Missão:** a API do contrato de pé, a IA funcionando com fallback e tudo ligado de ponta a ponta.

**Fazer, em ordem:**
1. **API stub (até 45 min, push imediato):** `apps/api/` com `pyproject.toml` (todas as dependências do contrato), `config.py`, `main.py` com CORS, `schema.sql`, `modelos.py` (Pydantic de todas as rotas) e `stub/`, que devolve `docs/mock/` com `STUB=true`. As trilhas 3 e 4 dependem disso.
2. **`scripts/smoke.py`:** chama todas as rotas e compara chaves e tipos com `docs/mock/`. Imprime `SMOKE OK` ou a diferença exata.
3. **`ai/ficha.py`:** `prever(texto, tipo) -> (ficha, origem)` com Ollama (`format` = JSON schema, `temperature 0`, `think false`, timeout de 20 s), prompt em `ai/prompt.md` e fallback por regex. Valida com Pydantic e nunca lança exceção.
4. **Rotas reais:** primeiro as que usam a trilha 1 (`/camadas`, `/hidro/nivel`, `/cenarios`, `/resumo`, `/lista-campo`, só chamando `geo/`); depois as próprias (`/pessoas`, `/ia/ficha`, `/visitas/sync` idempotente, `/fila`, `/materiais`, `PATCH /visitas/{id}`, `/acompanhar` com `risco` via `geo.pessoas_no_cenario` e `geo.abrigo_mais_proximo`). `prioridade.py` exatamente como a tabela do contrato.
5. **Testes (pytest):** regra de prioridade (os 5 casos + desempate), junção da visita (com e sem `pessoa_id`, sync repetido), fallback da IA com o Ollama desligado.
6. **`ai/eval/`:** 40 relatos sintéticos com casos difíceis e `avaliar.py`, que dá o percentual da IA × fallback, campo a campo. O número vai para o pitch (trilha 5).
7. **`scripts/dev.sh`** e conduzir a integração das 0h. Atualizar "Como subir tudo" com os comandos reais.

**Pronto quando:** `smoke.py` OK com `STUB=false`; pytest verde; com o Ollama desligado a demo funciona via fallback; o eval imprime o número.

**Não fazer:** editar `apps/api/geo/`, `apps/painel/`, `apps/campo/` ou `scripts/seed.py`. Se `geo/` ainda não existir, use stubs **seus** (em `rotas/` ou `stub/`) que devolvem o mock.

**Prompt para a IA:**
> Leia `AGENTS.md`, `docs/contract.md`, `docs/mock/` e `docs/divisao.md` (seções "Como as peças se encaixam", "Padrão de qualidade" e "Trilha 2"). Você é a trilha 2 da Rede Vital e a dona do contrato. Passo 1, agora: crie a API stub em `apps/api/` (uv, FastAPI, Pydantic v2, `pyproject.toml` com todas as dependências do contrato, CORS para :5173 e :5174, `STUB=true` devolvendo os arquivos de `docs/mock/` em todas as 15 rotas) e me avise para eu fazer push. Passo 2: `scripts/smoke.py`. Depois siga a ordem da trilha 2. A regra de prioridade e a junção da visita seguem o contrato ao pé da letra, com pytest. `ai/ficha.py` usa Ollama (`qwen3:4b`) com JSON schema e fallback por regex, e nunca lança exceção. Não edite `apps/api/geo/`, `apps/painel/`, `apps/campo/` nem `scripts/seed.py`.

---

## Trilha 3: Painel da Defesa Civil (filipe)
**Missão:** a tela que o técnico da Defesa Civil usa e que abre a demo. Vai ser projetada para a banca: legibilidade acima de tudo.

**Telas (desktop, uma página com barra lateral):**
1. **Mapa:** Leaflet direto (sem `react-leaflet`, ver contrato) + OSM, com `preferCanvas: true` e camadas ligáveis (cotas 2 m e 4 m, alagadas 2024, UBS, escolas) e vulneráveis como pontos coloridos por prioridade (1 = vermelho … 5 = cinza), com legenda.
2. **Cenário:** lista de cenários (`GET /cenarios`) e botão "novo cenário": `nivel_canal` (slider começando no valor de `/hidro/nivel` + botão "Aplicar", que faz um único `POST`), `falha_dique`, ou `area` escolhendo uma microrregião (o polígono vem de `/camadas/microrregioes`); e o evento.
3. **Resumo do cenário:** em destaque, o cartão **"Estimados pelo Censo × cadastrados"** (ex.: "~1.720 idosos estimados · 96 cadastrados"), com a fonte e o rótulo "estimativa"; depois, cartões com vulneráveis por tipo, remoção assistida, escolas-abrigo, "UBS afetada → UBS que assume". Botão **Gerar lista de campo**, que abre a versão para imprimir (CSS `@media print`, A4, por rua, com espaço para anotação à mão, e os abrigos do cenário no cabeçalho, para o agente dizer na porta para onde ir).
4. **Fila e materiais:** tabela da fila com prioridade, `motivo`, dano, necessidades e selo "IA"/"fallback"/"formulário"; total de telhas, lonas e cestas; botão "marcar atendida" (`PATCH`). Polling a cada 5 s, com **destaque visual por 3 s** na linha que mudou de posição. É o momento da demo.

**Pronto quando:**
- os passos 1 e 3 da demo rodam com mock, com a API stub e com a API real;
- `npm run build` e `tsc` limpos;
- a tela é legível em 1366×768 com zoom de 125%.

**Não fazer:** nada fora de `apps/painel/`.

**Prompt para a IA:**
> Leia `AGENTS.md`, `docs/contract.md`, `docs/mock/`, `docs/wireframe/` (se já existir) e `docs/divisao.md` (seções "Como as peças se encaixam", "Padrão de qualidade" e "Trilha 3"). Você é a trilha 3 da Rede Vital. Crie `apps/painel/` com React + Vite + TypeScript strict + Leaflet usado direto, **sem `react-leaflet`** (licença não livre) (porta 5173, `envDir: '../../'`, `server.proxy` de `/api` para `http://localhost:8000`). Copie `docs/mock/*.json` para `src/mock/`. Crie `src/api/tipos.ts`, espelho fiel do contrato, e `src/api/cliente.ts`, que lê do mock quando `VITE_USE_MOCK=true` e da API pelo caminho relativo `/api/...` quando falso, com tratamento de erro em português. Faça as telas Mapa, Cenário, Resumo (com lista de campo imprimível) e Fila/Materiais (polling de 5 s e destaque na linha que mudou de posição). Interface em português, limpa, alto contraste, legível em projetor. Trabalhe só em `apps/painel/` e use só dependências com licença MIT, BSD ou Apache.

---

## Trilha 4: App de campo e cidadão (Celina)
**Missão:** o celular que funciona sem internet. É o "offline" que a banca vai querer ver ao vivo.

**Telas (celular, PWA instalável):**
1. **Baixar área:** escolhe o cenário (`GET /cenarios`) e baixa a lista de campo para o IndexedDB (Dexie). Mostra "Disponível offline · 6 pessoas · baixado às 21h". Sem mapa obrigatório: a lista funciona sozinha, porque os tiles do OSM não podem ser baixados em massa para uso offline.
2. **Lista de visitas:** ordem de prioridade, endereço, motivo e um botão "visitar". Funciona em modo avião.
3. **Registrar visita:** campo de texto grande ("Descreva a situação da casa e de quem mora nela"), GPS automático e "Salvar". A visita entra na fila local com `status: "pendente"` e id `crypto.randomUUID()`. O formulário estruturado fica como alternativa.
4. **Fila de envio:** indicador fixo "● Offline · 2 visitas aguardando sinal". No evento `online`, e com o botão "Enviar agora", manda o lote para `/visitas/sync`. Remove da fila só as visitas confirmadas e mostra a ficha que voltou ("A IA entendeu: idosa, mora sozinha, mobilidade reduzida · lona 1 · telhas 20").
5. **Cidadão:** "Cadastrar alguém que precisa de ajuda": a pessoa está na casa de quem precisa → texto livre + localização do GPS ("Usar minha localização"; na demo, a coordenada fixa da Dona Neusa) → `/ia/ficha` → confere os campos → `/pessoas` → mostra o protocolo grande. "Acompanhar": digita o protocolo e vê o status (`/acompanhar`); se `risco` não for `null`, mostra em destaque "Área em risco: <cenário>" e "Abrigo mais próximo: <nome> (acessível)" com a distância. Não há busca por endereço.

**Pronto quando:**
- com o DevTools em **Offline**, registra 2 visitas, e ao voltar a rede elas aparecem no painel. Esse é o caminho da demo;
- num celular de verdade via `npm run dev:https`, o mesmo funciona (bônus);
- fechar e reabrir o app offline não perde nada;
- `npm run build` e `tsc` limpos; o app instala como PWA.

**Não fazer:** nada fora de `apps/campo/`. A IA não roda no celular.

**Prompt para a IA:**
> Leia `AGENTS.md`, `docs/contract.md`, `docs/mock/`, `docs/wireframe/` (se já existir) e `docs/divisao.md` (seções "Como as peças se encaixam", "Padrão de qualidade" e "Trilha 4"). Você é a trilha 4 da Rede Vital. Crie `apps/campo/` com React + Vite + TypeScript strict + `vite-plugin-pwa` + Dexie (porta 5174, `envDir: '../../'`, `server.proxy` de `/api` para `http://localhost:8000`, e um script `dev:https` com `--host` + `@vitejs/plugin-basic-ssl` para testar no celular), mobile-first, em português, com botões grandes e alto contraste. Copie `docs/mock/*.json` para `src/mock/`. Crie `src/api/tipos.ts`, espelho fiel do contrato, e `src/api/cliente.ts`, com mock via `VITE_USE_MOCK` e chamadas sempre no caminho relativo `/api/...` (timeout de 90 s no sync). Implemente: baixar área para o IndexedDB, lista offline, registro de visita em texto livre com GPS e UUID, fila store-and-forward que sincroniza com `POST /api/visitas/sync` no evento `online` e só remove o que voltou `processada`, UUID com fallback se `crypto.randomUUID` não existir, cadastro do cidadão com localização do GPS (sem geocodificação de endereço) e conferência da ficha, e acompanhamento por protocolo. O service worker deve fazer cache do app para abrir sem rede. Trabalhe só em `apps/campo/` e use só dependências com licença MIT, BSD ou Apache.

---

## Trilha 5: Produto, pitch e entregas (godinhojoao, representante)
**Missão:** os 80 pontos que não são código, e o envio das 6 entregas.

**Fazer, em ordem:**
1. **Agora (até 21h): wireframe de baixa fidelidade** das telas das trilhas 3 e 4, seguindo as telas descritas acima, em `docs/wireframe/` (Excalidraw ou papel fotografado). Mande no grupo: as trilhas 3 e 4 usam como guia. É a **entrega 5**.
2. **Nome da solução** na plataforma e revisão dos objetivos em `docs/projeto.md` (**entrega 1**).
3. Perguntas pendentes à organização (`cronograma.md`), principalmente o acesso ao repo (**entrega 3**) e o horário do pitch.
4. **Roteiro** em `docs/pitch/roteiro.md`, seguindo `docs/pitch/criterios.md`:
   - problema com número: slide 22 da abertura (os endereços "não trazem idade, renda ou mobilidade"; o Censo só dá a média por setor), o cartão "estimados × cadastrados" do painel, 38.166 domicílios abaixo de 4 m, agosto/2026 (15 dias);
   - solução;
   - demo (os 4 passos do contrato);
   - inovação: "quem mais precisa é quem menos pede";
   - escala: 5.570 municípios têm CadÚnico, agentes de saúde e NUPDEC;
   - modelo de negócio: licença anual por município + CPSI, com valores marcados como [estimativa];
   - fecho.
5. **Deck** (**entrega 2**): pouco texto, uma ideia por slide, o número da IA vindo da trilha 2.
6. Opcionais baratos: personas, SWOT e fluxograma (mermaid).
7. Domingo:
   - prints das telas (**entrega 6**);
   - zip com `git archive` (**entrega 4**);
   - `gitleaks`;
   - envio até 14h;
   - 3 ensaios cronometrados;
   - vídeo de reserva da demo.

**Pronto quando:** a plataforma mostra 6/6 e o pitch fecha em até 4min35s em 3 ensaios seguidos.

**Prompt para a IA:**
> Leia `AGENTS.md`, `docs/projeto.md`, `docs/challenge.md`, `docs/contract.md` (fluxo da demo), `docs/pitch/criterios.md`, `cronograma.md` e `docs/divisao.md` (trilha 5). Você é a trilha 5 da Rede Vital. Primeiro me ajude a fazer o wireframe de baixa fidelidade das telas descritas nas trilhas 3 e 4. Depois escreva `docs/pitch/roteiro.md`: pitch de 5 min, bloco a bloco, com tempo, fala e o que aparece na tela, fechando em 4min35s. Não invente número: o que não tiver fonte leva [estimativa] ou [confirmar]. Trabalhe só em `docs/wireframe/`, `docs/pitch/` e `docs/projeto.md`.
