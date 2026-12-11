#!/usr/bin/env bash
# Gera os arquivos que cada ferramenta de IA lê, todos apontando para AGENTS.md.
set -euo pipefail
cd "$(dirname "$0")/.."
printf '@AGENTS.md\n' > CLAUDE.md          # Claude Code
printf '@AGENTS.md\n' > GEMINI.md          # Gemini CLI
mkdir -p .github .cursor/rules
cp AGENTS.md .github/copilot-instructions.md   # Copilot
{ printf -- '---\nalwaysApply: true\n---\n'; cat AGENTS.md; } > .cursor/rules/hackapel.mdc  # Cursor
echo "OK: CLAUDE.md, GEMINI.md, .github/copilot-instructions.md, .cursor/rules/hackapel.mdc (Codex lê AGENTS.md direto)"
