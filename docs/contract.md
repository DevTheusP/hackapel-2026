# Contrato entre as partes (v1)

Produto: **Rede Vital** (`docs/projeto.md`). Divisão do trabalho: `docs/divisao.md`.

**Dono do contrato: trilha 2.** Ninguém muda rota, campo ou valor por conta própria. Precisa mudar? Peça à trilha 2, que atualiza este arquivo **e** o `docs/mock/` no mesmo commit (`contrato: <o quê>`) e avisa no grupo. Mudança que quebra quem já consome (renomear ou remover campo) só com o acordo das trilhas afetadas. Acrescentar campo opcional não quebra ninguém.

**Fonte única de verdade, em três camadas que precisam bater entre si:**
1. **Este arquivo:** regras, valores permitidos e comportamento.
2. **`docs/mock/*.json`:** a resposta exata de cada rota. O front usa como mock, a API stub devolve esses arquivos e o teste de fumaça compara a API real com eles.
3. **`apps/api/modelos.py`** (Pydantic, trilha 2): os tipos no código. O FastAPI publica o OpenAPI em `http://localhost:8000/docs`, que vira a referência viva para o front.

## Fluxo da demo (com os dados fixos do seed)
1. **Antes:** no painel, a Defesa Civil escolhe o cenário 1, "Cheia: canal a 2,5 m". Aparecem os vulneráveis da área, quem precisa de remoção assistida, a escola-abrigo acessível mais próxima e as UBS afetadas com a unidade que assume. Ela gera a lista de campo para avisar de porta em porta.
2. **Depois:** cenário 2, "Granizo no Barro Duro". No celular, o agente baixa a lista, liga o modo avião, visita a Dona Maria e digita o relato fixo. A visita fica na fila: "1 visita aguardando sinal".
3. O agente desliga o modo avião: a visita sincroniza, a IA transforma o relato em ficha, a Dona Maria sobe na fila do painel da prioridade 5 para a 1 ("remoção assistida") e o total de materiais mostra +1 lona e +20 telhas.
4. **Cidadão:** a vizinha, na casa da Dona Neusa, cadastra por texto livre (a localização vem do GPS do celular), recebe o protocolo e vê "aguardando visita", o aviso de que a casa está em área de risco e o **abrigo acessível mais próximo**. No painel, a Dona Neusa aparece na hora na fila do cenário 2, na prioridade 1.

**Onde a demo roda:** o painel e o campo rodam no notebook do pitch, com o campo numa janela de celular do DevTools ("Toggle device toolbar") e o "modo avião" feito com a opção **Offline** da aba Network. É o caminho principal porque não depende de Wi-Fi nem de certificado. O celular de verdade é bônus, e funciona via HTTPS (ver "Portas e variáveis").

**Textos fixos da demo** (o seed, o eval e o ensaio usam exatamente estes):
- Visita: `Dona Maria, uns 80 anos, mora sozinha, anda de bengala, caiu metade do telhado do quarto, precisa de lona agora e umas 20 telhas`
- Cidadão: `Minha vizinha Dona Neusa tem 84 anos, mora sozinha na casa dos fundos e não consegue andar direito`

## Stack (tudo livre, roda local, sem chave)
| Parte | Tecnologia | Licença |
|---|---|---|
| API | Python 3.11+, FastAPI, Pydantic v2, uvicorn, `sqlite3` da biblioteca padrão (sem ORM) | MIT / PSF |
| Geo | geopandas, shapely, pandas, openpyxl, rasterio (seed e `geo/`) | BSD |
| Chamada ao Ollama e à API hidro | httpx | BSD |
| Testes | pytest | MIT |
| Painel (`apps/painel`) | React + Vite + TypeScript (strict) + Leaflet, usado direto | MIT / BSD-2 |
| Campo (`apps/campo`) | React + Vite + TypeScript (strict) + `vite-plugin-pwa` + Dexie + `@vitejs/plugin-basic-ssl` (só para o celular) | MIT / Apache-2.0 |
| IA | Ollama + `qwen3:4b` | MIT / Apache-2.0 |
| Mapa base | OpenStreetMap | ODbL |
| Gerenciador Python | uv | MIT / Apache-2.0 |

Nada de biblioteca paga, serviço de nuvem ou chave. Toda dependência nova precisa de licença livre aprovada pela OSI (MIT, BSD, Apache, ISC, PSF). Confira antes de instalar.

