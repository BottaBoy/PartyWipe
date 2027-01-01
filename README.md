# Party Wipe

Survie automatique en équipe : tu mènes jusqu'à 6 aventuriers contre des escargots, des lapins armés et un dragon susceptible. Personne ne gagne. On regarde juste combien de temps ça tient.

Jeu web pour téléphone (debout) et PC, seul ou jusqu'à 8 joueurs.

![Combat contre Sa Majesté Lapin, choix d'une carte de niveau, écran de fin](docs/captures/apercu.png)

## Lancer le jeu chez soi

Il faut Node 22.

```bash
npm ci
npm run dev:server   # comptes, salons, parties à plusieurs, port 8795
npm run dev          # le jeu, http://localhost:5174
```

Créer un compte administrateur (la commande affiche un lien pour choisir son mot de passe) :

```bash
npm run admin -- UnPseudo
```

Pour faire tourner son propre serveur, avec ou sans Docker : [docs/heberger.md](docs/heberger.md).

## Contrôler

| Commande | Ce qu'elle vérifie |
| --- | --- |
| `npm run check` | les types |
| `npm test` | le moteur et le serveur |
| `npm run essai` | le jeu dans un vrai navigateur, avec de vrais clics (après `npm run build`, demande Google Chrome) |
| `npm run banc:equilibre` | la grande série d'équilibrage des cartes et des héros, avec le nombre de parties par combinaison au choix ; sans rien, affiche les choix. Aussi sur GitHub : Actions, « Équilibrage » |
| `npm run banc` | des robots jouent près de 150 parties en accéléré et vérifient que rien ne casse ; aussi `banc:or`, `banc:bataille` (l'équilibre des héros à la « Bataille de château », à lancer à part), `banc:salon`, `banc:menus`, `banc:version`, `banc:carriere`, `banc:charge`, `banc:telephone`, `banc:reseau` (voir « le banc d'essai » dans `docs/cadrage.md`) |
| `npm run salon` | la page du salon à neuf tailles d'écran : rien ne déborde, rien n'est coupé (après `npm run build`) |
| `npx tsx tools/ecran.mts` | la place que l'interface laisse au jeu, carte par carte, en donjon et contre un boss ; `ECRAN=tel` pour le téléphone (après `npm run build`) |
| `npx tsx tools/musiques.mts` | chaque lieu joue sa musique : Chrome lance vingt et une parties et mesure le son qui sort (après `npm run build`) |
| `npx tsx tools/duo-foyer.mts`, `npx tsx tools/confort.mts` | une partie hébergée chez un joueur et qui déménage ; la manette, les réglages, la modération, le jeu sans réseau (après `npm run build`) |
| `npm run textes` | ce qui manque dans les traductions anglaise et allemande (`packages/client/src/i18n/en.json` et `de.json`) ; le mode d'emploi est en tête de `tools/textes.mts` |
| `npx tsx tools/robot.mts 8` | la durée des parties, jouées par un robot |

## Organisation

- `packages/engine` : les règles, sans affichage. Même code en solo et à plusieurs (sur l'appareil d'un joueur, ou sur le serveur).
- `packages/client` : l'affichage (PixiJS), les menus, les sons.
- `packages/server` : comptes, taverne, échanges, salons (Fastify, SQLite).
- `tools` : essais, robot d'équilibrage, captures, icônes.
- `deploy` : mise en ligne sur un serveur Ubuntu (systemd, nginx, sauvegarde).
- `docs/cadrage.md` : les décisions du jeu.

## Droits

Code, dessins et textes : tous droits réservés. Le dépôt est public pour être lu, pas pour être réutilisé sans accord. Une exception : faire tourner un serveur, sans modifier le jeu ni en tirer d'argent, pour y jouer avec les siens.

Polices sous licence SIL Open Font License : Alegreya (et `alegreya-chiffres-700.woff2`, un extrait réduit aux chiffres), Grenze Gotisch, Uncial Antiqua.

Musiques : « Thatched Villagers », « Crunk Knight » et « Unholy Knight », de Kevin MacLeod ([incompetech.com](https://incompetech.com)), sous licence [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Volume ajusté et fichiers recompressés ; en combat, le jeu ajoute des tambours aux deux airs de boss, et il les accélère d’un demi-ton quand le boss s’énerve. Les musiques des quatre donjons et de leurs boss, du trône givré, de la montagne du Dragon et de Sainte-Méfiance sont originales, composées pour le jeu ; instruments : banque de sons FluidR3 de Frank Wen, sous licence MIT. La musique de combat et les bruitages sont fabriqués par le jeu.
