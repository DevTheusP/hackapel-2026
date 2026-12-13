#!/usr/bin/env bash
# Gera obrigatorias/4-codigo-fonte.zip a partir do ultimo commit da branch atual.
# So entra o que esta commitado: .env, models/ e historic-data/ ficam fora.
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
saida="geral/entregas/obrigatorias/4-codigo-fonte.zip"
git archive --format=zip -o "$saida" \
  --prefix=codigo-fonte/entrega/ --add-file=geral/entregas/obrigatorias/requisitos-funcionais.md \
  --add-file=geral/entregas/obrigatorias/uso-de-ia.md --add-file=geral/entregas/obrigatorias/software-livre.md \
  --prefix=codigo-fonte/ HEAD -- \
  api dashboard mobile ai README.md LICENSE \
  geral/docs/arquitetura.md geral/docs/contract.md geral/docs/avaliacao-ia.md \
  geral/docs/ia-utilizada.md geral/docs/mock \
  ':(exclude,glob)**/.claude/**' ':(exclude,glob)**/AGENTS.md' ':(exclude,glob)**/CLAUDE.md'
if unzip -Z1 "$saida" | grep -E '(^|/)(\.env|historic-data|models|node_modules)(/|$)'; then
  echo "ERRO: arquivo proibido no zip"; rm -f "$saida"; exit 1
fi
git diff --quiet HEAD -- api dashboard mobile ai || echo "AVISO: ha mudancas sem commit que NAO entraram no zip"
echo "OK: $saida ($(du -h "$saida" | cut -f1)), commit $(git rev-parse --short HEAD)"
