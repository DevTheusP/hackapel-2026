# Mocks do contrato

Cada arquivo é a resposta (ou entrada) **exata** de uma rota de `docs/contract.md`. Os dados são 100% inventados e coerentes com os dados fixos do seed (cenários 1 e 2, Maria = pessoa 1, protocolo RV-0001). Números, endereços e coordenadas são ilustrativos.

- **Painel e campo:** copiem para `src/mock/` e usem com `VITE_USE_MOCK=true`.
- **API:** com `STUB=true`, cada rota devolve o arquivo daqui.
- **Teste de fumaça:** `scripts/smoke.py` confere se a API real devolve as mesmas chaves e os mesmos tipos destes arquivos.

Só a trilha 2 edita esta pasta, sempre junto com o `docs/contract.md`.

| Arquivo | Rota |
|---|---|
| `saude.json` | GET /saude |
| `camada-ubs.json` | GET /camadas/ubs (as outras camadas seguem o mesmo formato) |
| `hidro-nivel.json` | GET /hidro/nivel |
| `cenarios.json` | GET /cenarios |
| `cenario-entrada.json` | corpo de POST /cenarios |
| `cenario-resumo.json` | GET /cenarios/{id}/resumo (inclui `estimativa_censo`) |
| `lista-campo.json` | GET /cenarios/{id}/lista-campo (cenário 2, **antes** da visita: Maria em prioridade 5) |
| `fila.json` | GET /fila?cenario_id=2 (**depois** da visita: Maria em prioridade 1) |
| `materiais.json` | GET /materiais?cenario_id=2 |
| `pessoas.json` | GET /pessoas?cenario_id=2 |
| `pessoa-entrada.json` | corpo de POST /pessoas |
| `pessoa-criada.json` | resposta de POST /pessoas |
| `ia-ficha-entrada.json` | corpo de POST /ia/ficha |
| `ia-ficha.json` | resposta de POST /ia/ficha |
| `visitas-sync-entrada.json` | corpo de POST /visitas/sync |
| `visitas-sync.json` | resposta de POST /visitas/sync |
| `visita.json` | resposta de PATCH /visitas/{id} |
| `acompanhar.json` | GET /acompanhar/{protocolo} (com `risco` e abrigo; `risco` é `null` fora de cenário) |
