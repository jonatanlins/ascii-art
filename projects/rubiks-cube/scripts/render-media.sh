#!/usr/bin/env bash
set -euo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

CAST=/tmp/cli-rubiks-cube.cast
RAW=/tmp/cli-rubiks-cube-raw.gif
trap 'rm -f "$CAST" "$RAW"' EXIT

if command -v agg >/dev/null 2>&1; then AGG=(agg); else AGG=(nix run nixpkgs#asciinema-agg --); fi

echo "1/3 Generating asciicast..."
node scripts/record-demo.mjs "$CAST"
echo "2/3 Rendering with agg..."
"${AGG[@]}" --font-family "DejaVu Sans Mono" --font-size 14 --line-height 1.0 \
  --theme github-dark --fps-cap 24 --last-frame-duration 0.1 "$CAST" "$RAW"
echo "3/3 Optimizing assets/demo.gif..."
ffmpeg -y -loglevel error -i "$RAW" \
  -vf "fps=15,scale=640:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3" \
  assets/demo.gif
ls -lh assets/
