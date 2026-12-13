# Contrato entre as partes (v2: foco NUPDEC)

Produto: plataforma dos **NUPDECs de Pelotas** (`geral/docs/projeto.md`). Divisão do trabalho: `geral/docs/divisao.md`. A v1 (Rede Vital) foi substituída em 12/12 ~21h30 (`geral/docs/decisions.md`).

**Dono do contrato: trilha 2.** Ninguém muda rota, campo ou valor por conta própria. Precisa mudar? Peça à trilha 2, que atualiza este arquivo **e** o `geral/docs/mock/` no mesmo commit (`contrato: <o quê>`) e avisa no grupo. Mudança que quebra quem já consome (renomear ou remover campo) só com o acordo das trilhas afetadas. Acrescentar campo opcional não quebra ninguém.

**Fonte única de verdade, em três camadas que precisam bater entre si:**
1. **Este arquivo:** regras, valores permitidos e comportamento.
2. **`geral/docs/mock/*.json`:** a resposta exata de cada rota. O front usa como mock, a API stub devolve esses arquivos e o teste de fumaça compara a API real com eles.
3. **`apps/api/modelos.py`** (Pydantic, trilha 2): os tipos no código. O FastAPI publica o OpenAPI em `http://localhost:8000/docs`.

## O que o produto faz (escopo fechado)
1. **Voluntário** se cadastra no app. A **Defesa Civil** (administrador) aceita ou rejeita.
2. **Família, vizinho ou voluntário** cadastra uma pessoa vulnerável (idoso, pessoa com deficiência, acamado) que não usa celular. Ela cai numa **zona** pela localização.
3. A API lê **dados públicos**: avisos do INMET para Pelotas e nível do canal da Defesa Civil RS. O painel mostra os alertas. **Quem decide abrir um chamado é a Defesa Civil, nunca o sistema.**
   - **Enchente:** chamado de **retirada antecipada**, antes da água chegar.
   - **Tempestade** (vendaval, granizo, chuva forte): chamado de **checagem pós-evento**, liberado só depois do período de segurança.
4. O chamado gera uma **ocorrência** por pessoa vulnerável das zonas escolhidas. O voluntário aprovado **baixa todas as ocorrências abertas** para o celular (ficam offline), **marca interesse** nas que pretende atender e vê quantos já marcaram, para equilibrar. Marcar interesse não é compromisso.
5. No local, o voluntário manda **foto + áudio**, mesmo offline. Ao voltar o sinal, sincroniza. A **IA transcreve o áudio e organiza o relato**. A Defesa Civil lê, ouve, vê a foto e decide o encaminhamento.
6. **Transparência:** página pública com o que é o NUPDEC, como funciona, como participar e os números (voluntários, pessoas cadastradas, chamados, ocorrências atendidas), sem dado pessoal.

**Fora do MVP** (só no pitch, como próximo passo): recompensas para voluntários (cartão estilo Strava, Nota Fiscal Gaúcha), login real, notificação push, SMS.

## Fluxo da demo (com os dados fixos do seed)
1. **Transparência:** a página pública mostra o que é o NUPDEC e os números (seed: 4 voluntários aprovados, 12 pessoas cadastradas, 2 chamados abertos).
2. **Voluntária nova:** a Carla se cadastra no celular (zona pela localização). No painel, a Defesa Civil vê "1 cadastro aguardando" e **aprova**. O app da Carla passa para "Aprovada".
3. **Cadastro de vulnerável:** a vizinha, na casa da Dona Neusa, cadastra pelo formulário (84 anos, mora sozinha, não anda). Recebe o protocolo. No painel, a Dona Neusa aparece na zona Barro Duro.
4. **Alerta:** o painel mostra o aviso **real** do INMET para Pelotas (ou o mock, se a API cair) e o nível do canal, e o formulário "Abrir chamado" pré-preenchido a partir do aviso. Abertos estão o chamado 1, **"Retirada antecipada: cheia no Laranjal"** (enchente, antes), e o 2, **"Checagem pós-temporal: Barro Duro"** (tempestade, liberado depois do período de segurança). A Dona Neusa, cadastrada no passo 3, já entrou no chamado 2.
5. **Interesse:** no celular, a Carla atualiza e baixa as ocorrências abertas. Vê "Dona Maria · 0 interessados" e "Seu Pedro · 4 interessados". Marca interesse na Dona Maria.
6. **Offline:** modo avião. A Carla abre a ocorrência da Dona Maria, tira a foto e grava o áudio fixo. Fica "1 relato aguardando sinal".
7. **Sincroniza:** sai do modo avião. O relato sobe, a IA transcreve e organiza. No painel, a ocorrência mostra foto, áudio, transcrição e o resumo **"a IA sugere: precisa de ajuda · remédio"**. A Defesa Civil marca o encaminhamento e conclui. A página de transparência soma +1 ocorrência atendida.

