# Héberger Party Wipe

## Sans rien installer

C'est déjà le cas. À plusieurs, la partie est calculée par l'appareil d'un des joueurs, et non par le serveur du jeu. Le salon choisit la machine qui convient le mieux. L’hôte du salon peut en désigner une autre dans la liste « La partie tourne chez ».

- La page doit rester ouverte chez la personne qui héberge. Si elle part ou perd le réseau, la partie déménage chez quelqu'un d'autre, au même endroit.
- Un ordinateur branché héberge mieux qu'un téléphone.
- Le serveur du jeu garde les comptes, les tavernes et les salons. Il ne calcule une partie que si personne ne peut l'héberger.

## Un serveur à soi

Pour un groupe d'amis, une association, une soirée sans Internet. Les comptes et les tavernes y sont à part : l'or gagné ici reste ici.

### Avec Docker

```bash
docker build -t partywipe .
docker run -d --name partywipe --restart unless-stopped -p 8795:8795 -v partywipe:/data partywipe
```

Le jeu répond sur `http://localhost:8795`, et sur `http://<adresse de la machine>:8795` pour les autres appareils du même réseau.

### Sans Docker

Il faut Node 22.

```bash
npm ci
npm run build
HOST=0.0.0.0 npm start
```

### Le compte administrateur

La commande affiche un lien, valable sept jours, pour choisir son mot de passe.

```bash
docker exec partywipe npm run admin -- UnPseudo     # avec Docker
npm run admin -- UnPseudo                           # sans Docker
```

Si le lien commence par `localhost` et que tu l'ouvres depuis un autre appareil, remplace ce début par l'adresse du serveur, ou règle `PUBLIC_URL`.

### Les réglages

| Variable | Rôle | Par défaut |
| --- | --- | --- |
| `HOST` | adresse d'écoute ; `0.0.0.0` pour ouvrir au réseau | `127.0.0.1` (`0.0.0.0` avec Docker) |
| `PORT` | port | `8795` |
| `PW_DATA` | dossier de la base | `data` (`/data` avec Docker) |
| `PUBLIC_URL` | adresse du jeu, pour les liens envoyés ou affichés | `http://localhost:5174` (`http://localhost:8795` avec Docker) |
| `COOKIE_SECURE` | `true` quand le jeu est en HTTPS | `false` |
| `PW_CALCUL` | `serveur` : les parties à plusieurs se calculent ici ; `joueurs` : chez les joueurs, pour une petite machine | `serveur` |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` | envoi des e-mails (mot de passe oublié) ; rien n'est envoyé sans `MAIL_FROM` | aucun |

### Ouvrir à Internet

Mets le jeu derrière un serveur web qui gère le HTTPS (`deploy/nginx-partywipe.conf` donne un exemple), puis règle `PUBLIC_URL=https://…` et `COOKIE_SECURE=true`. Sans HTTPS, les navigateurs refusent l'installation du jeu sur l'appareil et le jeu sans réseau ; le reste marche.

### Garder ses données

Tout tient dans un fichier, `party-wipe.db`, dans le dossier `PW_DATA`. Pour une copie propre, arrête le serveur, copie le dossier, relance. Pour changer de version, remplace le code et relance : la base se met à jour seule.
