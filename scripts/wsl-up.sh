#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if ! ss -ltn | grep -q '0.0.0.0:11434'; then
  pkill -x ollama 2>/dev/null || true
  OLLAMA_HOST=0.0.0.0:11434 nohup ollama serve >/tmp/atlas-ollama.log 2>&1 &
  sleep 3
fi

ollama pull qwen3:8b
ollama pull nomic-embed-text

cp -n .env.example .env
docker compose -f compose.yaml -f compose.wsl.yaml up -d --build web api chroma
docker compose -f compose.yaml -f compose.wsl.yaml ps

echo "AtlasRAG is available at http://localhost:8080"