**Onde a demo roda:** painel e app no notebook do pitch, com o app numa janela de celular do DevTools ("Toggle device toolbar") e o "modo avião" feito com **Offline** na aba Network. Microfone e câmera funcionam em `localhost`. Celular de verdade é bônus, via HTTPS (ver "Portas e variáveis").

**Textos fixos da demo** (o seed, o eval e o ensaio usam exatamente estes):
- Áudio da Carla (falado; também é o `texto` do fallback): `Cheguei na casa da Dona Maria, ela está bem, mas caiu uma árvore no pátio, a luz está cortada e ela está sem o remédio da pressão, precisa que alguém traga hoje`
- Resumo esperado: `situacao: precisa_ajuda`, `pessoas_no_local: 1`, `necessidades: ["remedio"]`, `urgencia_mencionada: false`.

## Stack (tudo livre, roda local, sem chave)
| Parte | Tecnologia | Licença |
|---|---|---|
| API | Python 3.11+, FastAPI, Pydantic v2, uvicorn, `python-multipart`, `sqlite3` da biblioteca padrão (sem ORM) | MIT / Apache-2.0 / PSF |
| Geo | geopandas, shapely (seed e `geo/`) | BSD |
| Chamadas externas (INMET, hidro, Ollama) | httpx | BSD |
| Transcrição | `faster-whisper` + modelo `small` (pesos em `models/`, fora do git) | MIT [confirmar licença no model card antes de baixar] |
| Organização do relato | Ollama + `qwen3:4b` | MIT / Apache-2.0 |
| Testes | pytest | MIT |
| Painel (`apps/painel`) | React + Vite + TypeScript (strict) + Leaflet, usado direto | MIT / BSD-2 |
| App (`apps/campo`) | React + Vite + TypeScript (strict) + `vite-plugin-pwa` + Dexie + `@vitejs/plugin-basic-ssl` (só para o celular) | MIT / Apache-2.0 |
| Mapa base | OpenStreetMap | ODbL |
| Gerenciador Python | uv | MIT / Apache-2.0 |

Nada de biblioteca paga, serviço de nuvem ou chave. Toda dependência nova precisa de licença livre aprovada pela OSI (MIT, BSD, Apache, ISC, PSF). Confira antes de instalar.

**Proibido:** `react-leaflet` (licença Hippocratic, não é software livre): use o Leaflet direto com `useRef` e `useEffect`. Também proibidos: Google Maps, Mapbox, Firebase, geocodificador externo, baixar tiles do OSM em massa, modelo de visão com licença não Apache/MIT (a foto **não** passa por IA).

