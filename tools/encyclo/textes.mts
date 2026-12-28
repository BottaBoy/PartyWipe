// Ce que le moteur ne sait pas dire tout seul : comment chaque monstre se bat, et les règles en clair.
// `COMBAT` est complet par construction : un monstre ajouté sans sa phrase ne compile pas.
import type { DonjonId, EvtId, MobId, PiegeKind, RegionId } from '../../packages/engine/src/index.ts';

export const COMBAT: Record<MobId, string> = {
  escargot: 'Frappe de près. Lent, mais son armure use les petits coups.', gelee: 'Frappe de près. Vaincue, elle se coupe en deux petites gelées (42 % de sa vie).', lapin: 'Avance par bonds. Arrive par deux.', poule: 'Très rapide, arrive par quatre. Laisse parfois une dinde.',
  belier: 'Charge tout droit sur 250 px (annoncée 0,9 s), puis reste sonné 0,7 s.', squelette: 'Lance des os de loin.', gargouille: 'Rayon droit de 350 px, annoncé 1,35 s.', gobelin: 'Vole 2 pièces d’or à chaque coup.', taupe: 'Ni repoussée, ni ralentie, ni immobilisée. Seule la Cloche de Sire Cabosse l’assomme.',
  pigeon: 'Fonce jusqu’à 300 px, et cogne sur 66 px à l’arrivée. Puis il est sonné.', dragonneau: 'Crache trois flammes de suite, sur la même ligne.', lion: 'Prend la pose 1,7 s (il reçoit alors 30 % de dégâts en plus). Ensuite, pendant 5 s : 55 % plus rapide, dégâts +40 %.',
  geleeroyale: 'Crache deux flaques sous chaque équipe. Vaincue, elle libère quatre gelées.', troll: 'Coup au sol tout autour (112 px), annoncé 0,95 s.', noir: 'Charge sur 325 px.', coffre: 'Se fait passer pour un coffre : il y en a 4 par carte. Vaincu, il donne un vrai coffre.',
  roiescargot: 'Roule tout droit sur 440 px (dégâts ×1,5) et laisse une flaque de bave 7 s.', roilapin: 'Saute sur un héros (92 px, dégâts ×1,4). Un coup sur trois, elle appelle quatre lapins.', dragon: 'Un souffle en cône (250 px, dégâts ×1,35), puis quatre boules de feu sur chaque équipe.',
  pouledor: 'Ne se bat pas : elle fuit. Chaque coup fait tomber de l’or, et douze pièces de plus si on l’attrape.', geolier: 'Dort autour de la cage. Tous se réveillent quand un héros approche à 250 px.', tombeau: 'Ne bouge pas. Fait sortir un squelette toutes les 5 s, puis toutes les 3 s en fin de partie.',
  pelerin: 'Paisible, tant que personne ne touche au trésorier.', tresorier: 'Ferme la marche avec un coffre. Le frapper réveille toute la procession.', dragonne: 'Invincible. Suit son œuf, toujours 9 % plus vite que l’équipe qui le porte.',
  fantome: 'Sort de la tombe d’un ami, avec la tête d’un de ses héros. De près ou de loin, selon ce héros. Ne quitte pas sa pierre.', feufollet: 'Sort d’un autel une fois sur cinq. Petit, et il s’excuse.', demonmoyen: 'Charge sur 330 px, trois météores par équipe, et un coup au sol de 118 px.',
  belze: 'Tapette à mouches en cône (250 px, ×1,5), cinq météores, cinq rayons en étoile, et des feux follets en renfort.', gardien: 'Hallebarde en cône (205 px, ×1,5). Garde une porte de donjon, et se soigne si on s’éloigne.',
  livre: 'Avance par bonds et mord.', encrier: 'Crache de l’encre de loin.', plume: 'Charge tout droit.', moine: 'Cinq livres en éventail, un cercle de douze livres, une pluie d’encriers. S’il finit son café, il gagne un livre et 9 % de vitesse, trois fois au plus.',
  saucisse: 'Vaincue, elle laisse des flammes pendant 2,2 s.', braisette: 'Avance par bonds, en groupe.', gril: 'Crache des braises sous chaque équipe.', golem: 'Roule tout droit, lance des boules de feu qui brûlent 4,5 s, allume une grille de cinq bandes, et cogne du ventre (150 px).',
  arachnee: 'Très rapide, arrive par quatre.', sauteuse: 'Saute sur un héros jusqu’à 225 px.', cocon: 'Ne bouge pas. S’ouvre sur quatre petites araignées, qu’on le casse ou qu’on attende.', aragne: 'Ses fils collent un héros sur place 3 s. Saute (104 px), fait pleuvoir, et tricote de petites araignées.',
  bonhomme: 'Vaincu, sa tête continue sans lui.', tete: 'Roule vite et tape tout ce qui passe.', manchot: 'Glisse sur le ventre par à-coups. Arrive par deux.', loup: 'Rapide, arrive par trois. Attaque le Grand Mêêêchant Loup en dernier.', glacon: 'Chaque coup ralentit toute l’équipe de 28 % pendant 1,3 s.',
  sapin: 'Lance trois aiguilles en éventail.', yeti: 'Coup au sol (112 px), qui laisse du givre pendant 3,6 s.', mammouth: 'Charge sur 396 px, souffle de la neige qui ralentit, et tape du pied (138 px) : trois rochers tombent.', enrhume: 'Comme le Dragon, en froid : il éternue en cône, et des glaçons tombent.',
  nain: 'Frappe de près, avec sa pancarte.', chauvesouris: 'Très rapide, arrive par trois.', wagonnet: 'Charge tout droit.', balourd: 'Fouet enflammé (trois lanières sous 50 % de vie), éboulis, rayons du casque, chauves-souris. Quand il saute, il trébuche : 2,4 s à terre, dégâts reçus +30 %.',
  goule: 'Rapide, arrive par trois.', banshee: 'Crie de loin.', recousu: 'Un crochet de 390 px ramène ceux qu’il attrape. Vaincu, il se découd en trois goules.', ossidraga: 'Souffle glacé en cône (268 px), douze os en cercle, une bourrasque qui repousse, et des pics.',
  bloc: 'Un héros est enfermé dedans. Le casser le libère.', pilone: 'Ne bouge pas. À moins de 430 px : deux averses de pics, puis deux anneaux. Appelle des goules à chaque tiers de vie perdu. Il faut briser les trois pour réveiller le roi.',
  lichen: 'Trois phases (100, 70 et 36 % de vie), et il se rassoit 11 s entre chacune. Épée en cône, pics, goules, glissade, lichen au sol, blocs de glace, herses, toupie. Après une glissade ou une toupie, son genou se bloque : c’est le moment.',
  citrouille: 'Saute vers le héros le plus proche.', corbeau: 'Vole vite, arrive en groupe.', cane: 'Lance des rumeurs de loin.', louveteau: 'Arrive en meute, la nuit et quand Jean-Loup hurle.', epouvantard: 'Un costaud qui se vante. Frappe le sol autour de lui.',
  ombre: 'Ne bouge pas : elle gratte à une porte, qui tient 40 s. Qui s’approche prend un coup de patte, annoncé. Chassée, elle laisse un indice.',
  garou: 'Griffe en cône, bond, charge, poils en cercle, et un hurlement qui appelle des louveteaux. Chaque villageois sauvé peut lui lancer un bâton : il le mâche 3,2 s et reçoit 30 % de dégâts en plus. Chaque accusation fausse lui donne 18 % de vie et 8 % de dégâts.',
  carton: 'Le tout-venant de la route. Arrive en groupe, surtout quand Dame Coquille se cache.', limace: 'Lente et solide.', douanier: 'Lance des tampons de loin.', demenageur: 'Un costaud avec un piano. Charge tout droit.',
  percepteur: 'Ne frappe personne. Il court vers Dame Coquille et l’accroche à 158 px : elle ne bouge plus et perd 1,3 % de vie par seconde et par chaîne. Le battre casse la chaîne.',
  barriere: 'Sa barrière balaie en cône (228 px, ×1,3), des amendes en éventail, une averse de tampons, des douaniers en renfort. Toutes les 11 s, elle coupe l’arène en trois voies (quatre sous 40 % de vie) et des charrettes passent dans toutes sauf une. Franchir une barrière coûte de l’or, ou 9 % de vie sans or. Quand Dame Coquille klaxonne, elle lève les bras 3,4 s et reçoit 30 % de dégâts en plus.',
  rat: 'Le tout-venant des Archives. Un livre de cuisine ouvert en fait venir une dizaine d’un coup.', avion: 'Arrive par trois et passe au-dessus des étagères.', chut: 'Lance des « chut » de loin.', dico: 'Un costaud qui se laisse tomber : coup au sol annoncé, tout autour de lui.',
  censeur: 'Ne s’intéresse qu’à l’équipe qui porte un chapitre, et connaît le chemin. À 66 px, il annonce un coup de ciseaux (84 px, 0,7 s) : si l’équipe est encore là, le chapitre tombe par terre. Il revient toutes les 13 à 27 s tant qu’un chapitre est porté.',
  auteur: 'Joue les quatre chapitres dans l’ordre où on les a rendus, un par quart de vie. Cape et épée : fentes, moulinet, charge. Fantômes : noir, livres et boulettes. Amour : cœurs en cercle et gros soupir (165 px). Catastrophe : averses et bandes en étoile. Chaque chapitre a plus de coups que le précédent ; un chapitre jamais rendu est improvisé, donc plus dur. À chaque page tournée, il sèche 3,2 s et reçoit 30 % de dégâts en plus. Un point d’encre tombe toutes les 15 s : rester 1,1 s dessus le fait sécher 3,4 s.',
  papillon: 'Vole vite, arrive par quatre. Chaque lanterne allumée en fait venir une douzaine.', penombre: 'Deux fois plus lente dès qu’elle est dans la lumière.', hibou: 'Lance des « hou » de loin, depuis le noir. On ne peut lui répondre qu’en l’éclairant.', luciole: 'Éclaire autour d’elle (64 px). Battue, elle laisse quelques secondes de torche à ceux qui sont à moins de 300 px.', croquemitaine: 'Son crochet attrape de loin et ramène dans le noir.',
  eteignoir: 'Trois grandes bougies éclairent son arène, et il les souffle. Rester 1,1 s à côté (68 px) en rallume une. Les trois ensemble l’éblouissent 4,4 s : il ne fait plus rien et reçoit 30 % de dégâts en plus. Six coups à la suite : tout éteindre, bougies et torches, avec une onde (156 px) ; se poser sur un héros (106 px, ×1,4) ; une averse ; un souffle en cône (280 px, ×1,25), qui éteint ce qu’il touche ; huit factures en cercle, onze sous 40 % de vie ; une nuée de papillons.',
  maitre: 'Lance un dé et fait ce qu’il dit. Derrière son paravent, il ne reçoit que 60 % des dégâts. Sur un 1, le paravent tombe.',
};
/** D'où sort un monstre qui n'arrive pas tout seul */
export const VIENT: Partial<Record<MobId, string>> = {
  coffre: 'Faux coffre', pouledor: 'Événement', geolier: 'Événement', tombeau: 'Événement', pelerin: 'Événement', tresorier: 'Événement', dragonne: 'Événement', fantome: 'Tombe d’un ami', feufollet: 'Autel maudit', demonmoyen: 'Autel maudit', belze: 'Autel maudit', gardien: 'Porte de donjon', tete: 'Bonhomme vaincu', bloc: 'Combat du roi', pilone: 'Trône givré', lichen: 'Trône givré', ombre: 'La nuit, au village', louveteau: 'La nuit, au village', garou: 'Le procès', percepteur: 'Sur la route', barriere: 'Le péage', censeur: 'Quand on porte un chapitre', auteur: 'La lecture', eteignoir: 'Les quatre lanternes', maitre: 'Toutes les cartes',
};
export const REGLE_EVT: Record<EvtId, [string, string]> = {
  poule: ['Elle fuit. Chaque coup lui fait perdre une pièce.', 'De l’or, et 12 pièces de plus si on l’attrape'], cage: ['Battre les geôliers (5 à 9, plus un par joueur en plus).', 'Un héros combat une minute avec l’équipe. 30 % de chance de le garder'],
  oeuf: ['Porter l’œuf jusqu’au nid, à 10 % de vitesse en moins, poursuivi par sa mère.', 'Un objet rare pour chacun'], autel: ['Rester 4 s à côté : l’équipe part dans une arène. 20 % feu follet, 60 % démon moyen, 20 % Belzé.', 'Or ; un coffre pour le démon moyen ; un objet rare ou épique et 2 niveaux pour Belzé'],
  tombes: ['Détruire les 3 à 5 tombes, qui font sortir des squelettes.', 'Une pluie d’or et d’expérience'], procession: ['Neuf escargots passent. Attaquer le dernier fâche tous les autres.', 'De l’or et un coffre'],
};
export const NOM_PIEGE: Record<PiegeKind, string> = { etagere: 'étagères qui tombent', encre: 'flaques d’encre (vitesse −40 %)', jet: 'jets de feu', boule: 'boules qui roulent', toile: 'toiles (vitesse −52 %)', trappe: 'trappes', eboulis: 'éboulis', wagon: 'wagons lancés', grisou: 'poches de gaz, qui explosent quand on marche dedans' };
export const NOTE_REGION: Record<RegionId, string> = {
  plaine: 'La carte de départ. Pas de météo.', montagne: 'Lacs gelés : on y glisse, 14 % plus vite. Tempêtes : il faut se serrer autour d’un feu.', trone: 'Des pics tombent du ciel : ils fondent près d’un feu. Trois pylônes gardent le Roi Lichen.',
  village: 'Un loup-garou parmi huit villageois, différent à chaque partie. Jour de 2 minutes, avec trois traces dont une vraie ; quand elle est lue, la nuit vient en 30 s au plus. Nuit d’une minute, avec une porte à défendre : l’Ombre chassée laisse un indice. Trois indices (chapeau, barbe, sabots) désignent une seule personne. On sonne la cloche 2 s, puis on reste 2 s à côté de la personne accusée. Une erreur : elle s’en va, des tomates volent, et le boss est plus fort.',
  convoi: 'Dame Coquille, un escargot géant, porte la taverne d’ouest en est. Une salade la fait avancer 17 s, elle garde une minute de réserve au plus. À moins de 210 px d’elle, l’équipe récupère 1,1 % de vie par seconde. Trois carrefours : la route tranquille, ou celle des coffres (deux coffres et deux embuscades). À bout, elle se cache 30 s et les monstres affluent. Au bout, le péage de Dame Barrière.',
  archives: 'Un labyrinthe d’étagères, différent à chaque partie et sans cul-de-sac. Quatre chapitres sont cachés parmi 30 étagères à fouiller (2 s à côté). Le catalogue, au milieu, donne deux fiches, puis une par chapitre rendu : le rayon, et l’objet posé sur l’étagère. Chaque rayon a ses mauvais livres : horreur (noir complet 12 s), voyages (crue 10 s, on marche au ralenti), cuisine (une vague de rats), bricolage (l’étagère tombe). Toutes les 3 minutes, des étagères glissent. Un chapitre à la fois par équipe.',
  bois: 'Il fait noir. Chaque héros voit à 150 px autour de lui, et on ne vise que ce qu’on voit ; ailleurs, on devine des yeux. Une torche ramassée ajoute 105 px à toute l’équipe pendant 24 s (60 s au plus avec plusieurs). À moins de 320 px, Ombeline ajoute 110 px à tous les héros, Claire Delune 45 px : les deux s’ajoutent, deux fois la même ne compte qu’une fois. Quatre lanternes à rallumer : 3 s à côté avec une torche, qui reste dedans. Une lanterne allumée éclaire à 330 px et soigne à moins de 220 px. Dans les donjons de cette carte, il fait clair.',
};
export const NOTE_DONJON: Record<DonjonId, string> = { biblio: 'Partout', volcan: 'Partout', arachnides: 'Partout', mine: 'Surtout en montagne, parfois au trône' };

