#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p docs

docker run --rm \
  --network host \
  --ipc host \
  -v "$PWD:/work" \
  -w /work/showcase \
  mcr.microsoft.com/playwright:v1.55.0-noble \
  bash -lc "npm install --no-audit --no-fund && node record.mjs"

ffmpeg -y -i docs/demo.webm \
  -vf "fps=30,scale=1440:-2:flags=lanczos" \
  -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p \
  -movflags +faststart docs/demo.mp4

ffmpeg -y -i docs/demo.webm \
  -vf "fps=10,scale=1100:-2:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer" \
  -loop 0 docs/demo.gif

echo "Created docs/demo.gif, docs/demo.mp4, and docs/screenshot.png"