**Proibido:** `react-leaflet` (licença Hippocratic, que não é software livre): use o Leaflet direto com `useRef` e `useEffect`. Também proibidos: Google Maps, Mapbox, Firebase, qualquer geocodificador externo e baixar tiles do OSM em massa para uso offline (a política de uso do OSM proíbe).

## Estrutura de pastas e donos
```
apps/api/                  trilha 2
  pyproject.toml           trilha 2: já com TODAS as dependências Python, inclusive as da trilha 1
  main.py                  trilha 2: app, CORS, routers; põe a raiz do repo no sys.path para importar ai/
  config.py                trilha 2: lê o .env (DB_PATH, DADOS_DIR, OLLAMA_URL, OLLAMA_MODEL, AI_MODE)
  db.py                    trilha 2: conectar() -> sqlite3.Connection (row_factory = sqlite3.Row)
  schema.sql               trilha 2: CREATE TABLE de tudo
  modelos.py               trilha 2: modelos Pydantic de entrada e saída de todas as rotas
  prioridade.py            trilha 2: regra de prioridade
  rotas/*.py               trilha 2
  stub/                    trilha 2: rotas que devolvem docs/mock (modo STUB=true)
  tests/                   trilha 2: pytest de prioridade, junção da visita e fallback da IA
  geo/                     trilha 1: funções puras (ver "Interface da trilha 1")
  rede_vital.db            gerado pelo seed, ignorado pelo git
ai/                        trilha 2: ficha.py, eval/
scripts/seed.py            trilha 1: aplica schema.sql e insere os dados
scripts/smoke.py           trilha 2: teste de fumaça de todas as rotas contra docs/mock
scripts/dev.sh             trilha 2: sobe API, painel e campo com um comando
apps/painel/               trilha 3
apps/campo/                trilha 4
docs/mock/                 trilha 2: JSON de cada rota
docs/wireframe/, docs/pitch/   trilha 5
```

## Convenções
- JSON em `snake_case`. Rotas com prefixo `/api`.
- **O front sempre chama o caminho relativo `/api/...`.** Os dois apps Vite configuram `server.proxy: { '/api': 'http://localhost:8000' }`. Isso elimina CORS, funciona no celular (que chama o notebook pelo próprio Vite) e evita conteúdo misto quando o campo roda em HTTPS. `VITE_API_URL` não é usado pelo front.
- Caminhos de arquivo no `.env` (`DB_PATH`, `DADOS_DIR`) são relativos à **raiz do repo** ou absolutos. Os scripts e a API resolvem a partir da raiz (`Path(__file__)`), nunca do diretório atual. Todos os comandos rodam a partir da raiz.
- IDs: `int` para pessoa, cenário e equipamento. **UUID v4 string** para visita, gerado no celular com `crypto.randomUUID()` (com fallback para `crypto.getRandomValues` se não existir).
- Datas: ISO 8601 com fuso, por exemplo `2026-12-12T21:30:00-03:00`.
- Coordenadas: campos `lat` e `lon` em WGS 84 com até 6 casas decimais. **Atenção:** dentro de GeoJSON a ordem é `[lon, lat]`.
- Campo desconhecido é `null`, nunca string vazia, `0` ou valor inventado. Todos os campos documentados vêm sempre na resposta, mesmo `null`.
- Listas vazias são `[]`, nunca `null`.
- Erro: status HTTP 4xx/5xx com `{"detail": "mensagem em português"}` (padrão do FastAPI). 404 para id inexistente; 422 para entrada inválida.
- Texto exibido ao usuário em português. Identificadores no código em inglês ou português, desde que cada app seja consistente.

## Valores permitidos (enums)
| Campo | Valores |
|---|---|
| `cenario.tipo` | `nivel_canal` · `falha_dique` · `area` |
| `cenario.evento` | `cheia` · `vendaval` · `granizo` |
| `pessoa.fonte` | `cadunico` · `saude` · `autocadastro` · `visita` |
| `visita.status` | `pendente` (ainda sem ficha: na fila do celular, ou falhou no servidor e será reenviada) · `processada` (servidor gerou a ficha) · `atendida` |
| `origem_ficha` | `ia` · `fallback` · `formulario` |
| `dano` | `nenhum` · `leve` · `moderado` · `grave` (ordem crescente de gravidade) |
| `necessidade.item` | `telha` · `lona` · `cesta` · `colchao` · `agua` · `remocao` · `outro` |
| `equipamento.tipo` | `ubs` · `escola` · `hospital` |
| `acompanhar.status` | `aguardando` · `visitada` · `atendida` |
| `ia.tipo` | `cadastro` · `visita` |
| `camadas/{nome}` | `cota2m` · `cota4m` · `alagadas2024` · `ubs` · `escolas` · `hospitais` · `microrregioes` |
| `saude.ia` | `ollama` · `fallback` |
| `hidro.fonte` | `api` · `mock` |