## Estrutura de pastas e donos
```
apps/api/                  trilha 2
  pyproject.toml           trilha 2: TODAS as dependências Python, inclusive as da trilha 1
  main.py                  trilha 2: app, CORS, routers; põe a raiz do repo no sys.path para importar ai/
  config.py                trilha 2: lê o .env
  db.py                    trilha 2: conectar() -> sqlite3.Connection (row_factory = sqlite3.Row)
  schema.sql               trilha 2
  modelos.py               trilha 2: Pydantic de entrada e saída de todas as rotas
  rotas/*.py               trilha 2
  stub/                    trilha 2: rotas que devolvem geral/docs/mock (STUB=true)
  tests/                   trilha 2
  geo/                     trilha 1: funções puras (ver "Interface da trilha 1")
  nupdec.db                gerado pelo seed, ignorado pelo git
  uploads/                 fotos e áudios recebidos, ignorado pelo git
ai/                        trilha 2: transcrever.py, relato.py, prompt.md, eval/
geral/scripts/seed.py            trilha 1
geral/scripts/smoke.py           trilha 2
geral/scripts/dev.sh             trilha 2: sobe API, painel e app com um comando
apps/painel/               trilha 3 (admin da Defesa Civil + página pública de transparência)
apps/campo/                trilha 4 (voluntário + cadastro de vulnerável)
geral/docs/mock/                 trilha 2
geral/docs/wireframe/, geral/docs/pitch/   trilha 5
```

## Convenções
- JSON em `snake_case`. Rotas com prefixo `/api`.
- **O front sempre chama o caminho relativo `/api/...`.** Os dois apps Vite configuram `server.proxy: { '/api': 'http://localhost:8000' }`.
- Caminhos do `.env` são relativos à **raiz do repo** ou absolutos. Todos os comandos rodam a partir da raiz.
- IDs: `int` para zona, voluntário, vulnerável, chamado e ocorrência. **UUID v4 string** para relato, gerado no celular com `crypto.randomUUID()` (com fallback para `crypto.getRandomValues`).
- Datas: ISO 8601 com fuso, por exemplo `2026-12-12T21:30:00-03:00`.
- Coordenadas: `lat` e `lon` em WGS 84, até 6 casas. Dentro de GeoJSON a ordem é `[lon, lat]`.
- Campo desconhecido é `null`. Todos os campos documentados vêm sempre na resposta. Listas vazias são `[]`.
- Erro: status 4xx/5xx com `{"detail": "mensagem em português"}`. 404 para id inexistente; 422 para entrada inválida; 403 para voluntário não aprovado.
- **Sem login na demo.** O app guarda o `voluntario_id` no `localStorage` depois do cadastro. O painel abre direto em `/admin`. Dizer no pitch que login é próximo passo.
- Nenhum dado pessoal real no seed, no mock ou no git. Contatos do seed são inventados e no formato `(53) 9XXXX-0000`.

## Valores permitidos (enums)
| Campo | Valores |
|---|---|
| `voluntario.status` | `pendente` · `aprovado` · `rejeitado` |
| `vulneravel.cadastrado_por` | `familia` · `vizinho` · `voluntario` |
| `chamado.tipo` | `retirada_antecipada` (enchente, antes) · `checagem_pos_evento` (tempestade, depois) |
| `chamado.status` | `aberto` · `encerrado` |
| `ocorrencia.status` | `aberta` (sem relato) · `relatada` (tem relato, aguarda a Defesa Civil) · `concluida` |
| `relato.status` | `pendente` (na fila do celular, ou falhou no servidor) · `processado` |
| `resumo.situacao` | `ok` · `precisa_ajuda` · `removido` · `nao_encontrado` · `null` |
| `resumo.necessidades[]` | `remocao` · `remedio` · `agua` · `alimento` · `energia` · `abrigo` · `atendimento_saude` · `outro` |
| `relato.origem_transcricao` | `whisper` · `sem_audio` · `falhou` |
| `relato.origem_resumo` | `ia` · `fallback` |
| `alerta.fonte` | `inmet` · `mock` |
| `nivel_canal.fonte` | `api` · `mock` |
| `saude.ia` | `ollama` · `fallback` |
| `saude.transcricao` | `whisper` · `indisponivel` |

