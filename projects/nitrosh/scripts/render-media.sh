#!/usr/bin/env bash
set -euo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

CAST_FILE="$(mktemp /tmp/nitrosh-demo-XXXXXX.cast)"
trap 'rm -f "$CAST_FILE"' EXIT

echo "1/2 Generating asciicast..."
node scripts/record-demo.mjs "$CAST_FILE"

echo "2/2 Rendering assets/demo.mp4 + assets/demo.gif..."
../../shared/scripts/render-cast.sh \
  --cast "$CAST_FILE" \
  --mp4 assets/demo.mp4 \
  --gif assets/demo.gif \
  --font-family "DejaVu Sans Mono" \
  --font-size 14 \
  --theme github-dark \
  --agg-fps 20 \
  --gif-fps 15 \
  --scale 720 \
  --max-colors 160 \
  --bayer-scale 2

ls -lh assets/