## Banco (`apps/api/schema.sql`)
```sql
CREATE TABLE pessoa (
  id INTEGER PRIMARY KEY, nome TEXT, endereco TEXT, lat REAL, lon REAL,
  altitude_m REAL, dentro_dique INTEGER, microrregiao TEXT,
  fonte TEXT NOT NULL, idade INTEGER, mora_sozinho INTEGER, deficiencia INTEGER,
  acamado INTEGER, mobilidade_reduzida INTEGER, baixa_renda INTEGER, criancas INTEGER,
  contato_referencia TEXT, protocolo TEXT UNIQUE, criado_em TEXT NOT NULL
);
CREATE TABLE cenario (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, tipo TEXT NOT NULL, evento TEXT NOT NULL,
  nivel_m REAL, area_geojson TEXT, criado_em TEXT NOT NULL
);
CREATE TABLE visita (
  id TEXT PRIMARY KEY, pessoa_id INTEGER REFERENCES pessoa(id), cenario_id INTEGER NOT NULL REFERENCES cenario(id),
  relato TEXT, ficha TEXT, origem_ficha TEXT, status TEXT NOT NULL, dano TEXT,
  lat REAL, lon REAL, agente TEXT, criada_em TEXT NOT NULL, sincronizada_em TEXT, atendida_em TEXT
);
CREATE TABLE equipamento (
  id INTEGER PRIMARY KEY, tipo TEXT NOT NULL, nome TEXT NOT NULL, lat REAL, lon REAL,
  altitude_m REAL, dentro_dique INTEGER, acessivel INTEGER
);
CREATE INDEX idx_visita_cenario ON visita(cenario_id);
CREATE INDEX idx_visita_pessoa ON visita(pessoa_id);
```
Booleanos são `0`/`1`/`NULL` no banco e `true`/`false`/`null` no JSON. `visita.ficha` e `cenario.area_geojson` guardam JSON como texto.

## Dados fixos do seed (a demo depende deles)
| O quê | Valor |
|---|---|
| Cenário 1 | `id 1`, `"Cheia: canal a 2,5 m"`, `nivel_canal`, `cheia`, `nivel_m 2.5` |
| Cenário 2 | `id 2`, `"Granizo no Barro Duro"`, `area`, `granizo`, `area_geojson` = polígono da microrregião Barro Duro (sintético sem `DADOS_DIR`) |
| Pessoa 1 | `id 1`, Maria, 80 anos, `fonte: cadunico`, dentro do cenário 2 e fora do cenário 1, protocolo `RV-0001`. **`mora_sozinho` e `mobilidade_reduzida` = `null`** (cadastro desatualizado): ela começa na prioridade 5 e a visita a leva para a 1. Esse é o momento da demo |
| Pessoas 2 a 6 | Dentro do cenário 2, uma em cada prioridade: João (2) → 2, Pedro (3) → 1, Lúcia (4) → 3, Rita (5) → 4, Ana (6) → 5, para a fila ter o que mostrar. Nenhuma tem visita no seed |
| Ponto da Dona Neusa | Coordenada fixa dentro do cenário 2 (`-31.7765, -52.2395`), usada como GPS simulado na demo do cidadão |
| Volume | ~3.000 pessoas sintéticas no total. Nomes inventados. Com `DADOS_DIR`, a idade e a baixa renda de cada pessoa são sorteadas seguindo a **proporção real do setor censitário** onde ela cai (Censo 2022, `historic-data/publicos/ibge/`). No pitch: "pessoas sintéticas, distribuição real do Censo" |
| Protocolos | `RV-` + 4 dígitos, sequencial |

Rodar o seed de novo **recria** o banco do zero: tem que dar sempre o mesmo resultado (semente aleatória fixa, `random.seed(42)`).

