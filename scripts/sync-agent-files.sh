#!/usr/bin/env bash
# Gera os arquivos que cada ferramenta de IA lê, todos a partir de AGENTS.md.
# Uso: bash scripts/sync-agent-files.sh          (gera)
#      bash scripts/sync-agent-files.sh --check  (falha se algum arquivo gerado estiver velho)
set -euo pipefail
cd "$(dirname "$0")/.."
HDR='<!-- GERADO de AGENTS.md por scripts/sync-agent-files.sh. Não edite aqui. -->'
gen() {
  printf '@./AGENTS.md\n' > "$1/CLAUDE.md"
  printf '@./AGENTS.md\n' > "$1/GEMINI.md"
  mkdir -p "$1/.github" "$1/.cursor/rules"
  { echo "$HDR"; cat AGENTS.md; } > "$1/.github/copilot-instructions.md"
  { printf -- '---\nalwaysApply: true\n---\n%s\n' "$HDR"; cat AGENTS.md; } > "$1/.cursor/rules/hackapel.mdc"
}
if [ "${1:-}" = "--check" ]; then
  tmp=$(mktemp -d); gen "$tmp"
  for f in CLAUDE.md GEMINI.md .github/copilot-instructions.md .cursor/rules/hackapel.mdc; do
    diff -q "$tmp/$f" "$f" >/dev/null || { echo "DESATUALIZADO: $f (rode: bash scripts/sync-agent-files.sh)"; exit 1; }
  done
  echo "OK: arquivos gerados estão em dia"; exit 0
fi
gen .
echo "OK: CLAUDE.md, GEMINI.md, .github/copilot-instructions.md, .cursor/rules/hackapel.mdc (Codex lê AGENTS.md direto)"
