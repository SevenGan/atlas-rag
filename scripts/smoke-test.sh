#!/usr/bin/env bash
set -euo pipefail

base_url="${1:-http://localhost:8080}"

curl -fsS "$base_url/api/health" | python3 -m json.tool
curl -fsS -X POST "$base_url/api/demo" | python3 -m json.tool
curl -fsS "$base_url/api/stats" | python3 -m json.tool
curl -fsS -N \
  -H "Content-Type: application/json" \
  -d '{"question":"What is the return policy for bicycles?"}' \
  "$base_url/api/chat/stream"