## Regra de prioridade (`apps/api/prioridade.py`, sem IA)
Para cada pessoa, com `null` contando como falso:
| Prioridade | Condição | `motivo` (texto exato) |
|---|---|---|
| 1 | `acamado` ou `mobilidade_reduzida` | `remoção assistida` |
| 2 | `idade >= 65` e `mora_sozinho` | `idoso que mora sozinho` |
| 3 | `deficiencia` | `pessoa com deficiência` |
| 4 | `baixa_renda` e `criancas > 0` | `baixa renda com criança` |
| 5 | o resto | `demais` |

Desempate dentro da mesma prioridade: maior `dano` da última visita primeiro (sem visita conta como abaixo de `nenhum`), depois a visita mais antiga, depois o menor `pessoa_id`. A ordem é determinística: a mesma entrada dá sempre a mesma fila.

## Ficha (saída da IA, do fallback e do formulário)
```json
{
  "nome": "Maria", "idade": 80, "mora_sozinho": true, "acamado": null,
  "mobilidade_reduzida": true, "deficiencia": null, "baixa_renda": null, "criancas": null,
  "dano": "moderado",
  "necessidades": [{"item": "lona", "quantidade": 1}, {"item": "telha", "quantidade": 20}],
  "observacao": "metade do telhado do quarto caiu"
}
```
Todos os campos sempre presentes. `necessidades` é `[]` quando não há nada. `quantidade` é inteiro ≥ 1. A ficha é validada pelo modelo Pydantic antes de ser salva; se a IA devolver algo inválido, usa o fallback.

**Junção da visita com a pessoa (no `/visitas/sync`):**
- com `pessoa_id`: atualiza na pessoa só os campos da ficha que **não** são `null`;
- sem `pessoa_id`: cria a pessoa com `fonte: "visita"`, usando `lat`/`lon` da visita, os campos da ficha e `geo.enriquecer_local(lat, lon)`, e gera o protocolo.

Nos dois casos, `visita.dano` recebe `ficha.dano` e `status` vira `processada`.

## API
Base: `http://localhost:8000/api`. Cada rota tem a resposta em `docs/mock/`.

| Método | Rota | Entrada | Saída (mock) |
|---|---|---|---|
| GET | `/saude` | | `saude.json` |
| GET | `/camadas/{nome}` | | `camada-ubs.json` (FeatureCollection; `properties` com `id`, `nome`, `tipo`; polígonos só com `nome`) |
| GET | `/hidro/nivel` | | `hidro-nivel.json` |
| GET | `/cenarios` | | `cenarios.json` |
| POST | `/cenarios` | `cenario-entrada.json` | um item de `cenarios.json` (201) |
| GET | `/cenarios/{id}/resumo` | | `cenario-resumo.json` |
| GET | `/cenarios/{id}/lista-campo` | | `lista-campo.json` |
| GET | `/fila?cenario_id=` | | `fila.json` (mesmo item da lista de campo) |
| GET | `/materiais?cenario_id=` | | `materiais.json` |
| GET | `/pessoas?cenario_id=` | | `pessoas.json` |
| POST | `/pessoas` | `pessoa-entrada.json` | `pessoa-criada.json` (201) |
| POST | `/ia/ficha` | `ia-ficha-entrada.json` | `ia-ficha.json` |
| POST | `/visitas/sync` | `visitas-sync-entrada.json` | `visitas-sync.json` |
| PATCH | `/visitas/{id}` | `{"status": "atendida"}` | `visita.json` |
| GET | `/acompanhar/{protocolo}` | | `acompanhar.json` |

Formatos que se repetem:
- **Pessoa** (`pessoas.json`): todas as colunas da tabela `pessoa` mais `prioridade` e `motivo`, calculados pela regra.
- **Item da fila** (`fila.json` e `itens` de `lista-campo.json`): `pessoa_id`, `nome`, `endereco`, `lat`, `lon`, `idade`, `prioridade`, `motivo` e `ultima_visita` (`null` ou `{id, status, dano, necessidades, origem_ficha, sincronizada_em}`).
- **Entrada de `POST /pessoas`** (`pessoa-entrada.json`): os campos de pessoa da ficha (sem `dano`, `necessidades` e `observacao`) mais `endereco` (texto livre, só para exibir), `lat`, `lon`, `contato_referencia` e `fonte`. **`lat`/`lon` vêm do GPS do celular** ("estou na casa da pessoa"). Não há geocodificação de endereço. A API completa `altitude_m`, `dentro_dique` e `microrregiao` com `geo.enriquecer_local`.
- **`GET /pessoas`** sem `cenario_id` devolve todas as pessoas (o painel desenha com o renderizador canvas do Leaflet, `preferCanvas: true`).

