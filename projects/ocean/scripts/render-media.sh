#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

CAST_FILE="$(mktemp /tmp/cli-ocean-demo-XXXXXX.cast)"
trap 'rm -f "$CAST_FILE"' EXIT

echo "1/2 Generating 24 FPS asciinema stream..."
node scripts/record-demo.mjs "$CAST_FILE"

echo "2/2 Rendering MP4 + optimized GIF..."
../../shared/scripts/render-cast.sh \
  --cast "$CAST_FILE" \
  --mp4 assets/demo.mp4 \
  --gif assets/demo.gif \
  --font-family "JetBrainsMono Nerd Font,DejaVu Sans Mono" \
  --font-size 14 \
  --theme github-dark \
  --agg-fps 24 \
  --gif-fps 12 \
  --scale 800 \
  --max-colors 160 \
  --bayer-scale 2

if [[ "${1:-}" == "--social" ]]; then
  echo "Generating assets/social-preview.png (1280x640)..."
  if command -v vhs >/dev/null 2>&1; then
    vhs scripts/social-preview.tape
  else
    nix run nixpkgs#vhs -- scripts/social-preview.tape
  fi
fi

echo "Done:"
ls -lh assets/