## Banco (`apps/api/schema.sql`)
```sql
CREATE TABLE zona (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, area_geojson TEXT NOT NULL
);
CREATE TABLE voluntario (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, contato TEXT, lat REAL, lon REAL,
  zona_id INTEGER REFERENCES zona(id), status TEXT NOT NULL, motivo_rejeicao TEXT,
  criado_em TEXT NOT NULL, decidido_em TEXT
);
CREATE TABLE vulneravel (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, idade INTEGER, endereco TEXT, lat REAL, lon REAL,
  zona_id INTEGER REFERENCES zona(id), mora_sozinho INTEGER, acamado INTEGER,
  mobilidade_reduzida INTEGER, deficiencia INTEGER, observacao TEXT,
  contato_referencia TEXT, cadastrado_por TEXT NOT NULL, protocolo TEXT UNIQUE NOT NULL,
  criado_em TEXT NOT NULL
);
CREATE TABLE chamado (
  id INTEGER PRIMARY KEY, tipo TEXT NOT NULL, titulo TEXT NOT NULL, zonas TEXT NOT NULL,
  alerta_codigo TEXT, liberado_em TEXT NOT NULL, status TEXT NOT NULL, criado_em TEXT NOT NULL
);
CREATE TABLE ocorrencia (
  id INTEGER PRIMARY KEY, chamado_id INTEGER NOT NULL REFERENCES chamado(id),
  vulneravel_id INTEGER NOT NULL REFERENCES vulneravel(id), status TEXT NOT NULL,
  encaminhamento TEXT, concluida_em TEXT, UNIQUE (chamado_id, vulneravel_id)
);
CREATE TABLE interesse (
  ocorrencia_id INTEGER NOT NULL REFERENCES ocorrencia(id),
  voluntario_id INTEGER NOT NULL REFERENCES voluntario(id), criado_em TEXT NOT NULL,
  PRIMARY KEY (ocorrencia_id, voluntario_id)
);
CREATE TABLE relato (
  id TEXT PRIMARY KEY, ocorrencia_id INTEGER NOT NULL REFERENCES ocorrencia(id),
  voluntario_id INTEGER NOT NULL REFERENCES voluntario(id), lat REAL, lon REAL,
  foto TEXT, audio TEXT, texto TEXT, transcricao TEXT, origem_transcricao TEXT,
  resumo TEXT, origem_resumo TEXT, status TEXT NOT NULL, criado_em TEXT NOT NULL,
  sincronizado_em TEXT
);
```
Booleanos são `0`/`1`/`NULL` no banco e `true`/`false`/`null` no JSON. `chamado.zonas` é uma lista JSON de ids (`"[1, 3]"`). `relato.resumo` e `zona.area_geojson` guardam JSON como texto. `relato.foto` e `relato.audio` guardam o nome do arquivo em `apps/api/uploads/`.

## Dados fixos do seed (a demo depende deles)
| O quê | Valor |
|---|---|
| Zonas | As microrregiões do kit com `DADOS_DIR`; sem ele, 4 polígonos sintéticos com os mesmos nomes. Sempre existem `id 1` **Barro Duro** e `id 2` **Laranjal** |
| Voluntários | 1 a 3 `aprovado` no Barro Duro (Ana, Bruno, Diego); 4 `aprovado` no Laranjal (Elisa). A Carla **não** está no seed: ela se cadastra na demo |
| Vulneráveis | `id 1` Maria, 80 anos, mora sozinha, mobilidade reduzida, Barro Duro, protocolo `NP-0001`. `id 2` Pedro, 77, acamado, Barro Duro. Mais 4 no Barro Duro e 6 no Laranjal, nomes inventados. Total 12 |
| Ponto da Dona Neusa | `-31.7765, -52.2395`, dentro do Barro Duro (GPS simulado no cadastro da demo) |
| Chamado 1 | `retirada_antecipada`, "Retirada antecipada: cheia no Laranjal", `zonas [2]`, `aberto`, liberado já, com as 6 ocorrências do Laranjal |
| Chamado 2 | `checagem_pos_evento`, "Checagem pós-temporal: Barro Duro", `zonas [1]`, `aberto`, `liberado_em` = hora do seed, com as 6 ocorrências do Barro Duro |
| Interesses | 4 interesses na ocorrência do Pedro no chamado 2 (voluntários 1 a 4). Nenhum na da Maria |
| Protocolos | `NP-` + 4 dígitos, sequencial |

Rodar o seed de novo **recria** o banco do zero (`random.seed(42)`).