Regras de comportamento:
- `/visitas/sync` é **idempotente**: se o `id` da visita já existe, devolve o resultado salvo sem duplicar. O celular pode reenviar o lote sem medo.
- `/visitas/sync` processa cada visita separadamente: uma visita com erro volta com `status: "pendente"` e `erro` preenchido, sem derrubar as outras. O celular só remove da fila as que voltaram `processada`.
- A IA leva de 2 a 20 s por visita. O front usa timeout de **90 s** no `/visitas/sync` e mostra "Enviando e analisando…".
- Se a visita chega com `ficha` (formulário), usa essa ficha e marca `origem_ficha: "formulario"`. Sem `ficha`, chama a IA.
- `/fila` e `/lista-campo` só trazem pessoas dentro do cenário, na ordem da regra de prioridade.
- `/materiais` é o que **falta entregar**: soma as `necessidades` das visitas `processada` das pessoas do cenário. Quando a visita vira `atendida`, sai da conta.
- `/acompanhar`: `aguardando` se não há visita; `visitada` se há visita `processada`; `atendida` se há visita `atendida`. Protocolo inexistente → 404.
- `/acompanhar` traz `risco`: `null` se a pessoa não está dentro de nenhum cenário; senão, o cenário **mais recente** (maior `id`) que a contém, com o abrigo para onde ir: `{cenario_id, cenario_nome, evento, abrigo}`. `abrigo` é a escola acessível mais próxima da pessoa e fora da área do cenário, no mesmo formato dos itens de `abrigos` do resumo, ou `null` se nenhuma servir. Quem não tem celular recebe a mesma informação na porta: a lista de campo impressa traz os abrigos do cenário no cabeçalho.
- `POST /cenarios` com `tipo: "area"` recebe o polígono da microrregião escolhida no painel. O painel não desenha polígono à mão.
- O painel atualiza a fila a cada 5 s por polling. Não há WebSocket.

## Interface da trilha 1 (`apps/api/geo/__init__.py`)
A trilha 2 só chama estas funções. A trilha 1 só implementa estas funções. Nada de FastAPI dentro de `geo/`.
```python
def pessoas_no_cenario(con: sqlite3.Connection, cenario: dict) -> list[int]: ...  # ids de pessoa
def resumo_cenario(con: sqlite3.Connection, cenario: dict) -> dict: ...           # formato de cenario-resumo.json
def camada(nome: str) -> dict: ...                                                # GeoJSON FeatureCollection
def nivel_canal() -> dict: ...                                                    # formato de hidro-nivel.json; nunca lança exceção
def enriquecer_local(lat: float, lon: float) -> dict: ...                         # {altitude_m, dentro_dique, microrregiao}; null se não souber; nunca lança exceção
def abrigo_mais_proximo(con: sqlite3.Connection, cenario: dict, lat: float, lon: float) -> dict | None: ...  # item de "abrigos" do resumo: escola acessível fora da área do cenário, a mais próxima; None se nenhuma
```
`cenario` é a linha do banco como dict, com `area_geojson` já convertido para dict. Regras:
- `nivel_canal`: `altitude_m < nivel_m` e `dentro_dique = 0`;
- `falha_dique`: `altitude_m < nivel_m` incluindo dentro do dique;
- `area`: ponto dentro do polígono.

Cuidado: o MDT é de 2015 e o referencial pode não bater com a régua do canal (`docs/analise-dados.md`). Dizer isso no pitch se perguntarem.

**Estimativa do Censo × cadastrados (campo `estimativa_censo` do resumo).** Mostra o tamanho do buraco: quantos idosos e quantas famílias de baixa renda o Censo estima na área, contra quantos a Defesa Civil tem cadastrados.
- Fonte: agregados por setor do Censo 2022 (`historic-data/publicos/ibge/setor_*.csv` + malha `RS_setores_CD2022.gpkg`, baixados por `scripts/baixar_dados_publicos.py`).
- Cálculo, igual para qualquer tipo de cenário: para cada setor, `fração = domicílios do kit dentro do cenário ÷ domicílios do kit no setor`; a estimativa é a soma de `valor do setor × fração`. Arredondar para inteiro.
- `idosos_65_mais`: soma das faixas de 65 anos ou mais. `responsaveis_baixa_renda`: responsáveis com rendimento de até 1 salário mínimo. Os códigos das variáveis vêm do dicionário do IBGE [confirmar no dicionário].
- `cadastrados_*`: contagem das pessoas do banco dentro do cenário (`idade >= 65`; `baixa_renda`).
- Sem os dados do Censo, `fonte: "sintetico"` e números inventados coerentes. O painel mostra a fonte.
- É estimativa: o painel e o pitch dizem "estimado pelo Censo 2022", nunca "existem".

