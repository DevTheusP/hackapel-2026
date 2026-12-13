# Mocks do contrato (v2, foco NUPDEC)

> **Desatualizado desde 13/12:** estes arquivos são do modelo antigo (ocorrências por zona, foto e áudio). As três apps já usam a API de verdade e não leem esta pasta. O formato atual está em `geral/docs/contract.md`.

Cada arquivo é a resposta (ou entrada) **exata** de uma rota de `geral/docs/contract.md`. Dados 100% inventados, coerentes com o seed (zonas 1 Barro Duro e 2 Laranjal, Maria = vulnerável 1, protocolo NP-0001, chamados 1 e 2). Contatos na faixa `(53) 90000-xxxx`, que não existe no Brasil: nunca número real. Coordenadas e polígonos são ilustrativos.

As listas mostram o estado **depois** dos passos 2, 3 e 6 da demo: Carla cadastrada, Dona Neusa cadastrada, relato da Maria processado.

- **Painel e app:** copiem para `src/mock/` e usem com `VITE_USE_MOCK=true`.
- **API:** com `STUB=true`, cada rota devolve o arquivo daqui.
- **Teste de fumaça:** `geral/scripts/smoke.py` confere chaves e tipos da API real contra estes arquivos.

Só a trilha 2 edita esta pasta, sempre junto com o `geral/docs/contract.md`.

| Arquivo | Rota |
|---|---|
| `saude.json` | GET /saude |
| `zonas.json` | GET /zonas |
| `zona-de.json` | GET /zonas/de?lat=&lon= |
| `voluntario-entrada.json` | corpo de POST /voluntarios |
| `voluntario.json` | POST /voluntarios (201), GET /voluntarios/{id}, PATCH /voluntarios/{id} |
| `voluntarios.json` | GET /voluntarios |
| `vulneravel-entrada.json` | corpo de POST /vulneraveis |
| `vulneravel-criado.json` | resposta de POST /vulneraveis |
| `vulneraveis.json` | GET /vulneraveis?zona_id=1 |
| `alertas.json` | GET /alertas (versão mock; a real tem `fonte: "inmet"`) |
| `chamados.json` | GET /chamados (POST e PATCH devolvem um item) |
| `chamado-entrada.json` | corpo de POST /chamados |
| `ocorrencias.json` | GET /ocorrencias?voluntario_id=5 (app; antes de a Carla marcar interesse) |
| `ocorrencias-painel.json` | GET /ocorrencias?chamado_id=2 (painel) |
| `ocorrencia-detalhe.json` | GET e PATCH /ocorrencias/{id} |
| `interesse.json` | PUT /ocorrencias/{id}/interesse |
| `relato.json` | POST /relatos |
| `transparencia.json` | GET /transparencia |
