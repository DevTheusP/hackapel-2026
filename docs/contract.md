# Contrato entre as partes (combinar antes de codar)

Produto: **Rede Vital** (ver `docs/projeto.md`). Mudou rota, campo, porta ou variável? Atualize aqui **primeiro** e avise no grupo.

## Fluxo da demo (passo a passo que o pitch vai mostrar)
1. **Antes:** no painel, a Defesa Civil escolhe o cenário (nível do canal vindo da API, falha do dique ou vendaval num bairro). Aparecem os vulneráveis da área, quem precisa de remoção assistida, a escola-abrigo acessível mais próxima e as UBS afetadas com a unidade que assume. Ela gera a lista de campo para avisar de porta em porta quem não recebe alerta digital.
2. **Depois:** granizo no Barro Duro. O agente, com o celular em modo avião, abre a lista, visita e digita o relato livre. A visita fica na fila.
3. O celular sincroniza: a IA transforma o relato em ficha, a fila de atendimento se reordena e o painel mostra o total de telhas e lonas da área.
4. **Cidadão:** a vizinha cadastra a idosa da casa ao lado por texto livre e depois vê que ela foi visitada.

## Stack (tudo livre, roda local)
| Parte | Tecnologia | Licença |
|---|---|---|
| API | Python + FastAPI + SQLite | MIT / domínio público |
| Geo | geopandas + shapely (só no seed e nos cálculos) | BSD |
| Web (painel e app de campo, mesma base) | React + Vite + `vite-plugin-pwa` | MIT |
| Mapa | Leaflet + OpenStreetMap | BSD-2 / ODbL |
| Fila offline no celular | Dexie (IndexedDB) | Apache-2.0 |
| IA | Ollama + Qwen3 4B | MIT / Apache-2.0 |
| PDF da lista de campo | CSS de impressão do navegador (sem biblioteca) | |

Duas telas na mesma web app: `/painel` (Defesa Civil, desktop) e `/campo` (agente e cidadão, celular, PWA offline).

## Modelo de dados (SQLite)
**pessoa**: um vulnerável cadastrado.
| Campo | Tipo | Observação |
|---|---|---|
| id | int | |
| nome | text | Sintético na demo |
| endereco | text | |
| lat, lon | real | WGS 84 |
| altitude_m | real | Do MDT, calculada no seed |
| dentro_dique | bool | Da camada de cota (campo "Local") |
| microrregiao | text | |
| fonte | text | `cadunico` · `saude` · `autocadastro` · `visita` |
| idade | int | |
| mora_sozinho | bool | |
| deficiencia | bool | |
| acamado | bool | |
| mobilidade_reduzida | bool | Cadeirante, bengala etc. |
| baixa_renda | bool | |
| criancas | int | Quantas crianças na casa |
| contato_referencia | text | Só o nome, sintético. **Nunca** telefone real no repo |
| protocolo | text | Código curto que o cidadão usa para acompanhar |
| criado_em | datetime | |

**cenario**: o que a Defesa Civil está simulando ou atendendo.
| Campo | Tipo | Observação |
|---|---|---|
| id | int | |
| tipo | text | `nivel_canal` · `falha_dique` · `area` |
| nivel_m | real | Para `nivel_canal` e `falha_dique` |
| area_geojson | text | Para `area` (polígono desenhado ou bairro) |
| evento | text | `cheia` · `vendaval` · `granizo` |
| criado_em | datetime | |

Regra do cenário: `nivel_canal` pega quem tem `altitude_m < nivel_m` e `dentro_dique = false`. `falha_dique` pega `altitude_m < nivel_m` incluindo dentro do dique. `area` pega quem está dentro do polígono. Cuidado: o MDT é de 2015 e o referencial pode não bater com a régua do canal (`docs/analise-dados.md`).

**visita**: registro de campo, criado offline no celular.
| Campo | Tipo | Observação |
|---|---|---|
| id | text | UUID gerado no celular (evita duplicar no sync) |
| pessoa_id | int ou null | Null se a pessoa ainda não estava cadastrada |
| cenario_id | int | |
| relato | text | Texto livre do agente |
| ficha | json | Saída da IA ou do formulário |
| origem_ficha | text | `ia` · `fallback` · `formulario` |
| status | text | `pendente` · `processada` · `atendida` |
| lat, lon | real | GPS do celular |
| agente | text | |
| criada_em | datetime | Hora no celular |
| sincronizada_em | datetime | Hora no servidor |
| atendida_em | datetime | |

**equipamento**: UBS, escolas e hospitais do kit (`tipo`, `nome`, `lat`, `lon`, `altitude_m`, `acessivel`).

## Regra de prioridade (sem IA, auditável)
| Prioridade | Quem |
|---|---|
| 1 | Remoção assistida: `acamado` ou `mobilidade_reduzida` |
| 2 | Idoso (65+) que mora sozinho |
| 3 | Pessoa com deficiência |
| 4 | Baixa renda com criança |
| 5 | Demais |

Empate: maior dano da visita primeiro, depois a visita mais antiga. Toda linha da fila leva o campo `motivo` com a regra que a colocou ali.