As camadas do kit viram GeoJSON simplificado (`shapely.simplify`, tolerância de ~5 m), gerado pelo seed em `historic-data/derivados/`, que é ignorado pelo git. Sem `DADOS_DIR`, `camada()` devolve as versões sintéticas de `apps/api/geo/sintetico/`, que podem ir para o git. Cada camada simplificada deve ter menos de 2 MB.

## Recurso de IA (`ai/ficha.py`)
```python
def prever(texto: str, tipo: str) -> tuple[dict, str]: ...   # (ficha, origem), origem "ia" ou "fallback"
```
- Ollama em `OLLAMA_URL`, modelo `OLLAMA_MODEL` (`qwen3:4b`), com `format` = JSON schema da ficha, `options.temperature = 0`, `think: false` e timeout de 20 s.
- `AI_MODE=fallback` força o fallback, para quem não tem Ollama. `AI_MODE=ollama` tenta a IA e cai no fallback se der erro.
- **Nunca lança exceção.** Qualquer erro (timeout, JSON inválido, Ollama desligado) vira fallback.
- Fallback: palavras-chave e regex (`(\d+) anos`, `sozinh`, `acamad`, `cadeira de rodas|bengala|não anda|não consegue andar`, `(\d+) telhas`, `lona`...). É também a linha de base da avaliação.
- O prompt fica em `ai/prompt.md`, versionado, com 3 exemplos (few-shot). O prompt manda **não inventar**: o que o texto não diz vira `null`.
- Avaliação: `ai/eval/relatos.jsonl` (40 linhas `{texto, tipo, esperado}`, sintéticas, com casos difíceis: negação, idade aproximada, quantidade por extenso). `ai/eval/avaliar.py` imprime o percentual de campos corretos da IA e do fallback, campo a campo. O número vai para o pitch.
- Aquecimento: a API chama a IA uma vez ao subir, para a primeira resposta da demo não ser lenta.
- **A ordem da fila não usa LLM.**

## Portas e variáveis
| Serviço | Porta |
|---|---|
| painel | :5173 |
| campo | :5174 |
| api | :8000 (o front chega nela pelo proxy do Vite; CORS liberado para :5173 e :5174 só por garantia) |
| ollama | :11434 |

**Celular de verdade (bônus):** o campo roda com `npm run dev:https` (`vite --host` + `@vitejs/plugin-basic-ssl`). O celular abre `https://<IP do notebook>:5174`, aceita o aviso do certificado e ganha contexto seguro (service worker, GPS e `crypto.randomUUID` funcionam). As chamadas `/api` passam pelo proxy do Vite, então o celular nunca chama `localhost`. Celular e notebook na mesma rede (hotspot do próprio celular serve).

Variáveis em `.env.example`. Os apps Vite só enxergam `VITE_*` e usam `envDir: '../../'`. Com `VITE_USE_MOCK=true`, o front lê `src/mock/*.json` (cópia de `docs/mock/`) em vez da API. Com `STUB=true`, a API devolve `docs/mock/` em vez de calcular.

## Qualidade mínima de cada app
| App | Exigido antes do marco de domingo 0h |
|---|---|
| API | `ruff check` limpo; `pytest` passando (prioridade, junção da visita, fallback da IA); `scripts/smoke.py` OK |
| Painel e campo | `npm run build` sem erro; `tsc` strict sem erro; sem `any` nos tipos da API (tipos em `src/api/tipos.ts`, espelho do contrato) |
| IA | `ai/eval/avaliar.py` roda e imprime o número |
| Todos | Nenhum segredo, dado real ou arquivo > 50 MB no git; README da pasta com "como rodar" em 3 linhas |

## Como subir tudo (alvo do marco de domingo 0h)
```
ollama pull qwen3:4b                                   # uma vez
uv run --project apps/api python scripts/seed.py       # cria apps/api/rede_vital.db
bash scripts/dev.sh                                    # API :8000, painel :5173, campo :5174
uv run --project apps/api python scripts/smoke.py      # deve terminar com "SMOKE OK"
```