**Por que o chamado 2 vem do seed:** a demo não pode depender de criar chamado ao vivo. No passo 4, a Defesa Civil mostra o alerta e o formulário "Abrir chamado" já preenchido a partir do aviso; o chamado que a Carla atende no passo 5 é o 2 do seed. Se sobrar tempo no pitch, abre-se um chamado novo de verdade.

## Resumo do relato (saída da IA e do fallback)
```json
{
  "situacao": "precisa_ajuda",
  "pessoas_no_local": 1,
  "necessidades": ["remedio"],
  "urgencia_mencionada": false,
  "resumo": "Idosa bem, árvore caída no pátio, sem luz e sem o remédio da pressão."
}
```
Todos os campos sempre presentes. `necessidades` é `[]` quando não há nada. O resumo é **sugestão**: o painel mostra "a IA sugere" e a decisão (encaminhamento e conclusão) é sempre da Defesa Civil. Validado por Pydantic antes de salvar; se a IA devolver algo inválido, usa o fallback.

## API
Base: `http://localhost:8000/api`. Cada rota tem a resposta em `geral/docs/mock/`.

| Método | Rota | Quem usa | Entrada | Saída (mock) |
|---|---|---|---|---|
| GET | `/saude` | todos | | `saude.json` |
| GET | `/zonas` | painel, app | | `zonas.json` (FeatureCollection; `properties`: `id`, `nome`, `voluntarios_aprovados`, `vulneraveis`) |
| GET | `/zonas/de?lat=&lon=` | app | | `zona-de.json` (`{id, nome}` ou `null` fora de todas) |
| POST | `/voluntarios` | app | `voluntario-entrada.json` | `voluntario.json` (201, `status: pendente`) |
| GET | `/voluntarios?status=` | painel | | `voluntarios.json` |
| GET | `/voluntarios/{id}` | app | | `voluntario.json` |
| PATCH | `/voluntarios/{id}` | painel | `{"status": "aprovado"}` ou `{"status": "rejeitado", "motivo_rejeicao": "..."}` | `voluntario.json` |
| POST | `/vulneraveis` | app | `vulneravel-entrada.json` | `vulneravel-criado.json` (201) |
| GET | `/vulneraveis?zona_id=` | painel | | `vulneraveis.json` |
| GET | `/alertas` | painel | | `alertas.json` |
| GET | `/chamados?status=` | painel | | `chamados.json` |
| POST | `/chamados` | painel | `chamado-entrada.json` | um item de `chamados.json` (201) |
| PATCH | `/chamados/{id}` | painel | `{"status": "encerrado"}` | um item de `chamados.json` |
| GET | `/ocorrencias?voluntario_id=` | app | | `ocorrencias.json` |
| GET | `/ocorrencias?chamado_id=` | painel | | `ocorrencias-painel.json` |
| GET | `/ocorrencias/{id}` | painel | | `ocorrencia-detalhe.json` |
| PATCH | `/ocorrencias/{id}` | painel | `{"status": "concluida", "encaminhamento": "..."}` | `ocorrencia-detalhe.json` |
| PUT | `/ocorrencias/{id}/interesse` | app | `{"voluntario_id": 5, "interesse": true}` | `interesse.json` |
| POST | `/relatos` | app | multipart (ver abaixo) | `relato.json` |
| GET | `/arquivos/{nome}` | painel | | a foto ou o áudio |
| GET | `/transparencia` | painel (público) | | `transparencia.json` |

