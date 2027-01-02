# Party Wipe : cadrage

État au 25/12/2026. « Décidé » = validé par l'utilisateur. 

## Décidé
- **Nom** : Party Wipe. Il s'affiche à la place de « Game over ».
- **Genre** : survie automatique à la Vampire Survivors, mais avec une équipe d'aventuriers et des ennemis lisibles (10 au début, 25 à 45 en fin de partie).
- **Ton** : donjon et dragons cartoon et drôle, parodie de jeu de rôle, tout public. Héros nommés, avec un défaut comique.
- **Partie** : 10 à 20 min, 30 min pour les très bonnes. Pas de victoire : la difficulté monte jusqu'à la défaite. Les boss donnent les grosses récompenses.
- **Carte** : ouverte, générée à chaque partie, avec des lieux à explorer et une salle de boss. Les donjons peuvent se ressembler.
- **Équipe** : 5 héros au maximum quand on joue seul (1.38 ; 6 avant). On commence à 2, les places s'achètent. L'équipe attaque en marchant, sans choix de cible ni esquive.
- **Placement** : groupe élastique (bagarreurs devant et côte à côte, tireurs et soutiens derrière), avec assez d'écart pour voir chaque héros. Un bagarreur frappe à bout de bras, recule si le monstre approche, et se replie derrière les autres sous 32 % de vie, le temps de remonter à 60 %.
- **Attaques actives** : 3 au plus par héros. Un panneau, une ligne par héros (symbole + un minuteur par attaque). Réussir le timing donne un bonus ; rater ne coûte rien.
- **Passifs** : certains se voient sur le héros (aura, couronne, arme plus grande, petit compagnon qui tourne autour).
- **Expérience** : niveau d'équipe. Améliorations aléatoires pour l'équipe ou pour un héros. Remis à zéro à chaque partie.
- **Améliorations** : 3 cartes, pour au moins 2 héros différents : une sûre, une « plus tard », une « cupide » (V1.49.0). 1 relance gratuite par niveau, les suivantes se paient en or. En solo, au choix, pause ou mode dynamique sans pause. À plusieurs, panneau latéral sans pause, comme Fantasy Survivors.
- **Mort d'un héros** : il revient après 20 s, délai réductible par des améliorations.
- **Or** : tout l'or ramassé est gardé. L'or investi dans un héros est récupérable en totalité.
- **Combos entre héros** : oui. Invocations hors taille d'équipe, limitées à 2 ou 3.
- **Héros au lancement (11)** : chevalier, paladin, voleur, berserk, archère, mage, prêtre, nécromancien, druide, artificier, arcaniste. Chacun a son style de jeu. Un même héros une seule fois par joueur. Pas de variantes, sauf des héros épiques (nouvelle apparence, petit bonus) gagnés par des exploits, événements ou missions.
- **Débloquer un héros** : chevalier, archère et mage au départ, puis une chance de trouver un CV dans les coffres, à embaucher à la taverne (depuis la 1.26). Un héros déjà possédé donne de l'or et de l'expérience pour la partie en cours.
- **Personnages et blagues** : validés pour Sire Cabosse, Gudrun la Calme, Fléchette, Pyrus, Frère Tisane et Mortimer.
- **Objets** : permanents, rangés sur le compte. Gagnés en fin de partie, équipables et retirables sur les héros, vendables contre de l'or entre les parties. Échanges entre joueurs.
- **Multijoueur** : 8 joueurs au plus, 8 héros au plus en tout (1.38). 3 héros chacun à deux ou trois, 2 de quatre à sept, 1 à huit. Jouer à plusieurs débloque les places d'office. Déplacement libre, une caméra par joueur, flèche et distance des autres équipes au bord de l'écran. Pas de bonus de proximité, sauf capacités de zone.
- **Téléphone debout**, version large sur PC. Web app installable.
- **Compte pour tous**, e-mail facultatif.
- **Compte administrateur** : or illimité, tous les héros et améliorations déblocables pour les essais. Mot de passe choisi par un lien à usage unique, jamais écrit dans les fichiers.
- **Salon** : plusieurs hôtes possibles, exclure un joueur, bouton retour partout, réglages au salon et en jeu, sans spectateurs.
- **Public** : l'utilisateur et ses amis d'abord, vente possible plus tard. Français, textes prêts à traduire.
- **Style** : V1 « Enluminure autocollant », menus compris, avec des blagues médiévales (escargots, lapins armés) et un message de fin adapté à ce qui a tué l'équipe. Interface et écran de fin écrits comme la V3 : Uncial Antiqua pour le grand titre de fin seulement (1.40), Alegreya partout ailleurs, menus en Grenze Gotisch. **Jamais d'écriture épaisse pour un texte à lire** (demandé le 30/12/2026) : les lettres se bouchent, surtout au téléphone.
- **Bords de couleur** : vert = mes héros, bleu = alliés, rouge = ennemis.
- **Passifs visibles** : 4 places par héros (tête, main, pieds, autour). Une pastille par passif sous le portrait, toucher le portrait ouvre la fiche.
- **Gaucher ou droitier** : réglage qui échange le côté des attaques et du joystick.
- **Multijoueur et échanges entre joueurs dès la V1.** Les triches ne sont pas un souci pour l'instant.
- **Périmètre V1** : 6 héros (3 à débloquer), 6 monstres, 3 boss, 1 région, taverne, comptes, 3 objets par héros. Le partage besoin / cupidité / passer a été retiré en 1.45.0 : chaque joueur a ses propres objets.

## Livré : V1.0.0 (25/12/2026)
- Mettre à jour le jeu en ligne : `deploy/installer.sh` (contrôle, tests, construction, copie, relance ; une partie en cours reprend).
- Durées mesurées au robot : 8 min 30 pour un débutant à 2 héros, 12 min à 3 héros un peu améliorés, 16 min à 6 héros améliorés.

## Corrigé en 1.0.1 et 1.0.2
- Le menu de niveau restait affiché après le choix d'une carte, et la partie continuait derrière. `npm run essai` contrôle maintenant ce parcours avec de vrais clics.
- Boutons de l'écran de fin toujours visibles, écran de fin plus compact sur PC.

