#!/usr/bin/env bash
# Donne une adresse web au jeu : certificat HTTPS, nginx, liens d'invitation. Usage : deploy/adresse.sh partywipe.fr
# À lancer une fois que le nom de domaine pointe vers ce serveur. N'écrit que des fichiers nommés « partywipe ».
set -euo pipefail
D="${1:?Nom de domaine manquant}"; cd "$(dirname "$0")"; SITE="/etc/nginx/sites-available/partywipe-$D"; LIEN="/etc/nginx/sites-enabled/partywipe-$D"
[[ "$D" =~ ^[a-z0-9.-]+$ ]] || { echo "Nom invalide"; exit 1; }
MOI=$(ip -4 route get 1.1.1.1 | grep -oP 'src \K\S+'); [[ "$(dig +short A "$D" | tail -1)" == "$MOI" ]] || { echo "$D ne pointe pas encore vers ce serveur ($MOI)"; exit 1; }
sudo mkdir -p /var/www/partywipe
if ! sudo test -d "/etc/letsencrypt/live/$D"; then
  sed "s/__DOMAINE__/$D/g; /^#HTTPS/,\$d" nginx-partywipe.conf | sudo tee "$SITE" > /dev/null; sudo ln -sf "$SITE" "$LIEN"; sudo nginx -t && sudo systemctl reload nginx
  sudo certbot certonly --webroot -w /var/www/partywipe -d "$D" --non-interactive --keep-until-expiring
fi
sed "s/__DOMAINE__/$D/g; /^#HTTPS/d" nginx-partywipe.conf | sudo tee "$SITE" > /dev/null; sudo ln -sf "$SITE" "$LIEN"
sudo nginx -t || { sudo rm -f "$LIEN"; echo "Configuration refusée, rien n'a changé pour les autres sites."; exit 1; }
sudo systemctl reload nginx
sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL=https://$D#" "$HOME/partywipe-data/partywipe.env"; sudo systemctl restart partywipe; sleep 2; curl -fsS "https://$D/api/health"; echo; echo "En ligne : https://$D"