## API
Base: `http://localhost:8000/api`

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| GET | `/saude` | | `{ok, ia: "ollama"\|"fallback"}` |
| GET | `/camadas/{nome}` | `nome`: `cota2m` · `cota4m` · `alagadas2024` · `ubs` · `escolas` · `hospitais` · `microrregioes` | GeoJSON |
| GET | `/hidro/nivel` | | `{estacao, nivel_m, medido_em, fonte: "api"\|"mock"}` |
| POST | `/cenarios` | `{tipo, nivel_m?, area_geojson?, evento}` | `{id, ...cenario}` |
| GET | `/cenarios/{id}/resumo` | | Ver exemplo abaixo |
| GET | `/cenarios/{id}/lista-campo` | | Lista de pessoas ordenada pela regra, com endereço e motivo |
| GET | `/pessoas` | `?cenario_id=` | Lista de pessoas |
| POST | `/pessoas` | Campos da `pessoa` (formulário) | `{id, protocolo}` |
| POST | `/ia/ficha` | `{texto, tipo: "cadastro"\|"visita"}` | `{ficha, origem: "ia"\|"fallback"}` |
| POST | `/visitas/sync` | `[visita, ...]` (lote da fila do celular) | `[{id, status, ficha}]` |
| GET | `/fila` | `?cenario_id=` | Fila ordenada com `motivo` |
| GET | `/materiais` | `?cenario_id=` | `{telhas, lonas, cestas, ...}` |
| PATCH | `/visitas/{id}` | `{status: "atendida"}` | Visita atualizada |
| GET | `/acompanhar/{protocolo}` | | `{status, visitada_em}` para o cidadão |

## Recurso de IA
A IA roda **só no servidor**. O celular funciona offline e não tem IA.
- **Módulo:** `ai/ficha.py:prever(texto: str, tipo: str) -> dict`. A API importa e serve em `POST /api/ia/ficha`, e também chama no `/visitas/sync`.
- **Entrada:** texto livre (cadastro de vulnerável ou relato de visita).
- **Saída:** o JSON da ficha (exemplo abaixo). Campo ausente fica `null`, sem inventar.
- **Modelo:** Qwen3 4B via Ollama, com saída estruturada (JSON schema no `format` do Ollama).
- **Fallback:** regra por palavras-chave (`idos`, `sozinh`, `cadeira`, `acamad`, `telha`, `lona`...). Ela também é a linha de base da avaliação. Se o Ollama falhar ou demorar mais de 20 s, a API usa o fallback **sem lançar exceção** e marca `origem: "fallback"`.
- **Avaliação:** `ai/eval/relatos.jsonl` com 40 relatos sintéticos rotulados à mão. O script `ai/eval/avaliar.py` mede o percentual de campos corretos da IA e do fallback. O número vai para o pitch.
- **A ordem da fila não usa LLM.**

## Exemplos de JSON (o mock do frontend usa exatamente este formato)
`POST /api/ia/ficha`
```json
{
  "texto": "Dona Maria, uns 80 anos, mora sozinha, anda de bengala, caiu metade do telhado do quarto, precisa de lona agora e umas 20 telhas",
  "tipo": "visita"
}
```
Resposta:
```json
{
  "origem": "ia",
  "ficha": {
    "nome": "Maria",
    "idade": 80,
    "mora_sozinho": true,
    "acamado": false,
    "mobilidade_reduzida": true,
    "deficiencia": null,
    "baixa_renda": null,
    "criancas": null,
    "dano": "telhado_parcial",
    "necessidades": [
      {"item": "lona", "quantidade": 1},
      {"item": "telha", "quantidade": 20}
    ],
    "remocao_assistida": false
  }
}
```

`GET /api/cenarios/1/resumo`
```json
{
  "cenario": {"id": 1, "tipo": "nivel_canal", "nivel_m": 2.5, "evento": "cheia"},
  "domicilios_expostos": 4120,
  "vulneraveis": {"total": 212, "remocao_assistida": 31, "idoso_sozinho": 58, "deficiencia": 40, "baixa_renda_crianca": 83},
  "abrigos": [{"nome": "EMEF Exemplo", "distancia_m": 780, "acessivel": true}],
  "ubs_afetadas": [{"ubs": "UBS Navegantes", "assume": "UBS Exemplo", "distancia_m": 1400}],
  "escolas_afetadas": ["EMEF Ferreira Vianna"]
}
```
Os números deste exemplo são ilustrativos, não são resultado real.

`GET /api/fila?cenario_id=2`
```json
[
  {"prioridade": 1, "pessoa_id": 17, "nome": "Maria", "endereco": "Rua Exemplo, 100", "motivo": "remoção assistida: mobilidade reduzida", "necessidades": [{"item": "lona", "quantidade": 1}], "status": "processada"}
]
```

## Dados
- **Com `DADOS_DIR`:** o seed (`scripts/seed.py`) lê o kit, calcula `altitude_m` e `dentro_dique` por endereço e sorteia pessoas **sintéticas** sobre endereços reais. O banco gerado (`*.db`) é ignorado pelo git.
- **Sem `DADOS_DIR`:** o seed usa um conjunto 100% sintético (pontos inventados em Pelotas) que pode ir para o repo. Nenhum endereço real é commitado.

## Portas e variáveis
| Serviço | Porta/URL |
|---|---|
| web | :5173 |
| api | :8000 (CORS liberado para o web) |
| ollama | :11434 |

Variáveis em `.env.example`. O web (Vite) só enxerga `VITE_*` e usa `envDir: '../../'` no `vite.config`.

## Como subir tudo localmente (proposta, confirmar quando os apps existirem)
```
ollama pull qwen3:4b                       # uma vez
cd apps/api && uv run python ../../scripts/seed.py && uv run fastapi dev main.py
cd apps/web && npm install && npm run dev
```
