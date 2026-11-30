#!/usr/bin/env bash
# Gera o vídeo do lance: renderiza os quadros, cria o áudio e monta o MP4 (1080x1920, 30fps, -14 LUFS).
# uso: ./gerar_video.sh saida.mp4 [pasta_temporaria]
set -e
OUT=${1:-lance.mp4}; TMP=${2:-/tmp/lance_frames}
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
node render.mjs --out "$TMP/frames" --w 1080 --h 1920 --fps 30 --from 0 --to 10
python3 audio.py "$TMP/audio.wav"
ffmpeg -y -framerate 30 -i "$TMP/frames/f_%04d.jpg" -i "$TMP/audio.wav" \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart \
  -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -shortest "$OUT"
