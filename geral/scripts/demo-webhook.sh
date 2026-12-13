#!/bin/sh
# Com a API em start:offline, rode na raiz: sh geral/scripts/demo-webhook.sh
# Cada execução simula outra ocorrência. A API reaproveita as buscas ainda abertas.
set -eu

# PONTO_DA_DEMO e token fictício de api/src/seed/seed.module.ts
curl --silent --show-error --fail-with-body --max-time 15 --write-out '\n' \
  "http://127.0.0.1:${PORT:-8000}/api/integracoes/chamados" \
  -H 'X-Integracao-Token: token-local-de-exemplo' \
  -H 'Content-Type: application/json' \
  --data-binary @- <<JSON
{
  "id_externo": "DEMO-LARANJAL-$(date +%s)-$$",
  "categoria": "falta de luz",
  "titulo": "Queda de energia no Laranjal",
  "descricao": "Moradores relatam que o quarteirão está sem luz desde o temporal.",
  "local": { "lat": -31.7665, "lon": -52.233 },
  "raio_m": 300
}
JSON
