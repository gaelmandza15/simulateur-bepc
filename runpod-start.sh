#!/usr/bin/env bash
# =====================================================================
#  Démarrage du Simulateur BEPC sur RunPod (pod CPU + volume persistant).
#  Usage (dans le terminal du pod) :  bash runpod-start.sh
# =====================================================================
set -euo pipefail
cd "$(dirname "$0")"

echo "📦 Installation des dépendances…"
npm install --omit=dev

# Port exposé par le proxy HTTP de RunPod (généralement 8000).
export PORT="${PORT:-8000}"

# Dossier du volume persistant (Network Volume RunPod monté sur /workspace).
export DATA_DIR="${DATA_DIR:-/workspace/data}"
mkdir -p "$DATA_DIR"

echo ""
echo "▶ Démarrage sur le port $PORT — base SQLite dans $DATA_DIR"
echo "  (assure-toi que JWT_SECRET et AI_API_KEY sont définis dans l'environnement du pod)"
echo ""
exec node server/index.js
