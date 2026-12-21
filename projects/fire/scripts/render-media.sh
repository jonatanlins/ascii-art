#!/usr/bin/env bash
set -euo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

CAST_FILE="$(mktemp /tmp/cli-fire-demo-XXXXXX.cast)"
trap 'rm -f "$CAST_FILE"' EXIT

echo "1/2 Generating asciicast..."
node scripts/record-demo.mjs "$CAST_FILE"

echo "2/2 Rendering assets/demo.gif..."
../../shared/scripts/render-cast.sh \
  --cast "$CAST_FILE" \
  --gif assets/demo.gif \
  --font-family "DejaVu Sans Mono" \
  --font-size 14 \
  --theme github-dark \
  --agg-fps 20 \
  --gif-fps 15 \
  --scale 640 \
  --max-colors 128 \
  --bayer-scale 3

ls -lh assets/
