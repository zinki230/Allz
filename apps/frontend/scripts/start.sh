#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
MODE="${1:-dev}"
PORT="${PORT:-3000}"

cd "$ROOT"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22.12+ est requis." >&2
  exit 1
fi

if ! command -v corepack >/dev/null 2>&1; then
  echo "Corepack avec pnpm 12 est requis." >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  corepack pnpm install
fi

case "$MODE" in
  dev) PORT="$PORT" corepack pnpm --filter @allz/frontend dev ;;
  build) corepack pnpm --filter @allz/frontend build ;;
  start|prod) PORT="$PORT" corepack pnpm --filter @allz/frontend start ;;
  lint) corepack pnpm --filter @allz/frontend lint ;;
  typecheck) corepack pnpm --filter @allz/frontend typecheck ;;
  check)
    corepack pnpm --filter @allz/frontend lint
    corepack pnpm --filter @allz/frontend typecheck
    corepack pnpm --filter @allz/frontend build
    ;;
  help|-h|--help)
    echo "Usage: apps/frontend/scripts/start.sh [dev|build|start|lint|typecheck|check]"
    ;;
  *)
    echo "Commande inconnue : $MODE" >&2
    exit 2
    ;;
esac