/** Une règle écrite à la main, et l'extrait du code qui la prouve. Si l'extrait disparaît, la page ne sort pas : il faut relire la règle. */
export const ANCRES: [fichier: string, extrait: string, regle: string][] = [];
const A = (f: string, regle: string, ...l: string[]) => { for (const x of l) ANCRES.push([f, x, regle]); };
A('game', 'vagues : la première à 1:02, puis toutes les 66 s', 'wave: startAt + 62', 'g.wave = g.t + 66', '(8 + min * 1.4)');
A('game', 'chefs : à partir de 1:20, 2,5 % puis +0,5 % par minute, vie ×3,6, dégâts ×1,45, expérience ×4', 'T > 80', '(.025 + min * .005)', '(elite ? 3.6 : 1)', '(elite ? 1.45 : 1)', '(m.elite ? 4 : 1)', '(m.elite ? .9 : 1)');
A('game', 'costauds : premier à 1:44, un de plus toutes les 4 minutes, toutes les 48 s puis plus vite', ': 104', '1 + Math.floor(min / 4)', '48 - min * 2.6');
A('game', 'boss : un de plus à la fois tous les trois boss', '1 + Math.floor(g.bossN / 3)', "mal === 'horaires' ? 140 : BOSS_EVERY", 'cran >= 4 ? 30 : 0');
A('game', 'rythme d’apparition', 'Math.max(.13, .62 - min * .045)', '(act.length - 1) * .7', 'Math.min(132, cap');
A('game', 'monstres plus rapides : jusqu’à +40 %', 'Math.min(.4, age(g) / 2400)');
A('game', 'vitesse de l’équipe', '122 * ALLURE', 'Math.min(.6, teamMod', '? 1.25 : 1) * ((p.selle', '? 1.7 : 1) * (p.lent', '? .72 : 1) * (p.vent ? .84 : 1)');
A('game', 'rangs de l’équipe et laisse', '{ tank: 58, melee: 48, tireur: -14, soutien: -66 }', "d.role === 'tank' ? 105 : 150", '(h.repli ? .6 : .32)', 'h.max * .035');
A('game', 'retour des héros', 'RESPAWN * (1 - Math.min(.6, h.m.reveil)) * (aCran(g, 5) ? 1.3 : 1)');
A('ensemble', 'retour des héros, loin des monstres et sous bouclier', 'h.hp = h.max * .7; h.x = p.x', 'if (p.wipe) h.inv = BOUCLIER');
A('game', 'ramassage', "(k.k === 'dinde' ? 62 : 88)", 'healHero(g, h, h.max * .35)');
A('game', 'armure et esquive', 'Math.max(v * .5, v - arm)', 'Math.min(.5, h.m.esquive', '(m.vuln > 0 ? 1.3 : 1)');
A('game', 'critiques', 'rand(g) < .05 + h.m.crit', '(crit ? 2 : 1)');
A('game', 'timing parfait', '(ok ? 1.6 : 1)');
A('game', 'attaques prêtes plus tôt', '(1 - .05 * (L - 1)) * (1 - Math.min(.4, h.m.recharge ?? 0))');
A('game', 'niveau : 6 % de vie rendue', 'h.hp + h.max * .06)');
A('game', 'cartes : poids', '[1, 1, 1.7, 3.2, 6]', 'p.reroll >= 1');
A('game', 'coffres', '.16 + p.pity * .16', 'r < .15', 'r < .48', 'r < .72', 'r < .88', '34 + min * 7', '20 + min * 4');
A('game', 'raretés', 'r < .06 + luck * .08 + chance ? 2 : r < .28 + luck * .22 + chance * 2 ? 1 : 0', 'Math.min(1.5, g.t / 900) + (g.cran ?? 0) * .08');
A('game', 'sources et autels', 'g.t + 80', 'g.t + 95', 'h.bless = 22', 'h.haste = 22');
A('game', 'expérience à plusieurs', '(g.players.length - 1) * .4');
A('game', 'butin de boss', 't: 15, votes');
A('game', 'dindes', '? .35 : m.k ===', '.02 : .008');
A('events', 'boss de donjon : attaques spéciales plus fréquentes sous la moitié', 'RAGE_DONJON = .58');
A('events', 'événements', 'between(g, 70, 140) : between(g, 25, 40)', 'Math.max(e.next, 12) : 7', 'r < .2 ?', 'r < .8 ?', 'rand(g) < .3)', 'p.lent = .9', 'DT / 4 : -DT / 5');
A('portes', 'portes de donjon', 'between(g, 165, 200) : between(g, 105, 140)', 'rand(g) < .5', '.55 + .16 * team', 'histoire(g) ? 2 : PORTES_MAX');
A('donjon', 'donjons', 'L.att > RETARD', 'b.hp = b.max *= VIE_BOSS', 'givesLevels(g, p, 1)', "q.k === 'toile' ? .48 : .6");
A('donjon', 'butin de donjon', 'r < .2 ? 2 : r < .65 ? 1 : 0');
A('salles', 'règles des salles : une erreur coûte autour d’un tiers de la vie', 'volee: .34, lave: .1, wagon: .3, fil: .12', 'joueurs > 3 ? 1.12 : 1');
A('meteo', 'tempêtes', 'Math.max(20, 75 - g.t)', '(T ? 9 : 18) + Math.min(10, g.t / 60)', 'between(g, 52, 80) : between(g, 100, 140)', 'h.max * .03', 'vx * 1.14');
A('maitre', 'le dé du Maître', "? .76 : .9) ? 20", 'r < .16', 'PARAVENT = .6', '1 + .24 *', '1 + .16 *', 'givesLevels(g, p, 2)', 'c >= 3 || rand(g) < .4 ? 2 : 1');
A('table', 'contre le Maître', 'if (n === 1)', 'if (n < 8)', 'if (n < 14)', 'if (n < 20)', 'h.max * .3', '.2 + .29 * n', "'maitre' ? 1.1 : .75");
A('trone', 'le roi et ses pylônes', 'givesLevels(g, p, 3)', 'r: 2 })', 'SEUILS = [.7, .36], PAUSE = 11', '[120, 255]', 'm.stT = 3.3', '3 + l.length', 'givesLevels(g, p, 1)');
A('village', 'l’enquête et Jean-Loup Garou', 'JOUR = 120, NUIT = 60, SEUL = 900', 'COURT = 30', 'SONNE = 2', 'ACCUSE = 2', 'PORTE = 40', 'RANCUNE = [.18, .08]', 'm.stT = 3.2', 'givesLevels(g, p, 2)', 'r: 2 })', 'r: 1 })');
A('convoi', 'l’escorte et Dame Barrière', 'SALADE = 17, VENTRE = 60, PORTE_S = 3, SEUL_C = 960', 'ABRI_C = 210, SOIN_C = .011', 'CHAINE = 158, TIRE = .013, FOND = 30, CHOIX = 30', '4 + Math.round(age(g) / 60)', '16 + fonds * 6', 'h.max * .09', 'm.stT = 3.4', '? 7 : 11', '< m.max * .4 ? 3 : 2', 'givesLevels(g, p, 2)', 'r: 2 })', 'r: 1 })');
A('archives', 'les chapitres et l’Auteur', 'LIRE_ET = 2', 'GLISSE = 180, PREVU = 4, FICHE = 80, SEUL_A = 960', 'NOIR = 12, CRUE = 10', 'POSER = 1.1', 'D < 66', 'r: 84, dur: .7', 'Math.max(13, 27 - age(g) / 60)', 'seche(g, m, 3.2)', 'seche(g, m, 3.4)', 'V.pt = 15', 'givesLevels(g, p, 2)', 'r: 2 })', 'r: 1 })');
A('lumiere', 'ce qu’on voit dans le noir', 'LUEUR = 150, TORCHE = 105, AUBE = 120', 'VUE_OMBRE = 110, VUE_LUNE = 45, PORTEE_VUE = 320', 'R_LANTERNE = 330, R_BOUGIE = 205, R_LUCIOLE = 64', 'if (estDonjon(g.lieu))');
A('bois', 'les lanternes et l’Éteignoir', 'ALLUME = 3', 'PRES_BOUG = 68, RALLUME = 1.1', 'RONDE_B = 180, SEUL_B = 900', 'EBLOUI = 4.4', 'TORCHE_T = 24', 'TORCHE_MAX = 60', '< 220) for', 'dist(p, m) < 300', 'dist(h, m) < 156', 'porte.torche = 0', 'givesLevels(g, p, 2)', 'r: 2 })', 'r: 1 })');
A('ultimes', 'formes ultimes', 'ULT_PV = .25, ULT_FORCE = .2');
A('contrats', 'primes des contrats', 'or: 400, objet: 2', 'or: 300');
A('tombes', 'tombes d’amis', 'PRES_TOMBE = 105', '40 + 8 * Math.min(15');
