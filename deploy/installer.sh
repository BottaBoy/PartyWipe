#!/usr/bin/env bash
# Première installation ou mise à jour : contrôle, construit, copie dans ~/partywipe-prod, relance. Les données (~/partywipe-data) ne sont jamais touchées.
set -euo pipefail
cd "$(dirname "$0")/.."; PROD="$HOME/partywipe-prod"; DATA="$HOME/partywipe-data"
npm run check & A=$!; npm test & B=$!; npm run build & C=$!; wait $A; wait $B; wait $C
mkdir -p "$PROD"; mkdir -p -m 700 "$DATA"
[[ -f "$DATA/partywipe.env" ]] || (umask 077; printf 'PORT=8795\nPW_DATA=%s\nPUBLIC_URL=http://localhost:8795\nCOOKIE_SECURE=true\n' "$DATA" > "$DATA/partywipe.env")
# les fichiers de la version d'avant restent deux semaines : une page encore ouverte peut les demander
rsync -a --delete --filter='protect /packages/client/dist/assets/*' --exclude node_modules --exclude test package.json package-lock.json packages deploy "$PROD/"
for f in $(find "$PROD/packages/client/dist/assets" -type f -mtime +14 -printf '%f\n'); do [[ -e "packages/client/dist/assets/$f" ]] || rm "$PROD/packages/client/dist/assets/$f"; done
(cd "$PROD" && npm ci --omit=dev --no-audit --no-fund --silent)
for f in partywipe.service partywipe-sauvegarde.service partywipe-sauvegarde.timer; do sudo install -m 644 "deploy/$f" "/etc/systemd/system/$f"; done
sudo systemctl daemon-reload; sudo systemctl enable --quiet partywipe partywipe-sauvegarde.timer; sudo systemctl start partywipe-sauvegarde.timer; sudo systemctl restart partywipe
for _ in 1 2 3 4 5 6 7 8; do sleep 1; curl -fsS http://127.0.0.1:8795/api/health && echo && exit 0; done; echo "Le serveur ne répond pas : journalctl -u partywipe -n 40"; exit 1