Regras de comportamento:
- **Voluntário:** `POST /voluntarios` calcula `zona_id` por `geo.zona_de(lat, lon)`. Só `aprovado` recebe ocorrências e envia relato; os outros recebem 403 com `detail` "Cadastro aguardando aprovação da Defesa Civil" ou "Cadastro não aprovado".
- **Vulnerável:** `POST /vulneraveis` calcula `zona_id` e gera o protocolo. Se houver chamado `aberto` cobrindo essa zona, cria a ocorrência nele na hora.
- **Chamado:** `POST /chamados` cria uma ocorrência `aberta` para cada vulnerável das `zonas`. `liberado_em` é escolhido pela Defesa Civil: em `retirada_antecipada` normalmente agora; em `checagem_pos_evento`, o fim do evento mais o período de segurança. O sistema **não** abre chamado sozinho a partir do alerta.
- **Ocorrências do voluntário** (`?voluntario_id=`): todas as ocorrências `aberta` ou `relatada` de chamados `aberto`, **de todas as zonas**, ordenadas por: a zona do voluntário primeiro, depois menos interessados, depois `id`. Cada item traz `interessados` e `eu_tenho_interesse`. O app grava **a lista inteira** no IndexedDB a cada atualização.
- **Interesse:** `PUT` idempotente. `interesse: false` remove. Devolve o total atualizado. Não há limite nem atribuição automática: o número serve para o voluntário escolher.
- **Relato** (`POST /relatos`, `multipart/form-data`): campos `id` (UUID), `ocorrencia_id`, `voluntario_id`, `criado_em`, `lat`, `lon`, `texto` (opcional), `foto` (arquivo opcional, JPEG), `audio` (arquivo opcional, `audio/webm` ou `audio/mp4`). Pelo menos um de `texto`, `foto`, `audio`. **Idempotente:** `id` repetido devolve o resultado salvo. O app envia um relato por vez e só remove da fila o que voltou `processado`.
  - Com `audio`: `ai.transcrever` → `transcricao`. Sem áudio: `origem_transcricao: sem_audio`. Se falhar: `falhou` e a Defesa Civil ouve o áudio.
  - Texto analisado pelo `ai.relato` = `transcricao` + `texto`. Sem nenhum texto, `resumo` fica `null`.
  - A ocorrência passa para `relatada`. A IA leva até ~40 s por relato: timeout do front de **120 s**, com "Enviando e analisando…".
- **Conclusão:** só a Defesa Civil marca `concluida` (`PATCH /ocorrencias/{id}`), com `encaminhamento` em texto livre.
- **Transparência:** só agregados, nunca nome, endereço ou coordenada de pessoa.
- O painel atualiza por polling a cada 5 s. Não há WebSocket.

## Alertas (`GET /alertas`, dados públicos)
- **INMET:** `GET https://apiprevmet3.inmet.gov.br/avisos/ativos` devolve `{hoje: [...], futuro: [...]}`. Filtrar os avisos cujo `geocodes` contém **`4314407`** (Pelotas). Campos usados: `codigo`, `descricao` (ex. "Tempestade"), `severidade`, `aviso_cor`, `inicio`, `fim`, `riscos`, `instrucoes`. Testado em 12/12 ~21h: há avisos de tempestade para Pelotas. Licença do INMET: reprodução livre com citação da fonte. O painel mostra "Fonte: INMET".
- **Nível do canal:** API da rede hidrometeorológica da Defesa Civil RS (já pesquisada na v1, `geral/docs/dados-publicos.md`).
- Timeout de 5 s em cada fonte. Erro → devolve `geral/docs/mock/alertas.json` com `fonte: "mock"`. Nunca 500. Cache de 5 min.
- `tipo_sugerido` em cada aviso: `retirada_antecipada` se `descricao` contém "Chuvas Intensas" ou o canal está acima da cota de alerta [confirmar cota com a Defesa Civil]; `checagem_pos_evento` para "Tempestade", "Vendaval", "Granizo". É só o pré-preenchimento do formulário: a Defesa Civil escolhe.

## Interface da trilha 1 (`apps/api/geo/__init__.py`)
```python
def zonas() -> list[dict]: ...                               # [{id, nome, area_geojson(dict)}]
def zona_de(lat: float, lon: float) -> int | None: ...       # id da zona que contém o ponto; nunca lança exceção
def alertas() -> dict: ...                                   # formato de alertas.json; nunca lança exceção
```

