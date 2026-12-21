#!/usr/bin/env bash
set -euo pipefail

CAST=""
GIF=""
MP4=""
FONT_FAMILY="DejaVu Sans Mono"
FONT_SIZE="14"
THEME="github-dark"
AGG_FPS="24"
GIF_FPS="15"
SCALE="640"
MAX_COLORS="128"
BAYER_SCALE="3"

usage() {
  cat <<'EOF'
Usage: render-cast.sh --cast <path> --gif <path> [options]

Options:
  --cast <path>         Input asciicast v2 file (required)
  --gif <path>          Output GIF path (required)
  --mp4 <path>          Optional output H.264 MP4 path
  --font-family <str>   Font family list for agg (default: "DejaVu Sans Mono")
  --font-size <n>       Font size in pixels (default: 14)
  --theme <str>         agg theme (default: github-dark)
  --agg-fps <n>         agg fps cap (default: 24)
  --gif-fps <n>         Output GIF fps (default: 15)
  --scale <n>           Output GIF width in pixels (default: 640)
  --max-colors <n>      GIF palette max colors (default: 128)
  --bayer-scale <n>     GIF Bayer dither scale (default: 3)
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --cast) CAST="$2"; shift 2 ;;
    --gif) GIF="$2"; shift 2 ;;
    --mp4) MP4="$2"; shift 2 ;;
    --font-family) FONT_FAMILY="$2"; shift 2 ;;
    --font-size) FONT_SIZE="$2"; shift 2 ;;
    --theme) THEME="$2"; shift 2 ;;
    --agg-fps) AGG_FPS="$2"; shift 2 ;;
    --gif-fps) GIF_FPS="$2"; shift 2 ;;
    --scale) SCALE="$2"; shift 2 ;;
    --max-colors) MAX_COLORS="$2"; shift 2 ;;
    --bayer-scale) BAYER_SCALE="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 1 ;;
  esac
done

if [[ -z "$CAST" || -z "$GIF" ]]; then
  echo "Error: --cast and --gif are required." >&2
  usage >&2
  exit 1
fi

RAW_GIF="$(mktemp /tmp/ascii-art-raw-XXXXXX.gif)"
trap 'rm -f "$RAW_GIF"' EXIT

if command -v agg >/dev/null 2>&1; then
  AGG_CMD=(agg)
else
  AGG_CMD=(nix run nixpkgs#asciinema-agg --)
fi

mkdir -p "$(dirname "$GIF")"
if [[ -n "$MP4" ]]; then
  mkdir -p "$(dirname "$MP4")"
fi

echo "Rendering TrueColor frames with agg..."
"${AGG_CMD[@]}" \
  --text-font-family "$FONT_FAMILY" \
  --font-size "$FONT_SIZE" \
  --line-height 1.0 \
  --theme "$THEME" \
  --fps-cap "$AGG_FPS" \
  --last-frame-duration 0.1 \
  "$CAST" "$RAW_GIF"

GIF_SRC="$RAW_GIF"
if [[ -n "$MP4" ]]; then
  echo "Encoding $MP4 (H.264, ${AGG_FPS} FPS)..."
  ffmpeg -y -loglevel error -i "$RAW_GIF" \
    -movflags +faststart \
    -pix_fmt yuv420p \
    -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" \
    -c:v libx264 -crf 18 \
    "$MP4"
  GIF_SRC="$MP4"
fi

echo "Encoding optimized $GIF (${SCALE}px, ${GIF_FPS} FPS)..."
ffmpeg -y -loglevel error -i "$GIF_SRC" \
  -vf "fps=${GIF_FPS},scale=${SCALE}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=${MAX_COLORS}:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=${BAYER_SCALE}" \
  "$GIF"
