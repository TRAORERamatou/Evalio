#!/bin/sh
set -e

# Seed one-shot optionnel au démarrage (Render / démo).
# ATTENTION : SEED_ON_BOOT=true exécute reset() + seed à chaque démarrage du conteneur.
# Utiliser uniquement pour le premier déploiement de démo, puis remettre SEED_ON_BOOT=false.
if [ "${SEED_ON_BOOT:-false}" = "true" ]; then
  echo "[entrypoint] SEED_ON_BOOT=true -> exécution du seed de démo..."
  node dist/seed/index.js
  echo "[entrypoint] Seed terminé."
fi

exec node dist/server.js
