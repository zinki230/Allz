#!/usr/bin/env bash
#
# Allz — script de lancement du frontend Next.js
#
#   ./scripts/start.sh              # développement (http://localhost:3000)
#   PORT=3100 ./scripts/start.sh    # développement sur un autre port
#   ./scripts/start.sh dev          # identique
#   ./scripts/start.sh build        # build de production
#   ./scripts/start.sh prod         # build + serveur de production
#   ./scripts/start.sh lint         # ESLint
#   ./scripts/start.sh check        # lint + typecheck + build
#   ./scripts/start.sh help
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

MODE="${1:-dev}"
PORT="${PORT:-3000}"
NODE_MIN=20

info()  { printf '\033[1;34m▸\033[0m %s\n' "$1"; }
warn()  { printf '\033[1;33m!\033[0m %s\n' "$1"; }
fail()  { printf '\033[1;31m✗\033[0m %s\n' "$1" >&2; exit 1; }
ok()    { printf '\033[1;32m✓\033[0m %s\n' "$1"; }

usage() {
  cat <<'EOF'
Allz — lanceur

  ./scripts/start.sh [commande]

Commandes :
  dev      Démarre le serveur de développement (défaut)
  build    Compile l'application pour la production
  prod     Compile puis démarre le serveur de production
  lint     Lance ESLint
  check    Lint + vérification TypeScript + build
  help     Affiche cette aide

Variables :
  PORT     Port d'écoute (défaut : 3000)
EOF
}

check_node() {
  command -v node >/dev/null 2>&1 || fail "Node.js est introuvable. Installez Node ${NODE_MIN}+ : https://nodejs.org"
  command -v npm  >/dev/null 2>&1 || fail "npm est introuvable."

  local major
  major="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$major" -lt "$NODE_MIN" ]; then
    fail "Node $(node -v) détecté, Node ${NODE_MIN}+ requis."
  fi
}

install_deps() {
  if [ ! -d node_modules ]; then
    info "node_modules absent — installation des dépendances…"
    npm install
    ok "Dépendances installées."
  fi
}

port_busy() {
  (command -v lsof >/dev/null 2>&1 && lsof -i ":$PORT" -sTCP:LISTEN -t >/dev/null 2>&1) \
    || (command -v ss >/dev/null 2>&1 && ss -ltn 2>/dev/null | grep -q ":$PORT ")
}

warn_port() {
  if port_busy; then
    warn "Le port $PORT semble déjà occupé. Utilisez PORT=xxxx ./scripts/start.sh"
  fi
}

check_node
install_deps

case "$MODE" in
  dev)
    warn_port
    ok "Développement : http://localhost:$PORT"
    exec npm run dev -- -p "$PORT"
    ;;
  build)
    info "Build de production…"
    npm run build
    ok "Build terminé (.next/)."
    ;;
  prod|start)
    info "Build de production…"
    npm run build
    warn_port
    ok "Production : http://localhost:$PORT"
    exec npm start -- -p "$PORT"
    ;;
  lint)
    exec npm run lint
    ;;
  check)
    info "ESLint…";    npm run lint
    info "TypeScript…"; npx tsc --noEmit
    info "Build…";      npm run build
    ok "Tout est vert."
    ;;
  help|-h|--help)
    usage
    ;;
  *)
    fail "Commande inconnue : $MODE (essayez ./scripts/start.sh help)"
    ;;
esac