## Livré : V1.1.0 (25/12/2026), retours de la première vraie partie
- **Danger** : monstres plus nombreux et plus forts, coups moins amortis par l'armure et la Garde, héros qui repoussent moins. Rester dans la mêlée sans bouger : environ 45 s de survie, contre 2 min 30 avant.
- **Encerclement** : les monstres arrivent surtout devant l'équipe qui avance (55 % puis 88 % des arrivées), et ceux qu'on sème reviennent par-devant.
- **Nouveaux monstres** : Poule en retard (très rapide, fragile), Bélier de siège (charge annoncée), Gargouille mal lunée (rayon annoncé). Trois costauds rares : Gelée royale, Troll de péage, Chevalier noir. Assommer un monstre annule son coup annoncé.
- **Expérience** : niveau 5 vers 2 min 10 pour un débutant, contre 1 min 40 avant.
- **Boss** : à plusieurs, il change d'équipe visée après chaque coup spécial, gêne les autres en même temps, et frappe tous ceux qui sont autour de lui.
- **Coffres** : héros neuf (4 coffres au plus tant qu'il en manque), sinon bourse, grimoire, festin, objet, ou un héros déjà connu (15 %).
- **Affichage** : points de vie en chiffres sous mes héros et sur leurs icônes ; santé des équipes alliées en petit à côté.
- **Souris** : réglage « Suivre la souris » sur ordinateur.
- **Musiques** : Thatched Villagers (menus et taverne), musique de combat d'origine, Crunk Knight (boss). Unholy Knight est gardée dans `docs/musique` pour des boss spéciaux.
- Durées au robot : 7 min débutant, 8 min à 3 héros un peu améliorés, 10 min à 4 héros, 15 min à 6 héros améliorés.

## Livré : V1.1.1 (25/12/2026)
- Les changements de la 1.1.0 sont validés par l'utilisateur.
- Déplacements 10 % plus rapides pour les héros et les monstres (`ALLURE` dans `data.ts`).
- En solo avec pause, les annonces attendent la fin du choix d'une carte au lieu de s'afficher par-dessus.

## Livré : V1.2.0 (25/12/2026), les six événements
Poule aux œufs d'or, héros en cage, œuf de dragon, autel maudit et son arène, tombes agitées, procession d'escargots. Bandeau avec le temps restant, flèches vers le lieu, public de monstres autour de l'arène, neuf nouveaux modèles et quatre objets. Le temps passé dans l'arène ne fait pas monter la difficulté. L'admin peut déclencher chaque événement depuis la pause, en solo.

## Livré : V1.3.0 (25/12/2026), les trois donjons
Portes, gardien (Sire Aubergine), trois décors, neuf monstres, six pièges et trois boss : Dom Robusta le moine, Braséro le Ventru, Mamie Huit-Pattes. Seize nouveaux dessins de monstres et de portes, neuf obstacles. Le plan d'un donjon est tiré au hasard et se traverse toujours. Le Chevalier noir est plus sombre, pour ne pas le confondre avec le gardien. L'admin peut ouvrir chaque porte et combattre chaque boss depuis la pause, en solo.

Mesuré au robot : 1 min 30 à 2 min par donjon, 40 à 65 s de boss, aucune à deux défaites sur dix à la minute 3. Un joueur devrait mettre 2 à 3 min.

Corrigé au passage : en mode souris, l'équipe garde son cap quand le curseur passe sur les attaques.

## Décidé pour la suite : événements et donjons (25/12/2026)
Deux versions : 1.2.0 pour les événements, 1.3.0 pour les donjons.

**Rythme des événements** : un premier avant 5 min, puis un toutes les 2 min environ, au hasard, jamais juste avant ni pendant un boss.

**Événements retenus**
- **Poule aux œufs d'or** : elle s'enfuit et lâche de l'or à chaque coup, pendant 25 s.
- **Héros en cage** : battre les geôliers libère un héros au hasard, pas encore dans l'équipe. Il se bat seul pendant 1 min, avec 30 % de chances de le débloquer.
- **Œuf de dragon** : le porter jusqu'au nid, poursuivi par la mère. Elle est invincible : on peut seulement fuir ou l'assommer. Récompense : un objet rare.
- **Autel maudit** : rester à côté un certain temps invoque un démon. Une seule équipe suffit, toutes les autres sont téléportées dans l'arène. Personne ne sort avant la fin, les monstres de l'extérieur n'entrent pas et n'arrivent plus. Un modèle nouveau par démon :
  - Mini feu follet, 20 % : très facile, un peu d'or.
  - Démon moyen, 60 % : un coffre.
  - Belzé Ki Buth, roi des démons, 20 % : un objet rare ou épique et deux niveaux.
- **Tombes agitées** : des tombes crachent des squelettes jusqu'à leur destruction, contre de l'or et de l'expérience.
- **Procession d'escargots** : ils passent sans attaquer, sauf si on les touche. Le dernier porte un trésor.

**Abandonnés** : erreur de copie, marchand ambulant, dragon de passage, tournoi du roi, concours des équipes.

**Donjons**
- Rythme à part : première porte vers 3 min, puis une toutes les 3 min environ, ouverte 90 s.
- Une porte sur deux est gardée par un grand guerrier en armure violette, aux yeux rouges, avec beaucoup de vie et un coup de hallebarde chargé devant lui. Modèle entièrement nouveau, pas une variante du Chevalier noir.
- Une fois la porte débloquée, le titre du donjon s'affiche au-dessus d'elle.
- Toutes les équipes debout doivent être à côté, les équipes à terre suivent. S'il manque un joueur, le donjon ne se lance pas.
- À l'entrée, les équipes sont soignées. Si elles restent au début, aucun monstre n'attaque avant 30 s. Avancer les réveille.
- Un tunnel et trois salles : il faut battre tous les monstres d'une salle pour ouvrir la suivante. Les pièges blessent aussi les monstres. Puis un boss plutôt dur dans une arène. Durée : 2 à 3 min.
- Dehors, tout s'arrête, boss compris. Le temps de survie continue, mais la difficulté est figée pendant le donjon.
- Un héros tombé revient après 20 s, même pendant le boss. Toute l'équipe à terre : Party Wipe. Pas de sortie avant la fin.
- Butin : pour chaque joueur un objet (55 % commun, 35 % rare, 10 % épique, gardien ou non), de l'or et un niveau.
- Musique « Unholy Knight » pour les boss de donjon et pour Belzé Ki Buth.

| Donjon | Monstres | Pièges | Boss |
|---|---|---|---|
| La bibliothèque interdite | Livre qui mord, encrier sur pattes, plume qui pique | Étagères qui tombent, flaques d'encre qui ralentissent | Un moine qui jette des livres et accélère à chaque café |
| Le volcan du barbecue | Saucisse enflammée, braise sauteuse, gril à pattes | Jets de feu, boules de roche | Un golem de feu au ventre apparent : grandes zones de flammes, coup de ventre |
| Le repaire des arachnides | Petites araignées en groupe, araignée sauteuse, cocon qui éclate | Toiles collantes, trappes | Une araignée : ses fils bloquent un héros 3 s, sans autre effet |

## À juger en jeu
Difficulté et danger, rythme des niveaux, gêne des costauds, force du bonus de timing, danger de Belzé Ki Buth, des gardiens et des boss de donjon, durée des donjons, fluidité sur téléphone, parties à plusieurs.

## Livré : V1.4.0 (25/12/2026), quatre retouches
- La version est écrite en bas de toutes les pages, de l'écran de fin et de la pause. C'est celle que le navigateur fait tourner.
- Crânes bavards : ils tournent à 70 au lieu de 46, et repoussent presque trois fois plus.
- Taupe blindée, nouvel ennemi classique dès 2 min 30 : 190 points de vie, armure 3, lente. Ni recul, ni ralentissement, ni gel, ni filet. Seule la Cloche l'assomme. Elle ne vient ni en vague ni en version élite.
- La barre de vie des boss affiche leurs points de vie en chiffres.

## Livré : V1.5.0 (25/12/2026), six héros et rejouer sur téléphone
- **Rejouer** : le bouton « Lancer la partie » ou « Je suis prêt » est maintenant sur toutes les pages, pas seulement dans le salon. Un téléphone en veille à la fin d'une partie retrouve ses résultats et le salon au réveil. En salon à plusieurs, on garde sa place 2 minutes hors ligne au lieu de 45 secondes.
- **Bonus par classe** : chaque héros a sa liste de bonus, visibles et discrets. L'archère n'a plus d'armure ni de vie en plus : dégâts, vitesse d'attaque et flèches qui rebondissent. Le nécromancien renforce la vie, les dégâts et le nombre de ses squelettes, et ne soigne plus.
- **Six héros** (12 en tout) :

| Héros | Attaque de départ | En carte |
|---|---|---|
| Violette Sans-Bruit, voleuse | Dans le dos | Danse des dagues, Fumigène |
| Barnabé Oups, artificier | Tourelle | Mines, Baril farceur |
| Dame Vertu, paladine | Terre sainte (5 s, soigne et blesse) | Hardis (armure de l'équipe), Jugement |
| Père Racine, druide | Forme d'ours (3 s) | Sève (soin sur la durée), Racines |
| Fanfaron Bémol, barde | Ritournelle (marche et attaque plus vite) | Bis ! (les autres attaques reviennent plus tôt), Berceuse (endort) |
| Maître Clause, démoniste | Diablotin | Portail, Invocation (un démon sur place, 15 s) |

- Le démoniste paie ses attaques en points de vie et en reprend sur les ennemis vaincus. Il ne se trouve ni dans les coffres ni dans les cages : on le gagne à la première victoire sur Belzé Ki Buth, pour tous les joueurs de la partie.
- Robot : débutant à 2 héros, 4 à 7 minutes selon l'équipe. Équipe de 6 héros entraînés : 15 min 27 avec les anciens, 13 min 57 avec les nouveaux.

## Livré : V1.5.1 (25/12/2026)
- Un compte administrateur a tous les héros, y compris ceux des prochaines versions : le serveur les lui donne à chaque démarrage.

## Livré : V1.5.2 (26/12/2026)
- **Ordre des attaques** : un chiffre dans le coin de chaque attaque, 1 = la prochaine. Le 1 est rouge et plus gros, le 2 et le 3 sont noirs, les autres clairs. « … » : l'attaque est prête mais attend un ennemi, ou un blessé pour un soin.

## Livré : V1.6.0 (26/12/2026), plus dur, plus drôle
- **Étiquettes lisibles** : les flèches du bord (« Coffre 49 m », « Boss 80 m ») passaient derrière le panneau d'attaques. Elles contournent maintenant le panneau, le joystick et les boutons.
- **Difficulté** : débuts presque inchangés, puis une pente qui se redresse (`packages/engine/src/courbe.ts`). Au robot, sans amélioration ni objet : 4 héros 13:20 → 7:13, 6 héros 12:41 → 9:34. Avec entraînement et objets : 4 héros 11:41, 6 héros 13:24 (jusqu'à 20:51).
- **Dès 8 minutes** : le lion pédant (il prend la pose, il encaisse alors 30 % de dégâts en plus, puis il est plus rapide et plus fort pendant 5 s), le dragonneau (trois flammes sur la même ligne), le pigeon déterminé (il annonce son trajet et son point d'arrivée, fonce, et frappe tout autour). Jamais en vague.
- **Répliques** : 12 héros, 11 moments, en bulles. Réglage « Répliques des héros ». Le hasard des répliques est à part de celui du combat.
- **Malédictions** : une au hasard à chaque partie, sauf la toute première en solo. Nuit noire (or +60 %, 1 objet), Haricots magiques (or +50 %, 1 objet), Boss en avance (or +50 %, 1 objet), Grande famille (or +40 %, 1 objet), Tisane froide (or +80 %, 2 objets). Les objets de plus demandent 4 minutes de survie. L'admin peut choisir la sienne au salon.

## Livré : V1.7.0 (26/12/2026), contrats du tavernier
- **Trois contrats** à la taverne : un petit (70 à 90 or), un sérieux (or et objet rare), un grand (300 or et un héros épique ; or et objet épique quand tous les héros le sont). Un contrat rempli se touche à la taverne, puis un autre prend sa place. En déchirer un coûte 20, 40 ou 80 or.
- Les parties les font avancer, seul ou à plusieurs. Certains se cumulent (« Éliminer 60 escargots »), d'autres se jouent en une seule partie (« Tenir 8 minutes »). La taille des buts suit le record du joueur. Avancement visible dans la pause et à la fin.
- **Héros épiques** : 12 tenues et 12 noms, vie et dégâts +6 %. La tenue se met et se retire sur la fiche du héros. Une épreuve par héros, à faire avec lui dans l'équipe.
- Admin : « Remplir mes contrats » dans les réglages.
- Code : `packages/engine/src/contrats.ts`, tenues dans `packages/client/src/art/epiques.ts`, essai `tools/contrats.mts`.
- Corrigé : « Wipe » était minuscule dans le logo depuis la 1.5.2.

## Livré : V1.8.0 (26/12/2026), la montagne enneigée
- **Choix de la région au salon** : « Où partir ? », la plaine du château ou les cimes frisquettes. L'hôte choisit, le choix est gardé. La région est dans la graine de la carte (moitié haute = montagne), donc aucun message du jeu ne change. Or +20 % en montagne.
- **Tempêtes** : la première vers 1 min 15, puis toutes les deux minutes environ, jamais pendant un boss. Annoncées 6 s avant, elles durent 18 à 28 s. Hors abri : on voit moins loin, on marche 16 % moins vite, le vent pousse, et au bout de 7 s l'équipe gèle (3 % de vie par seconde, sans jamais tuer, et marche 28 % plus lente). Un cercle doré autour de chaque feu de camp protège de tout ; une flèche mène au plus proche.
- **Lacs gelés** : on y va plus vite, mais on glisse.
- **Monstres** : bonhomme de neige (vaincu, sa tête continue), manchot (il glisse sur le ventre), loup déguisé en mouton, glaçon (il ralentit), sapin de Noël (trois aiguilles), yéti frileux. Boss : Maurice le Mammouth et le dragon enrhumé.
- **La Mine de Rien** : quatrième donjon, surtout en montagne. Nains en grève, chauves-souris, wagonnets ; éboulis, wagons lancés, poches de grisou qui s'allument quand on marche dedans. Boss : le Balourd, démon en gilet de chantier (« Pas sans casque ! »), qui trébuche.
- Corrigé : dans la pause, sur téléphone, l'avancement de certains contrats débordait de sa jauge.
- Robot, équipe débutante à 2 héros : 4:14 en montagne, 4:27 en plaine (24 parties). 4 héros entraînés : 10:24 contre 11:48 (6 parties).
- Code : `regions.ts`, `meteo.ts` (moteur), `art/montagne.ts` (dessins), essai `PARTIE=montagne npm run essai`.

## Livré : V1.9.0 (26/12/2026), plus lisible, et le gobelin marchand
- **Étiquettes du bord de l'écran refaites** : encre sur papier, 17 à 19 px, avec le dessin de la cible. Plus aucun texte blanc sur fond violet en jeu (étiquettes, bandeaux, cartes, retour d'un héros, malédiction). Posées au pixel près, elles ne tremblent plus, ne se recouvrent jamais et évitent les héros. Le titre d'un donjon ne se lit plus qu'au-dessus de sa porte : il restait accroché au bord de l'écran.
- **Grandes annonces** : mission secondaire, donjon, tempête et malédiction tombent dans un cadre enluminé avec leur dessin et leur consigne, puis se rangent sous le chrono, avec le temps restant.
- **Malédiction au choix** : la case « Bonjour. Souhaitez-vous être maudit ? Merci. » sous « Où partir ? ». Décochée au départ, cochée par l'hôte, gardée pour la fois suivante. La tisane froide rapporte +100 % d'or et un objet, comme les autres.
- **Sac en piles** : un objet identique de même rareté = une pile (×N). Vente en gros avec − et +, « Choisir tous les communs », et un gobelin ravi. Un objet rare ou épique demande une confirmation. Mêmes piles dans les échanges.
- **Entraînement** : bonus actuel et gain du niveau suivant.
- **Fin de partie** : dégâts, soins et attaques parfaites par héros, total de l'équipe, comparaison des équipes, malédiction rappelée avec son effet. Les soins comptent ceux donnés par les héros, pas la dinde ni les sources.
- **Moins d'objets en fin de partie** : un à 3 minutes, un deuxième à 12, un troisième à 20 (avant : un toutes les 4 minutes, plus un pour deux boss). Les coffres, boss, missions et donjons ne changent pas.
- **Dernier héros debout** : il passe au centre et le joueur le dirige directement, même un héros de mêlée. Il ne se replie plus tout seul.
- **Procession d'escargots** : seul le dernier, avec le coffre, peut être attaqué, et seulement à moins de 12 m environ. Les autres sont intouchables jusqu'au premier coup. Laissée tranquille, elle s'en va.
- **Démon du démoniste** : 40 % de vie en moins. **Boss d'essai** : l'arène annonce le bon boss, plus Belzé à la place du mammouth.
- Code : `art/signes.ts` (dessins des missions, gobelin), `ui/sac.ts` (piles), essai des menus `ECRAN=pc|tel npx tsx tools/taverne.mts`, mesure du butin `tools/butin.mts`.

## Livré : V1.10.0 (26/12/2026), six héros de plus
- **Sieur Canin** (chien de cour, mêlée, dans un coffre) : Correction (le plus gros perd son armure), Rapporte ! (ramène or et expérience au loin), **Citation Canine Latine** (les petits fuient, morts d'ennui).
- **Tallina Damuga** (cuisinière, encaisse et soigne, en battant Braséro) : Marmite (le surplus de soin devient un bouclier), Coup de poêle (renvoie les tirs), Plat du jour (un bonus au hasard, deux au bon moment).
- **Robertron** (automate, distance, en battant le Balourd) : un rayon qui chauffe tant qu'il garde la même cible, puis surchauffe. Grand rayon, Miroirs, Purge de vapeur. Il n'est pas anachronique.
- **Heurmione Rangée** (bibliothécaire, soutien, en battant le Moine) : +10 % d'expérience pour toutes les équipes tant qu'elle est là. **Bibliothèque Ikoa** (une étagère tombe sur les ennemis, comme dans le donjon), Salle de lecture, Retard de prêt. L'expérience en plus s'affiche en jaune, dans la police des dégâts et des soins.
- **Gontran d'Estoc** (duelliste, mêlée, dans un coffre) : Duel (chaque victoire donne +3 % de force jusqu'à la fin de la partie, 20 fois au plus), Botte secrète, Riposte.
- **Firmin Lemur** (mime, encaisse en esquivant, en battant la Mère Aragne) : Mur invisible (bloque monstres et tirs, assomme ceux qui chargent, un boss le casse), Imitation (refait la dernière attaque de l'équipe), Fait le mort (fonce sur les monstres, les attire, puis les repousse). Il ne parle qu'en gestes.
- Chacun a ses 4 bonus visibles, ses 12 moments de réplique, son grand contrat et sa tenue épique.
- Robot, duo avec un héros de départ : de 4:26 à 5:43 selon le nouveau héros, contre 4:52 à 5:14 pour les anciens. Le chien et le mime ont été renforcés après une première mesure.
- Code : `troupe.ts` (règles), `art/troupe.ts` (dessins), `render/troupe.ts` (effets), essai `tools/duo-troupe.mts`, captures `tools/attaques.mts`.

## Livré : V1.11.0 (26/12/2026), le Maître du Donjon et dix crans de difficulté
- **Le Maître du Donjon** : roux, derrière un paravent violet orné de fleurs de lys, comme celui de Sire Aubergine. Le paravent se pose 14 secondes avant lui, il arrive à 12:00 au chrono, donjons et arènes compris.
- **Il joue ses attaques au dé**, posé devant lui : 2 pluie de dés, 6 table des rencontres, 9 couloir piégé, 13 coup de règlement, 17 boule de feu, 20 réussite critique. **Sur un 1, il trébuche** : le paravent tombe, il est en pyjama et prend beaucoup plus de dégâts. Derrière son paravent, il en prend 40 % de moins.
- Tant qu'il est là, les autres monstres se font rares : ni vague, ni costaud, ni boss du château.
- **Battu**, « ce jet ne comptait pas » : deux niveaux, un coffre, un objet pour chacun, puis la partie continue avec des monstres plus solides (+24 % de vie, +16 % de dégâts). Il revient 8 minutes plus tard.
- **Dix crans**, choisis au salon sous « Où partir ? ». Le battre ouvre le cran suivant pour toute l'équipe. Chaque cran ajoute une règle aux précédentes, 12 % d'or et jusqu'à 3 objets de plus. À plusieurs, l'hôte choisit, jusqu'au plus haut cran ouvert dans le salon.
- Robot, équipes améliorées au niveau 10 : battu 9 fois sur 15 au cran 0, 3 fois sur 5 au cran 4, en 1 à 2 minutes le plus souvent. Première version trop dure : 0 fois sur 17.
- Code : `maitre.ts` (règles et crans), `art/maitre.ts` (dessins), `render/maitre.ts` (effets), `ui/crans.ts` (choix), essai `MORCEAU=1|2 npx tsx tools/duo-maitre.mts`, mesure `CRAN=n npx tsx tools/robot.mts`.

## Livré : V1.12.0 (26/12/2026), objets légendaires et formes ultimes
- **Forme ultime** : quand une attaque d'un héros arrive au niveau 5, il se transforme jusqu'à la fin de la partie (rien n'est gardé ensuite). Il retrouve toute sa vie, repousse ce qui l'entoure, gagne 25 % de vie et 20 % de dégâts, et son dessin change : décor dans le dos, coiffure, rayons au sol. Chacun a un effet à lui : météorites de Pyrus, marteau de Dame Vertu, dictionnaires de Heurmione, aboiement de Canis Maximus…
- **Les cartes d'une attaque avancée reviennent plus souvent** (×1,7 au niveau 2, ×3,2 au niveau 3, ×6 au niveau 4), tant que le héros n'est pas transformé. Mesuré au robot : sans cela, un joueur qui la visait l'avait vers 9 minutes, et un joueur au hasard jamais. Avec : entre 2 et 4 minutes en la visant.
- La carte le dit : « Encore un niveau après, et c'est la forme ultime », puis « Forme ultime ! ».
- **Objets légendaires** : un par héros, laissés par le Maître du Donjon à partir du cran 3 (40 % de chance, 10 de plus par cran, certain au cran 9), d'abord ceux qui manquent. Seul son héros peut le porter, il prend une des trois places d'objet et change une attaque : la vache de Fléchette, Gérard, le cheval de Sire Cabosse, la tourelle à pattes de Barnabé, la boîte de Firmin…
- Le serveur n'en accepte qu'un par Maître battu, et seulement au cran 3 ou plus. Vente : 1 200 or.
- Corrigé au passage : le compte à rebours du Maître s'affichait trop tard après un donjon ; une explosion géante pouvait clignoter une image au départ sur un appareil lent.
- Ajouter un héros : une ligne dans `legendes.ts` (textes et bonus), une dans `art/ultimes.ts` (décor, coiffure, icône), et son effet dans `ultimes.ts`. Les tests parcourent tous les héros.
- Code : `legendes.ts` (textes), `ultimes.ts` (règles), `art/ultimes.ts` (dessins), `render/ultimes.ts` (effets), `ui/legendes.ts` (fiches), essai `MORCEAU=1|2 npx tsx tools/duo-ultimes.mts`.

## Livré : V1.13.0 (26/12/2026), zones à ouvrir et page des joueurs
- **La montagne s'ouvre en tenant 10 minutes** dans une partie, n'importe où. L'annonce tombe en pleine partie, et l'écran de fin la rappelle. Un record déjà fait compte. L'administrateur va partout.
- **Emmener des amis** : un hôte qui a ouvert la zone peut y emmener tout le salon. S'il y a plusieurs hôtes, il suffit que l'un d'eux l'ait ouverte.
- **Équipe pressée** : dès qu'un joueur n'a pas ouvert la zone, tout le monde a −20 % de vie, de dégâts et de soins pendant toute la partie. « Sieur Untel n'a pas encore débloqué cette zone. Vous êtes bien pressés. » Affiché au salon, sur le bouton Lancer, au départ, en jeu (puce « −20 % ») et à la fin.
- **Page « Joueurs »** pour l'administrateur (Réglages) : tous les comptes, dernière visite, jours de visite, parties, temps de jeu, record, date de création, qui est en ligne ou en partie. Tri et recherche.
- Base : tables `faits` (compteurs gardés d'une partie à l'autre) et `visites` (un compte, un jour). Les anciennes parties servent à remplir les visites passées.
- Code : `acces.ts` (zones, compteurs, malus), `ui/presse.ts` (affichage), `ui/joueurs.ts` (page de l'administrateur).

## Livré : V1.14.0 (26/12/2026), tombes des amis, bestiaire et taverne à rebâtir
- **Tombes des amis** : là où l'équipe d'un ami a perdu (même zone, même minute), sa tombe sort de terre. « Ci-gît l'équipe de Paul, vaincue par une poule. » On s'approche, ses héros reviennent en fantômes avec leurs manières de se battre. Fantômes battus : 40 or, plus 8 par minute tenue (160 au plus), pour chaque joueur de la partie et pour l'ami. L'ami l'apprend en revenant au jeu : fenêtre « On t'a vengé ! ».
- Règles : il faut avoir tenu une minute pour laisser une tombe ; cinq tombes au plus par joueur, gardées 7 jours ; trois au plus par partie, une seule par ami ; une tombe ne se venge qu'une fois ; jamais celle d'un joueur présent dans la partie.
- **Bestiaire du moine** (dans la taverne) : 55 monstres, trois sceaux chacun. Le premier donne la fiche, le deuxième une note dans la marge, le troisième ce que le moine avait raturé. Chaque sceau vaut de l'or, à prendre dans le livre. Un monstre jamais vaincu n'est qu'une silhouette. Les compteurs partent de zéro pour tout le monde.
- **Taverne à rebâtir** : Pyrus l'a brûlée. Douze travaux (80 à 2 000 or), puis des étages sans fin (2 200 or, et 200 de plus à chaque étage). Elle ne rend pas plus fort. Les amis la voient au salon et dans la liste d'amis, et peuvent la visiter.
- Base : colonnes `users.taverne` et `runs.region`, tables `betes` et `tombes`.
- Code : `tombes.ts`, `bestiaire.ts`, `taverne.ts` dans le moteur ; mêmes noms dans `ui/` et `art/`. Essai : `tools/duo-tombes.mts`. Un nouveau monstre a besoin d'une fiche (`FICHES` et `PAGES`) et d'un nom de tueur (`PAR`) : les tests le rappellent.

## Livré : V1.15.0 (26/12/2026), le trône givré
- **Troisième zone**, ouverte en battant le Balourd au fond de la Mine de Rien. Ceux qui l'ont déjà battu l'ont tout de suite. Mêmes règles que la montagne pour emmener des amis (−20 % pour tous). Or +40 %.
- **Ennemis** : goule en pantoufles, banshee enrouée, le Recousu (son crochet ramène un héros à lui), Dame Ossidraga (boss du parcours), et quelques habitués de la montagne. Météo : la chute de pics de glace, signalée au sol ; près d'un feu, rien ne tombe.
- **Arthrose, le Roi Lichen**, dort sur son trône au centre de la carte. On le réveille en restant 3 secondes près de lui, sinon il se lève seul à 10 minutes. Trois phases (seuils à 70 % et 36 %), arène fermée qui rétrécit à la dernière. Pics, rangées, anneaux, glissade, taille, goules, bloc de glace qui enferme un héros (les autres le cassent), toupie. Entre deux phases il se rassoit, intouchable. Quand son genou se bloque, il prend plus de dégâts.
- **Récompense** : deux objets épiques par joueur, et trois niveaux. La partie continue ensuite.
- Difficulté mesurée au robot, combat seul : environ 2 minutes. Quatre héros de niveau 19 : 0 victoire sur 10. Six héros bien équipés de niveau 22 : 3 sur 10. Le robot joue moins bien qu'un joueur attentif.
- Bestiaire : six fiches et une page de plus. Un contrat de chasse aux goules. Un contrat ne tombe plus sur une zone que le joueur n'a pas ouverte.
- Code : `trone.ts` (règles), `art/trone.ts` (dessins), `render/trone.ts` (effets), essais `PARTIE=trone npm run essai`, mesures `npx tsx tools/roi.mts` et `REGION=trone npx tsx tools/robot.mts`.

## Livré : V1.16.0 (26/12/2026), huit héros secrets
Aucun ne se trouve dans un coffre. À la taverne et au salon, une silhouette et un indice, jamais la réponse. L'administrateur les a tous.

| Héros | Son don | Attaques (départ, puis en carte) |
| --- | --- | --- |
| Comte Globule, vampire de garde | Sa poche de sang se remplit en mordant ; pleine, il la boit au lieu de tomber | Prise de sang (mord), Transfusion (soigne), Nuée (intouchable) |
| Rose Ouelle, touriste venue de loin | Chaque espèce vaincue : dégâts +1,5 % | Enlèvement (soucoupe), Rond dans l'herbe (attaques plus rapides dedans), Retour à l'envoyeur (une vache) |
| Le Grand Mêêêchant Loup, mouton déguisé | Les loups l'attaquent en dernier | Le troupeau (traverse tout), Hurlement (immobilise), Bas les masques (mord sans costume) |
| Indigo Jaune, aventurier | Son fouet touche tout devant lui ; pièges de donjon : moitié moins mal | Grand claquement (ramène les monstres), Le gros rocher (roule tout droit), Sa place est au musée (relique piégée) |
| Orcan Izé, barbare organisé | Rien ne l'interrompt quand il prépare un coup | Haches à la volée (reviennent), Coup planifié (énorme, annoncé), Réunion de chantier (saute) |
| Sire Ecchymose, chevalier noir | Plus il est blessé, plus il frappe fort ; à zéro, il se bat encore 4 s | Garde noire (rend les coups), Charge noire (traînée de feu noir et violet), Glas (fait fuir) |
| Blasphemouser Mockery, mort rouge | Chaque héros tombé : dégâts +3 %, douze fois au plus | Moisson (faux qui tournent), Visite à domicile, C'est l'heure (achève les blessés) |
| Dragobert, prince dragon | L'or ramassé le fait grandir | Souffle (cône de feu), Envol, Coup de queue |

- **Comment les gagner (à ne pas écrire dans le jeu)** : vampire, jouer 3 minutes entre 23 h et 1 h, heure de Paris ; touriste, tourner en rond 6 fois dans la plaine ; mouton, 60 loups ; aventurier, finir la Bibliothèque, le volcan et les arachnides ; barbare, battre Sire Aubergine 5 fois ; chevalier noir, 10 chevaliers noirs ; mort rouge, 15 chutes de héros dans une partie ; prince, rendre 3 œufs. Les compteurs se gardent d'une partie à l'autre. À plusieurs, tout le monde y gagne.
- **Les anciens indices** (démoniste, cuisinière, automate, bibliothécaire, mime) s'affichent maintenant au même endroit.
- Chacun a sa tenue épique, son contrat, sa forme ultime, son objet légendaire, ses répliques et ses bruits. Une petite jauge sous le héros montre la poche de sang, la taille ou le carnet.
- **Équilibre** mesuré au robot, chevalier + mage + le héros testé, entraînement 3, huit parties chacun : de 6:39 à 10:38 pour les nouveaux, de 6:57 à 9:57 pour cinq anciens. Rien à corriger.
- Base : migration n° 6, qui compte ce que chacun avait déjà fait (donjons finis, loups, chevaliers noirs, Sire Aubergine).
- Code : `renfort.ts` (règles), `acces.ts` (indices et conditions), `art/renfort.ts` (dessins), `render/renfort.ts` (effets).

## Livré : V1.17.0 (27/12/2026), les pylônes du roi, les cadeaux et les codes secrets
- **Trois pylônes** bleu et noir sur la carte du trône givré, un par côté, loin du trône et des feux. Tant qu'il en reste un, le Roi Lichen dort : on ne peut pas le réveiller, et il ne se lève pas seul. Le dernier tombé, on le réveille comme avant (3 secondes à côté de lui), sinon il se lève à 10 minutes, ou 45 secondes après le dernier pylône s'il est déjà plus tard.
- Un pylône se défend quand on est à moins de 430 pixels : deux averses de pics, puis des anneaux au sol, et des goules à chaque tiers de vie perdu. Sa vie suit l'heure de la partie et le nombre de héros. Brisé, il laisse de l'or, de l'expérience, une dinde et un niveau pour chaque joueur.
- **Tallina Damuga** porte les couleurs de l'Estonie : bleu, noir et blanc, forme ultime comprise.
- **Cadeaux** : dans la page des joueurs, l'administrateur offre un héros ou un objet. C'est reçu tout de suite, et une fenêtre l'annonce au salon.
- **Codes secrets** : l'administrateur choisit le code, le lot (héros ou objet) et le nombre d'utilisations. Le joueur l'entre dans ses réglages. Une fois par compte ; majuscules, accents, espaces et tirets ne comptent pas ; un code pour un héros déjà possédé n'est pas consommé. Les essais sont limités par minute.
- **Tableau du jeu** : `npm run encyclo` fabrique une page avec tous les héros (attaques niveau par niveau), monstres, objets, cartes et règles. Les chiffres sont mesurés avec le vrai moteur. L'outil s'arrête si une règle écrite à la main n'est plus dans le code : la corriger dans `tools/encyclo/textes.mts`. **À refaire et à republier à chaque version.**
- Base : migration n° 7, tables `cadeaux`, `codes` et `codes_pris`.
- Code : `trone.ts` (pylônes), `art/trone.ts`, `render/trone.ts`, `ui/cadeaux.ts`, `db.ts` et `api.ts`. Essai : `tools/cadeaux.mts` (`ECRAN=pc` ou `tel`).

## Livré : V1.18.0 (27/12/2026), dix héros de plus
Aucun ne se trouve dans un coffre. Un indice à la taverne et au salon, jamais la réponse. L'administrateur les a tous. 36 héros en tout.

| Héros | Son don | Attaques (départ, puis en carte) |
| --- | --- | --- |
| Râ Dieuse, prêtresse du soleil | Son soleil monte en 40 s ; à midi, ses tirs traversent tout 6 s | Coup de soleil, Midi pile, Crème solaire (protège) |
| Claire Delune, somnambule | Sa lune change toutes les 12 s : croissant, dégâts ; pleine, soins | Croissant (part et revient), Marée (repousse), Face cachée (disparaît) |
| Sieur Galopin, cavalier | Ne s'arrête jamais, traverse les ennemis ; l'élan fait les dégâts | Tour de piste, Joute, En selle ! (toute l'équipe +70 % de vitesse) |
| Jacques Rie, paysan en colère | Un navet géant tous les 20 ennemis vaincus, qui soigne l'équipe | Semis, Jacquerie (quatre paysans), Épouvantail (belle-maman attire tout) |
| Sa Suffisance Égo Iᵉʳ, roi pédant | Or +10 %. Il n'attaque jamais : Sire Mené, son chevalier fatigué, se bat pour lui et s'assoit quand il est à bout | Au travail !, Plus vite que ça !, Protégez-moi ! |
| Perlin Pinpin, arcaniste | Toutes les trois attaques actives, le sort part deux fois | Poudre de perlimpinpin (canards), Missiles perdus, Contretemps |
| La Fée Néante | Elle dort ; plus elle s'est reposée, plus son attaque suivante est forte | Coup de baguette (de pain), Debout, toi (relève un tombé), Sieste générale |
| Nain Porte-Quoi, porteur | Chaque coffre ouvert : dégâts +4 %, vingt fois au plus | Enclume (parfois un piano), Vide-grenier, Ça peut servir |
| Norman Darmoire, armoire normande | Toutes les 40 s, range un héros qui allait tomber | Grincement, Portes battantes, Rangement (avale les petits, puis les recrache) |
| Frère Tatane, moine bagarreur | Chaque coup fait monter son combo ; touché, il en perd la moitié | Mille sandales, Retourné, Équilibre (esquive tout) |

- **Comment les gagner (à ne pas écrire dans le jeu)** : prêtresse, 8 tempêtes de la montagne ; somnambule, tenir 8 minutes avec « Nuit noire » ; cavalier, toucher les quatre bords de la carte en moins de 4 minutes ; paysan, 500 escargots ; roi, 10 lions pédants dans une partie ; arcaniste, battre le Maître du Donjon ; fée, 45 secondes sans bouger avec des ennemis autour ; porteur, 12 coffres dans une partie ; armoire, 8 coffres à jambes ; moine, 5 000 points de vie rendus par Frère Tisane dans une partie. À plusieurs, tout le monde y gagne.
- Chacun a sa tenue épique, son contrat, sa forme ultime, son objet légendaire, ses répliques et ses bruits (28 bruits nouveaux).
- **Équilibre** mesuré au robot, chevalier + mage + le héros testé, entraînement 3, six ou sept parties chacun : de 5:04 à 12:11 pour les nouveaux, de 5:46 à 9:38 pour neuf anciens. L'arcaniste et la prêtresse sont dans le bas, le paysan dans le haut (12:11, puis 8:07 sur d'autres cartes). Peu de parties : à confirmer en jouant.
- Base : migration n° 8. Les escargots et les coffres à jambes déjà vaincus comptent, et ceux qui ont déjà battu le Maître reçoivent l'arcaniste.
- Code : `cour.ts` (règles), `art/cour.ts` et `art/courtenues.ts` (dessins), `render/cour.ts` (effets). Essais : `tools/attaques.mts` (une capture par attaque), `MORCEAU=3`, `4` et `5` de `tools/duo-renfort.mts` (à deux joueurs).

## Livré : V1.18.1 (27/12/2026), une mise à jour ne bloque plus personne
- **Le défaut** : une page ouverte pendant une mise à jour ne trouvait plus les fichiers du combat. « Lancer la partie » ne faisait plus rien, et chaque clic créait une partie vide dans la base (85 en trois minutes le 26/12).
- **Le remède** : les fichiers du combat se chargent dès les menus ; la page se recharge seule quand le serveur annonce une autre version, sauf en partie, dans une fenêtre ou pendant qu'on écrit ; si un fichier manque au moment de lancer, la page se recharge puis lance la partie demandée. Une seule partie part, même en cliquant dix fois.
- Les fichiers de la version d'avant restent deux semaines sur le serveur (`deploy/installer.sh`).
- Code : `ui/maj.ts`. Essai : `MORCEAU=1|2 npx tsx tools/maj.mts`, qui joue une vraie mise à jour.

## Livré : V1.19.0 (27/12/2026), le village de Sainte-Méfiance
- **Quatrième zone**, première carte à enquête. Ouverte en battant le Roi Escargot, Sa Majesté Lapin et le Dragon, en plusieurs parties si besoin. Les victoires passées comptent. Mêmes règles que les autres zones pour emmener des amis. Or +30 %.
- **L'enquête** : huit villageois, un loup-garou tiré au sort. Trois traits à trouver : chapeau ou non, barbe ou non, sabots ou bottes. Chaque villageois a sa propre combinaison, donc trois indices désignent une seule personne. Le bandeau du haut garde ce qu'on sait, barré en rouge quand c'est « non ».
- **Le jour, 2 minutes** : trois traces autour du village, une seule est vraie. On reste dessus un peu plus d'une seconde.
- **La nuit, 1 minute** : l'Ombre gratte à une porte, qui tient 40 secondes. Chassée, elle laisse un indice. Sinon la personne part vivre chez sa sœur. Des louveteaux arrivent en meute.
- **Le procès** : rester 2 secondes près de la cloche, de jour, quand on veut, même sans tous les indices. Puis 2 secondes à côté de la personne accusée. Une erreur : tomates, un villageois en moins, et un boss plus fort (vie +18 %, dégâts +8 % à chaque fois). Personne d'accusé en 40 secondes : tout le monde rentre.
- **Jean-Loup Garou** : coup de griffes, bond, hurlement (louveteaux ou averse), ruée tout droit, et il se gratte (des poils partout). Les villageois sauvés lui lancent un bâton ; il court le chercher, le mâche 3 secondes et prend alors plus de dégâts. Plus il reste de monde, plus ça arrive. À 15 minutes, il se montre tout seul.
- **Récompense** : un objet épique, un objet rare, deux niveaux par joueur et un coffre. La partie continue ensuite.
- **Ennemis** : louveteau, épouvantard, l'Ombre, et des habitués de la plaine. Sires de passage : épouvantard, troll, chevalier noir.
- **Difficulté** mesurée au robot, combat seul. Quatre héros bien équipés de niveau 19 : 4 victoires sur 8, en moins de 2 minutes (1 sur 8 avec deux erreurs au procès). Deux joueurs, six héros : 6 sur 6. Trois héros peu équipés : 0 sur 8. Le Roi Lichen, dans les mêmes conditions, n'est jamais battu : le village est bien le plus facile des deux. À confirmer en jouant.
- Base : migration n° 9, qui compte les boss de la plaine déjà battus. Elle compte aussi le Roi Escargot, pour la carte suivante.
- Code : `village.ts` (règles), `art/village.ts` (dessins), `render/village.ts` (sol, nuit, effets), sept bruits nouveaux. Essais : `PARTIE=village npm run essai`, `tools/duo-village.mts` (à deux joueurs), `tools/boss.mts` (combat seul au robot), `REGION=village npx tsx tools/robot.mts`.

## Livré : V1.19.1 (27/12/2026), le mot de passe oublié, les statistiques et la carte de défaite
- **Adresse e-mail facultative**, à l'inscription ou dans les réglages. Elle sert à refaire son mot de passe, et à rien d'autre. Un e-mail de confirmation part ; un bouton confirme, pas la simple ouverture du lien (des antivirus ouvrent les liens tout seuls). La changer ou la retirer demande le mot de passe. L'ancienne adresse sert jusqu'à la confirmation de la nouvelle. Plusieurs comptes peuvent partager une adresse (une famille).
- **« Mot de passe oublié ? »** sur la page de connexion : pseudo ou adresse, puis un lien valable une heure, une seule fois. La réponse est la même que le compte existe ou non. Changer de mot de passe ferme les autres sessions. Trois lettres de chaque sorte par heure et par adresse, 200 par jour en tout.
- **Envoi** : `MAIL_FROM` (et `SMTP_HOST`, `SMTP_PORT`) dans l'environnement du serveur. Sans `MAIL_FROM`, les lettres restent en mémoire : c'est ce que font les essais.
- **Statistiques**, pour l'administrateur, dans les réglages : survie minute par minute, ce qui achève les équipes, parcours des nouveaux joueurs, héros (parties, survie, dégâts, soins), cartes, crans, malédictions, fluidité par famille d'appareil. Sur 7 jours, 30 jours ou tout, avec ou sans ses propres parties. Chaque partie garde maintenant son coupable, ses boss, sa malédiction et le bilan des héros.
- **Fluidité** : à la fin de chaque partie, l'appareil envoie ses images par seconde et la part du temps sous 30 images par seconde, avec sa famille (iPhone, Android…) et la taille de l'écran. Rien d'autre.
- **Carte de défaite** : une image de 1080 × 1350 avec la scène, la cause du décès et les chiffres, dessinée sur l'appareil. Envoyer (téléphone), enregistrer ou copier. L'adresse du jeu est dans le texte, pas dans l'image.
- **Plus léger** : chaque personnage ne regarde plus que les rochers voisins, et non les 300 de la carte. Un pas de calcul coûte deux fois moins cher, avec exactement le même résultat (essai `rochers`). Mesurer : `tools/perf.mts` (calcul, photos envoyées) et `tools/perf-ecran.mts` (coût d'une image, processeur ralenti).
- **Correctif** : les pseudos Véronique, Dominique ou Monique étaient refusés par le filtre à gros mots.

## Livré : V1.20.0 (27/12/2026), le Grand Déménagement
- **Cinquième zone**, première escorte. Ouverte en battant le Roi Escargot trois fois, en plusieurs parties si besoin (les victoires passées comptent). Or +35 %, monstres un peu plus solides (vie +20 %, dégâts +10 %). On part du bord ouest de la carte, pas du centre.
- **Dame Coquille** : escargot géant, tante du Roi Escargot, la taverne sur le dos. Près d'elle, l'équipe se soigne lentement. Elle n'avance que le ventre plein : des salades poussent autour de la route, on les ramasse en passant (trois au plus par équipe) et on les donne en passant.
- **Les percepteurs** ne regardent qu'elle. Une chaîne accrochée : elle s'arrête et perd de la vie. Battre le percepteur casse la chaîne. À bout, elle rentre dans sa coquille 30 secondes, la taverne ferme et des cartons à pattes arrivent en nombre. Ce n'est jamais une défaite.
- **Trois carrefours** : l'équipe se place à côté d'un panneau. Route tranquille (plus longue, moins de monstres, aucun percepteur), ou route des coffres (deux coffres, deux embuscades). Personne ne choisit en 30 secondes : la route tranquille.
- **Le péage de Dame Barrière** : elle coupe l'arène en voies, puis siffle, et des charrettes passent dans toutes les voies sauf une. La voie libre n'est jamais à plus d'une barrière. Franchir une barrière coûte quelques pièces, ou un peu de vie sans argent. Dame Coquille klaxonne de temps en temps : Dame Barrière lève les bras par réflexe et prend alors plus de dégâts. Moins Dame Coquille s'est cachée en route, plus elle klaxonne. À 16 minutes, le péage vient tout seul.
- **Récompense** : un objet épique, un objet rare, deux niveaux par joueur, un coffre, et de l'or en plus pour chaque route à coffres. Dame Coquille reste là ensuite, et soigne toujours.
- **Ennemis** : carton à pattes, limace expulsée, douanier tatillon, percepteur. Costauds : le Déménageur (il porte un piano), troll, chevalier noir.
- **Difficulté** mesurée au robot. Une escorte dure 8 à 10 minutes. Combat seul, quatre héros bien équipés : 2 victoires sur 16 (Jean-Loup : 8 sur 16 dans les mêmes conditions ; le Roi Lichen : jamais). Dame Barrière se place donc entre les deux. À confirmer en jouant.
- Base : pas de migration, le compteur du Roi Escargot date de la 1.19.
- Code : `convoi.ts` (règles), `grandroute` dans `map.ts` (route et carrefours), `art/convoi.ts` (dessins), `render/convoi.ts` (route, arène, chaînes, effets), quatre bruits nouveaux. Essais : `PARTIE=convoi npm run essai`, `tools/duo-convoi.mts` (à deux joueurs), `npx tsx tools/boss.mts barriere` (combat seul au robot), `REGION=convoi npx tsx tools/robot.mts`.

## Livré : V1.20.1 (27/12/2026), la première leçon et un jeu plus fluide
- **Première leçon** : une petite partie guidée par Dom Robusta, en huit étapes (marcher, frapper, le cercle, le niveau, le coffre, la zone rouge, la fête, la fin). Elle est proposée à la première partie d'un joueur seul, jamais imposée, et se refait dans les réglages. Le temps s'arrête pendant les explications importantes. Pas de défaite possible, pas de donjon, 40 pièces d'or à la fin, une seule fois.
- **Suivi** : l'étape la plus loin atteinte est gardée ; les statistiques montrent combien de nouveaux joueurs commencent la leçon et combien la finissent.
- **Affichage plus léger** : les ombres et les barres de vie sont des particules, dessinées en une fois, au lieu de formes redécoupées à chaque image. La page n'est mesurée que lorsqu'elle change. Sur un processeur ralenti cinq fois, à la dixième minute, le calcul d'une image passe de 48,6 à 26,9 ms.
- **Code** : `packages/engine/src/tuto.ts` (règles de la leçon), `packages/client/src/ui/tuto.ts` (la bulle), `packages/client/src/render/calque.ts` (ombres et barres). Essai de la leçon entière : `tools/tuto.mts`.

## Livré : V1.20.2 (27/12/2026), le jeu en anglais
- **Tout le jeu en anglais** : menus, combat, répliques, règles, bestiaire, carte de défaite, e-mails. Environ 4 600 textes, avec des noms et des blagues refaits pour l'anglais (Sir Dentsalot, Arrowyn, Much Suspicion…), pas du mot à mot.
- **Choix de la langue** : celle du navigateur à la première visite ; un appareil qui jouait déjà reste en français. On change en bas de la page de connexion, ou dans les réglages. Le choix vaut pour l'appareil.
- **À plusieurs**, chacun lit dans sa langue : le serveur envoie le français, l'appareil traduit au moment d'afficher. Les pseudos et les messages des joueurs ne sont jamais traduits.
- **Le français reste la source.** On écrit en français dans le code ; `packages/client/src/i18n/tr.ts` cherche la phrase, puis un modèle à trous, puis les phrases une par une. Le dictionnaire (130 ko) n'est chargé que par ceux qui jouent en anglais.
- **Ajouter un texte** : `npm run textes` dit ce qui manque en anglais et en allemand ; pour chaque langue (`en`, `de`) : `npm run textes -- de liste f.txt`, traduire en `numéro|texte`, `npm run textes -- de pose f.txt`. Un pseudo se passe avec `brut(nom)` ; un texte changé sur place avec `ecrit(e, texte)`.
- **Contrôles** : `packages/client/test/langue.test.ts` refuse un texte sans traduction et rejoue une partie dans chaque région ; `tools/anglais.mts` parcourt le jeu dans un navigateur anglais et liste tout mot français resté à l'écran.

## Livré : V1.21.0 (27/12/2026), les Archives sans fin
- **Sixième zone**, un labyrinthe. Ouverte en battant Dom Robusta au fond de la Bibliothèque interdite (les victoires passées comptent). Or +40 %, monstres un peu plus solides (vie +12 %).
- **Le labyrinthe** : une grille d'étagères, différente à chaque partie, sans impasse ni endroit fermé, autour d'une rotonde. Six rayons de couleur : Horreur, Voyages, Cuisine, Bricolage, Contes, Histoire. Toutes les 3 minutes, après 4 secondes d'annonce, des étagères glissent ; il reste toujours un chemin partout.
- **La quête** : quatre chapitres d'un roman mal rangés. Le catalogue, au milieu, donne deux fiches à la fois (le rayon et l'objet posé sur l'étagère), donc on choisit lequel chercher d'abord. Fouiller, c'est rester 2 secondes à côté d'une étagère. On porte un chapitre à la fois et on le rapporte au catalogue.
- **Les mauvais livres** : horreur (noir complet, et des livres qui mordent), roman-fleuve (inondation, tout le monde ralentit), cuisine (l'odeur attire les rats), mode d'emploi (l'étagère tombe droit devant, sur les monstres aussi, et ouvre un passage). Il y a aussi de bons livres : or, expérience, soins.
- **Le Censeur** arrive quand on porte un chapitre et le fait tomber d'un coup de ciseaux.
- **L'Auteur** joue les quatre chapitres dans l'ordre où on les a rendus : le premier est court, le dernier est le plus dur. Chaque genre a ses coups (cape et épée, fantômes, amour, catastrophe). À chaque page tournée il reste devant la page blanche : c'est le moment de frapper. De temps en temps un point d'encre tombe ; rester dessus met un point final à sa phrase. À 16 minutes, il vient tout seul et improvise les chapitres manquants.
- **Récompense** : un objet épique, un objet rare, deux niveaux par joueur et un coffre. Le catalogue soigne ensuite.
- **Ennemis** : rat de bibliothèque, avion en papier, surveillant de salle, livres et encriers. Costauds : le Dictionnaire, troll, chevalier noir.
- **Difficulté** mesurée au robot. Combat seul, quatre héros bien équipés de niveau 19 : l'Auteur est battu 18 fois sur 40, comme Jean-Loup Garou (10 sur 24) et bien plus souvent que Dame Barrière (4 sur 24). Parties entières : le robot connaît le chemin et rend les quatre chapitres en 3 à 5 minutes, une vraie équipe en mettra plus ; quatre héros bien équipés gagnent 11 fois sur 32, quatre héros sans amélioration jamais (0 sur 16). À confirmer en jouant.
- **Annonces à l'heure**, sur toutes les cartes : une grande annonce se presse quand une autre attend, et celles qui ne sont plus vraies s'en vont.
- Base : migration n° 11, qui compte les victoires passées contre Dom Robusta.
- Code : `labyrinthe.ts` (grille, chemins, glissements), `archives.ts` (règles), `art/archives.ts` (dessins), `render/archives.ts` (parquet, étagères, eau, noir, effets), `game/annonces.ts` (file des annonces), trois bruits nouveaux. Essais : `PARTIE=archives npm run essai`, `tools/duo-archives.mts` (à deux joueurs), `REGION=archives npx tsx tools/robot.mts`.

## Livré : V1.22.0 (27/12/2026), contre le Maître
- **Un joueur contre tous les autres.** Au salon, à partir de deux joueurs, l'un prend la place du Maître du Donjon ; les autres (un à cinq) amènent les héros, six au plus. Il faut avoir battu le Maître une fois pour prendre sa place. Affronter un ami qui l'a débloquée ne demande rien.
- **L'encre.** Le Maître survole la carte et paie sept cartes : bande (12), costaud (34), boss (80), piège (9), bougie soufflée (20), potion de zèle (16), et le dé, gratuit, où un 1 soigne les héros. L'encre revient seule, plus vite avec plus de héros et plus tard dans la partie. Les monstres n'arrivent jamais à moins de 240 pas d'un héros. La moitié de la foule habituelle continue de venir toute seule ; ni semi-boss ni boss sans lui.
- **Le duel.** À huit minutes, il descend sur la carte : joystick, bouton « Lancer le dé », et ses cartes les moins chères. Les héros gagnent s'ils le battent, lui s'ils tombent tous. S'il ne touche à rien, le dé part au bout de cinq secondes ; s'il perd la connexion, le jeu joue à sa place.
- **Plaine et montagne seulement.** Pas de cran, pas de malédiction, pas de record, pas de tombe. Les héros gardent leur or et leurs objets ; le Maître touche la moyenne des équipes, ×1,1 s'il gagne, ×0,75 sinon. Battre un ami n'ouvre pas de cran. Les victoires sont comptées des deux côtés (`faits` : `mjh` et `mjm`).
- **Où c'est** : `engine/src/table.ts` (règles et coûts), `client/src/game/mj.ts` (l'écran du Maître, qui hérite de `Play`), `client/src/ui/contre.ts` (salon, règles, fin). Le serveur n'envoie la main du Maître (`Snap.mm`) qu'à lui.
- **Équilibrage** : `npx tsx tools/contre.mts PARTIES [équipes]`, des robots contre le Maître joué par le jeu. Les héros gagnent à peu près une partie sur deux avec quatre héros un peu améliorés, une sur huit à deux héros débutants. Un humain derrière le paravent sera plus malin : à régler après de vraies parties.

## Livré : V1.23.0 (27/12/2026), des robots pour essayer « Contre le Maître »
- **L'administrateur** a l'encrier d'office, sans avoir battu le Maître. Les autres joueurs doivent toujours l'avoir battu une fois.
- **Robots de salon**, posés par l'administrateur seul, quand il est hôte : jusqu'à cinq robots avec des héros, ou un robot à la place du Maître (il joue comme le Maître quand il perd la connexion). Un robot est toujours prêt, laisse les objets aux humains, et partage les places de héros avec eux. Un vrai ami peut entrer dans le même salon.
- **Rien de faussé** : l'or et les objets restent, mais aucune victoire n'est comptée dès qu'un robot joue. Les robots ne jouent que ce mode. Sans humain, la partie et le salon s'arrêtent.
- **Difficulté** : contre le Maître joué par le jeu, deux robots gagnent à peu près deux fois sur trois, un seul une fois sur six (`npx tsx tools/robots.mts PARTIES ROBOTS [région]`).
- **Code** : `server/src/robots.ts` (comment ils jouent), places de robot dans `rooms.ts` (`Seat.bot`, numéro négatif, pas de compte). Essai : `MORCEAU=4 npx tsx tools/duo-contre.mts`.

## Livré : V1.24.0 (27/12/2026), savoir quoi faire

Retours de jeu : les grands messages cachaient le combat sur ordinateur, le but des Archives n'était pas clair, et au village on ne savait plus quoi faire après trois traces.

- **Annonces sur ordinateur** : elles glissent depuis le bord droit, sous le bouton pause, en 340 px de large au plus (à gauche pour qui a mis les attaques à gauche, et du côté libre pour le Maître). Les petits messages aussi. Au téléphone, rien ne change.
- **Le but de la carte** : une phrase à côté du bouton de départ, visible par tous les joueurs du salon, et trois étapes. Elles sont affichées sur un grand écran, et se déplient avec « Comment faire ? » ailleurs. Le même texte est dans la pause. Tout est dans `regions.ts` (`but`, `etapes`) ; « Contre le Maître » a ses propres textes dans `ui/objectif.ts`.
- **Quoi faire maintenant** : une ligne sous le chrono, au trône, au village, sur la route et aux Archives (`game/consigne.ts`). Elle suit la partie : « Encore deux traces, une seule est vraie », « Rapportez le chapitre au catalogue »…
- **Au village** : la première annonce dit qu'une seule trace sur trois est vraie. La vraie trace lue, les fausses s'effacent et la nuit vient en 30 secondes au plus : on n'attend plus pour rien. Chaque indice dit combien il en manque. Un appui sur le bandeau ouvre la liste des huit, avec ceux que les indices écartent.
- Essais : `packages/client/test/consigne.test.ts`, et des contrôles de place et de texte dans `PARTIE=village npm run essai`.

## Livré : V1.25.0 (27/12/2026), jouer à six

Retours d'une vraie soirée à six joueurs : places bloquées au salon, équipes qui se confondent, retours au milieu des monstres, donjons qui se referment trop vite, combats au corps à corps peu lisibles, Maître du Donjon difficile à suivre.

**Au salon**
- **Choisir un héros quand c'est complet** : le nouveau remplace le premier choisi. Personne n'est jamais bloqué, et rien n'est pris aux autres.
- **Spectateurs** : quatre par partie, en caméra libre. Le septième arrivé regarde d'office ; une place de joueur qui se libère peut être prise jusqu'au départ, plus après.
- **Amis** : « dans ton salon » ou « dans un autre salon », et le bouton d'invitation devient « Déjà invité ». Une réponse « plus tard » le rend de nouveau.
- **Fiche d'un héros** : le petit « i » de chaque portrait ouvre rôle, chiffres, forces et faiblesses (`ui/fiche.ts`). Un héros secret ne montre que son indice.
- **Taverne** : chaque travail donne un tout petit bonus permanent (vie, dégâts, chance, or, soins, expérience), écrit à côté du prix.

**En partie**
- **Qui joue quoi** : pseudo au-dessus de chaque équipe alliée, une couleur par joueur (`render/liens.ts`).
- **Soins et bonus partagés** (`ensemble.ts`) : 280 px pour ce qu'on lance, 150 px pour une aura, 320 px pour les bonus d'équipe. Un trait part de celui qui aide vers ceux qui en profitent, et les bonus reçus sont écrits avec le nom de qui les donne.
- **Équipe à terre** : caméra libre, ou suivre quelqu'un en touchant ses portraits. Le retour se fait près de ce qu'on regarde, à 290 px au moins des monstres, avec 5 secondes de bouclier.
- **Toujours quelque chose à faire** (`portes.ts`, `events.ts`) : les portes de donjon restent jusqu'à ce qu'on y entre, trois au plus, boss ou pas ; dès que rien n'attend, un événement arrive en 7 secondes. Les cartes à histoire gardent leur rythme.
- **Boss de donjon** : il n'arrive que quand tout le monde est dans sa salle (25 secondes au plus). Vie +10 %, attaques spéciales 1,7 fois plus fréquentes sous la moitié de sa vie.
- **Corps à corps** : léger recul du monstre et éclat à l'impact.
- **Niveaux** : expérience −15 % à plusieurs. Les cartes se choisissent avec 1, 2 et 3, chiffres écrits dessus.
- **Bilan** : les chiffres de tous les héros de tous les joueurs.

**Contre le Maître**
- Trois cartes de plus : la meute (rapide et fragile), la confiture (à 2 minutes), le couloir en croix (à 4 minutes). L'encre revient de plus en plus vite.
- Le résultat de son dé s'affiche en grand, avec ce qu'il fait. En duel : grande barre de vie au-dessus des cartes, et les sorts partent là où pointe la souris, jamais trop près des héros.
- **Sa tenue** (`tenue.ts`, `ui/tenue.ts`) : barbe, poils, yeux, tête, robe, paravent, motif. Elle se voit au salon, sur le paravent et dans le duel. De base : barbe courte, sans lunettes.
- **Pause** : seul avec des robots, elle arrête vraiment la partie. Le serveur ne le faisait pas.
- Équilibre mesuré avec les robots, 24 parties : les héros en gagnent 8, contre 9 avant.
- Essais : `tools/duo-six.mts` (trois navigateurs), `tools/duo-contre.mts`, et des tests dans `ensemble` et `table`.

## Livré : V1.26.0 (27/12/2026), des CV à embaucher et des donjons à règles

Retours de jeu : en quelques parties à plusieurs, tout le monde avait plus de quinze héros ; et dans un donjon, il suffisait de courir tout droit.

- **Le coffre est à celui qui l'ouvre.** Avant, chaque coffre donnait un butin à toutes les équipes. Les récompenses de boss, de mission et de carte restent pour tout le monde, mais sans héros dedans.
- **Compteurs personnels** : un monstre compte pour celui qui lui donne le dernier coup (héros secrets, contrats). Les boss, le gardien et les donjons comptent pour toutes les équipes présentes.
- **Les CV** : un héros trouvé (coffre, cage, boss, secret) laisse son CV. On l'embauche à la taverne, à prix fixe : 400 or, 500 ou 600 pour certains, 700 pour le roi. Les cadeaux et les codes de l'administrateur ouvrent toujours le héros directement. En fin de partie, une carte récapitule les CV reçus par ce joueur, avec leur prix. Ceux qui avaient déjà un héros le gardent.
- **Une règle par salle** (`salles.ts`). La grille ne s'ouvre que si la règle est remplie et la salle vide. La deuxième salle apprend la règle du donjon, le boss la reprend ; la première et la troisième en tirent une au hasard.

| Règle | Où | Dans la salle | Avec le boss |
|---|---|---|---|
| Chut ! | Bibliothèque | La cloche sonne : se cacher derrière une étagère, trois fois. Celle qui a le plus servi s'écroule | Dom Robusta réclame le silence après son café |
| Le sol est de la lave | Volcan | Monter sur une dalle allumée, trois fois. Elles bougent et rétrécissent | Braséro renverse ses braises |
| Ne réveillez pas Mamie | Arachnides | Passer entre trois fils, puis couper la pelote. Un fil touché réveille toute la salle | Mamie tend des fils en travers de l'arène |
| Les aiguillages | Mine | Tenir le levier 2 s : le wagon casse l'éboulis (2 fois seul, 3 à plusieurs) | Le casque du Balourd arrête 70 % des dégâts ; un wagon le lui enlève pour 14 s |
| Les dalles | Au hasard | Rester 8 s sur chaque dalle : une seul, deux à 2 ou 3 joueurs, trois au-delà | |
| Le voleur de clé | Au hasard | Rattraper un gobelin qui fuit et s'essouffle | |
| Le chef protégé | Au hasard | Casser ses totems (2 s chacun) pour pouvoir le toucher | |

- **Une erreur coûte autour d'un tiers de la vie**, au début comme à la fin d'une partie. L'équipe se serre derrière son chef pendant les abris et les dalles : bien placer le chef suffit.
- **Pièges** : presque plus au milieu des salles. Ils barrent les couloirs et le devant des grilles sur toute la largeur, par paires qui alternent.
- **Boss de donjon** : 12 % de vie en plus à partir de quatre joueurs. Mesuré au robot : 1 min 50 à 3 min 15 par donjon, dont 45 à 85 s de boss.
- **Butin de donjon** : 35 % commun, 45 % rare, 20 % épique (avant 55, 35 et 10), et davantage d'or.
- Base : migration n° 12, table `cv`.
- Code : `salles.ts` et `embauche.ts` dans le moteur, `render/salle.ts` et `ui/cv.ts` à l'écran. Tests : `salles.test.ts`, `cv.test.ts`. `SANSR=1` dans `tools/pilote.mts` : le robot ignore les règles.

## Livré : V1.27.0 (28/12/2026), le Bois Éteint et Ombeline Portée

Demande : une carte dans le noir, avec des torches à récolter, ouverte quand l'Ombre du village a été vaincue, et une héroïne sur le thème de cette Ombre.

**Le Bois Éteint** (`lumiere.ts`, `bois.ts`)
- **Il fait noir.** Chaque héros voit à 150 px autour de lui, et on ne vise que ce qu'on voit. Au-delà, on devine des yeux, et de petits éclats là où il y a un coffre ou une source. Tous les ronds sont vus par tout le monde.
- **Les torches** : une près de chaque équipe, toujours. Elle ajoute 105 px à toute l'équipe pendant 24 s, 60 s au plus avec plusieurs. Une luciole battue en laisse 7 s.
- **Le but** : rallumer quatre grandes lanternes. Trois secondes à côté, torche allumée, et la torche reste dedans : il en faut une par lanterne. À plusieurs, seule la torche la plus pleine y reste. Une lanterne éclaire à 330 px, soigne à moins de 220 px, et attire une douzaine de papillons.
- **La ronde** : si les quatre brûlent avant trois minutes, l'Éteignoir finit sa ronde (60 s au plus, compte à rebours affiché) et les papillons arrivent en nombre. Sans cela, une équipe pressée le rencontrait à 1:05, niveau 5.
- **L'Éteignoir** : trois grandes bougies dans son arène, qu'il souffle. Rester 1,1 s à côté en rallume une ; les trois ensemble l'éblouissent 4,4 s. Battu, il rend la lune : 120 px de vue en plus jusqu'à la fin.
- **Six monstres** : papillon de nuit, pénombre (deux fois plus lente dans la lumière), hibou grognon, luciole économique, Croque-mitaine, Éteignoir.
- Les donjons ouverts depuis le Bois sont éclairés : leurs règles demandent d'y voir. La torche attend dehors.
- Ouverture : l'Ombre chassée une fois à Sainte-Méfiance. Migration n° 13 : celles déjà chassées comptent.

**Ombeline Portée** (`ombeline.ts`), héroïne secrète, soutien
- À moins de 320 px d'elle, tous les héros voient 110 px plus loin, de n'importe quelle équipe. Claire Delune fait la même chose pour 45 px. **Les deux s'ajoutent, deux fois la même ne compte qu'une fois.** Sur les autres cartes, cela écarte aussi le noir de la malédiction « Nuit noire », de la bougie du Maître, de la nuit au village et du roman d'horreur.
- Un coup sur trois, son ombre frappe aussi, dans le dos. Attaques : Ombre portée (une ligne, clouée au sol), Extinction des feux (les ennemis proches tâtonnent et ne frappent personne), Ombres chinoises (un loup, un lapin, une main).

- À l'écran : `render/bois.ts` (le noir est une petite image de 220 px percée à chaque image, puis agrandie : le coût ne dépend pas de l'écran), `render/ombeline.ts`, `art/bois.ts`, `art/ombeline.ts`. Bandeau des lanternes et de la torche, consigne, flèches vers la torche et la lanterne les plus proches.
- Mesuré au robot : l'Éteignoir vers 2:15, battu en un peu plus de deux minutes par une équipe de quatre.
- Essais : `PARTIE=bois npm run essai`, `tools/duo-bois.mts` (à deux joueurs), `REGION=bois npx tsx tools/robot.mts`, `npx tsx tools/boss.mts eteignoir`, tests `bois.test.ts`.

## Livré : V1.28.0 (28/12/2026), treize héros et des couleurs de rareté

Demande : dix héros de plus, dont un pour remercier les premiers testeurs, un ogre qui s'entend avec Tallina Damuga, une voyageuse du temps et un elfe de la nuit. Puis trois autres retenus en chemin : Jean Goûte, Sire Ène et Colin Maillard. 50 héros en tout.

**Ce que chacun a d'unique** (`bande.ts`)

| Héros | Rôle | Ce qui n'existe pas ailleurs |
|---|---|---|
| Sire Bêta, première ébauche | mêlée | Un coup sur six bugue : double, géant, ou au travers de tout. Il se colorie tous les cinq niveaux |
| Ogrégoire, ogre | encaisse | Avale un petit monstre toutes les 12 s, et en prend le goût : piquant, glacé, croquant, sucré |
| Anna Chronique, voyageuse du temps | tireuse | Son double d'il y a 4 s la suit et refait ses tirs |
| Elfonse Danlanuit, elfe de la nuit | tireur de près | Le premier coup sur chaque ennemi fait trois fois plus mal |
| Pierre Kiroule, golem des prés | encaisse | Immobile, sa mousse protège l'équipe ; en marche, il écrase |
| Capitaine Barbe-à-Papa, pirate en sucre | encaisse | Qui le frappe de près reste collé 2 s |
| Ramsès Miettes, momie | soutien | Soigne avec ses bandelettes : plus vite et plus fragile quand il en reste peu |
| Eva Savoir, voyante | soutien | Annonce qui va tomber ; si ça arrive dans les 8 s, l'équipe est soignée |
| Marion Nette, marionnettiste | soutien | Toutes les 25 s, un ennemi se bat pour elle pendant 10 s |
| Le Chat Pitre, chat bouffon | mêlée | Neuf vies |
| Jean Goûte, goûteur du roi | encaisse | Moins il a de vie, moins il prend de dégâts : jusqu'à 75 % de moins |
| Sire Ène, chevalier-sirène | soutien | Sa baignoire fuit : l'eau soigne l'équipe et fait glisser les ennemis |
| Colin Maillard, archer aux yeux bandés | tireur | Tire sur n'importe qui, très fort, et ça rebondit deux fois |

- **Sire Bêta** ne se gagne pas : l'administrateur l'offre, en cadeau ou par un code. Il n'apparaît nulle part pour ceux qui ne l'ont pas. Sa fiche porte le numéro du testeur, dans l'ordre où il a été offert.
- Les douze autres se gagnent en jouant : un indice à la taverne et au salon, jamais la réponse. Migration n° 14 : numéro de testeur, et les pigeons, gargouilles, tombes, manchots et jours de visite déjà comptés servent.
- **Ogrégoire et Tallina** : quand il mange près d'elle, toute l'équipe est un peu soignée, et ils se parlent.
- **Couleurs de rareté** : le fond des objets change avec leur rareté (commun, rare, épique, légendaire), en jeu, à la taverne, dans le butin et aux échanges.
- Dessins `art/bande.ts` et `art/bandetenues.ts`, effets `render/bande.ts`.
- **Équilibre** mesuré avec `npx tsx tools/mesure-heros.mts PARTIES héros,héros` : chaque héros joue à la même place, avec les mêmes partenaires, sur les mêmes parties. Anciens : de 5:28 à 9:51. Nouveaux : de 6:33 à 9:49. Le goûteur, l'elfe, le golem, le pirate et la marionnettiste ont été baissés après la première mesure.

## Livré : V1.29.0 (28/12/2026), la montagne du Dragon et « Bravo ! »

Demande : une carte finale pour l'aventure, qui se termine en disant bravo et qu'il y a encore beaucoup à explorer.

**La montagne** (`falaises.ts` pour le terrain, `sommet.ts` pour les règles)
- **Quatre terrasses** en cercles, un seul escalier entre chacune, jamais au même endroit d'une partie à l'autre. Les parois arrêtent les équipes et les monstres. Une flèche mène à l'escalier en suivant la terrasse, et sa distance est celle du chemin, pas celle à vol d'oiseau.
- **Il ronfle.** Toutes les 17 à 27 s, il inspire 3,6 s, puis une vague de feu descend du sommet. Derrière un gros rocher, du côté de la vallée, elle passe à côté ; ailleurs elle prend 24 % de la vie. Le feu grille aussi les petits monstres.
- **L'or qui réveille.** Chaque tas ramassé paie tout le monde et le réveille de 3 %. Plus il est réveillé, plus il ronfle souvent, et plus il sera fort. À 100 %, ou à 15 minutes, il se lève et appelle tout le monde au sommet.
- **Une épreuve par terrasse** : un éboulement d'or à ramollir (trois ronflements) puis à pousser ; trois braseros dont on ôte les couvercles, et qu'il allume en ronflant ; Dragobert, venu pour l'héritage ; un dernier éboulement qui fait du bruit, avec sa queue dessous.
- **Rythme** : sans ces attentes, les premiers robots arrivaient en haut à six minutes, trop faibles pour le combat. Dragobert n'arrive pas avant 4:30, et la queue ne libère pas l'escalier avant 8:30. Le Maître du Donjon ne vient pas : il a le vertige.

**Papy Romane**, grand-père de Dragobert
- Au lit, il ne quitte pas son tas d'or. Sous 68 % de vie, il plane en travers de l'arène. Sous 34 %, le volcan déborde.
- **Le dentier** : quand il crache, il peut le perdre. On le ramasse, on court neuf secondes ; il poursuit sans pouvoir cracher et reçoit 30 % de dégâts en plus.
- **Les anciens** : chaque grand boss déjà battu par un joueur de la partie (Arthrose, Jean-Loup, Dame Barrière, l'Auteur, l'Éteignoir, le Maître) vient l'embêter une fois, à sa façon.

**« Bravo ! »** (`ui/bravo.ts`) : la seule vraie victoire du jeu. Une plume raye « Wipe » et écrit « Bravo ! ». Toutes les cartes se voient d'en haut, celles qui ne sont pas finies dans la brume, d'autres montagnes derrière. Puis ce qu'il reste à trouver à ce joueur, « C'était l'aventure. La première. », et un merci aux testeurs. La carte à partager devient une carte de victoire. Pas de tombe, et la partie n'entre pas dans « Ce qui les achève ».

- Ouverture : trois boss battus parmi Arthrose, Jean-Loup, Dame Barrière, l'Auteur et l'Éteignoir. Migration n° 15 : ceux déjà battus comptent.
- Quatre monstres : kobold comptable, pièce à pattes, salamandre tiède, le Notaire.
- Mesuré au robot, avec des équipes entraînées et trois objets rares : Papy vers 11:30, atteint par quatre équipes sur dix, battu par deux. À juger en jeu.
- Essais : `PARTIE=sommet npm run essai`, `tools/duo-sommet.mts` (à deux joueurs), `REGION=sommet npx tsx tools/robot.mts`, `AMIS=lichen,garou npx tsx tools/boss.mts papy`, tests `sommet.test.ts`.

## Livré : V1.30.0 (28/12/2026), les coffres et le Rassemblement

**L'ouverture d'un coffre** (`render/coffres.ts`, `ouvreCoffre` dans `game.ts`)
- Il saute quatre fois sur place, de plus en plus haut, grossit, puis éclate (1,25 s) : rayons, fontaine de pièces, secousse. Le gain sort dans une petite carte, puis file vers l'équipe.
- Le symbole dit ce qu'on a gagné : l'objet sur sa couleur de rareté, le portrait d'un héros, une bourse, un grimoire, un festin. Le même petit dessin accompagne le message écrit. Une bourse n'a plus de message : son compte se lit au-dessus du coffre.
- À plusieurs, chacun ne voit que son propre symbole. Le coffre d'un autre joueur s'ouvre en plus petit et sans symbole, pour ne pas faire croire qu'on a reçu quelque chose.
- Le grimoire donne son niveau 1,1 s après l'explosion : le choix des cartes ne coupe plus le spectacle. Un coffre en train de s'ouvrir quand la partie finit n'est pas perdu.
- Animations réduites : pas de sauts ni de secousse, le symbole reste.

**« Rassemblement ! »** (`ralliement.ts`)
- Pendant 1,5 s, toute l'équipe se serre en un point (moins de 45 unités d'un bord à l'autre), et suit le joueur s'il bouge. Dispersée, elle met environ 0,2 s.
- Un héros occupé par une capacité qui le déplace n'est pas interrompu. Son temps de rassemblement ne s'écoule pas : il rejoint le groupe dès qu'il a fini.
- Pas de temps d'attente entre deux appels : c'est une aide pour esquiver, pas une capacité à économiser.
- Téléphone : bouton vert rond au-dessus des capacités, sous le pouce droit, le gauche restant sur le joystick. PC : touche F ou clic droit. Le contour se vide pendant l'appel. Un conseil l'explique aux trois premières parties, sauf à qui s'en est déjà servi.
- Essais : `PARTIE=jeu npm run essai`, `tools/duo-six.mts` (par le serveur), tests `ralliement.test.ts` et `cv.test.ts`.

## Livré : V1.31.0 (28/12/2026), trouver un salon, composer son équipe, porter ses badges

**« Trouver un salon »** (`/salons`, `ui/salons.ts`, `rooms.ts`)
- Chaque salon a une porte : « Mes invités » (au départ), « Tout le monde », ou « Avec mot de passe ». Seul un hôte la règle. Un salon ouvert se montre dans la liste avec son hôte, sa carte, son cran, les héros déjà choisis et le nombre de joueurs.
- L'hôte décide aussi s'il accepte ceux qui n'ont pas débloqué la carte. S'il refuse, la liste le dit et ne propose pas d'entrer. S'il accepte, la règle de l'équipe pressée s'applique (20 % de forces en moins).
- La liste se relit toute seule. Les salons qui attendent passent avant les parties en cours ; celles-ci se regardent. Trois filtres : qui attendent du monde, sans mot de passe, carte.
- Le code du salon ne circule jamais dans la liste. Un ami qui a le lien, le code ou une invitation entre sans mot de passe ni condition de carte. Cinq mauvais mots de passe par minute, pas plus. Un exclu ne rentre pas.
- Un salon dont l'hôte est absent, ou parti jouer seul, disparaît de la liste.

**Les rôles** (`roles.ts` dans le moteur, `ui/compo.ts`)
- Tank, dégâts, soutien, soigneur. Chaque héros a un rôle principal, et 21 sur 50 en ont un deuxième. Attribués d'après les dégâts et les soins mesurés sur quatre minutes de combat, pas d'après leur légende.
- Au-dessus de la grille, un filtre par rôle. Sur chaque portrait, le symbole de ses rôles.
- La bande « Composition » range les portraits de toute l'équipe du salon par rôle, et dit ce qui manque. Un héros à deux rôles compte dans les deux.

**Les badges** (`badges.ts` dans le moteur, migration n° 16, `ui/badges.ts`)
- Quatre : le dragon de la dernière carte battu, le cran le plus haut ouvert, les parties à plusieurs (1, 5, 20, 50, 100), les parties avec le Maître du Donjon, comme Maître ou comme héros (1, 5, 20, 50, 100).
- Une partie compte à partir d'une minute et de deux vraies personnes. Les anciennes parties ont été comptées, sauf les défaites contre le Maître, que rien ne gardait.
- Annoncés dans une fenêtre au retour dans les menus, une seule fois. Visibles à côté du pseudo, dans le salon et chez les amis. Un badge ne se reprend jamais.

- Essais : `tools/duo-salons.mts` (PC et téléphone, vrai serveur), tests `salons.test.ts` et `roles.test.ts`.

## Livré : V1.32.0 (28/12/2026), le jeu en allemand, et un drapeau pour choisir

- **Tout le jeu en allemand** : environ 6 800 textes, les mêmes qu'en anglais (menus, combat, répliques, règles, bestiaire, cartes à partager, e-mails). Les noms et les blagues sont refaits pour l'allemand (Sir Beulenhelm, Pfeilchen, Wolfgang Werwolf, Sankt Misstrauen…).
- **Le drapeau** (`ui/langues.ts`), en haut à droite de chaque page des menus, page de connexion comprise : il montre la langue en cours et ouvre la liste. Le réglage reste aussi dans « Réglages ». Le choix vaut pour l'appareil.
- À la première visite, le jeu prend la langue du navigateur : français, anglais, allemand, et l'anglais pour toutes les autres.
- **Une langue de plus** : un dictionnaire dans `packages/client/src/i18n`, et une ligne dans `REGLES` (`tr.ts`) pour ses guillemets, ses nombres et ses majuscules. L'allemand garde la majuscule des noms au milieu d'une phrase, et ne la retire qu'aux articles et aux adjectifs.
- Contrôles : `langue.test.ts` refuse un texte sans traduction dans l'une ou l'autre langue et rejoue une partie dans chaque région ; `LANGUE=de npx tsx tools/anglais.mts` parcourt le jeu dans un navigateur allemand.

## Livré : V1.34.0 (28/12/2026), Maître ou Maîtresse du Donjon

- **Une ligne « Allure » dans la penderie** du mode « Contre le Maître », masculine ou féminine, placée en premier. En féminin, la ligne « Barbe » devient « Coiffure » : longue, deux tresses, chignon, carré, queue de cheval, boucles. Chapeaux, lunettes, robes et paravents vont aux deux.
- Les textes s'accordent : « La Maîtresse du Donjon dit… », « Battez-la », « Battue en personne ». En français, en anglais et en allemand.
- À la fin, le Maître battu garde la tenue choisie.
- La tenue est une suite de 8 chiffres au lieu de 7 (`tenue.ts`). Une ancienne tenue reste valable, et masculine. Pas de migration.
- La 1.33.0 est gardée pour les mécaniques de donjon.
- Essais : `tools/duo-contre.mts`, test `table.test.ts`.

## Livré : V1.35.0 (28/12/2026), essai brut de la « Bataille de château »

Un mode à venir : deux équipes, deux châteaux, des vagues de sbires. Cet essai est réservé à l'administrateur, seul contre des robots. Il répond à une question : un combat entre deux équipes qui attaquent toutes seules est-il amusant ? Rien n'est gagné, rien n'est gardé, le serveur ne change pas.

- **Le terrain** (`champ.ts`) : deux routes ovales, trois tours par route, la Basse-Cour d'Abel Récolte en bas, la Cour du roi de Richard Cœur-de-Litière en haut. Le haut est le reflet exact du bas. La graine −777 est gardée pour lui.
- **Une `Game` par château** (`bataille.ts`). Les « monstres » d'un camp sont les sbires, les tours et le château d'en face, plus une cible invisible par héros adverse : un coup sur la cible blesse le vrai héros. Attaques, cartes et passifs marchent donc sans rien changer. Plus tard, deux équipes sur le serveur suivront le même chemin.
- **Règles** : une vague toutes les 25 secondes ; les tours tombent dans l'ordre ; le château attend une route ouverte ; sans sbires à côté, une tour ne prend que 30 % des dégâts ; à 20 minutes les Maîtres se lèvent et les châteaux s'effritent. Un héros tombé attend au château que son équipe passe le prendre. Rentrer prend cinq secondes. Les améliorations du compte comptent au quart.
- **À l'écran** (`game/bataille.ts`, `render/bataille.ts`) : mon camp en bleu, l'autre en rouge, les deux vies en haut, une petite carte, « Rentrer » (B) et « Les héros d'abord » (V). Choisir une carte n'arrête pas la bataille.
- **Format** : 1, 2 ou 3 joueurs par camp ; trois héros en duel, deux sinon ; robots faciles, normaux ou costauds (leur vie et leur force changent aussi, de −20 % à +25 % : à équipes égales, bien jouer pèse moins que la composition et les sbires). En pause, l'administrateur peut laisser un robot jouer, avancer de trois minutes ou voir la fin.
- **Pas encore là** : les camps le long des routes, le boss, le troisième château, le jeu à plusieurs, les vrais sbires dessinés pour chaque château.
- Mesures : `PAR=2 N=8 npx tsx tools/bataille.mts` (durée, équité, combats). Essais : `MORCEAU=1|2 ECRAN=pc|tel npx tsx tools/duo-bataille.mts`, tests `bataille.test.ts`.

## Livré : V1.36.0 (28/12/2026), les cartes à histoire respirent

Retours de jeu : trop de messages sur les cartes qui ont déjà une histoire, des torches qui ne servaient qu'aux lanternes, un Dragobert qui n'avait pas la tête de Dragobert, et un Maître du Donjon sans dents.

**Moins de choses à la fois** (`ombres.ts`)
- Sainte-Méfiance et le Grand Déménagement : plus de donjon, plus de boss de passage. Restent les vagues, les tombes et les processions d'escargots, et rien ne commence pendant une nuit, un carrefour ou une coquille fermée. Le Maître du Donjon n'y vient qu'une fois l'histoire finie.
- À l'heure du boss : des bandes de **petites ombres**. Trois bandes de quatre pour une équipe seule, jusqu'à cinq de sept. La dernière chassée laisse le butin d'un boss et un niveau à chacun. Le compteur du haut dit combien il en reste.
- La montagne du Dragon : plus de donjon non plus.
- Or et expérience relevés sur ces trois cartes, pour remplacer ce que donnaient les donjons (or +60, +50 et +80 %).
- **Le Jardinier** remplace le Déménageur. Il déteste les escargots : sans héros près de lui, il va droit sur Dame Coquille et la sale.

**Le Bois Éteint** : le **Tireur timide** vise depuis le noir, ses yeux rougissent, puis il crache un noyau. Une équipe qui porte une torche ne risque rien. En pleine lumière, il rougit, s'excuse et recule. Trois au plus autour d'une équipe seule.

**La montagne du Dragon** : à côté du profil du dormeur, « Étape 2 sur 5 », qui rebondit à chaque terrasse gagnée. Le gardien de la troisième s'appelle **Dragobert**, a la tête du héros Dragobert, sa barre de vie à son nom, et sa page au bestiaire.

**Pour tout le jeu**
- **Reprendre son souffle** (`repos.ts`) : après 4 s sans coup reçu et sans monstre tout près, toute l'équipe regagne 10 % de sa vie par seconde.
- Un héros sous 30 % de vie : son portrait clignote en rouge.
- **Ce qu'on fait en restant à côté** (portes, autels, traces, cloche, braseros, lanternes, bougies, panneaux, étagères, leviers, totems, pelotes) gonfle, tremble et éclate comme un coffre (`gonfle.ts`), puis un grand « Réussi ! », ou « Fausse piste ! », « Raté ! », « Mauvais livre ! ».
- Rassemblement : deux secondes d'attente après chaque usage, montrées sur le bouton.
- Fin de partie : un parchemin se déroule, puis une plume écrit le bilan (`parchemin.ts`). Un appui, et tout est écrit. Sans animation en mode calme.

**Contre le Maître**
- Face à une seule équipe, son encre coule 20 % plus vite. Pièges : dégâts +50 %, place +10 %.
- Son dé est un vrai dé : une face sur vingt. Avant, il gardait la règle des visites en partie normale, où le 1 sort une fois sur cinq environ pour laisser une ouverture aux héros.
- En duel, la barre d'espace lance le dé, sans avoir à cliquer dessus d'abord.
- Les héros se soignent moins vite devant lui : 7 s d'attente, puis 5 % par seconde.
- Mesuré avec des robots : les héros gagnent aussi souvent qu'avant (4 fois sur 10 à une équipe, 8 sur 10 à trois). Avant le duel, une équipe seule perd un peu plus de vie, et ses héros tombent un quart plus souvent.

- Une partie commencée avant la mise à jour continue après (`reprise.ts`) : un Déménageur devient Jardinier.
- Essais : test `retours36.test.ts`.

## Livré : V1.37.0 (29/12/2026), le banc d'essai

Des robots jouent à notre place, en accéléré, pour trouver ce que personne n'a encore essayé. Quatre commandes :

- `npm run banc` : 122 parties en quelques minutes ; `npm run banc -- heros normal` ou `complet` pour en jouer plus. Sort en erreur si le jeu casse ; un déséquilibre est signalé sans bloquer. Rapport dans `docs/prive/banc/rapport.html`. `REJOUE=docs/prive/banc/pannes.json npm run banc` rejoue exactement les parties fautives.
- `npm run banc:salon` : treize joueurs touchent à toutes les options du salon dans n'importe quel ordre, face au vrai serveur.
- `npm run banc:version -- ecris DOSSIER` dans l'ancienne version, puis `-- relis DOSSIER` dans la nouvelle : quelque 160 parties en cours (chaque carte, chaque donjon, contre le Maître) passent la mise à jour et doivent continuer.
- `npm run banc:menus` (après `npm run build`) : un navigateur ouvre chaque page et presse chaque bouton. ECRAN=pc|tel, COMPTE=riche|neuf, LANGUE=fr|en|de. SABOTE=1 plante des pannes exprès, pour vérifier qu'il les voit.

Neuf suites de parties : `cartes`, `heros`, `crans`, `maledictions`, `donjons` (et événements), `maitre`, `attaques` (les 50 héros au maximum), `chaos` (ordres absurdes, coupures), `bataille` (« Bataille de château » : les mêmes équipes se rencontrent deux fois en changeant de côté). À chaque seconde de chaque partie, vingt et quelques règles sont vérifiées (`tools/banc/regles.mts`) : nombres cassés, héros perdu ou coincé, donjon figé, boss qui ne perd plus de vie, menu de niveau qui ne se ferme pas, partie qui se reprend mal, image trop lourde, texte à trous. À la fin, chaque phrase entendue est cherchée en anglais et en allemand, et l'or gagné par minute est comparé d'une carte à l'autre. `packages/engine/test/banc.test.ts` provoque chaque panne pour prouver qu'elle est vue.

**Lire l'équilibre.** Les robots jouent moins bien qu'une bonne équipe : on compare les héros et les cartes entre eux. Un héros n'est dit trop fort ou trop faible qu'à trois écarts types. Un nouveau héros ou une nouvelle carte entre tout seul dans le banc ; pour une carte, remplir aussi `gagne()` dans `partie.mts`, `LONG` et `DOSE` dans `suites.mts`.

**Premières mesures (1.36.0, 965 parties, 28/12/2026).**

- Toutes les cartes se gagnent. Le trône givré (5 sur 24) et la montagne du Dragon (6 sur 24) sont les plus dures. Sainte-Méfiance est la plus facile : 23 sur 24, en moins de quatre minutes, même avec des débutants (5 sur 6).
- La composition compte plus que le héros. Sans soigneur, une équipe de quatre gagne 51 % du temps ; avec un, 68 % ; avec deux, 81 %. Quatre héros de dégâts : 36 %.
- Un seul héros sort du lot : la Fée Néante, +22 points de victoires sur 48 parties, dans les deux tirages. En bas, Barnabé Oups (−16) et Robertron (−15), sans certitude.
- Crans, équipe moyenne sur la plaine : 11 victoires sur 12 au cran 0, 6 sur 12 au cran 5, 7 sur 12 au cran 10. Une équipe de six bien équipée gagne à tous les crans, avec trois fois plus d'or au dernier.
- Contre le Maître : une équipe seule gagne 1 fois sur 12, deux équipes 3 sur 12, cinq équipes 9 sur 12.

La nuit, `.github/workflows/banc.yml` fait le passage « normal » sur GitHub, sans charger la machine du jeu. À la main : `gh workflow run banc.yml -f taille=rapide -f quoi=parties`.

**Trouvé et corrigé par le banc :**

- Sieur Galopin restait coincé derrière un mur en donjon : pas de laisse, contrairement aux autres héros, et il fonçait tout droit. Le donjon attend tout le monde, donc la partie ne finissait jamais (5 parties sur 24 avec lui). Il passe maintenant par la porte, et rejoint l'équipe au-delà de 380 px.
- Au salon, si le dernier adversaire partait regarder, le joueur qui tenait l'encrier restait seul et ne pouvait plus lancer de partie. Il rend maintenant l'encrier.
- Saut écrasant (Gudrun), Réunion de chantier (Orcan Izé) et Visite à domicile (Blasphemouser Mockery) visaient « le monstre le plus proche » sans limite : leur héros pouvait partir à plus de 1 600 px. Au-delà de 700 px, une attaque ne vise plus personne.
- « Bataille de château » : un robot poussait tout droit contre un rocher pendant plus d'une minute. Il en fait maintenant le tour.
- Contre le Maître, quand son dé tombait sur un, « Un. Le dé est rond, ou quoi ? Les héros se soignent. » restait en français pour tout le monde.
- En solo, un résultat avec plus de douze héros trouvés, ou plus de trente objets, était refusé en bloc : or, objets et héros perdus. Un compte neuf qui tient un quart d'heure trouve jusqu'à quinze héros. Le serveur accepte maintenant jusqu'à la taverne entière.
- « Rejoindre » sans code et « Valider » sans mot de passe ne répondaient rien : le navigateur demande maintenant de remplir la case.

## Livré : V1.38.0 (29/12/2026), un écran lisible au téléphone, et jusqu'à huit
Retours d'une partie sur téléphone : trop de choses à l'écran, et impossible d'améliorer sans s'arrêter.

**Règles d'affichage.** Elles sont écrites à un seul endroit, `client/src/game/lisible.ts`, et valent pour tout ce qu'on ajoutera.
- Un seul but en gros. Dans l'ordre : l'œuf qu'on porte (son nid), la règle de la salle, le donjon, la mission, le boss. Les autres repères sont petits.
- Au téléphone, trois petits repères au plus, et trois alliés ; un seul de chaque sorte, le plus proche. Une pastille ronde, sans nom : le dessin et la distance suffisent. Elle reste au bord et glisse le long du cadre si la place est prise.
- Rien ne reste en haut de l'écran sauf l'or, l'heure et la pause. Une mission est une pastille au bord gauche : son dessin et son temps. Le temps se range sur la flèche quand elle est visible.
- Un message tient sur une petite carte, 2 à 4 secondes au téléphone selon sa longueur (5 au plus sur ordinateur). Un appui l'enlève. Une consigne de carte s'efface après 7 secondes ; un appui sur l'heure la remontre.
- Un téléphone tenu couché reste un téléphone : joystick et cases, pas le panneau de l'ordinateur. L'écran large commence à 760 pixels de large et 480 de haut.
- Au téléphone, le compte à rebours du boss n'apparaît que dans la dernière minute, une seule bulle parle à la fois, et la vie en chiffres reste seulement sur les portraits.

**Améliorer sans lâcher le joystick.**
- La cause : un navigateur n'envoie de « clic » que pour un doigt seul. Tant que le pouce tenait le joystick, les boutons restaient muets. `client/src/game/doigts.ts` donne à chaque doigt le sien : la pause, les cartes et tous les autres boutons répondent aussi.
- Trois petites cases près du pouce droit : un appui choisit, un appui long ouvre le détail. « Améliorer » clignote doucement tant qu'il reste un choix.
- Un niveau gagné pendant l'appui ne redessine plus les cases : l'appui était perdu.

**Donjon.** Les pièges d'une salle finie s'éteignent et deviennent gris. À la sortie, huit secondes de répit : dehors, plus aucun monstre, un sablier compte, et ils réapparaissent à 390 pas au moins.

**Places.** Seul : 5 héros. À deux ou trois : 3 chacun. De quatre à sept : 2. À huit : 1. Jamais plus de 8 héros en tout. Contre le Maître, une équipe seule en a 5. La sixième place ne sert plus : ses 2 800 pièces sont rendues une seule fois, à l'ouverture de la base, sans numéro de migration.

**Pour les essais.** Pour lever un seul doigt avec `Input.dispatchTouchEvent`, il faut `touchEnd` avec ce doigt : l'omettre dans `touchMove` ne lève rien.

## V1.39.0, la suite du banc d'essai : progression, charge, téléphone lent, réseau

Quatre commandes de plus. Les trois dernières se lancent quand personne ne joue.

- `npm run banc:carriere -- [heures] [graine]` : trois comptes neufs (un curieux, un fermier, un débutant) jouent des heures, dépensent leur or et passent par le vrai serveur. Dit en combien de temps chaque chose s'ouvre, et tient les comptes : tout ce qui est gagné doit arriver.
- `npm run banc:charge -- [salons] [secondes]` : de plus en plus de salons de quatre jouent en même temps, contre un serveur à part. Dit à partir de combien les parties ralentissent, puis vérifie que tout se vide au départ des joueurs.
- `npm run banc:telephone -- [minutes]` (après `npm run build`) : MORCEAU=1 un processeur ralenti quatre fois, 2 une longue partie en accéléré, 3 dix parties de suite. Regarde le calcul par image et la mémoire. Sans carte graphique, les images par seconde ne disent rien : la vraie fluidité des joueurs se lit dans la page d'administration.
- `npm run banc:reseau` (après `npm run build`) : coupure nette, tunnel, connexion morte sans prévenir, réponse perdue, serveur relancé en pleine partie.

**Trouvé et corrigé :**

- Une connexion morte sans prévenir (tunnel, passage du Wi-Fi à la 4G) laissait l'écran figé plus de trente secondes, et le serveur croyait le joueur toujours là. La page guette maintenant le silence du serveur (`Live` dans `net.ts`) : question au bout de 1,5 s en partie, « hors ligne » à 3 s, nouvelle connexion à 8 s. Le serveur appelle chaque joueur toutes les 4 s et lâche une connexion muette au bout de 12 s (`battement.ts`).
- En solo, le serveur coupait des gains honnêtes sans rien dire : au-delà d'une douzaine de minutes, une bonne partie gagne jusqu'à une fois et demie le nombre d'objets qu'il acceptait, et l'or touchait le plafond avec une malédiction. Le plafond est maintenant dans `plafond.ts`, partagé par le serveur et le banc, bien au-dessus de la plus riche des parties mesurées. Le banc signale toute partie qui l'atteint.
- Au-delà de vingt salons, les images à envoyer s'empilaient derrière la compression, et les ordres des joueurs attendaient dans la même file : jusqu'à 16 s de retard. Quatre réglages : les parties se calculent par tranches de 8 ms, et les messages passent entre deux (`tour`) ; jusqu'à cent compressions à la fois au lieu de dix (`app.ts`) ; une image sautée dès que trois sont en attente chez un joueur (`RETARD`) ; moins d'images par seconde quand le calcul d'un tour dépasse 16 ms (`rythme`, dans `rooms.ts` comme `tour`). Mesuré sur une machine de GitHub, salons de quatre : à 30 salons, un ordre attend 0,1 s au lieu de 16 ; 40 salons tiennent, au lieu de 20.

**Mesuré le 29/12/2026.** Un compte neuf a ses places 3 et 4 dès la première partie, son premier héros embauché vers 15 minutes et une équipe complète (cinq héros) entre 29 minutes et 1 h 23. En quatre heures : 4 ou 5 cartes sur 8. Cinq héros au maximum : 3 h de jeu ; tous : 28 h. Dix parties de suite sans recharger la page : rien ne s'accumule.

## V1.40.0, l'expérience des héros, et des retours de jeu

**Des textes lisibles.** Les récompenses, le butin des coffres et les mots du terrain étaient en Uncial Antiqua avec un contour : on ne distinguait plus les lettres. Ils sont en Alegreya. `polices/alegreya-chiffres-700.woff2` est l'Alegreya réduite à des chiffres tous de même hauteur, pour les dégâts et les compteurs.

**L'expérience des héros** (`experience.ts` dans le moteur et dans l'écran). Chaque héros emmené gagne 8 points par minute et 15 par boss (10 et 20 avant la V1.44.0), du niveau 1 au niveau 10, sans or. Le 5 vient en une heure environ, le 10 en six ou sept. Petit bonus à chaque niveau, gros bonus au 5 et au 10, selon le métier : encaisser, frapper de près, tirer, soigner, mener des renforts, soutenir. Les anciennes parties comptent : la migration 17 remplit la colonne `xp` de `heroes` depuis `runs`. Les niveaux achetés à la taverne s'appellent maintenant « Entraînement ». L'expérience ne compte pas dans la « Bataille de château ». Essai : `npx tsx tools/experience.mts`.

**Les tireurs** (`loin.ts`). Une zone autour d'un héros qui reste derrière ne touchait personne. Pour eux, les zones et les orbes tournent autour du monstre qu'ils visent. Sur la même cible, chaque héros décale un peu son dessin.

**La montagne.** Le vent se lève 10 % plus tôt (5,4 s de préavis, 6,3 s avant le gel). Dehors, il souffle, ralentit et mord de plus en plus fort ; au bout de six secondes de gel de plus, il tue. Le bonhomme de neige a sa propre page de fin.

**Réglages.** Démon moyen : +15 % de vie et de dégâts. Fée Néante : coup de baguette moins fort, « Debout, toi » et « Sieste » plus courts, recharge de 36 s au lieu de 30, forme ultime autour de sa cible.

**« Bataille de château ».** Mesuré avec les robots : la moitié de la partie se passait à marcher sans ennemi autour, un tiers à se battre. Maintenant la moitié à se battre.
- Une vague toutes les 12 secondes au lieu de 25 ; murs plus épais à deux et trois par camp (`MURS`). Une partie dure 10 à 15 minutes selon le format, avec de grands écarts à trois contre trois.
- Loin de tout ennemi depuis deux secondes, une équipe trotte (jusqu'à +70 %, `TROT`), et les sbires pressent le pas (`PRESSE`).
- Les deux camps ont exactement les mêmes sbires, seul le dessin change (`visageB`) : le corps plus large des geôliers et des lions désavantageait la Cour du roi. Un pas sur deux, l'autre camp joue le premier.
- La petite carte s'efface quand un héros se bat dessous.

**Le banc mesure l'or.** `npm run banc:or` (`tools/banc/or.mts`) : or par minute selon la carte, l'équipe et le moment de la partie, et temps de jeu pour s'offrir une place ou un héros. Le rapport garde les chiffres de chaque version et signale une carte deux fois moins généreuse que les autres, ou un gain qui bouge beaucoup. Mesuré le 30/12/2026, 96 parties : 81 pièces par minute en moyenne, plus les objets revendus. Place 3 en une minute environ, place 5 en 7 à 13, un héros au maximum en 40 à 75 minutes. Le Grand Déménagement rapporte deux fois moins que les autres cartes.

## V1.41.0, le salon refait : « La table de départ »

Retour de jeu : le choix du mode se cachait au milieu de la page, il y avait beaucoup de vide, et il fallait beaucoup défiler pour trouver ce qui compte. Trois maquettes proposées, la première retenue.

**La page tient sur un écran.**
- En haut, les trois façons de jouer : « Aventure », « Contre le Maître » et « Bataille de château » (pour tous depuis la 1.42.0). Le reste de la page suit ce choix.
- À partir de 1 280 pixels de large, trois colonnes : où l'on va, l'équipe, le salon. Chacune défile chez elle ; le bouton de départ reste en bas, avec le résumé de ce qui est choisi.
- En dessous, trois cartes disent tout (la carte et son but, l'équipe, le salon) et chacune ouvre sa colonne en panneau. « C'est bon », la croix, Échap ou le bouton « retour » du téléphone la referment.

**Ce qui change en plus.**
- Une carte fermée se touche : elle s'affiche en grand et dit comment l'ouvrir. Une carte ouverte se choisit d'un appui.
- Les places de l'équipe sont dessinées : héros choisis, places libres, et places que la taverne vend. Toucher un héros le retire.
- Les héros à trouver sont dans une fenêtre, avec leurs indices, au lieu d'allonger la grille.
- « Qui peut entrer ? » tient en une ligne qui se déplie. Les actions sur un joueur sont derrière « Gérer ».
- Seul, on voit jusqu'à trois salons ouverts où entrer tout de suite.
- Prendre l'encrier fait passer tout le salon en « Contre le Maître ». Revenir à « Aventure » rend l'encrier.

| Écrans de haut | Avant | Après |
|---|---|---|
| Ordinateur, seul puis à quatre | 3,4 puis 4,2 | 1 |
| Téléphone, seul puis invité | 5,3 puis 5,9 | 1,0 puis 1,1 |
| Téléphone couché | 10,6 | 1,5 |

**Où c'est.** `ui/table.ts` (modes, colonnes, résumés, places, sièges), `lobby()` dans `ui/app.ts`, `ui/presse.ts` (vignettes des cartes). `npm run salon` relève la page à neuf tailles d'écran et dans sept situations : rien ne déborde, rien n'est coupé, tout se touche au doigt, et le bouton de départ est à l'écran. Avec `L=en` ou `L=de`, aussi dans l'autre langue ; `TAILLES` et `CAS` en choisissent une partie.

## V1.42.0, la « Bataille de château » ouverte à tous

**Au salon.** Le troisième mode se choisit comme les autres. L'hôte l'ouvre pour tout le salon (`bat` dans `net.ts`, `batailles.ts` au serveur). Chacun choisit son château librement ; les places vides se remplissent de robots, dont l'hôte choisit le château, le niveau et les héros. Seul dans son château : trois héros. À plusieurs : deux chacun. Jusqu'à quatre par château à deux châteaux, deux par château à trois. Un joueur qui perd la liaison est remplacé par un robot au bout de huit secondes, et reprend sa place en revenant.

**Trois châteaux** (`champ.ts`, `TRIPLE`). La Basse-Cour, la Cour du roi, et le Manoir de Minuit. Une route entre chaque paire, et le dernier debout gagne. Une équipe dont le château est tombé continue en fantôme, sans plus rien pouvoir gagner. Le terrain de chaque plan est un seul morceau, tourné d'un château à l'autre : personne n'a la meilleure place.

**Le terrain.** L'espace entre les routes est réduit de 15 %, et on y passe plus facilement. Trois camps à signer, dessinés sur la carte et sur la petite carte, avec leur compte à rebours :
| Camp | Vient à | Revient après | Ce qu'on y gagne |
|---|---|---|---|
| Les Intérimaires | 1 min 30 | 2 min 30 | des renforts avec les deux prochaines vagues |
| La Fanfare | 3 min | 3 min | +12 % de dégâts et +10 % de vitesse pendant 45 s, pour tout le camp |
| Le Gros Contrat | 4 min 20 | 4 min | un boss qui marche avec la vague |

On bat les gardiens, puis on reste trois secondes dans le cercle.

**Les tours.** Elles blessent les héros 50 % plus fort (`MORSURE`). Elles visent les sbires d'abord ; mais frapper un héros sous sa tour la met en colère (`col`) : elle ne vise plus que l'équipe fautive, jusqu'à ce qu'elle sorte de son cercle. Un trait montre qui est visé, et l'écran le dit.

**Les attaques attendent le joueur.** Ici elles ne partent jamais seules : Espace, ou un doigt sur la case. Une attaque prête brille, et le cercle du coup parfait revient toutes les trois secondes (`cercleB`). Hors de portée de tout ennemi, rien ne se prépare.

**Rentrer (B)** arrête l'équipe tout de suite, même la souris au loin ou le pouce sur le joystick. Cinq secondes, un cercle et une colonne de lumière ; un coup reçu l'annule. Un clic, ou un nouveau geste, fait repartir. Un héros tombé revient avec toute sa vie.

**Ce qu'on lit.** Une ligne pour tous quand un héros tombe, quand un camp est signé, quand un château tombe, quand un joueur part ou revient. Le niveau à côté du nom. Les tombes à la couleur du camp.

**« Les héros d'abord » (V).** Allumé, mes héros visent les héros ennemis à leur portée avant le reste. Éteint, le plus proche.

**Le paravent clignotait** : le Maître assis était dessiné trop grand puis réduit sans étapes intermédiaires. Il est dessiné à sa taille, avec des mipmaps.

**Deux autres bugs trouvés en essayant.** La petite carte disparaissait pour de bon dès qu'un héros passait dessous (sa classe CSS était aussi celle du rideau des donjons). Et à plusieurs, personne ne voyait la page de fin : la chute du château dure 2,7 s, et le salon reprenait la main au bout de 2,5.

**L'or** (`OR_B`) : 45 pièces par minute (25 minutes au plus), 40 par tour, 8 par héros mis à terre, 300 pour la victoire. Ni objets, ni bestiaire, ni record de survie.

**L'équilibre des héros dans ce mode.** `npm run banc:bataille` (`tools/banc/champions.mts`), à lancer à part : elle ne part jamais avec `npm run banc`. Des équipes tirées au sort, à un contre un, deux contre deux et trois châteaux, où chaque héros joue autant. Le calcul démêle tout ensemble : ce que vaut chaque héros, une fois mis de côté ses voisins, ses adversaires et son château. **Elle n'a encore jamais tourné.** Ses calculs sont vérifiés sur des résultats inventés (`banc-bataille.test.ts`). À 390 parties, elle voit un écart de plus de 20 points de victoires ; à 1 560, de 15.

**Mesuré avec des robots.** Un contre un : 11 min 30 à 14 min 30. Deux contre deux : 14 min environ. Trois contre trois : 16. Trois châteaux : 14 à 17 min à un par château, 18 à 21 à deux. Quatre contre quatre prend 3 % d'un cœur du serveur.

## V1.43.0, chaque lieu a sa musique
Quinze morceaux composés pour le jeu ont été proposés, treize sont gardés (choix de l'auteur du jeu, le 30/12/2026).

| Lieu | On explore | Le boss |
|---|---|---|
| Les quatre donjons | un morceau chacun | un morceau chacun, sauf Mamie Huit-Pattes : « Unholy Knight » (retour de jeu, V1.44.0) |
| Le trône givré | le sien | Arthrose, le Roi Lichen, garde « Unholy Knight » |
| La montagne du Dragon | le sien | Papy Romane garde « Unholy Knight » |
| Sainte-Méfiance | un pour le jour, un pour la nuit | Jean-Loup Garou a le sien |

Partout ailleurs, rien ne change : le luth du jeu, « Crunk Knight » pour les boss, « Unholy Knight » pour les grands boss. La « Bataille de château » ne change pas non plus.

- **Où c'est.** `game/airs.ts` dit quel morceau jouer, et lesquels charger d'avance (devant une porte, celui du donjon ; dans le donjon, celui de son boss). `game/audio.ts` les joue, dans un seul lecteur.
- **Après un boss**, la musique du lieu reprend là où elle s'était arrêtée ; un air de boss repart toujours du début.
- **Sans réseau**, le luth prend le relais, comme avant.
- **Un nouveau donjon ou une nouvelle carte** : poser son fichier dans `public/musique`, et une ligne dans `airs.ts`. `tools/musiques.mts` écoute chaque lieu dans Chrome.

## V1.44.0, l'écran libre
Retours de jeu du 30/12/2026. La règle qui en sort : **pendant une partie, on montre le moins possible.** Un texte de plus à l'écran doit remplacer un autre texte. `tools/ecran.mts` mesure la part de l'écran que l'interface couvre, et refuse ce qui dépasse.

**La vue.** Elle recule de 20 % en partie, de 32 % à la « Bataille de château » (`LOUPE_JEU` et `LOUPE_BAT`, dans `render/scene.ts`). Les réglages de zoom partent de là.

**En partie.** Au téléphone, le temps et le mot « Donjon » sont petits, en haut à gauche, avec l'or dessous. Sur ordinateur, « Rassemblement » n'est plus qu'une icône et sa touche. La porte activée dit « Vous entrez dans le donjon ».

**En donjon.** Plus de consigne de salle, de nombre de monstres, de « Répit », de flèche vers la prochaine porte, ni de bulle de boss. Les règles des salles se découvrent en jouant ; elles restent écrites dans `SALLES` (`salles.ts`), pour le tableau du jeu.

- *Les dalles et la lave.* Chaque dalle a un nombre de places, dessinées en pastilles à la couleur des équipes. Il y a toujours assez de places pour tout le monde en les comptant toutes, jamais sur une seule dès qu'on est deux (`placesDalles`, dans `salles.ts`). Pleine, elle passe au rouge : les derniers arrivés brûlent.
- *Le gobelin aux clés.* Pas attrapé au bout de 8 secondes, il siffle des renforts, puis toutes les 6,5 secondes, avec un plafond de monstres.

**La « Bataille de château ».** Les châteaux sont sur une seule ligne, sous la barre d'expérience, à deux comme à trois camps, avec leur vie et leurs héros vaincus. Les nouvelles (héros vaincu, tour tombée) sont des signes sous le bouton pause : qui, une épée, qui ; le texte reste pour les lecteurs d'écran. Quatre sons : un allié tombe, un ennemi tombe, une tour perdue, une tour prise. Les conseils ne s'affichent que pendant les trois premières batailles.

**Au salon.** Le dessin de la carte se voit en entier à toutes les tailles d'écran, et rien n'est écrit dessus. En « Contre le Maître », le bouton « Devenir le Maître du Donjon » se voit toujours : on peut prendre la place avant l'arrivée d'un ami, et il est éteint, avec la raison, tant qu'on n'a pas battu le Maître une fois.

**L'expérience des héros entre les parties** avance 20 % moins vite. Les niveaux déjà gagnés restent.

## V1.45.0, des coups qui se voient
Retours de jeu du 31/12/2026.

**Le butin est à chacun.** « Besoin / Cupidité / Passer » n'existe plus. Quand un boss tombe, chaque joueur reçoit son propre objet, tiré avec sa propre chance (`offre`, dans `events.ts`). Une partie enregistrée avec un objet encore à partager le donne à tout le monde à la reprise (`reprise.ts`).

**Un son par arme** (`game/armes.ts`). Chaque compétence de frappe a son bruit, fabriqué sans fichier : épée, arc, marteau, griffes, poêle… Les siennes s'entendent plus que celles des autres. Le volume de chacune est réglé d'après une mesure (`FORCE`).

**Une pose par geste** (`art/poses.ts`). Chaque héros et chaque boss a une image de marche et une image de coup, tirées de son dessin : on déplace des morceaux, on ne redessine rien. Un nouveau héros ou un nouveau boss doit y avoir sa ligne ; `poses.test.ts` le vérifie.

**La vue se règle.** Un curseur « Vue » dans les réglages, de près à de loin, gardé sur le compte. La feuille des réglages s'efface pendant qu'on glisse : on voit la partie changer. Le Maître du Donjon garde sa propre vue.

**Donjons et missions : un symbole, pas un mot.** L'annonce, l'écriteau du bord et la flèche ne montrent que le dessin (`muet` et `annonceMuette`, dans `game/lisible.ts`). Un anneau rouge se vide avec le temps. Devant une porte, un point par équipe, plein quand elle est là. Un appui sur le symbole rangé au bord affiche le texte. Tout reste écrit pour les lecteurs d'écran.

**L'œuf dans les bras, le nid se voit.** C'est la seule mission qui parle : une grande étiquette dorée avec la distance, des flèches qui courent au sol depuis le porteur, une colonne de lumière et une flèche au-dessus du nid (`versLeNid`, dans `render/scene.ts`).

**Le coffre ouvert s'en va.** Son animation suivait le temps de la partie, et le choix d'une carte l'arrêtait au milieu. Elle suit maintenant l'horloge, et le coffre vide disparaît.

Essai : `ECRAN=tel|pc npx tsx tools/coups.mts` (coffre, combat, vue, missions).

## V1.46.0, la musique suit le combat
Demandes du 31/12/2026.

**Trois couches par lieu** (`game/musique.ts`, `game/airs.ts`). Chaque donjon, le trône givré, la montagne du Dragon et Sainte-Méfiance ont leur air en trois fichiers de même longueur : calme, combat, débordé. Ils tournent ensemble ; `tension` compte les monstres proches et la vie qui descend, et règle la force de chacun. Une couche n'entre que sur un temps. Le luth fabriqué par le jeu, partout ailleurs, suit la même mesure. Un nouveau lieu a besoin de ses trois fichiers et d'une ligne dans `COUCHES`.
- *Les boss.* Leur air part à leur réveil. Des tambours s'ajoutent quand leur vie descend, puis il monte d'un demi-ton quand ils s'énervent. Il s'arrête net à leur mort. Rien n'annonce un boss à l'avance.
- *Le dernier debout* entend la musique étouffée. Au party wipe, elle ralentit et s'éteint, avant celle du menu.
- *Les petits téléphones* (`deviceMemory` de 2 Go ou moins) ne chargent que la couche calme.

**Un son par soin** (`game/soins.ts`) : quatorze sorts de soin, et eux seulement. Les autres capacités gardent leur bruit : les remplacer toutes a été essayé et refusé. **Le parfait** est une pièce d'or, la même pour tous ; elle monte d'une note à chaque parfait de la série, et une série qui casse redescend.

**Au salon, les autres cartes se voient tout de suite** (`resumes`, dans `ui/table.ts`), sous l'image de celle qu'on a choisie, à toutes les tailles d'écran. Au téléphone, l'équipe et « Avec des amis » passent avant la difficulté : tout ce qu'il faut pour partir tient sur un écran.

**La « Bataille de château ».**
- *Le retour au château* s'annule au moindre coup reçu, même arrêté par un bouclier.
- *Le Gros Contrat* arrive à 4 min 20 au lieu de 6 minutes.
- *Trois châteaux.* Quand un château tombe, les vagues continuent de partir vers lui, passent devant ses ruines et vont jusqu'au château suivant (`suite`). L'arrivée compte les pas depuis le château tombé (`de`).
- *Les tours* ont 30 % de vie en plus, pas les châteaux.
- *Les Maîtres* frappent 75 % plus fort. Toutes les huit secondes, un coup d'éclat : une zone annoncée une seconde avant, là où se tient le plus de monde, qui blesse et laisse sonné. Du foin chez Abel, un rugissement chez Richard, des chauves-souris chez Ella : l'effet est le même pour les trois. Trois effets différents ont été mesurés : Richard gagnait deux fois sur trois.

Essais : `[CAS=foule,dernier,rage,victoire,wipe,leger] npx tsx tools/musiques.mts` mesure le son qui sort de Chrome ; `tools/salon.mts` pour le salon ; `bataille-maitres.test.ts` pour la bataille.

## V1.47.0, la partie chez les joueurs
Demandes du 31/12/2026 : dernière grosse mise à jour avant la sortie. Le serveur du jeu doit rester petit.

**La partie tourne chez un joueur** (`PW_CALCUL=joueurs`). L'appareil d'un joueur calcule la partie de tout le salon. Le serveur garde les comptes, les tavernes et les salons.
- *Qui héberge ?* Le meilleur appareil présent, ordinateur d'abord. L'hôte du salon peut en désigner un autre (« La partie tourne chez », dans `ui/chez.ts`).
- *Comment ?* Le calcul se fait dans un ouvrier à part, qui continue quand la page est derrière une autre. Les appareils se parlent en direct (WebRTC) entre amis, ou par le serveur, qui passe alors les images sans les ouvrir. Jamais de liaison directe dans un salon ouvert à tous : elle montre l'adresse internet de chacun. Elle se coupe aussi dans les réglages.
- *Si l'hôte s'en va*, la partie déménage. Il envoie la partie entière au serveur toutes les quatre secondes ; un autre appareil la reprend de là. Si personne ne peut, le serveur la calcule lui-même. Seul, on a une minute pour revenir.
- *Les résultats* viennent de l'appareil d'un joueur : le serveur les borne d'après l'horloge et l'équipe (`solde`), et refuse ce qui est impossible. Un tricheur peut encore se vanter un peu ; il ne peut pas se donner une taverne.
- *Un serveur à soi* : `Dockerfile` et `docs/heberger.md`.

**Entrer dans une partie en cours.** On prend la place d'un robot, ou une place libre s'il reste moins de huit héros en route. L'équipe arrive près des autres, à leur niveau, avec quatre choix de cartes. Qui n'a pas ouvert la carte porte seul le malus : la partie des autres ne change pas.

**Avec l'administrateur, pas d'équipe pressée.** Quand un compte administrateur joue dans le salon, personne ne perd 20 % sur une carte fermée. Rien ne l'écrit à l'écran.

**Seul, sans réseau** (`ui/hors.ts`). L'appareil garde les fichiers du jeu (4 Mo, sans les musiques), la dernière équipe et la taverne telle qu'elle était. L'aventure en solo se lance sans serveur. Les résultats attendent sur l'appareil et partent au retour du réseau ; le serveur les accepte s'ils tiennent dans le temps écoulé (`POST /api/run/hors`). Tout le reste demande du réseau.

**Manette** (`ui/manette.ts`). Menus et partie. Les boutons affichés changent avec l'appareil utilisé en dernier. Après l'ouverture des cartes, une demi-seconde sans effet : le pouce était encore sur l'attaque. **Touches** modifiables (`game/touches.ts`), et deux volumes, musique et bruits.

**Couleurs et formes marquées** (`FORMES`, dans `art/art.ts`). Pour les daltoniens : palette sûre, double bord autour des ennemis, dents sur leurs pièges. Compte à partir de la partie suivante.

**Vivre ensemble** (`server/moderation.ts`, `ui/moderation.ts`). Ne plus lire un joueur (sur l'appareil), le bloquer (messages, invitations, échanges, salons), le signaler avec ses derniers messages. Les insultes sont masquées par des étoiles, pas « merde » ni « zut ». L'administrateur lit les signalements dans `/moderation` et peut couper la parole ou fermer un compte. La discussion d'un salon n'est jamais gardée.

**Supprimer son compte** se fait dans les réglages, avec son mot de passe, sans délai. Les sauvegardes de nuit s'effacent en deux semaines.

**Les pannes** (`ui/panne.ts`). Quand le jeu casse chez quelqu'un, un rapport part sans dire chez qui. L'administrateur le copie ; `tools/pile.mts` retrouve la ligne dans le code.

**32 succès** (`engine/succes.ts`), déduits de ce que le compte a déjà fait : les anciens joueurs reçoivent les leurs d'un coup. Leurs codes sont ceux de Steam et ne changent plus jamais. `tools/succes.mts` prépare le tableau et les images pour Steamworks. L'enveloppe Steam du jeu n'aura qu'à fournir `window.partyWipeSteam.succes(codes)`.

**L'allemand** a été relu : le niveau est « Level », le cran « Stufe », le salon « Lobby », la partie « Runde », l'attaque « Attacke », l'hôte « Host ». Le Roi Lichen s'appelle « Flechtenkönig » : l'ancien nom appartenait à un autre jeu.

Essais : `MORCEAU=1|2 npx tsx tools/duo-foyer.mts` (hébergement, déménagement, arrivée en cours), `MORCEAU=1|2|3 npx tsx tools/confort.mts` (manette et réglages, modération, sans réseau).

## V1.47.1, retours du 1er janvier

**Les Archives sans fin** (`engine/archives.ts`). Le but n'était pas clair. Plus de fiches à demander au catalogue : dès le départ, quatre flèches mènent aux quatre livres, un livre flotte au-dessus de chaque bonne étagère, et le bandeau compte « 0 sur 4 ». Pas d'autre flèche, même vers les coffres. Une seule phrase : « Allez chercher les 4 livres, et rapportez-les au milieu ». Un livre dans les bras, il ne reste que la flèche du catalogue. Les autres étagères ne servent que de décor. Prendre un livre réveille son rayon : noir, crue, rats, étagère qui tombe, ou livres qui mordent. Sur cette carte, ni porte de donjon, ni événement, ni tombe (`histoireSeule`). Les boss de passage restent. Une partie gardée d'avant reprend avec les quatre livres montrés.

**Braséro** (`REPIT_LAVE`). Quand la lave est montée, il attend 3 secondes avant sa prochaine attaque, même blessé : le temps de quitter les dalles.

**Elfonse Danlanuit**. Chaque dégât qu'il fait le soigne : 5 % de ce qu'il inflige, jamais plus de 0,8 % de sa vie par coup. « Dix mille ans » devient « Tour de lune » : il fonce sur le plus gros groupe, frappe deux fois en cercle, et revient à sa place. Rien ne le touche pendant ce temps.

**Les essais de l'admin à plusieurs** (`engine/essais.ts`). Les boutons du menu pause marchent aussi quand la partie tourne sur le serveur ou chez un autre joueur. Le serveur vérifie le rôle, puis transmet à celui qui calcule ; un joueur ne peut pas envoyer l'ordre tout droit à l'hôte. Ce qui est demandé arrive près de l'équipe de l'admin. Rien en Bataille.

**La vue** (`ui/app.ts`, `game/survol.ts`). Le curseur « Vue » efface la feuille des réglages pendant qu'on glisse : elle revient maintenant dans tous les cas (geste repris par le téléphone, valeur revenue au départ, doigt oublié). Quand l'équipe tombe : le doigt encore posé n'emmène plus le regard, la hauteur réglée par le joueur reste la même, et le regard suit quand les autres passent une porte.

Essais : `MORCEAU=1|2|3 npx tsx tools/duo-vue.mts` (la vue, les boutons de l'admin chez un joueur, puis sur le serveur), `npx tsx tools/duo-archives.mts`.

## V1.47.2, la mort des boss et l'écran allégé

**Un boss tombe** (`engine/trepas.ts`, `render/trepas.ts`). Il vacille, bascule, tape le sol, se gonfle de lumière et éclate (1,3 s). Son or, ses cristaux et ses objets jaillissent en arc, retombent autour de lui et restent par terre 1,7 s, chacun sous un rayon à la couleur de sa rareté, avec son nom. Puis ils filent vers l'équipe, et c'est là seulement que tombent l'expérience, les niveaux et les coffres. Chacun voit ses propres objets. L'objet entre dans le sac dès le dernier coup : une partie coupée à ce moment ne perd rien. Entrer dans un donjon ou finir la partie donne tout de suite ce qui attendait. Plus de message « Récompense » : l'objet se voit. Le héros garde sa réplique pour après. Papy Romane ne s'écroule pas : il se recouche.

Cela vaut pour tous les boss, ceux des donjons et des cartes à histoire, le Maître, et la dernière bande d'ombres. « Moins d'effets » enlève la chute, les secousses et la rotation, pas le butin.

**Les Archives** : le bandeau n'est plus que quatre symboles de livres (à prendre, en main, par terre, rendu), sans panneau, sans compte ni consigne. Les flèches vers les livres sont petites et sans distance. Les phrases qui accompagnaient un livre, le Censeur ou les étagères ont disparu de cette carte.

**L'écran allégé**, partout :
- l'expérience est un filet, le niveau tient dans une pastille au bout ;
- le prochain boss est un symbole et un chiffre ; un appui dit la phrase entière ;
- la vie d'un boss tient sur une ligne, nom à gauche, points à droite ;
- bandeaux des cartes, annonces, messages, flèches, pause et Rassemblement plus petits ; la zone d'appui des boutons reste large ;
- la consigne s'efface au bout de 4,5 s, sur ordinateur aussi, et revient d'un appui sur l'heure ;
- le joystick est presque transparent tant qu'on n'y touche pas ;
- sur ordinateur, les points de vie ne sont plus écrits sous les héros : les portraits les donnent ;
- l'annonce d'une victoire n'est plus que son titre : les récompenses se voient tomber ;
- le nid reste grand quand on porte l'œuf.

Essais : `ECRAN=tel|pc MORCEAU=1|2|3 npx tsx tools/ecran.mts` (part de l'écran couverte), `ECRAN=tel|pc [BOSS=roilapin|volcan] npx tsx tools/mort.mts` (la mort d'un boss image par image).

## V1.48.0, les attaques en duo

Demande de l'utilisateur : retrouver le plaisir de Vampire Survivors quand deux armes se combinent, mais avec deux coéquipiers.

- **Vingt-cinq duos**, seulement entre des héros qui vont bien ensemble. La liste est dans `packages/engine/src/duoliste.ts` : pour chaque duo, deux héros et l'attaque que chacun doit avoir.
- **Trois parfaits**, avec n'importe laquelle de leurs attaques, dont au moins un de chaque héros. Une charge se garde tant que les deux héros sont là ; un héros tombé la met en attente.
- **Une case violette** paraît au-dessus des portraits dès le premier parfait, avec un « ? ». Son bord tourne et brille plus à chaque parfait. Pleine, elle se joue comme une attaque normale : un cercle, un parfait à prendre, et elle part toute seule si personne ne la touche. Sans personne en face, elle attend.
- **Secrets** : rien à la taverne, rien au salon, rien dans le guide. Le nom paraît au premier lancement ; ensuite la case porte le dessin du duo pour ce joueur (fait `d_<duo>`, rangé avec les autres découvertes, sans migration).
- **À plusieurs**, les deux héros peuvent être à deux joueurs : chacun voit la case, le premier qui la touche la lance.
- **Pas de duo** dans la bataille de château ni pendant la leçon.
- Les deux héros qui jouent dans un duo ne sont plus touchables et sont dessinés par le duo (`h.scene`). Pas de bulle de dialogue pendant ce temps.
- Essais de l'administrateur : « Charger mes duos », et un bouton par duo. Photos des vingt-cinq : `ECRAN=pc|tel npx tsx tools/duos.mts DOSSIER`.

**V1.48.1** : deux duos portaient un nom déjà pris ailleurs dans le jeu. « Un, deux, trois, soleil » (aussi l'attaque de Colin) devient « Soleil ! », « Heures supplémentaires » (aussi un contrat de la taverne) devient « Prime de nuit ». Les découvertes déjà faites restent, elles sont rangées par identifiant.

## La grande série d'équilibrage (01/01/2027)

Demande : tester l'équilibre des cartes et des héros avec un nombre de parties par combinaison au choix, pour une dernière grande série avant la sortie. Outils seulement : rien ne change dans le jeu, pas de numéro de version.

**Une commande**, `npm run banc:equilibre -- CE-QU'ON-TESTE PARTIES [options]`. Sans rien, elle affiche la liste des choix. « estime » dit le nombre de parties, la durée et la précision, sans jouer.

| Ce qu'on teste | Une combinaison |
|---|---|
| `cartes` | carte × force de l'équipe (4) × nombre de joueurs (1, 2, 4, 8) |
| `heros` | héros × carte |
| `crans`, `maledictions` | carte × cran, carte × malédiction |
| `maitre` | carte × nombre de joueurs, « Contre le Maître » |
| `bataille` | héros × format, « Bataille de château » |

Options : `cartes=`, `heros=`, `forces=`, `joueurs=`, `crans=`, `maledictions=`, `formats=`, `tolerance=` (10 points), `minutes=`.

- **Rien ne se perd** (`carnet.mts`) : chaque partie est écrite aussitôt. Ctrl + C puis la même commande reprend ; passer de 20 à 50 ne rejoue que les 30 qui manquent. Les combinaisons avancent ensemble : une série arrêtée en route reste équilibrée. Un carnet ne vaut que pour une version exacte du moteur ; changer une règle en ouvre un autre.
- **Sur GitHub** : `.github/workflows/equilibre.yml`, à la main, partagé entre 5 à 20 machines. `reprend` complète une série déjà faite. Rouge à la fin veut dire que le jeu a cassé quelque part, pas qu'il est déséquilibré.
- **Les héros** : équipes de quatre tirées au sort, chacun joue exactement le même nombre de fois sur chaque carte. Le calcul met de côté les voisins et la carte, puis compare chaque héros à ceux de son rôle. Moins de dix héros demandés : chacun joue avec les mêmes voisins que les autres, et des équipes témoins donnent le niveau moyen.
- **Trois réponses** : à revoir (écart presque sûr et au-delà de la tolérance), dans la tolérance, ou « pas sûr », qui demande plus de parties. Précision : environ 104 / √(parties × cartes) points pour un héros en général, 98 / √parties sur une seule carte.
- **Les cartes** : débutants trop à l'aise, équipe au maximum qui perd encore, écart entre seul et à plusieurs, cran plus facile que le précédent, malédiction impossible. Les seuils sont dans `statistiques.mts`.
- `REGLAGE` (`plan.mts`) fixe la force des équipes de quatre sur chaque carte, pour gagner près d'une fois sur deux. Le rapport prévient quand une carte s'en éloigne.
- Corrigé au passage : l'incertitude de `banc:bataille` comptait en trop le niveau commun à tous les héros. À 1 560 parties, la fourchette est d'environ 7 points au lieu de 10.

Tests : `banc-equilibre.test.ts`, sur des résultats inventés dont on connaît la réponse.

## V1.49.0, des améliorations qui se lisent et de vrais choix

Demande de l'utilisateur : voir d'un coup d'œil ce que donne une amélioration, surtout au téléphone à plusieurs, et donner une raison de choisir. Les joueurs prenaient au hasard.

- **Le fond et la forme disent ce que c'est** : carré rouge, une attaque ; rond vert, un effet autour du héros ; écusson bleu, une statistique ; rayons dorés, la forme ultime. Un signe par statistique, le même partout (`packages/client/src/art/stats.ts`). En haut à gauche, combien ; en bas à droite, pour qui. Mêmes couleurs sur les cases de téléphone, le panneau de côté et les grandes cartes (`game/cartes.ts`).
- **Trois marchés, toujours à la même place** (`packages/engine/src/marche.ts`), à partir du troisième choix : sûr, un niveau ; plus tard, deux niveaux au bout de 90 secondes ; cupide, deux niveaux tout de suite et un prix. Un sablier sur le portrait dit qu'une carte est en route.
- **Les prix sont immédiats et ne touchent que celui qui choisit** : trois costauds, cible des monstres pendant 60 s, la moitié de son or, le boss 30 s plus tôt (seul en partie). Plus rares, jusqu'à la fin : 25 % de soins en moins, 10 % de vie en moins. Un prix sans effet n'est jamais proposé.
- **Relances payées** : une gratuite par niveau, puis 15, 30, 60, 120 pièces… Le prix double à chaque relance payée de la partie. Aucune à partir du cran 8, ni dans la Bataille de château (l'or n'y existe pas).
- **Les cartes arrivent** du bord de l'écran, à un dixième de seconde d'écart. Sous la souris, elles brillent et grossissent un peu. Choisie, une carte brille, s'avance et part en éclats vers le portrait de son héros, qui montre ce qu'il gagne ; les deux autres s'effacent (`game/envol.ts`). Tout se joue sur des copies : la partie n'attend pas. « Moins d'animations » les coupe toutes.
- Pas de marché dans la première leçon ni dans la Bataille de château. Celui qui rejoint une partie en cours a ses premiers choix faits sans marché.

Équilibre, en simulation (chevalier, mage, prêtre, 30 parties par ligne, à une minute près) : au hasard 8 min 01 contre 8 min 29 avant, toujours sûr 7 min 47, toujours plus tard 8 min 33, toujours cupide 7 min 50 avec plus de formes ultimes et moins d'or. Aucun marché ne gagne à tous les coups.

Sur les huit cartes (2 560 parties identiques avant et après, `banc:equilibre -- cartes 20`, robots qui choisissent au hasard) : victoires 83 % avant, 87 % après ; débutants 58 % puis 67 %. Le jeu est donc un peu plus facile, parce qu'une carte double donne un niveau de plus. En moyenne 1,1 niveau de plus par partie, et un cinquième d'or en moins à cause du prix « la moitié de son or ». Si c'est trop facile en jeu : allonger `DELAI` ou durcir `PRIX` dans `marche.ts`.

Corrigé au passage : si l'équipe passait une porte pendant l'Envol de Dragobert, il restait 0,7 s à l'ancien endroit.

Essais : `npx tsx tools/cartes.mts dossier [tel|couche|pc|cote] [fr|en|de] [gauche]` (arrivée, survol, envol, relances), tests `marche.test.ts` et `cartes.test.ts`.

## V1.49.1, une partie que tout le monde a quittée se ferme

Bug signalé le 02/01/2027 : après une partie à plusieurs, un joueur revenu au salon ne pouvait que « Revenir dans la partie », même quand tous les autres étaient partis. Le serveur comptait comme présent toute personne encore connectée au salon, et un joueur qui avait coupé sans quitter gardait sa place pour toujours.

- **Joue encore** celui qui est devant la partie. Revenir au salon, c'est ne plus jouer.
- **Une liaison coupée** compte encore un moment : 15 secondes si quelqu'un attend au salon, une minute si tout le monde a coupé (un tunnel, une page rechargée, une mise à jour du serveur ne coûtent pas la partie).
- **Ensuite la partie se ferme** : chacun garde l'or et les objets gagnés, et voit sa page de fin en revenant. Ceux qui ne sont plus connectés rendent leur place au salon, et l'un des présents devient hôte s'il n'y en a plus : on peut relancer tout de suite.
- Dans `rooms.ts` : `vide` dit si quelqu'un joue encore, `ferme` termine et fait le ménage. Essai à deux écrans : `MORCEAU=3 npx tsx tools/duo-foyer.mts`.

## Idées proposées (26/12/2026)
Proposés et non retenus : défi de la semaine.

## Plus tard
D'autres boss, e-mail pour le mot de passe oublié.

## Technique
- Solo calculé sur l'appareil. À plusieurs, un seul appareil fait foi (celui d'un joueur, ou le serveur) et envoie les positions ; chaque appareil anticipe le mouvement de sa propre équipe.
- Le décor doit rester valable dans toutes les directions : pas d'horizon en haut de l'écran (corrigé dans les variations).
- Pas de calcul synchronisé entre appareils (lockstep) : il ajoute un délai à chaque commande, gênant au joystick, et la partie suit l'appareil le plus lent.
- Toutes les parties dans un même processus (environ 0,2 ms de calcul par pas).
