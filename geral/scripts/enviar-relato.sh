#!/usr/bin/env bash
# Uso: enviar-relato.sh <video.mp4>  — manda um relato com vídeo como o app faria
set -euo pipefail
API=${API:-http://localhost:8000/api}
VIDEO=$1
TOKEN=$(curl -sf "$API/auth/voluntario" -H 'Content-Type: application/json' \
  -d '{"contato":"(53) 9XXXX-0001","senha":"voluntario-local"}' | jq -r .token)
H=(-H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json')
CHAMADO=$(curl -sf "$API/chamados/voluntario" "${H[@]}" | jq -r '.[0].id')
ID=$(cat /proc/sys/kernel/random/uuid)
BYTES=$(stat -c %s "$VIDEO")
SEG=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VIDEO" | cut -d. -f1)
UP=$(curl -sf "$API/relatos/$ID/upload" "${H[@]}" \
  -d "{\"chamado_id\":\"$CHAMADO\",\"content_type\":\"video/mp4\",\"bytes\":$BYTES,\"segundos\":$SEG}")
URL=$(jq -r .url <<<"$UP"); CHAVE=$(jq -r .chave <<<"$UP")
[[ $URL == /* ]] && URL="${API%/api}$URL"
curl -sf -X PUT "$URL" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: video/mp4' --data-binary @"$VIDEO" >/dev/null
curl -sf "$API/relatos" "${H[@]}" -d "{\"id\":\"$ID\",\"chamado_id\":\"$CHAMADO\",\"criado_em\":\"$(date -Iseconds)\",\"lat\":-31.766,\"lon\":-52.234,\"texto\":\"\",\"video_chave\":\"$CHAVE\",\"video_segundos\":$SEG}"
echo; echo "chamado=$CHAMADO relato=$ID"
