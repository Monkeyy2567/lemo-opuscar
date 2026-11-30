#!/usr/bin/env bash
# Rebuild the demo html (single file, 1080x1920, render(t) + Export MP4 via WebCodecs). Render on a GPU machine, never in the cloud.
# SAWASDEE = the "@Sawasdee Record" project folder (needs tools/build.py, tools/mp4-muxer.js, tools/fonts/)
SAWASDEE="${SAWASDEE:-$HOME/mnt/@Sawasdee Record}"
OUT="${OUT:-$HOME/jianghu-ink-action-demo-out}"
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$OUT"
python3 "$SAWASDEE/tools/build.py" "$here/film.js" "$here/voice_v2.mp3" "$OUT/oghata_v2_916.html" "Oghataranasutta v2 - Jianghu Ink Action"
echo "built: $OUT/oghata_v2_916.html  (open in Chrome on the GPU machine, press Render MP4)"