## Recurso de IA (`ai/`)
A IA **organiza** o que o voluntário relatou. Não prioriza, não abre chamado, não decide nada.
```python
def transcrever(caminho_audio: str) -> tuple[str | None, str]: ...  # (texto, origem) origem "whisper" ou "falhou"
def resumir(texto: str) -> tuple[dict, str]: ...                    # (resumo, origem) origem "ia" ou "fallback"
```
- **Transcrição:** `faster-whisper`, modelo `small`, `language="pt"`, CPU com `compute_type="int8"`. Pesos em `models/` (fora do git). Carrega uma vez ao subir. Nunca lança exceção.
- **Resumo:** Ollama em `OLLAMA_URL`, `qwen3:4b`, `format` = JSON schema do resumo, `temperature 0`, `think: false`, timeout de 20 s. Prompt em `api/src/ia/prompt.ts`: definição de cada campo, 5 exemplos e a ordem de **não inventar**. `num_predict: 300`.
- **Onde roda o Ollama:** no dev e na demo, em um Colab com GPU (`ai/colab/ollama-colab.ipynb`); o notebook usa `qwen3:8b` e imprime o link do túnel para colocar em `OLLAMA_URL` (com `OLLAMA_MODEL=qwen3:8b`). A instalação oficial continua local (`ollama pull qwen3:4b`). Só dado sintético vai ao Colab.
- `AI_MODE=fallback` força o fallback (sem Ollama e sem Whisper). **Nunca lança exceção.**
- **Fallback do resumo:** palavras-chave e regex (`remédio`, `água`, `sem luz`, `tirar de casa|remover`, `não encontrei|ninguém em casa`, `está bem|tudo certo`, `passando mal|desmaiou|sangrando` → `urgencia_mencionada`). É também a linha de base da avaliação.
- **Avaliação:** `api/eval/relatos.jsonl` (40 relatos sintéticos `{texto, esperado}`, com negação, gíria e relato confuso). `node eval/avaliar.ts` (na `api/`, com a API rodando em `AI_MODE=ollama`) imprime o % de campos corretos da IA e do fallback. Teste estatístico cego (150 relatos, dupla rotulagem, IC 95% e McNemar): `node eval/estatistica.ts`, resultados em `geral/docs/avaliacao-ia.md`. Mais 5 áudios gravados pela equipe com o texto de referência para medir a transcrição [a medir]. Os números vão para o pitch.
- Aquecimento: a API chama o Whisper e o Ollama uma vez ao subir.

## Portas e variáveis
| Serviço | Porta |
|---|---|
| painel | :5173 (`/` transparência pública, `/admin` Defesa Civil) |
| app | :5174 |
| api | :8000 |
| ollama | :11434 |

**Celular de verdade (bônus):** `npm run dev:https` no app (`vite --host` + `@vitejs/plugin-basic-ssl`). O celular abre `https://<IP do notebook>:5174`, aceita o certificado e ganha contexto seguro (câmera, microfone, GPS, service worker).

Variáveis em `.env.example`. Os apps Vite usam `envDir: '../../'`. `VITE_USE_MOCK=true` → front lê `src/mock/*.json`. `STUB=true` → API devolve `geral/docs/mock/`.

## Qualidade mínima de cada app
| App | Exigido antes do marco de domingo 0h |
|---|---|
| API | `ruff check` limpo; `pytest` (relato idempotente, 403 do não aprovado, criação das ocorrências do chamado, fallback da IA); `geral/scripts/smoke.py` OK |
| Painel e app | `npm run build` e `tsc` strict sem erro; sem `any` nos tipos da API (`src/api/tipos.ts`) |
| IA | `node eval/avaliar.ts` roda e imprime o número |
| Todos | Nenhum segredo, dado real ou arquivo > 50 MB no git; README da pasta com "como rodar" em 3 linhas |

## Como subir tudo (alvo do marco de domingo 0h)
```
ollama pull qwen3:4b                                   # uma vez
uv run --project apps/api python geral/scripts/seed.py       # cria apps/api/nupdec.db
bash geral/scripts/dev.sh                                    # API :8000, painel :5173, app :5174
uv run --project apps/api python geral/scripts/smoke.py      # deve terminar com "SMOKE OK"
```
