#!/usr/bin/env bash
# Gera obrigatorias/4-codigo-fonte.zip a partir do ultimo commit da branch atual.
# So entra o que esta commitado: .env, models/ e historic-data/ ficam fora.
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
saida="entregas/obrigatorias/4-codigo-fonte.zip"
commit=$(git rev-parse HEAD)
tmp=$(mktemp -d entregas/obrigatorias/.pacote.XXXXXXXX)
trap 'rm -f "$tmp"/*.md "$tmp/pacote.zip" "$tmp/lista"; rmdir "$tmp"' EXIT
# --add-file le do disco. Extraia os tres documentos da mesma revisao do codigo.
extras=()
for doc in requisitos-funcionais.md uso-de-ia.md software-livre.md; do
  git show "$commit:entregas/obrigatorias/$doc" > "$tmp/$doc"
  extras+=("--add-file=$tmp/$doc")
done
git archive --format=zip -o "$tmp/pacote.zip" \
  --prefix=codigo-fonte/entrega/ "${extras[@]}" \
  --prefix=codigo-fonte/ "$commit" -- \
  api dashboard mobile ai README.md LICENSE \
  geral/docs/arquitetura.md geral/docs/contract.md geral/docs/avaliacao-ia.md \
  geral/docs/ia-utilizada.md geral/docs/mock \
  geral/scripts/demo-webhook.sh geral/scripts/enviar-relato.sh geral/scripts/enviar-relato.mjs \
  ':(exclude,glob)**/.claude/**' ':(exclude,glob)**/AGENTS.md' ':(exclude,glob)**/CLAUDE.md'
unzip -Z1 "$tmp/pacote.zip" > "$tmp/lista"
if grep -E '(^|/)(\.env|historic-data|models|node_modules)(/|$)' "$tmp/lista"; then
  echo "ERRO: arquivo proibido no zip"; exit 1
fi
mv "$tmp/pacote.zip" "$saida"
git diff --quiet "$commit" -- api dashboard mobile ai entregas/obrigatorias/*.md geral/docs geral/scripts README.md LICENSE || echo "AVISO: ha mudancas sem commit que NAO entraram no zip"
echo "OK: $saida ($(du -h "$saida" | cut -f1)), commit $(git rev-parse --short "$commit")"
