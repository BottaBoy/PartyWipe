// Données du jeu : héros, attaques, passifs, monstres, objets. Les réglages d'équilibrage sont ici.
import { LEGENDES } from './legendes';
export type HeroId = 'chevalier' | 'archere' | 'mage' | 'berserk' | 'pretre' | 'necro' | 'demoniste' | 'voleuse' | 'artificier' | 'paladine' | 'druide' | 'barde' | 'canin' | 'cuisiniere' | 'automate' | 'bibliothecaire' | 'duelliste' | 'mime' | 'vampire' | 'touriste' | 'mouton' | 'aventurier' | 'barbare' | 'ecchymose' | 'faucheuse' | 'prince' | 'soleil' | 'lune' | 'cavalier' | 'paysan' | 'roi' | 'arcaniste' | 'fee' | 'porteur' | 'armoire' | 'tatane' | 'ombeline' | 'beta' | 'ogre' | 'anna' | 'elfe' | 'pierre' | 'pirate' | 'momie' | 'voyante' | 'marionnette' | 'chatpitre' | 'gouteur' | 'sirene' | 'maillard';
export type Role = 'tank' | 'melee' | 'tireur' | 'soutien';
/** Bonus en proportion (0,15 = +15 %), sauf `armure` (points), `regen` (PV par seconde) et `esquive`, `crit` (chance). `invoc` : vie et dégâts des squelettes, démons et tourelles. `recharge` : attaques actives prêtes plus tôt. */
export interface Mods { pv: number; force: number; cadence: number; portee: number; vitesse: number; armure: number; crit: number; or: number; exp: number; soin: number; sorts: number; regen: number; reveil: number; aimant: number; esquive: number; invoc: number; recharge: number }
export type Mod = keyof Mods;
export const noMods = (): Mods => ({ pv: 0, force: 0, cadence: 0, portee: 0, vitesse: 0, armure: 0, crit: 0, or: 0, exp: 0, soin: 0, sorts: 0, regen: 0, reveil: 0, aimant: 0, esquive: 0, invoc: 0, recharge: 0 });

export interface HeroDef { id: HeroId; nom: string; classe: string; role: Role; roleNom: string; mot: string; pv: number; force: number; cadence: number; portee: number; armure: number; attire: number; shot?: ShotKind; skills: [SkillId, SkillId, SkillId]; visibles: PassiveId[]; /** Bonus discrets proposés à ce héros : seulement ceux qui servent son rôle */ stats: PassiveId[]; histoire: string; esquive?: number; /** Jamais dans un coffre ni une cage : il faut battre ce boss */ via?: MobId; /** Jamais dans un coffre non plus : il vient quand ces compteurs sont atteints (voir acces.ts) */ faut?: [string, number][]; /** Ne se gagne pas : on l'offre, avec un cadeau ou un code. Personne d'autre ne sait qu'il existe. */ offert?: boolean; /** Ce qui le rend unique, en une phrase */ don?: string }
export type ShotKind = 'fleche' | 'flamme' | 'boule' | 'os' | 'goutte' | 'crane' | 'braise' | 'epine' | 'encre' | 'livrevole' | 'fil' | 'malefice' | 'bombe' | 'dague' | 'boulon' | 'feuille' | 'note' | 'flammeche' | 'aiguille' | 'bouquin' | 'vache' | 'ame' | 'cri' | 'rayonvert' | 'faucille' | 'dard' | 'rayonsoleil' | 'lunule' | 'etincelle' | 'missile' | 'pollen' | 'chope' | 'godasse' | 'buste' | 'commode' | 'tomate' | 'rumeur' | 'poils' | 'tampon' | 'amende' | 'chut' | 'coeur' | 'boulette' | 'ombrette' | 'hou' | 'noyau' | 'facture' | 'rouage' | 'tartine' | 'bandelette' | 'carte' | 'bobine' | 'bulle' | 'flecheperdue' | 'ballecat' | 'bonbon' | 'piece' | 'postillon';

export const HEROES: Record<HeroId, HeroDef> = {
  chevalier: { id: 'chevalier', nom: 'Sire Cabosse', classe: 'Chevalier', role: 'tank', roleNom: 'Encaisse', mot: 'Pare tout, surtout avec la tête', histoire: 'A gagné douze tournois. En a perdu douze autres le même jour.', pv: 230, force: 15, cadence: 1.0, portee: 60, armure: 4, attire: 2, skills: ['garde', 'charge', 'cloche'], visibles: ['couronne', 'epee', 'ronces', 'ecus'], stats: ['os', 'cotte', 'biceps'] },
  archere: { id: 'archere', nom: 'Fléchette', classe: 'Archère', role: 'tireur', roleNom: 'Tire de loin', mot: 'Vise le genou, touche l’épaule', histoire: 'N’a jamais raté une vache dans un couloir. On lui a repris la vache.', pv: 105, force: 13, cadence: .72, portee: 235, armure: 0, attire: .9, shot: 'fleche', skills: ['tir', 'pluie', 'filet'], visibles: ['bandeau', 'fleches', 'chaussons', 'rebond'], stats: ['biceps', 'cafe', 'oeil'] },
  mage: { id: 'mage', nom: 'Pyrus', classe: 'Mage', role: 'tireur', roleNom: 'Brûle des groupes', mot: 'A déjà brûlé trois tavernes', histoire: 'La quatrième taverne lui fait payer d’avance.', pv: 90, force: 17, cadence: 1.25, portee: 205, armure: 0, attire: .9, shot: 'flamme', skills: ['feu', 'gel', 'foudre'], visibles: ['chapeau', 'baton', 'braises', 'flammeches'], stats: ['biceps', 'cafe', 'oeil', 'grimoire'] },
  berserk: { id: 'berserk', nom: 'Gudrun la Calme', classe: 'Berserk', role: 'melee', roleNom: 'Frappe fort de près', mot: 'N’est pas calme', histoire: 'A suivi un stage de méditation. Le stage est fermé.', pv: 175, force: 25, cadence: .95, portee: 70, armure: 2, attire: 1.1, skills: ['rage', 'saut', 'cri'], visibles: ['chapeau', 'hache', 'braises', 'gobelin'], stats: ['os', 'biceps', 'cafe', 'oeil'] },
  pretre: { id: 'pretre', nom: 'Frère Tisane', classe: 'Prêtre', role: 'soutien', roleNom: 'Soigne l’équipe', mot: 'Soigne tout à la camomille', histoire: 'Le roi avait une jambe cassée. Maintenant il a une jambe cassée et il dort bien.', pv: 120, force: 9, cadence: 1.15, portee: 180, armure: 0, attire: .8, shot: 'goutte', skills: ['the', 'benediction', 'ebouillante'], visibles: ['aureole', 'theiere', 'vapeur', 'theieres'], stats: ['os', 'grimoire', 'cafe'] },
  necro: { id: 'necro', nom: 'Mortimer', classe: 'Nécromancien', role: 'soutien', roleNom: 'Lève des squelettes', mot: 'Parle surtout à des squelettes', histoire: 'Les squelettes ne répondent pas. C’est ce qu’il aime chez eux.', pv: 100, force: 12, cadence: 1.1, portee: 195, armure: 0, attire: .8, shot: 'crane', skills: ['releve', 'malediction', 'drain'], visibles: ['couronneos', 'cranegeant', 'brume', 'cranes'], stats: ['biceps', 'cafe', 'grimoire'] },
  voleuse: { id: 'voleuse', nom: 'Violette Sans-Bruit', classe: 'Voleuse', role: 'melee', roleNom: 'Vise les plus gros', mot: 'La reine du braquage au royaume des sourds', histoire: 'A cambriolé le même château douze fois. Le roi lui laisse la clé sous le paillasson.', pv: 140, force: 14, cadence: 0.52, portee: 60, armure: 1, attire: 0.8, skills: ['dos', 'danse', 'fumigene'], visibles: ['capuche', 'surin', 'clous', 'couverts'], stats: ['biceps', 'cafe', 'oeil'], esquive: .12 },
  artificier: { id: 'artificier', nom: 'Barnabé Oups', classe: 'Artificier', role: 'tireur', roleNom: 'Tourelles et explosions', mot: 'A définitivement un permis pour ça', histoire: 'Le permis est en trois morceaux. Le bureau qui les donne aussi.', pv: 115, force: 14, cadence: 1.3, portee: 215, armure: 0, attire: 0.9, shot: 'bombe', skills: ['tourelle', 'mines', 'baril'], visibles: ['casque', 'calibre', 'braises', 'boulons'], stats: ['biceps', 'grimoire', 'outils'] },
  paladine: { id: 'paladine', nom: 'Dame Vertu', classe: 'Paladine', role: 'tank', roleNom: 'Encaisse et soigne', mot: 'A fait vœu de silence, et en parle beaucoup', histoire: 'Elle a aussi fait vœu de modestie. Elle le tient mieux que tout le monde.', pv: 210, force: 15, cadence: 1.1, portee: 64, armure: 4, attire: 1.8, skills: ['terresainte', 'hardi', 'jugement'], visibles: ['aureole', 'marteau', 'lumiere', 'ecus'], stats: ['os', 'cotte', 'biceps'] },
  druide: { id: 'druide', nom: 'Père Racine', classe: 'Druide', role: 'soutien', roleNom: 'Soigne et devient ours', mot: 'Prend racine dès qu’on l’attend', histoire: 'Se change en ours depuis vingt ans. Se rechange en homme depuis seulement dix-neuf.', pv: 140, force: 12, cadence: 1.0, portee: 185, armure: 1, attire: 0.9, shot: 'feuille', skills: ['ours', 'seve', 'racines'], visibles: ['bois', 'gland', 'ronces', 'abeilles'], stats: ['os', 'grimoire', 'fourrure'] },
  barde: { id: 'barde', nom: 'Fanfaron Bémol', classe: 'Barde', role: 'soutien', roleNom: 'Pousse toute l’équipe', mot: 'Joue faux, mais très fort', histoire: 'Interdit de chanson dans quatre royaumes. Le cinquième n’a pas encore entendu parler de lui.', pv: 118, force: 14, cadence: 0.95, portee: 190, armure: 0, attire: 0.8, shot: 'note', skills: ['ritournelle', 'bis', 'berceuse'], visibles: ['plumet', 'luth', 'tempo', 'notes'], stats: ['os', 'cafe', 'grimoire'] },
  demoniste: { id: 'demoniste', nom: 'Maître Clause', classe: 'Démoniste', role: 'tireur', roleNom: 'Paie en points de vie', mot: 'A lu les petites lignes trop tard', histoire: 'A signé pour la puissance absolue. En dessous, en tout petit : « prélevée chaque mois ».', pv: 125, force: 18, cadence: 1.2, portee: 205, armure: 0, attire: 0.9, shot: 'malefice', skills: ['diablotin', 'portail', 'demon'], visibles: ['cornes', 'fourche', 'braises', 'cranes'], stats: ['biceps', 'grimoire', 'clause'], via: 'belze', don: 'Ses attaques actives lui coûtent de la vie. Chaque ennemi vaincu lui en rend.' },
  canin: { id: 'canin', nom: 'Sieur Canin', classe: 'Chien de cour', role: 'melee', roleNom: 'Mord et rapporte', mot: 'Canis lupus familiaris, je vous prie', histoire: 'Marche sur deux pattes dès qu’on le regarde. A corrigé le testament du roi. Au crayon rouge.', pv: 162, force: 19, cadence: .66, portee: 60, armure: 1, attire: .9, skills: ['correction', 'rapporte', 'citation'], visibles: ['perruque', 'collier', 'bottines', 'puces'], stats: ['biceps', 'cafe', 'oeil'], esquive: .06 },
  cuisiniere: { id: 'cuisiniere', nom: 'Tallina Damuga', classe: 'Cuisinière', role: 'tank', roleNom: 'Encaisse et nourrit', mot: 'Personne ne meurt le ventre vide', histoire: 'A nourri trois armées avec une seule marmite. Les trois ont demandé une trêve, puis du rab.', pv: 225, force: 16, cadence: 1.05, portee: 64, armure: 3, attire: 1.9, skills: ['marmite', 'poele', 'platdujour'], visibles: ['toque', 'fonte', 'fumet', 'casseroles'], stats: ['os', 'cotte', 'grimoire'], via: 'golem' },
  automate: { id: 'automate', nom: 'Robertron', classe: 'Automate à vapeur', role: 'tireur', roleNom: 'Fait fondre les gros', mot: 'N’est pas anachronique', histoire: 'Forgé en l’an mille, d’après lui. Son grand-père était un moulin. Du côté de sa mère, des horloges.', pv: 112, force: 4.3, cadence: .3, portee: 225, armure: 1, attire: .9, skills: ['grandrayon', 'miroirs', 'purge'], visibles: ['cheminee', 'lentille', 'roulettes', 'engrenages'], stats: ['biceps', 'cafe', 'grimoire'], via: 'balourd', don: 'Son rayon frappe de plus en plus fort, jusqu’à la surchauffe.' },
  bibliothecaire: { id: 'bibliothecaire', nom: 'Heurmione Rangée', classe: 'Bibliothécaire', role: 'soutien', roleNom: 'Fait gagner de l’expérience', mot: 'MOINS DE BRUIT !', histoire: 'C’est elle qui crie le plus fort. Elle a lu tous les livres du royaume, et rangé les autres.', pv: 112, force: 12, cadence: 1.1, portee: 195, armure: 0, attire: .8, shot: 'bouquin', skills: ['ikoa', 'lecture', 'retard'], visibles: ['lorgnon', 'catalogue', 'tapis', 'livres'], stats: ['biceps', 'cafe', 'grimoire'], via: 'moine', don: 'Toute l’équipe gagne 10 % d’expérience en plus.' },
  duelliste: { id: 'duelliste', nom: 'Gontran d’Estoc', classe: 'Duelliste', role: 'melee', roleNom: 'Grandit à chaque duel', mot: 'En garde ! Non, attendez, je recommence', histoire: 'A gagné quatre-vingt-dix-neuf duels par forfait. Son salut dure onze minutes.', pv: 155, force: 20, cadence: .8, portee: 76, armure: 1, attire: 1.1, skills: ['duel', 'botte', 'riposte'], visibles: ['moustache', 'rapiere', 'talons', 'gants'], stats: ['os', 'biceps', 'cafe', 'oeil'], esquive: .06, don: 'Chaque duel gagné augmente ses dégâts de 3 % jusqu’à la fin de la partie.' },
  mime: { id: 'mime', nom: 'Firmin Lemur', classe: 'Mime', role: 'tank', roleNom: 'Encaisse en esquivant', mot: '(hausse les épaules)', histoire: '(montre une boîte. Il est dedans. Il cherche la porte.)', pv: 182, force: 15, cadence: 1, portee: 62, armure: 2, attire: 1.9, skills: ['mur', 'imitation', 'faitlemort'], visibles: ['beret', 'fleurmime', 'semelles', 'balles'], stats: ['os', 'biceps', 'grimoire'], esquive: .27, via: 'aragne', don: 'Esquive un coup sur quatre.' },
  // les héros secrets : ni coffre, ni cage, ni boss. Un indice, et c'est tout.
  vampire: { id: 'vampire', nom: 'Comte Globule', classe: 'Vampire de garde', role: 'melee', roleNom: 'Mord, puis soigne', mot: 'Fait des dons du sang. Enfin, il les collecte.', histoire: 'Médecin de nuit depuis quatre siècles. Ses patients repartent tous très pâles, et très légers.', pv: 165, force: 15, cadence: .85, portee: 62, armure: 1, attire: .95, skills: ['prise', 'transfusion', 'nuee'], visibles: ['miroirdoc', 'seringue', 'brume', 'roussettes'], stats: ['os', 'biceps', 'grimoire'], faut: [['nuit', 1]], don: 'Sa poche de sang se remplit quand il mord. S’il tombe avec une poche pleine, il la boit et se relève.' },
  touriste: { id: 'touriste', nom: 'Rose Ouelle', classe: 'Touriste venue de loin', role: 'tireur', roleNom: 'Tire et collectionne', mot: 'Dit venir de Bretagne. Personne n’a osé parler de son teint.', histoire: 'Trouve tout « typique ». A pris quatre cents photos du château, et deux habitants.', pv: 100, force: 13, cadence: .85, portee: 225, armure: 0, attire: .9, shot: 'rayonvert', skills: ['enlevement', 'crop', 'retourvache'], visibles: ['antennes', 'guidevoyage', 'bottespluie', 'soucoupes'], stats: ['biceps', 'cafe', 'oeil'], faut: [['cercle', 1]], don: 'Chaque espèce vaincue pendant la partie augmente ses dégâts de 1,5 %.' },
  mouton: { id: 'mouton', nom: 'Le Grand Mêêêchant Loup', classe: 'Mouton déguisé', role: 'melee', roleNom: 'Charge en troupeau', mot: 'Wouf. Enfin, bêê. Wouf !', histoire: 'Infiltré dans la meute depuis trois ans. Il mange de l’herbe « pour le transit ». Personne n’a posé de question.', pv: 170, force: 21, cadence: .8, portee: 62, armure: 2, attire: 1, skills: ['troupeau', 'hurlement', 'masque'], visibles: ['bonnetgm', 'griffescarton', 'ronces', 'cousins'], stats: ['os', 'biceps', 'cafe'], faut: [['loup', 60]], don: 'Les vrais loups l’attaquent en dernier. Ils le prennent pour un collègue.' },
  aventurier: { id: 'aventurier', nom: 'Indigo Jaune', classe: 'Aventurier', role: 'melee', roleNom: 'Fouette de loin', mot: 'N’a peur de rien, sauf des poules', histoire: 'A rapporté onze trésors au musée. Le musée a demandé qu’il arrête de rapporter aussi les pièges.', pv: 150, force: 17, cadence: .9, portee: 120, armure: 1, attire: 1, skills: ['claquement', 'rocher', 'musee'], visibles: ['chapeauneuf', 'fouetlong', 'sable', 'reliques'], stats: ['biceps', 'cafe', 'oeil'], faut: [['biblio', 1], ['volcan', 1], ['arachnides', 1]], don: 'Son fouet touche tout ce qui est devant lui. Les pièges des donjons lui font moitié moins mal.' },
  barbare: { id: 'barbare', nom: 'Orcan Izé', classe: 'Barbare organisé', role: 'melee', roleNom: 'Prépare de gros coups', mot: 'Détruit tout, mais dans l’ordre', histoire: 'A rasé un village en suivant le plan. Puis il a rendu les clés, et le balai.', pv: 215, force: 30, cadence: 1.3, portee: 72, armure: 3, attire: 1.2, skills: ['hachesvolee', 'planifie', 'reunion'], visibles: ['casque', 'niveau', 'cones', 'hachettes'], stats: ['os', 'biceps', 'cafe'], faut: [['gardien', 5]], don: 'Rien ne l’interrompt quand il prépare un coup, et il encaisse mieux pendant ce temps.' },
  ecchymose: { id: 'ecchymose', nom: 'Sire Ecchymose', classe: 'Chevalier noir', role: 'tank', roleNom: 'Encaisse et frappe', mot: 'Ce n’est qu’une égratignure', histoire: 'Garde un pont depuis vingt ans. Le pont est parti. Lui, non.', pv: 220, force: 17, cadence: 1.05, portee: 64, armure: 3, attire: 1.9, skills: ['gardenoire', 'chargenoire', 'glas'], visibles: ['corne', 'epeenoire', 'braises', 'ecus'], stats: ['os', 'cotte', 'biceps'], faut: [['noir', 10]], don: 'Plus il est blessé, plus il frappe fort. À zéro, il se bat encore 4 s : soignez-le à temps, et il reste debout.' },
  faucheuse: { id: 'faucheuse', nom: 'Blasphemouser Mockery', classe: 'Mort rouge', role: 'tireur', roleNom: 'Achève les blessés', mot: 'Rien de personnel. Vous êtes dans le carnet.', histoire: 'Est venue chercher quelqu’un au bal masqué. Est restée pour les petits fours.', pv: 105, force: 16, cadence: 1.05, portee: 200, armure: 0, attire: .85, shot: 'faucille', skills: ['moisson', 'visite', 'heure'], visibles: ['plumes', 'aiguiser', 'brume', 'sabliers'], stats: ['biceps', 'cafe', 'oeil'], faut: [['carnet', 1]], don: 'Chaque fois qu’un autre héros tombe, elle gagne 3 % de dégâts, douze fois au plus.' },
  prince: { id: 'prince', nom: 'Dragobert', classe: 'Prince dragon', role: 'tank', roleNom: 'Encaisse et brûle', mot: 'A mis son armure à l’envers', histoire: 'Héritier de quatorze montagnes d’or. N’en a trouvé aucune. Commence donc petit.', pv: 205, force: 17, cadence: 1, portee: 64, armure: 2, attire: 1.9, skills: ['souffledragon', 'envol', 'queue'], visibles: ['couronne', 'sceptre', 'braises', 'pieces'], stats: ['os', 'cotte', 'biceps'], faut: [['oeuf', 3]], don: 'L’or ramassé le fait grandir, avec de la vie en plus.' },
  // les dix héros de la 1.18 : neuf secrets, et un prêté par le Maître du Donjon
  soleil: { id: 'soleil', nom: 'Râ Dieuse', classe: 'Prêtresse du soleil', role: 'tireur', roleNom: 'Perce tout à midi', mot: 'Bronze même à l’ombre', histoire: 'A demandé au soleil de se lever plus tôt. Il a négocié : ce sera à midi, mais à fond.', pv: 98, force: 15, cadence: 1.15, portee: 210, armure: 0, attire: .9, shot: 'rayonsoleil', skills: ['coupdesoleil', 'midi', 'creme'], visibles: ['diademe', 'miroirsoleil', 'braises', 'petitssoleils'], stats: ['biceps', 'cafe', 'grimoire'], faut: [['tempetes', 8]], don: 'Son soleil monte en 40 s. À midi, ses tirs traversent tout pendant 6 s. Puis il se recouche.' },
  lune: { id: 'lune', nom: 'Claire Delune', classe: 'Somnambule', role: 'soutien', roleNom: 'Frappe, puis soigne', mot: 'Dort debout. Ne pas réveiller.', histoire: 'S’est endormie il y a neuf ans. Depuis, elle a traversé deux guerres et un mariage.', pv: 115, force: 11, cadence: 1, portee: 190, armure: 0, attire: .8, shot: 'lunule', skills: ['croissant', 'maree', 'facecachee'], visibles: ['bonnetnuit', 'veilleuse', 'chaussons', 'etoilesdumatin'], stats: ['os', 'grimoire', 'cafe'], faut: [['nuitnoire', 1]], don: 'Sa lune change toutes les 12 s. En croissant, elle frappe plus fort. Pleine, ses coups soignent l’équipe.' },
  cavalier: { id: 'cavalier', nom: 'Sieur Galopin', classe: 'Cavalier', role: 'melee', roleNom: 'Traverse au galop', mot: 'Le poney s’appelle Tonnerre', histoire: 'A commandé un destrier par courrier. Il a tout lu, sauf la taille.', pv: 185, force: 26, cadence: 1.2, portee: 78, armure: 2, attire: 1.1, skills: ['piste', 'joute', 'enselle'], visibles: ['panache', 'lancelongue', 'fers', 'mouches'], stats: ['os', 'biceps', 'cafe'], faut: [['quatrebords', 1]], don: 'Ne s’arrête jamais : il traverse les ennemis et revient. Plus il a d’élan, plus il frappe fort.' },
  paysan: { id: 'paysan', nom: 'Jacques Rie', classe: 'Paysan en colère', role: 'soutien', roleNom: 'Nourrit et se révolte', mot: 'Paie des impôts sur ses impôts', histoire: 'A demandé une baisse de la taille. On lui a envoyé quelqu’un de plus petit.', pv: 145, force: 14, cadence: 1, portee: 84, armure: 1, attire: 1, skills: ['semis', 'jacquerie', 'epouvantail'], visibles: ['chapeaupaille', 'beche', 'ronces', 'poussins'], stats: ['os', 'biceps', 'grimoire'], faut: [['escargot', 500]], don: 'Tous les 20 ennemis vaincus, un navet géant pousse. Le ramasser soigne toute l’équipe.' },
  roi: { id: 'roi', nom: 'Sa Suffisance Égo Iᵉʳ', classe: 'Roi pédant', role: 'tireur', roleNom: 'Donne des ordres', mot: 'Se bat très bien, par personne interposée', histoire: 'A gagné quatorze batailles sans quitter son fauteuil. Sire Mené, lui, y était.', pv: 110, force: 22, cadence: 1.1, portee: 230, armure: 0, attire: .9, skills: ['autravail', 'plusvite', 'protegezmoi'], visibles: ['couronne', 'decret', 'tapisrouge', 'portraits'], stats: ['biceps', 'cafe', 'grimoire'], faut: [['lions', 1]], don: 'Or +10 %. Il n’attaque jamais : Sire Mené, son chevalier fatigué, se bat à sa place. À bout, il s’assoit 6 s, puis repart en soupirant.' },
  arcaniste: { id: 'arcaniste', nom: 'Perlin Pinpin', classe: 'Arcaniste', role: 'tireur', roleNom: 'Lance deux fois', mot: 'Ce n’est pas un truc. C’est deux trucs.', histoire: 'A changé un prince en grenouille, puis la grenouille en prince. Pas le même.', pv: 95, force: 15, cadence: 1.1, portee: 215, armure: 0, attire: .9, shot: 'etincelle', skills: ['poudre', 'missiles', 'contretemps'], visibles: ['chapeaupointu', 'batontordu', 'etincelles', 'runes'], stats: ['biceps', 'cafe', 'grimoire'], via: 'maitre', don: 'Chaque attaque active allume une rune. À la troisième, le sort part deux fois.' },
  fee: { id: 'fee', nom: 'La Fée Néante', classe: 'Fée', role: 'soutien', roleNom: 'Soigne sans se lever', mot: 'S’en occupe demain', histoire: 'S’est penchée sur un berceau, une fois. Elle s’y est endormie.', pv: 105, force: 9, cadence: 1.4, portee: 185, armure: 0, attire: .8, shot: 'pollen', skills: ['baguette', 'debout', 'sieste'], visibles: ['couronnefleurs', 'baguettecuite', 'petitnuage', 'oreillers'], stats: ['os', 'grimoire', 'cafe'], faut: [['immobile', 1]], don: 'Elle dort sur son nuage. Plus elle s’est reposée, plus sa prochaine attaque active est forte.' },
  porteur: { id: 'porteur', nom: 'Nain Porte-Quoi', classe: 'Porteur', role: 'tireur', roleNom: 'Lance ce qu’il trouve', mot: 'Ça peut toujours servir', histoire: 'Porte le sac de tout le monde depuis trente ans. Personne ne lui a jamais demandé.', pv: 135, force: 19, cadence: 1.35, portee: 200, armure: 2, attire: 1, shot: 'chope', skills: ['enclume', 'videgrenier', 'caservir'], visibles: ['passoire', 'deuxiemesac', 'clous', 'bricabrac'], stats: ['os', 'biceps', 'cafe'], faut: [['pillage', 1]], don: 'Chaque coffre ouvert ajoute un objet plus lourd dans son sac : dégâts +4 %, vingt fois au plus.' },
  armoire: { id: 'armoire', nom: 'Norman Darmoire', classe: 'Armoire normande', role: 'tank', roleNom: 'Encaisse et range', mot: 'Chêne massif. Aucun regret.', histoire: 'Livré par erreur au front. Le bon de retour est dedans, quelque part.', pv: 260, force: 14, cadence: 1.3, portee: 60, armure: 5, attire: 2, skills: ['grincement', 'battantes', 'rangement'], visibles: ['corniche', 'poignee', 'cales', 'cintres'], stats: ['os', 'cotte', 'biceps'], faut: [['coffre', 8]], don: 'Toutes les 40 s, un héros qui allait tomber est rangé dedans, à l’abri pendant 4 s.' },
  tatane: { id: 'tatane', nom: 'Frère Tatane', classe: 'Moine bagarreur', role: 'melee', roleNom: 'Enchaîne les coups', mot: 'Tend l’autre joue. Avec le pied.', histoire: 'Frère Tisane a la patience. Il fallait bien que quelqu’un prenne le reste.', pv: 150, force: 9, cadence: .38, portee: 58, armure: 1, attire: 1, skills: ['sandales', 'retourne', 'equilibre'], visibles: ['bandeausage', 'semelleplomb', 'claquettes', 'chapelet'], stats: ['os', 'biceps', 'cafe', 'oeil'], esquive: .06, faut: [['tisanes', 1]], don: 'Chaque coup fait monter son combo, et ses dégâts. Touché, il en perd la moitié.' },
  ombeline: { id: 'ombeline', nom: 'Ombeline Portée', classe: 'Ombre à son compte', role: 'soutien', roleNom: 'Fait voir plus loin', mot: 'Juste derrière vous', histoire: 'Grattait aux portes d’un petit village, la nuit. Un soir, on lui a ouvert. Elle n’avait rien préparé.', pv: 108, force: 12, cadence: 1.05, portee: 195, armure: 0, attire: .7, shot: 'ombrette', skills: ['ombreportee', 'extinction', 'chinoises'], visibles: ['voilette', 'ombrelle', 'traine', 'yeuxronds'], stats: ['os', 'grimoire', 'oeil'], faut: [['ombre', 5]], don: 'Dans le noir, tout le monde voit bien plus loin près d’elle. Et un coup sur trois, son ombre frappe aussi, dans le dos.' },
  // les treize de la 1.28. Le premier ne se gagne pas : il s'offre, à ceux qui ont essayé le jeu avant les autres.
  beta: { id: 'beta', nom: 'Sire Bêta', classe: 'Ébauche', role: 'melee', roleNom: 'Bugue au bon moment', mot: 'N’est pas fini. Se bat quand même.', histoire: 'Le dessinateur est parti déjeuner au milieu du bras gauche. Il a dit qu’il revenait. C’était en version zéro virgule un.', pv: 168, force: 18, cadence: .82, portee: 66, armure: 2, attire: 1.1, skills: ['bugconnu', 'correctif', 'versionfinale'], visibles: ['crayon', 'gommeepee', 'cones', 'taches'], stats: ['os', 'biceps', 'cafe'], offert: true, don: 'Un coup sur six bugue : il part en double, il devient géant, ou il traverse tout le monde. Et plus l’équipe monte de niveau, plus il est colorié.' },
  ogre: { id: 'ogre', nom: 'Ogrégoire', classe: 'Ogre', role: 'tank', roleNom: 'Encaisse et avale', mot: 'Mange de tout. Surtout de tout.', histoire: 'Invité à un buffet. A mangé le buffet. Norman Darmoire garde ses distances.', pv: 275, force: 18, cadence: 1.2, portee: 66, armure: 3, attire: 2, skills: ['atable', 'rot', 'ventre'], visibles: ['bavoir', 'gigot', 'fumet', 'couverts'], stats: ['os', 'cotte', 'biceps'], faut: [['dindes', 1]], don: 'Toutes les 12 s, il avale un petit monstre et en prend le goût : piquant, il brûle ; glacé, il ralentit ; croquant, il s’endurcit ; sucré, il s’énerve.' },
  anna: { id: 'anna', nom: 'Anna Chronique', classe: 'Voyageuse du temps', role: 'tireur', roleNom: 'Tire deux fois', mot: 'Pour elle, c’est toujours mardi', histoire: 'A déjà vu la fin de cette partie. Fait une drôle de tête.', pv: 100, force: 12.5, cadence: .98, portee: 215, armure: 0, attire: .9, shot: 'rouage', skills: ['dejavu', 'rembobinage', 'grillepain'], visibles: ['lunettesvapeur', 'remontoir', 'chaussons', 'horloges'], stats: ['biceps', 'cafe', 'grimoire'], faut: [['visites', 7]], don: 'Celle qu’elle était il y a 4 s la suit partout, et refait tous ses tirs, moitié moins fort.' },
  elfe: { id: 'elfe', nom: 'Elfonse Danlanuit', classe: 'Elfe de la nuit', role: 'melee', roleNom: 'Surprend chaque ennemi', mot: 'Vous n’êtes pas prêts !', histoire: 'Lui non plus : il lui manque une chaussure. Il la cherche depuis dix mille ans.', pv: 148, force: 10, cadence: .62, portee: 64, armure: 1, attire: 1, skills: ['pasprets', 'chouette', 'dixmille'], visibles: ['boucles', 'doublelame', 'chaussure', 'feuillesnuit'], stats: ['os', 'biceps', 'cafe', 'oeil'], esquive: .08, faut: [['pigeon', 40]], don: 'Son premier coup sur chaque ennemi fait trois fois plus mal. Alors il change tout le temps de cible. Chaque coup le soigne un peu.' },
  pierre: { id: 'pierre', nom: 'Pierre Kiroule', classe: 'Golem de campagne', role: 'tank', roleNom: 'Encaisse, puis roule', mot: 'N’amasse pas mousse. Enfin, si. Un peu.', histoire: 'Est descendu d’une colline en 1102. N’a toujours pas trouvé le frein.', pv: 262, force: 16, cadence: 1.3, portee: 62, armure: 5, attire: 2, skills: ['boulet', 'eboulis', 'mousse'], visibles: ['nid', 'poingcaillou', 'ronces', 'cailloux'], stats: ['os', 'cotte', 'biceps'], faut: [['gargouille', 50]], don: 'À l’arrêt, sa mousse pousse et protège l’équipe. En marche, il roule et écrase ce qu’il touche, mais il la perd.' },
  pirate: { id: 'pirate', nom: 'Capitaine Barbe-à-Papa', classe: 'Pirate en sucre', role: 'tank', roleNom: 'Encaisse et colle', mot: 'A peur de l’eau. Il fond.', histoire: 'A écumé les sept mers, depuis la plage. L’équipage ramait, il criait. De loin.', pv: 228, force: 17, cadence: 1.02, portee: 66, armure: 3, attire: 1.9, skills: ['abordage', 'filbarbe', 'bordee'], visibles: ['gaufrette', 'crochetsucre', 'bouee', 'bonbons'], stats: ['os', 'cotte', 'biceps'], faut: [['magot', 1]], don: 'Qui le frappe de près reste collé 2 s dans sa barbe.' },
  momie: { id: 'momie', nom: 'Ramsès Miettes', classe: 'Momie', role: 'soutien', roleNom: 'Soigne avec ses bandes', mot: 'S’effiloche un peu. C’est de famille.', histoire: 'Pharaon pendant onze jours. Emballé depuis trois mille ans. Il garde le ticket.', pv: 172, force: 12, cadence: 1, portee: 185, armure: 1, attire: .9, shot: 'bandelette', skills: ['bandages', 'emballe', 'sarcophage'], visibles: ['nemes', 'ankh', 'sable', 'scarabees'], stats: ['os', 'grimoire', 'cafe'], faut: [['tombeau', 10]], don: 'Il soigne tout seul, avec ses propres bandelettes. Plus il en donne, plus il est rapide, et fragile. Elles repoussent peu à peu.' },
  voyante: { id: 'voyante', nom: 'Eva Savoir', classe: 'Voyante', role: 'soutien', roleNom: 'Prédit, puis soigne', mot: 'Savait que vous alliez lire ça', histoire: 'A prédit la pluie, la guerre et le dessert. Elle avait raison pour le dessert.', pv: 108, force: 12, cadence: 1.05, portee: 195, armure: 0, attire: .8, shot: 'carte', skills: ['bouledecristal', 'tirage', 'jelesavais'], visibles: ['turban', 'pendule', 'brume', 'cartes'], stats: ['os', 'grimoire', 'oeil'], faut: [['parfaites', 1]], don: 'Elle annonce quel ennemi va tomber. S’il tombe dans les 8 s, toute l’équipe est soignée.' },
  marionnette: { id: 'marionnette', nom: 'Marion Nette', classe: 'Marionnettiste', role: 'soutien', roleNom: 'Recrute en face', mot: 'Tout ne tient qu’à un fil. Elle en a douze.', histoire: 'Son dernier spectacle a eu trois rappels et une évasion. Les pantins ont été repris.', pv: 112, force: 12.5, cadence: 1.08, portee: 190, armure: 0, attire: .8, shot: 'bobine', skills: ['ficelle', 'guignol', 'rideau'], visibles: ['chignon', 'croisillon', 'talons', 'pantins'], stats: ['os', 'grimoire', 'biceps'], faut: [['cage', 3]], don: 'Toutes les 25 s, un ennemi se retrouve au bout de ses fils et se bat pour l’équipe pendant 10 s.' },
  chatpitre: { id: 'chatpitre', nom: 'Le Chat Pitre', classe: 'Chat bouffon', role: 'melee', roleNom: 'Retombe sur ses pattes', mot: 'Neuf vies, et aucune sérieuse', histoire: 'Bouffon du roi jusqu’au jour où le roi a ri. On n’avait pas prévu la suite.', pv: 135, force: 15, cadence: .56, portee: 58, armure: 0, attire: 1.05, skills: ['jonglage', 'entrechat', 'grimace'], visibles: ['grelots', 'marotte', 'bottines', 'souris'], stats: ['biceps', 'cafe', 'oeil'], esquive: .08, faut: [['chienetchat', 1]], don: 'Il a neuf vies. Quand il tombe, il se relève aussitôt, avec un peu moins de vie à chaque fois.' },
  gouteur: { id: 'gouteur', nom: 'Jean Goûte', classe: 'Goûteur du roi', role: 'tank', roleNom: 'Encaisse mal en point', mot: 'Ça manque de sel. Et d’antidote.', histoire: 'A tout testé avant les autres. Vit toujours. Surprise générale.', pv: 205, force: 17, cadence: 1, portee: 64, armure: 2, attire: 1.9, skills: ['recrache', 'bouchee', 'plat'], visibles: ['serviette', 'louche', 'fumet', 'fioles'], stats: ['os', 'cotte', 'grimoire'], faut: [['dinde', 60]], don: 'Moins il lui reste de vie, moins les coups lui font mal : jusqu’à 75 % de dégâts en moins.' },
  sirene: { id: 'sirene', nom: 'Sire Ène', classe: 'Chevalier-sirène', role: 'soutien', roleNom: 'Soigne sur son passage', mot: 'Le chevalier est dans son bain', histoire: 'Mi-homme, mi-poisson, mi-baignoire. Il n’a jamais été bon en fractions.', pv: 158, force: 13, cadence: 1.08, portee: 180, armure: 2, attire: 1, shot: 'bulle', skills: ['vague', 'chant', 'bainmoussant'], visibles: ['corail', 'trident', 'tapisbain', 'canards'], stats: ['os', 'grimoire', 'cafe'], faut: [['manchot', 120]], don: 'Sa baignoire fuit : là où il est passé, l’eau soigne l’équipe, et les ennemis glissent.' },
  maillard: { id: 'maillard', nom: 'Colin Maillard', classe: 'Archer aux yeux bandés', role: 'tireur', roleNom: 'Tire au hasard, et fort', mot: 'La partie est finie depuis six ans. Personne ne lui a dit.', histoire: 'Joue à colin-maillard depuis l’enfance. Les autres sont rentrés dîner. Il cherche encore.', pv: 104, force: 15.5, cadence: .86, portee: 230, armure: 0, attire: .9, shot: 'flecheperdue', skills: ['chaudfroid', 'attrape', 'untroissoleil'], visibles: ['bandeaubrode', 'arcnoue', 'chaussons', 'rebond'], stats: ['biceps', 'cafe', 'oeil'], faut: [['flechette', 600]], don: 'Ses flèches partent sur n’importe qui. Elles frappent fort, et rebondissent deux fois.' },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];
export const BASE_HEROES: HeroId[] = ['chevalier', 'archere', 'mage'];
/** Ceux qu'on trouve dans les coffres et les cages */
export const HEROS_COFFRES: HeroId[] = HERO_IDS.filter((h) => !HEROES[h].via && !HEROES[h].faut && !HEROES[h].offert);
/** Ceux dont ce joueur a entendu parler : tous, sauf ceux qu'on ne fait qu'offrir et qu'il n'a pas reçus */
export const connus = (a: (h: HeroId) => boolean): HeroId[] => HERO_IDS.filter((h) => !HEROES[h].offert || a(h));
/** Ceux qui viennent d'eux-mêmes, quand on a fait ce qu'il fallait */
export const SECRETS: HeroId[] = HERO_IDS.filter((h) => HEROES[h].faut);
/** Ceux qu'on gagne en battant ce boss une première fois */
export const heroDe = (k: MobId): HeroId[] => HERO_IDS.filter((h) => HEROES[h].via === k);
/** Seul, cinq héros. À plusieurs, huit joueurs et huit héros en tout. */
export const MAX_SOLO = 5, MAX_HEROES = 8, MAX_PLAYERS = 8, /** Places pour regarder, en plus des joueurs */ MAX_SPECTATEURS = 4, RESPAWN = 20, MAX_SKILL_LVL = 5, MAX_PASSIVE_LVL = 5;
/** Héros au plus dans chaque équipe, quand il y en a n : cinq seul, trois à deux ou à trois, deux de quatre à sept, un à huit */
export const herosMax = (n: number): number => n < 2 ? MAX_SOLO : Math.min(3, Math.ceil(MAX_HEROES / n));
/** Et pour toutes ces équipes ensemble */
export const tableMax = (n: number): number => Math.min(MAX_HEROES, Math.max(1, n) * herosMax(n));

export type SkillId = 'garde' | 'charge' | 'cloche' | 'tir' | 'pluie' | 'filet' | 'feu' | 'gel' | 'foudre' | 'rage' | 'saut' | 'cri' | 'the' | 'benediction' | 'ebouillante' | 'releve' | 'malediction' | 'drain'
  | 'diablotin' | 'portail' | 'demon' | 'dos' | 'danse' | 'fumigene' | 'tourelle' | 'mines' | 'baril' | 'terresainte' | 'hardi' | 'jugement' | 'ours' | 'seve' | 'racines' | 'ritournelle' | 'bis' | 'berceuse'
  | 'correction' | 'rapporte' | 'citation' | 'marmite' | 'poele' | 'platdujour' | 'grandrayon' | 'miroirs' | 'purge' | 'ikoa' | 'lecture' | 'retard' | 'duel' | 'botte' | 'riposte' | 'mur' | 'imitation' | 'faitlemort'
  | 'prise' | 'transfusion' | 'nuee' | 'enlevement' | 'crop' | 'retourvache' | 'troupeau' | 'hurlement' | 'masque' | 'claquement' | 'rocher' | 'musee' | 'hachesvolee' | 'planifie' | 'reunion' | 'gardenoire' | 'chargenoire' | 'glas' | 'moisson' | 'visite' | 'heure' | 'souffledragon' | 'envol' | 'queue'
  | 'coupdesoleil' | 'midi' | 'creme' | 'croissant' | 'maree' | 'facecachee' | 'piste' | 'joute' | 'enselle' | 'semis' | 'jacquerie' | 'epouvantail' | 'autravail' | 'plusvite' | 'protegezmoi' | 'poudre' | 'missiles' | 'contretemps' | 'baguette' | 'debout' | 'sieste' | 'enclume' | 'videgrenier' | 'caservir' | 'grincement' | 'battantes' | 'rangement' | 'sandales' | 'retourne' | 'equilibre' | 'ombreportee' | 'extinction' | 'chinoises'
  | 'bugconnu' | 'correctif' | 'versionfinale' | 'atable' | 'rot' | 'ventre' | 'dejavu' | 'rembobinage' | 'grillepain' | 'pasprets' | 'chouette' | 'dixmille' | 'boulet' | 'eboulis' | 'mousse' | 'abordage' | 'filbarbe' | 'bordee' | 'bandages' | 'emballe' | 'sarcophage' | 'bouledecristal' | 'tirage' | 'jelesavais' | 'ficelle' | 'guignol' | 'rideau' | 'jonglage' | 'entrechat' | 'grimace' | 'recrache' | 'bouchee' | 'plat' | 'vague' | 'chant' | 'bainmoussant' | 'chaudfroid' | 'attrape' | 'untroissoleil';
export interface SkillDef { id: SkillId; hero: HeroId; nom: string; cd: number; reach: number; texte: string; blague: string; besoin: 'ennemi' | 'blesse' | 'mort' }
const S = (id: SkillId, hero: HeroId, nom: string, cd: number, reach: number, texte: string, blague: string, besoin: SkillDef['besoin'] = 'ennemi'): SkillDef => ({ id, hero, nom, cd, reach, texte, blague, besoin });
export const SKILLS: Record<SkillId, SkillDef> = {
  garde: S('garde', 'chevalier', 'Garde', 11, 150, 'Protège toute l’équipe et repousse les voisins.', 'Avec la tête, si besoin.'),
  charge: S('charge', 'chevalier', 'Charge', 9, 190, 'Fonce en ligne droite et bouscule tout.', 'Le cheval a démissionné.'),
  cloche: S('cloche', 'chevalier', 'Coup de cloche', 14, 115, 'Assomme les ennemis autour.', 'La cloche, c’est le casque.'),
  tir: S('tir', 'archere', 'Tir perçant', 7, 300, 'Une flèche qui traverse tout le monde.', 'Et parfois une vache.'),
  pluie: S('pluie', 'archere', 'Pluie de flèches', 12, 270, 'Arrose une zone de flèches.', 'Prévoir un parapluie.'),
  filet: S('filet', 'archere', 'Filet de pêche', 13, 240, 'Immobilise un groupe.', 'Sent encore la truite.'),
  feu: S('feu', 'mage', 'Boule de feu', 8, 270, 'Explose sur le groupe le plus serré.', 'Les tavernes s’en souviennent.'),
  gel: S('gel', 'mage', 'Gel', 13, 135, 'Gèle les ennemis proches.', 'Il a oublié le sort du dégel.'),
  foudre: S('foudre', 'mage', 'Foudre', 10, 300, 'Frappe le plus gros, puis rebondit.', 'Tombe sur le plus gros. En principe.'),
  rage: S('rage', 'berserk', 'Tourbillon', 8, 85, 'Tourne sur place et tranche autour.', 'Ne pas lui parler pendant.'),
  saut: S('saut', 'berserk', 'Saut écrasant', 11, 215, 'Retombe sur un groupe.', 'L’atterrissage n’est pas prévu.'),
  cri: S('cri', 'berserk', 'Cri de guerre', 16, 200, 'Toute l’équipe frappe plus vite.', 'Elle voulait juste du sel.'),
  the: S('the', 'pretre', 'Tisane', 10, 220, 'Soigne toute l’équipe.', 'Camomille, miel, et on n’en parle plus.', 'blesse'),
  benediction: S('benediction', 'pretre', 'Bénédiction', 15, 220, 'L’équipe et les alliés proches frappent plus fort.', 'Valable aussi sur le pain.'),
  ebouillante: S('ebouillante', 'pretre', 'Eau bouillante', 10, 210, 'Laisse une flaque brûlante.', 'Infuser trois minutes.'),
  releve: S('releve', 'necro', 'Relève-toi', 14, 260, 'Appelle des squelettes amis. Plus nombreux et plus forts à chaque niveau.', 'Ils avaient piscine.'),
  malediction: S('malediction', 'necro', 'Malédiction', 13, 230, 'Les ennemis touchés subissent plus de dégâts.', 'Et leurs tartines tombent mal.'),
  drain: S('drain', 'necro', 'Siphon', 10, 200, 'Vole la vie de trois ennemis.', 'Avec une paille.'),
  diablotin: S('diablotin', 'demoniste', 'Diablotin', 9, 290, 'Un petit démon fonce sur l’ennemi et explose.', 'Il est payé à la mission.'),
  portail: S('portail', 'demoniste', 'Portail', 14, 260, 'Aspire les ennemis en un seul point.', 'Sens unique. C’était écrit en petit.'),
  demon: S('demon', 'demoniste', 'Invocation', 24, 270, 'Un démon reste sur place 15 s et lance des boules de feu.', 'Il facture aussi le déplacement.'),
  dos: S('dos', 'voleuse', 'Dans le dos', 8, 240, 'Apparaît derrière le plus gros et frappe très fort.', '« Surprise ! », dit-elle. Trop tôt.'),
  danse: S('danse', 'voleuse', 'Danse des dagues', 8, 150, 'Lance des dagues tout autour d’elle.', 'Le ramassage n’est pas compris.'),
  fumigene: S('fumigene', 'voleuse', 'Fumigène', 15, 150, 'Toute l’équipe esquive dans la fumée. Les ennemis ralentissent.', 'Elle tousse. Tout le monde l’entend.'),
  tourelle: S('tourelle', 'artificier', 'Tourelle', 15, 250, 'Pose une tourelle qui tire toute seule.', 'Elle reconnaît les amis. En général.'),
  mines: S('mines', 'artificier', 'Mines', 11, 190, 'Sème des mines qui explosent au passage.', 'Il a noté où. Puis perdu la note.'),
  baril: S('baril', 'artificier', 'Baril farceur', 14, 240, 'Attire les ennemis, puis explose.', 'Marqué « fromage » sur le côté.'),
  terresainte: S('terresainte', 'paladine', 'Terre sainte', 14, 150, 'Une zone de lumière soigne l’équipe et brûle les ennemis pendant 5 s.', 'Merci de s’essuyer les pieds.'),
  hardi: S('hardi', 'paladine', 'Hardis !', 15, 190, 'Toute l’équipe gagne de l’armure.', 'Son vœu de silence a une exception.'),
  jugement: S('jugement', 'paladine', 'Jugement', 10, 230, 'Un marteau tombe du ciel. Plus fort sur les blessés.', 'Pas d’appel possible.'),
  ours: S('ours', 'druide', 'Forme d’ours', 14, 190, 'Charge et devient ours 3 s : plus solide, frappe tout devant lui.', 'Ne pas lui proposer de miel.'),
  seve: S('seve', 'druide', 'Sève', 11, 220, 'Soigne toute l’équipe petit à petit.', 'Colle un peu.', 'blesse'),
  racines: S('racines', 'druide', 'Racines', 12, 250, 'Cloue les ennemis au sol 1 s et les blesse un peu.', 'Il leur a pourtant demandé gentiment.'),
  ritournelle: S('ritournelle', 'barde', 'Ritournelle', 14, 230, 'Toute l’équipe marche et attaque plus vite.', 'Impossible à oublier. Hélas.'),
  bis: S('bis', 'barde', 'Bis !', 19, 230, 'Les autres attaques de l’équipe se rechargent plus tôt.', 'Personne ne l’avait demandé.'),
  berceuse: S('berceuse', 'barde', 'Berceuse', 16, 140, 'Endort les ennemis proches, qui prennent plus de dégâts.', 'Le barde bâille aussi.'),
  correction: S('correction', 'canin', 'Correction', 9, 170, 'Mord le plus gros : il perd son armure et prend plus de dégâts.', 'Il a aussi repris sa grammaire.'),
  rapporte: S('rapporte', 'canin', 'Rapporte !', 12, 230, 'File chercher or et expérience au loin, et bouscule tout au passage.', 'Il préfère « restituer ».'),
  citation: S('citation', 'canin', 'Citation Canine Latine', 15, 140, 'Les ennemis proches fuient, morts d’ennui.', 'Avec les notes de bas de page.'),
  marmite: S('marmite', 'cuisiniere', 'Marmite', 14, 170, 'Soigne l’équipe autour pendant 6 s. Le surplus devient un bouclier.', 'Il y a du rab. Il y a toujours du rab.'),
  poele: S('poele', 'cuisiniere', 'Coup de poêle', 10, 120, 'Assomme devant elle, et renvoie les projectiles pendant 2 s.', 'Bien chauffer avant.'),
  platdujour: S('platdujour', 'cuisiniere', 'Plat du jour', 16, 200, 'Un bonus au hasard pour l’équipe : dégâts, armure ou vitesse. Au bon moment, deux.', 'C’est celui d’hier.'),
  grandrayon: S('grandrayon', 'automate', 'Grand rayon', 10, 290, 'Balaie tout devant lui avec son laser.', 'Une bougie, mais très motivée.'),
  miroirs: S('miroirs', 'automate', 'Miroirs', 15, 240, 'Trois miroirs se renvoient le laser pendant 5 s.', 'La reine se coiffe à l’aveugle.'),
  purge: S('purge', 'automate', 'Purge de vapeur', 12, 115, 'Repousse et ralentit autour. Pendant quelques secondes, il ne surchauffe plus.', 'Comme toutes les bouilloires du royaume.'),
  ikoa: S('ikoa', 'bibliothecaire', 'Bibliothèque Ikoa', 11, 250, 'Fait tomber une bibliothèque sur les ennemis. Elle les assomme.', 'Il restait une vis. Elle n’a rien dit.'),
  lecture: S('lecture', 'bibliothecaire', 'Salle de lecture', 17, 200, 'Un cercle où chaque ennemi vaincu donne bien plus d’expérience.', 'Chuchotez. Même en mourant.'),
  retard: S('retard', 'bibliothecaire', 'Retard de prêt', 13, 290, 'Marque le plus gros : une amende en expérience s’il tombe à temps.', 'Le livre était dû en 1187.'),
  duel: S('duel', 'duelliste', 'Duel', 15, 230, 'Provoque le plus gros. Chaque duel gagné le rend plus fort jusqu’à la fin de la partie.', 'Le salut compte dans le temps.'),
  botte: S('botte', 'duelliste', 'Botte secrète', 9, 135, 'Trois estocades en ligne. La dernière fait très mal.', 'Secrète, jusqu’à ce qu’il l’annonce.'),
  riposte: S('riposte', 'duelliste', 'Riposte', 11, 140, 'Pare le prochain coup et le rend, en bien pire.', '« Je vous en prie, après moi. »'),
  mur: S('mur', 'mime', 'Mur invisible', 13, 180, 'Bloque les monstres et leurs tirs. Ceux qui chargent s’assomment dessus.', '(tapote le mur. Il est solide.)'),
  imitation: S('imitation', 'mime', 'Imitation', 12, 230, 'Refait la dernière attaque active de l’équipe, en un peu moins fort.', '(le même geste. En mieux, selon lui.)'),
  faitlemort: S('faitlemort', 'mime', 'Fait le mort', 15, 210, 'Fonce sur les monstres, attire tout, esquive tout, puis les repousse.', '(ouvre un œil. Le referme.)'),
  // ---------- les huit héros secrets
  prise: S('prise', 'vampire', 'Prise de sang', 8, 165, 'Mord le plus gros, se soigne et remplit sa poche.', 'Vous ne sentirez rien. Lui, si.'),
  transfusion: S('transfusion', 'vampire', 'Transfusion', 13, 220, 'Vide sa poche pour soigner les trois plus blessés. Plus elle est pleine, mieux ça soigne.', 'Groupe universel, enfin il croit.', 'blesse'),
  nuee: S('nuee', 'vampire', 'Nuée', 12, 240, 'Devient chauves-souris pendant 2 s : intouchable, il mord tout sur son passage.', 'La cape reste au vestiaire.'),
  enlevement: S('enlevement', 'touriste', 'Enlèvement', 12, 280, 'Une soucoupe soulève un groupe, puis le lâche.', 'Photo souvenir comprise.'),
  crop: S('crop', 'touriste', 'Rond dans l’herbe', 16, 220, 'Un grand dessin au sol. Dedans, l’équipe frappe plus fort.', 'Très local. Du local d’ailleurs.'),
  retourvache: S('retourvache', 'touriste', 'Retour à l’envoyeur', 11, 280, 'Fait tomber une vache sur le groupe le plus serré.', 'C’est celle de Fléchette. Elle la cherchait.'),
  troupeau: S('troupeau', 'mouton', 'Le troupeau', 12, 270, 'Cinq moutons chargent en ligne et bousculent tout.', 'Des cousins. Ils ne disent rien.'),
  hurlement: S('hurlement', 'mouton', 'Hurlement', 15, 150, 'Un bêlement terrible. Les monstres, gênés, s’arrêtent et prennent plus de dégâts.', 'La pleine lune n’a pas répondu.'),
  masque: S('masque', 'mouton', 'Bas les masques', 16, 110, 'Jette son costume et mord très vite pendant 4 s.', 'Tout le monde savait.'),
  claquement: S('claquement', 'aventurier', 'Grand claquement', 11, 185, 'Un coup de fouet qui ramène les monstres devant lui.', 'Le chapeau revient aussi. Parfois.'),
  rocher: S('rocher', 'aventurier', 'Le gros rocher', 14, 300, 'Une boule de pierre roule tout droit et écrase tout.', 'Il court devant, par habitude.'),
  musee: S('musee', 'aventurier', 'Sa place est au musée', 17, 230, 'Pose une relique piégée : elle attire les monstres et leur tire dessus.', 'Remplacer par un sac de sable. Vite.'),
  hachesvolee: S('hachesvolee', 'barbare', 'Haches à la volée', 11, 150, 'Des haches se plantent autour de lui, puis reviennent en tranchant.', 'Il les range par taille. Après.'),
  planifie: S('planifie', 'barbare', 'Coup planifié', 12, 175, 'Prépare un immense coup devant lui. Appris chez Sire Aubergine.', 'Prévu de 14 h 02 à 14 h 03.'),
  reunion: S('reunion', 'barbare', 'Réunion de chantier', 14, 220, 'Prépare un saut, puis retombe sur un groupe et l’assomme.', 'Ordre du jour : vous.'),
  gardenoire: S('gardenoire', 'ecchymose', 'Garde noire', 13, 130, 'Encaisse tout pendant 2 s, puis le rend d’un coup autour de lui.', '« Encore ! », dit-il. Personne ne sait à qui.'),
  chargenoire: S('chargenoire', 'ecchymose', 'Charge noire', 11, 220, 'Un aller-retour qui bouscule tout, et une traînée de feu noir et violet.', 'Il avait oublié son bras.'),
  glas: S('glas', 'ecchymose', 'Glas', 16, 190, 'Sonne la cloche : les petits fuient, les gros prennent plus de dégâts.', 'Elle sonne pour vous. Et pour le repas.'),
  moisson: S('moisson', 'faucheuse', 'Moisson', 10, 170, 'Trois faux tournent autour d’elle, de plus en plus loin.', 'La saison est bonne. Pour elle.'),
  visite: S('visite', 'faucheuse', 'Visite à domicile', 14, 320, 'Apparaît au milieu des monstres, tourne avec sa faux, puis revient.', 'Elle s’essuie les pieds.'),
  heure: S('heure', 'faucheuse', 'C’est l’heure', 16, 240, 'Achève les monstres presque morts. Sur un boss, un seul gros coup.', 'Un sablier ne se discute pas.'),
  souffledragon: S('souffledragon', 'prince', 'Souffle', 10, 150, 'Crache du feu devant lui pendant 2 s.', 'Il a mangé des oignons.'),
  envol: S('envol', 'prince', 'Envol', 14, 240, 'S’envole, retombe sur un groupe et brûle tout le long.', 'Il n’a pas regardé en bas. Il a bien fait.'),
  queue: S('queue', 'prince', 'Coup de queue', 9, 110, 'Balaie tout autour et repousse. Deux fois plus fort derrière lui.', 'Pardon. Pardon. Pardon.'),
  // ---------- les dix héros de la 1.18
  coupdesoleil: S('coupdesoleil', 'soleil', 'Coup de soleil', 9, 260, 'Un rayon suit un groupe et le brûle. Les ennemis touchés prennent plus de dégâts.', 'Il pèle déjà.'),
  midi: S('midi', 'soleil', 'Midi pile', 18, 210, 'Son soleil passe tout de suite à midi, et éblouit les ennemis proches.', 'Partout. Même à minuit.'),
  creme: S('creme', 'soleil', 'Crème solaire', 15, 190, 'Toute l’équipe prend 30 % de dégâts en moins pendant 4 s. Plus à chaque niveau.', 'Indice cinquante mille.'),
  croissant: S('croissant', 'lune', 'Croissant', 8, 230, 'Une lame de lune part, puis revient. Elle touche deux fois.', 'Au beurre, si possible.'),
  maree: S('maree', 'lune', 'Marée', 14, 170, 'Une vague repousse tout, et efface les flammes et les flaques au sol.', 'Elle n’a pas vu la mer. La mer l’a vue.'),
  facecachee: S('facecachee', 'lune', 'Face cachée', 13, 220, 'Le héros le plus blessé disparaît 3 s et se soigne.', 'Il fait frais, derrière.', 'blesse'),
  piste: S('piste', 'cavalier', 'Tour de piste', 12, 170, 'Galope autour de l’équipe pendant 4 s et percute tout.', 'Le poney choisit le sens.'),
  joute: S('joute', 'cavalier', 'Joute', 10, 320, 'Charge le plus gros, lance en avant. Plus il part de loin, plus ça fait mal.', 'Son dernier adversaire était un épouvantail. Match nul.'),
  enselle: S('enselle', 'cavalier', 'En selle !', 16, 180, 'Toute l’équipe fonce pendant 1,5 s et bouscule tout.', 'Il n’y a qu’un poney. Débrouillez-vous.'),
  semis: S('semis', 'paysan', 'Semis', 12, 170, 'Plante quatre navets. L’équipe les mange, les ennemis trébuchent dessus.', 'Biologiques. Il n’a pas les moyens du reste.'),
  jacquerie: S('jacquerie', 'paysan', 'Jacquerie', 16, 260, 'Quatre paysans chargent pendant 8 s, avec fourches et torches.', 'Ils avaient posé leur après-midi.'),
  epouvantail: S('epouvantail', 'paysan', 'Épouvantail', 15, 150, 'Les petits ennemis n’osent plus entrer dans le cercle pendant 5 s.', 'C’est le portrait de sa belle-mère.'),
  autravail: S('autravail', 'roi', 'Au travail !', 9, 280, 'Sire Mené saute sur le plus gros et l’assomme. Même s’il était assis.', '« J’étais en pause, sire. »'),
  plusvite: S('plusvite', 'roi', 'Plus vite que ça !', 14, 230, 'Sire Mené frappe deux fois plus vite pendant 5 s. Puis il souffle un peu.', 'Le roi chronomètre. Mal.'),
  protegezmoi: S('protegezmoi', 'roi', 'Protégez-moi !', 15, 200, 'Sire Mené prend les coups à la place de l’équipe pendant 4 s.', '« Avec quoi, sire ? » « Avec vous. »'),
  poudre: S('poudre', 'arcaniste', 'Poudre de perlimpinpin', 12, 240, 'Change un groupe en canards inoffensifs pendant 4 s.', 'L’ordonnance disait « lapins ».'),
  missiles: S('missiles', 'arcaniste', 'Missiles perdus', 9, 290, 'Huit projectiles qui trouvent toujours quelqu’un.', 'Perdus, mais pas pour tout le monde.'),
  contretemps: S('contretemps', 'arcaniste', 'Contretemps', 16, 200, 'Les ennemis et leurs tirs passent au ralenti pendant 4 s.', 'Il s’excuse du retard. Pas du sien.'),
  baguette: S('baguette', 'fee', 'Coup de baguette', 11, 220, 'Soigne les deux plus blessés. Avec du pain.', 'Tradition, pas trop cuite.', 'blesse'),
  debout: S('debout', 'fee', 'Debout, toi', 36, 260, 'Relève tout de suite un héros tombé.', 'C’est elle qui dit ça.', 'mort'),
  sieste: S('sieste', 'fee', 'Sieste générale', 17, 220, 'Pendant 5 s, l’équipe récupère de la vie. Trois fois plus si elle ne bouge pas.', 'Chut.', 'blesse'),
  enclume: S('enclume', 'porteur', 'Enclume', 10, 250, 'Une enclume tombe sur le plus gros et l’assomme.', 'C’est pour ça que le sac était lourd.'),
  videgrenier: S('videgrenier', 'porteur', 'Vide-grenier', 14, 160, 'Jette tout autour de lui, trois fois de suite.', 'Ni repris, ni échangé.'),
  caservir: S('caservir', 'porteur', 'Ça peut servir', 16, 230, 'Sort un objet utile au hasard : de quoi soigner, un bouclier ou une bombe.', 'Il cherchait ses lunettes.'),
  grincement: S('grincement', 'armoire', 'Grincement', 12, 180, 'Tous les ennemis proches se tournent vers lui, et il encaisse mieux.', 'La charnière du haut. Toujours elle.'),
  battantes: S('battantes', 'armoire', 'Portes battantes', 9, 105, 'Ses portes giflent à gauche, puis à droite.', 'Ouverture sans contact. Presque.'),
  rangement: S('rangement', 'armoire', 'Rangement', 15, 160, 'Avale un petit groupe, puis le recrache sur les autres.', 'Plié, repassé, expédié.'),
  sandales: S('sandales', 'tatane', 'Mille sandales', 9, 120, 'Une rafale de coups sur un seul ennemi. Son combo monte très vite.', 'Il en a compté huit cents. Il arrondit.'),
  retourne: S('retourne', 'tatane', 'Retourné', 11, 125, 'Envoie un ennemi dans les autres, comme au bowling.', 'Il appelle ça « partager ».'),
  equilibre: S('equilibre', 'tatane', 'Équilibre', 14, 130, 'Esquive tout pendant 2 s, et rend chaque coup.', 'Sur un pied. L’autre est occupé.'),
  ombreportee: S('ombreportee', 'ombeline', 'Ombre portée', 9, 250, 'Son ombre s’allonge : elle frappe toute une ligne, et la cloue au sol.', 'Très longue le soir. Très vexée à midi.'),
  extinction: S('extinction', 'ombeline', 'Extinction des feux', 14, 185, 'Les ennemis proches n’y voient plus rien. Ils tâtonnent, et ne frappent personne.', 'Quelqu’un s’est cogné le petit orteil. C’était le but.'),
  chinoises: S('chinoises', 'ombeline', 'Ombres chinoises', 11, 270, 'Un loup, un lapin et une main traversent les ennemis.', 'Le loup fait peur. La main encore plus.'),
  bugconnu: S('bugconnu', 'beta', 'Bug connu', 12, 235, 'Un groupe d’ennemis se fige en plein geste.', 'Signalé il y a trois ans. Réponse : « C’est voulu. »'),
  correctif: S('correctif', 'beta', 'Correctif', 14, 150, 'Bouclier et armure pour toute l’équipe.', '« Corrige un problème où vous mouriez. »'),
  versionfinale: S('versionfinale', 'beta', 'Version finale', 10, 150, 'Trois coups d’épée, de plus en plus forts.', '« Finale », « Finale 2 », « Finale la vraie ».'),
  atable: S('atable', 'ogre', 'À table !', 11, 125, 'Avale un ou deux petits monstres d’un coup. Mord les plus gros.', 'Il a mis une serviette. Il l’a mangée aussi.'),
  rot: S('rot', 'ogre', 'Rot de tonnerre', 10, 170, 'Repousse et sonne tout ce qui est devant. Il garde le goût du dernier repas.', 'Chez lui, c’est un compliment.'),
  ventre: S('ventre', 'ogre', 'Ventre à terre', 13, 200, 'Saute à plat ventre sur un groupe, et le sonne.', 'La terre a demandé une pause.'),
  dejavu: S('dejavu', 'anna', 'Déjà-vu', 13, 175, 'Renvoie les ennemis proches là d’où ils viennent.', 'Vous n’avez pas déjà lu cette ligne ?'),
  rembobinage: S('rembobinage', 'anna', 'Rembobinage', 13, 160, 'Rend à l’équipe la vie perdue dans les dernières secondes.', 'Pensez à rembobiner avant de rendre.', 'blesse'),
  grillepain: S('grillepain', 'anna', 'Grille-pain', 12, 240, 'Pose un appareil du futur, qui bombarde les ennemis de tartines.', 'Elle l’a branché sur l’escargot. Ça marche.'),
  pasprets: S('pasprets', 'elfe', 'Vous n’êtes pas prêts !', 10, 230, 'Traverse cinq ennemis de suite, en commençant par ceux qu’il n’a pas encore frappés.', 'Ils avaient pourtant pris un ticket.'),
  chouette: S('chouette', 'elfe', 'Chouette !', 9, 290, 'Sa chouette plonge en ligne droite, puis revient. Elle frappe à l’aller et au retour.', 'Elle s’appelle Hibou. Elle est vexée.'),
  dixmille: S('dixmille', 'elfe', 'Tour de lune', 11, 250, 'Fonce sur le plus gros groupe, frappe deux fois tout autour de lui, puis revient à sa place.', 'Dix mille ans d’entraînement. Il a encore le tournis.'),
  boulet: S('boulet', 'pierre', 'Pierre qui roule', 11, 250, 'Roule en ligne droite et aplatit tout sur son passage.', 'Le virage est en option.'),
  eboulis: S('eboulis', 'pierre', 'Éboulis', 10, 265, 'Des rochers tombent sur un groupe d’ennemis.', 'Il leur a dit bonjour. Ce sont des cousins.'),
  mousse: S('mousse', 'pierre', 'Tapis de mousse', 14, 150, 'Un tapis qui soigne l’équipe et ralentit les ennemis pendant 6 s.', 'Prière d’enlever ses chaussures.'),
  abordage: S('abordage', 'pirate', 'À l’abordage !', 11, 250, 'Se balance au bout d’une corde et tombe sur un groupe.', 'La corde est attachée à rien. Il n’a pas regardé.'),
  filbarbe: S('filbarbe', 'pirate', 'Barbe à rallonge', 12, 185, 'Sa barbe attrape tous les ennemis proches, les tire et les colle.', 'Goût fraise. Texture regret.'),
  bordee: S('bordee', 'pirate', 'Bordée sucrée', 10, 240, 'Trois boulets de sucre explosent en éventail.', 'Le dentiste offre le quatrième.'),
  bandages: S('bandages', 'momie', 'Premiers soins', 10, 260, 'Bande les trois plus blessés avec ce qu’il a sur lui.', 'Utilisé une fois. Il y a trois mille ans.', 'blesse'),
  emballe: S('emballe', 'momie', 'Tout emballé', 11, 230, 'Ligote un groupe, puis tire d’un coup sur la bande.', 'C’est pour offrir ?'),
  sarcophage: S('sarcophage', 'momie', 'Sarcophage', 14, 270, 'Enferme le plus gros ennemi, puis claque le couvercle.', 'Trois places. Très bien isolé.'),
  bouledecristal: S('bouledecristal', 'voyante', 'Boule de cristal', 10, 280, 'Lance sa boule, qui traverse les ennemis et les fragilise.', 'Elle avait vu venir la strike.'),
  tirage: S('tirage', 'voyante', 'Tirage du jour', 12, 200, 'Tire une carte : soleil, étoile, chariot ou « la mort, mais dans le bon sens ».', 'Deux cartes si le timing est bon. Elle triche.'),
  jelesavais: S('jelesavais', 'voyante', 'Je le savais', 14, 170, 'Toute l’équipe évite le prochain coup.', 'Elle ne l’a pas dit avant. Elle ne le dit jamais avant.'),
  ficelle: S('ficelle', 'marionnette', 'Ficelés', 11, 250, 'Emmêle un groupe dans ses fils, le resserre et le bloque.', 'Le nœud est joli. C’est tout ce qu’il a pour lui.'),
  guignol: S('guignol', 'marionnette', 'Guignol', 12, 220, 'Une marionnette court après les ennemis et leur tape dessus pendant 6 s.', 'Il demande où est le gendarme. Il sait très bien.'),
  rideau: S('rideau', 'marionnette', 'Rideau !', 13, 205, 'Fin du spectacle : tout le monde est frappé, et les petits rentrent chez eux.', 'Merci de ne rien oublier sous les sièges.'),
  jonglage: S('jonglage', 'chatpitre', 'Jonglage', 9, 190, 'Lance cinq balles, qui rebondissent d’un ennemi à l’autre.', 'Il en rattrape une. En moyenne.'),
  entrechat: S('entrechat', 'chatpitre', 'Entrechats', 10, 230, 'Bondit d’un ennemi à l’autre, toutes griffes dehors, puis revient saluer.', 'Tous les chats en font. Lui, il demande une entrée.'),
  grimace: S('grimace', 'chatpitre', 'Numéro raté', 13, 170, 'Les ennemis proches rient tellement qu’ils ne bougent plus.', 'Le numéro était sérieux. Il n’ose plus le dire.'),
  recrache: S('recrache', 'gouteur', 'C’est du poison', 10, 200, 'Recrache une flaque qui empoisonne tout ce qui passe dedans.', 'Notes de champignon. Fin de bouche définitive.'),
  bouchee: S('bouchee', 'gouteur', 'Encore une bouchée', 13, 150, 'Reprend de la vie et un gros bouclier. L’équipe en a un petit.', 'Une pour le roi. Le roi n’a rien demandé.'),
  plat: S('plat', 'gouteur', 'Plat d’argent', 11, 230, 'Lance le plat du roi, qui assomme à l’aller et au retour.', 'La cloche est restée chez Sire Cabosse.'),
  vague: S('vague', 'sirene', 'Vague à l’âme', 11, 240, 'Une grande vague emporte les ennemis au loin.', 'Elle est un peu triste. Elle pousse quand même.'),
  chant: S('chant', 'sirene', 'Le chant du Sire', 13, 185, 'Les ennemis proches s’arrêtent net, et l’équipe reprend des forces.', 'Il chante sous l’eau. Heureusement.'),
  bainmoussant: S('bainmoussant', 'sirene', 'Bain moussant', 14, 150, 'Une bulle protège chaque héros, et repousse les voisins.', 'Pique les yeux. Surtout ceux d’en face.'),
  chaudfroid: S('chaudfroid', 'maillard', 'Tu chauffes !', 10, 220, 'Une volée de flèches dans toutes les directions. Elles traversent et rebondissent.', 'Froid. Tiède. Tiède. Aïe.'),
  attrape: S('attrape', 'maillard', 'Attrapé !', 11, 250, 'Court les bras tendus et attrape le plus gros ennemi.', '« Une moustache… des écailles… C’est toi, Gérard ? »'),
  untroissoleil: S('untroissoleil', 'maillard', 'Un, deux, trois, soleil', 14, 235, 'Tout le monde s’arrête. Ceux qui bougeaient prennent plus cher.', 'Il se retourne. Du mauvais côté.'),
};

export type Slot = 'tete' | 'main' | 'pieds' | 'autour';
export type PassiveId = 'couronne' | 'chapeau' | 'aureole' | 'epee' | 'hache' | 'fleches' | 'baton' | 'theiere' | 'cranegeant' | 'ronces' | 'braises' | 'vapeur' | 'brume' | 'gobelin' | 'ecus' | 'cranes' | 'theieres'
  | 'bandeau' | 'chaussons' | 'rebond' | 'flammeches' | 'couronneos' | 'cornes' | 'fourche' | 'capuche' | 'surin' | 'clous' | 'couverts' | 'casque' | 'calibre' | 'boulons' | 'marteau' | 'lumiere' | 'bois' | 'gland' | 'abeilles' | 'plumet' | 'luth' | 'tempo' | 'notes'
  | 'perruque' | 'collier' | 'bottines' | 'puces' | 'toque' | 'fonte' | 'fumet' | 'casseroles' | 'cheminee' | 'lentille' | 'roulettes' | 'engrenages' | 'lorgnon' | 'catalogue' | 'tapis' | 'livres' | 'moustache' | 'rapiere' | 'talons' | 'gants' | 'beret' | 'fleurmime' | 'semelles' | 'balles'
  | 'miroirdoc' | 'seringue' | 'roussettes' | 'antennes' | 'guidevoyage' | 'bottespluie' | 'soucoupes' | 'bonnetgm' | 'griffescarton' | 'cousins' | 'chapeauneuf' | 'fouetlong' | 'sable' | 'reliques' | 'niveau' | 'cones' | 'hachettes' | 'corne' | 'epeenoire' | 'plumes' | 'aiguiser' | 'sabliers' | 'sceptre' | 'pieces'
  | 'diademe' | 'miroirsoleil' | 'petitssoleils' | 'bonnetnuit' | 'veilleuse' | 'etoilesdumatin' | 'panache' | 'lancelongue' | 'fers' | 'mouches' | 'chapeaupaille' | 'beche' | 'poussins' | 'decret' | 'tapisrouge' | 'portraits' | 'chapeaupointu' | 'batontordu' | 'etincelles' | 'runes' | 'couronnefleurs' | 'baguettecuite' | 'petitnuage' | 'oreillers' | 'passoire' | 'deuxiemesac' | 'bricabrac' | 'corniche' | 'poignee' | 'cales' | 'cintres' | 'bandeausage' | 'semelleplomb' | 'claquettes' | 'chapelet' | 'voilette' | 'ombrelle' | 'traine' | 'yeuxronds'
  | 'grimoire' | 'clause' | 'outils' | 'fourrure' | 'os' | 'biceps' | 'cafe' | 'oeil' | 'cotte' | 'bottes' | 'aimant' | 'reveil' | 'crayon' | 'gommeepee' | 'taches' | 'bavoir' | 'gigot' | 'lunettesvapeur' | 'remontoir' | 'horloges' | 'boucles' | 'doublelame' | 'chaussure' | 'feuillesnuit' | 'nid' | 'poingcaillou' | 'cailloux' | 'gaufrette' | 'crochetsucre' | 'bouee' | 'bonbons' | 'nemes' | 'ankh' | 'scarabees' | 'turban' | 'pendule' | 'cartes' | 'chignon' | 'croisillon' | 'pantins' | 'grelots' | 'marotte' | 'souris' | 'serviette' | 'louche' | 'fioles' | 'corail' | 'trident' | 'tapisbain' | 'canards' | 'bandeaubrode' | 'arcnoue';
export interface PassiveDef { id: PassiveId; nom: string; slot?: Slot; equipe?: boolean; effet: string; blague: string; mods?: Partial<Mods> }
const PV = (id: PassiveId, nom: string, slot: Slot, effet: string, blague: string, mods?: Partial<Mods>): PassiveDef => ({ id, nom, slot, effet, blague, mods });
export const PASSIVES: Record<PassiveId, PassiveDef> = {
  couronne: PV('couronne', 'Couronne', 'tete', 'Or +15 %, dégâts +5 %', 'Trouvée. Vraiment trouvée.', { or: .15, force: .05 }),
  chapeau: PV('chapeau', 'Chapeau en feu', 'tete', 'Attaques actives +20 %', 'C’était volontaire. Presque.', { sorts: .2 }),
  aureole: PV('aureole', 'Auréole louche', 'tete', 'Soins +25 %, +1 PV par seconde', 'Tient avec du fil de fer.', { soin: .25, regen: 1 }),
  epee: PV('epee', 'Épée trop grande', 'main', 'Portée +25 %, dégâts +15 %', 'Mal de dos compris.', { portee: .25, force: .15 }),
  hache: PV('hache', 'Hache givrée', 'main', 'Ralentit, dégâts +12 %', 'Conserve aussi le poisson.', { force: .12 }),
  fleches: PV('fleches', 'Trois flèches', 'main', 'Une flèche de plus par tir', 'Compter n’a jamais été son fort.'),
  baton: PV('baton', 'Bâton trop long', 'main', 'Portée +15 %, dégâts +15 %', 'Ne passe plus les portes.', { portee: .15, force: .15 }),
  theiere: PV('theiere', 'Théière de compétition', 'main', 'Soins +20 %, dégâts +15 %', 'Médaille d’argent. L’or a bouilli.', { soin: .2, force: .15 }),
  cranegeant: PV('cranegeant', 'Crâne géant', 'main', 'Dégâts +18 %', 'Il ne dit pas de qui.', { force: .18 }),
  ronces: PV('ronces', 'Jardinage', 'pieds', 'Pique tout autour', 'Ne pas marcher sur les semis.'),
  braises: PV('braises', 'Pieds brûlants', 'pieds', 'Brûle tout autour', 'Les chaussettes n’ont pas survécu.'),
  vapeur: PV('vapeur', 'Vapeur de tisane', 'pieds', 'Soigne l’équipe autour', 'Dégage aussi le nez.'),
  brume: PV('brume', 'Brume de cimetière', 'pieds', 'Ralentit et abîme autour', 'Location à la nuit.'),
  gobelin: PV('gobelin', 'Gobelin fou', 'autour', 'Mord au passage', 'Il mord tout ce qui passe. Parfois l’équipe.'),
  ecus: PV('ecus', 'Écus volants', 'autour', 'Bloquent des coups', 'Ils ont leur propre syndicat.', { esquive: .1 }),
  cranes: PV('cranes', 'Crânes bavards', 'autour', 'Cognent en tournant', 'Sujet du jour : la météo.'),
  theieres: PV('theieres', 'Théières volantes', 'autour', 'Ébouillantent en tournant', 'Le service est un peu sec.'),
  bandeau: PV('bandeau', 'Bandeau de championne', 'tete', 'Critiques +7 %, attaque 5 % plus vite', 'Championne du village. Trois habitants.', { crit: .07, cadence: .05 }),
  chaussons: PV('chaussons', 'Chaussons de course', 'pieds', 'Attaque 10 % plus vite', 'Elle court même assise.', { cadence: .1 }),
  rebond: PV('rebond', 'Flèches élastiques', 'autour', 'Ses flèches rebondissent sur 1 ennemi de plus', 'Volées à un marchand de bretelles.'),
  flammeches: PV('flammeches', 'Flammèches apprivoisées', 'autour', 'Brûlent en tournant', 'Elles répondent à leur nom. En crépitant.'),
  couronneos: PV('couronneos', 'Couronne d’os', 'tete', 'Squelettes : vie et dégâts +22 %', 'Élu roi à l’unanimité des os.', { invoc: .22 }),
  cornes: PV('cornes', 'Cornes de location', 'tete', 'Attaques actives +10 %, démon : vie et dégâts +12 %', 'À rendre propres avant minuit.', { sorts: .1, invoc: .12 }),
  fourche: PV('fourche', 'Fourche trop pointue', 'main', 'Dégâts +16 %', 'Très bien aussi pour le foin.', { force: .16 }),
  capuche: PV('capuche', 'Capuche discrète', 'tete', 'Esquive +5 %, critiques +5 %', 'Avec un grelot au bout.', { esquive: .05, crit: .05 }),
  surin: PV('surin', 'Dague de trop', 'main', 'Dégâts +10 %, attaque 6 % plus vite', 'Une par jour. Deux le dimanche.', { force: .1, cadence: .06 }),
  clous: PV('clous', 'Clous de tapissier', 'pieds', 'Piquent et ralentissent autour', 'Le tapissier les cherche encore.'),
  couverts: PV('couverts', 'Couverts volants', 'autour', 'Tranchent en tournant', 'L’argenterie du roi. Elle compte la rendre.'),
  casque: PV('casque', 'Casque de chantier', 'tete', 'Vie +8 %, attaques actives +12 %', 'Obligatoire, sous peine de boum.', { pv: .08, sorts: .12 }),
  calibre: PV('calibre', 'Gros calibre', 'main', 'Explosions 10 % plus larges, dégâts +12 %', 'Le recul est compris. Dans les deux sens.', { force: .12 }),
  boulons: PV('boulons', 'Boulons en trop', 'autour', 'Cognent en tournant', 'Il en restait après le montage. Mauvais signe.'),
  marteau: PV('marteau', 'Marteau trop lourd', 'main', 'Dégâts +15 %, portée +12 %', 'Elle l’a béni. Il n’a pas remercié.', { force: .15, portee: .12 }),
  lumiere: PV('lumiere', 'Pas de lumière', 'pieds', 'Soigne l’équipe et brûle les ennemis autour', 'Pratique pour lire au lit.'),
  bois: PV('bois', 'Bois de cerf', 'tete', 'Soins +20 %, attaques actives +8 %', 'Passe les portes de profil.', { soin: .2, sorts: .08 }),
  gland: PV('gland', 'Gland de compétition', 'main', 'Dégâts +14 %, soins +10 %', 'Un écureuil a porté plainte.', { force: .14, soin: .1 }),
  abeilles: PV('abeilles', 'Abeilles du quartier', 'autour', 'Piquent en tournant', 'Font aussi du miel. Jamais au bon moment.'),
  plumet: PV('plumet', 'Chapeau à plume', 'tete', 'Chansons 10 % plus longues', 'L’oiseau réclame des droits d’auteur.'),
  luth: PV('luth', 'Luth désaccordé', 'main', 'Dégâts +15 %, attaques actives +8 %', 'Accordé une fois, en 1204.', { force: .15, sorts: .08 }),
  tempo: PV('tempo', 'Pied qui tape', 'pieds', 'Blesse et repousse autour, en rythme', 'Toujours un peu en avance.'),
  notes: PV('notes', 'Notes perdues', 'autour', 'Cognent en tournant', 'Il manque le si. Personne n’ose le dire.'),
  perruque: PV('perruque', 'Perruque poudrée', 'tete', 'Critiques +6 %, attaques actives +8 %', 'La poudre fait éternuer. Lui aussi.', { crit: .06, sorts: .08 }),
  collier: PV('collier', 'Collier doré', 'main', 'Or +12 %, dégâts +10 %', 'Avec son nom gravé. Et ses titres. Au dos aussi.', { or: .12, force: .1 }),
  bottines: PV('bottines', 'Bottines cirées', 'pieds', 'Attaque 8 % plus vite, esquive +3 %', 'Quatre. Le cordonnier a demandé deux fois.', { cadence: .08, esquive: .03 }),
  puces: PV('puces', 'Puces savantes', 'autour', 'Mordent en tournant', 'Elles ont fait des études. Lui aussi, dit-il.'),
  toque: PV('toque', 'Toque étoilée', 'tete', 'Soins +20 %, vie +6 %', 'Les étoiles sont de la sauce.', { soin: .2, pv: .06 }),
  fonte: PV('fonte', 'Poêle en fonte', 'main', 'Dégâts +15 %, portée +8 %', 'Culottée depuis quatre générations.', { force: .15, portee: .08 }),
  fumet: PV('fumet', 'Fumet du jour', 'pieds', 'Soigne l’équipe autour', 'Oignons. Encore des oignons.'),
  casseroles: PV('casseroles', 'Casseroles en vol', 'autour', 'Cognent en tournant', 'Elle avait dit : plus tard, la vaisselle.'),
  cheminee: PV('cheminee', 'Cheminée de secours', 'tete', 'Attaques actives +15 %, chauffe moins vite', 'Ramonage deux fois par an.', { sorts: .15 }),
  lentille: PV('lentille', 'Lentille grossissante', 'main', 'Dégâts +13 %, portée +8 %', 'Un simple vitrail. Très poli.', { force: .13, portee: .08 }),
  roulettes: PV('roulettes', 'Roulettes huilées', 'pieds', 'Attaque 9 % plus vite', 'Prises à une charrette. Elle suit encore.', { cadence: .09 }),
  engrenages: PV('engrenages', 'Engrenages en trop', 'autour', 'Cognent en tournant', 'D’époque. Il insiste.'),
  lorgnon: PV('lorgnon', 'Lunettes à cordon', 'tete', 'Expérience +4 % pour l’équipe, attaques actives +8 %', 'Elle vous regarde par-dessus. C’est pire.', { sorts: .08 }),
  catalogue: PV('catalogue', 'Catalogue relié', 'main', 'Dégâts +15 %', 'Huit kilos. Tome un.', { force: .15 }),
  tapis: PV('tapis', 'Tapis feutré', 'pieds', 'Ralentit et abîme autour', 'On n’entend plus les pas. On entend les plaintes.'),
  livres: PV('livres', 'Livres volants', 'autour', 'Cognent en tournant', 'Rayon voyages.'),
  moustache: PV('moustache', 'Moustache cirée', 'tete', 'Critiques +7 %, dégâts +5 %', 'Aussi pointue que la rapière. Presque aussi longue.', { crit: .07, force: .05 }),
  rapiere: PV('rapiere', 'Rapière sans fin', 'main', 'Portée +18 %, dégâts +12 %', 'Il faut deux personnes pour la ranger.', { portee: .18, force: .12 }),
  talons: PV('talons', 'Talons claquants', 'pieds', 'Attaque 10 % plus vite', 'On l’entend venir. C’est voulu.', { cadence: .1 }),
  gants: PV('gants', 'Gants jetés', 'autour', 'Giflent en tournant', 'Chacun est une provocation. Le gauche surtout.'),
  beret: PV('beret', 'Béret de travers', 'tete', 'Esquive +4 %, vie +6 %', '(le remet droit. Il était droit.)', { esquive: .04, pv: .06 }),
  fleurmime: PV('fleurmime', 'Fleur en plastique', 'main', 'Dégâts +12 %, attaques actives +8 %', '(la sent. Éternue.)', { force: .12, sorts: .08 }),
  semelles: PV('semelles', 'Semelles de silence', 'pieds', 'Repoussent et blessent autour', '(marche contre le vent. Il n’y a pas de vent.)'),
  balles: PV('balles', 'Balles de jonglage', 'autour', 'Cognent en tournant', '(en montre trois. Il y en a quatre.)'),
  // ---------- les huit héros secrets
  miroirdoc: PV('miroirdoc', 'Miroir de docteur', 'tete', 'Soins +18 %, attaques actives +8 %', 'Il ne s’y voit pas. Il fait semblant.', { soin: .18, sorts: .08 }),
  seringue: PV('seringue', 'Seringue de collection', 'main', 'Dégâts +15 %', 'Un tout petit pique-nique.', { force: .15 }),
  roussettes: PV('roussettes', 'Roussettes de garde', 'autour', 'Mordent en tournant', 'Elles sont de nuit. Toutes les nuits.'),
  antennes: PV('antennes', 'Barrettes à boules', 'tete', 'Critiques +6 %, portée +6 %', 'Des barrettes. Des barrettes qui captent.', { crit: .06, portee: .06 }),
  guidevoyage: PV('guidevoyage', 'Guide du voyageur', 'main', 'Dégâts +14 %', 'Chapitre un : ne pas emporter les habitants.', { force: .14 }),
  bottespluie: PV('bottespluie', 'Bottes de pluie', 'pieds', 'Attaque 10 % plus vite', 'Jaunes. Par respect des coutumes locales.', { cadence: .1 }),
  soucoupes: PV('soucoupes', 'Petites soucoupes', 'autour', 'Cognent en tournant', 'Elle dit que ce sont des galettes.'),
  bonnetgm: PV('bonnetgm', 'Bonnet de grand-mère', 'tete', 'Vie +8 %, attaques actives +6 %', 'C’est pour mieux dormir, mon enfant.', { pv: .08, sorts: .06 }),
  griffescarton: PV('griffescarton', 'Griffes en carton', 'main', 'Dégâts +15 %', 'Ne pas mouiller.', { force: .15 }),
  cousins: PV('cousins', 'Petits cousins', 'autour', 'Cognent en tournant', 'Ils ont promis de ne rien dire. Bêê.'),
  chapeauneuf: PV('chapeauneuf', 'Chapeau de rechange', 'tete', 'Critiques +6 %, esquive +3 %', 'Il en a perdu onze. Il en a emporté douze.', { crit: .06, esquive: .03 }),
  fouetlong: PV('fouetlong', 'Fouet rallongé', 'main', 'Portée +15 %, dégâts +10 %', 'Cousu à un autre fouet. Et à une bretelle.', { portee: .15, force: .1 }),
  sable: PV('sable', 'Sable du désert', 'pieds', 'Ralentit et abîme autour', 'Il en a encore dans les chaussettes.'),
  reliques: PV('reliques', 'Reliques en vrac', 'autour', 'Cognent en tournant', 'Toutes maudites. Il a gardé les reçus.'),
  niveau: PV('niveau', 'Hache à niveau', 'main', 'Dégâts +14 %, attaques actives +6 %', 'La bulle est au milieu. Le gobelin aussi.', { force: .14, sorts: .06 }),
  cones: PV('cones', 'Cônes de chantier', 'pieds', 'Repoussent et blessent autour', 'Merci de contourner. Merci.'),
  hachettes: PV('hachettes', 'Hachettes rangées', 'autour', 'Tranchent en tournant', 'Par taille, puis par couleur.'),
  corne: PV('corne', 'Corne de rechange', 'tete', 'Vie +8 %, dégâts +5 %', 'La gauche. Il manque toujours la droite.', { pv: .08, force: .05 }),
  epeenoire: PV('epeenoire', 'Épée très noire', 'main', 'Dégâts +14 %, portée +8 %', 'Plus noire que la précédente. Le vendeur a juré.', { force: .14, portee: .08 }),
  plumes: PV('plumes', 'Plumes de carnaval', 'tete', 'Attaques actives +12 %, critiques +5 %', 'Le bal était très bien. Jusqu’à minuit.', { sorts: .12, crit: .05 }),
  aiguiser: PV('aiguiser', 'Faux bien aiguisée', 'main', 'Dégâts +15 %', 'Elle l’affûte en vous regardant.', { force: .15 }),
  sabliers: PV('sabliers', 'Sabliers de poche', 'autour', 'Cognent en tournant', 'Le vôtre est dans le lot.'),
  sceptre: PV('sceptre', 'Sceptre à l’envers', 'main', 'Dégâts +13 %, vie +5 %', 'Il le tient par le mauvais bout. Depuis toujours.', { force: .13, pv: .05 }),
  pieces: PV('pieces', 'Pièces apprivoisées', 'autour', 'Cognent en tournant', 'Il les a toutes baptisées. Il y a trois Louis.'),
  // ---------- les dix héros de la 1.18
  diademe: PV('diademe', 'Diadème de midi', 'tete', 'Attaques actives +10 %, critiques +5 %', 'Elle dit l’heure avec. Toujours la même.', { sorts: .1, crit: .05 }),
  miroirsoleil: PV('miroirsoleil', 'Miroir de plage', 'main', 'Dégâts +15 %', 'Éblouit surtout les voisins.', { force: .15 }),
  petitssoleils: PV('petitssoleils', 'Petits soleils', 'autour', 'Brûlent en tournant', 'Ils sont encore à l’école.'),
  bonnetnuit: PV('bonnetnuit', 'Bonnet à pompon', 'tete', 'Soins +18 %, attaques actives +8 %', 'Le pompon, lui, est réveillé.', { soin: .18, sorts: .08 }),
  veilleuse: PV('veilleuse', 'Veilleuse', 'main', 'Dégâts +15 %, soins +8 %', 'Elle n’a pas peur du noir. C’est pour les autres.', { force: .15, soin: .08 }),
  etoilesdumatin: PV('etoilesdumatin', 'Étoiles du matin', 'autour', 'Cognent en tournant', 'Elles brillent. Elles ont aussi des pointes.'),
  panache: PV('panache', 'Panache plié', 'tete', 'Vie +6 %, critiques +6 %', 'Il touche le plafond. Partout.', { pv: .06, crit: .06 }),
  lancelongue: PV('lancelongue', 'Lance trop longue', 'main', 'Dégâts +14 %, portée +8 %', 'Le bout est déjà arrivé.', { force: .14, portee: .08 }),
  fers: PV('fers', 'Fers à ressorts', 'pieds', 'Attaque 10 % plus vite', 'Tonnerre n’était pas prévenu.', { cadence: .1 }),
  mouches: PV('mouches', 'Mouches du poney', 'autour', 'Piquent en tournant', 'Elles étaient fournies avec.'),
  chapeaupaille: PV('chapeaupaille', 'Chapeau de paille', 'tete', 'Vie +6 %, attaques actives +8 %', 'La chèvre en a pris un bout. Le bord.', { pv: .06, sorts: .08 }),
  beche: PV('beche', 'Bêche de famille', 'main', 'Dégâts +15 %', 'Dix générations. Trois manches.', { force: .15 }),
  poussins: PV('poussins', 'Poussins du jour', 'autour', 'Picorent en tournant', 'Ils le prennent pour leur mère. Il laisse dire.'),
  decret: PV('decret', 'Décret royal', 'main', 'Dégâts +15 %', 'Article un : le roi a raison.', { force: .15 }),
  tapisrouge: PV('tapisrouge', 'Tapis rouge', 'pieds', 'Sire Mené attaque 10 % plus vite', 'C’est lui qui le déroule. Et qui le roule.', { cadence: .1 }),
  portraits: PV('portraits', 'Portraits officiels', 'autour', 'Cognent en tournant', 'De face. Il n’a pas de mauvais profil, d’après lui.'),
  chapeaupointu: PV('chapeaupointu', 'Chapeau trop pointu', 'tete', 'Attaques actives +12 %, critiques +4 %', 'A percé trois plafonds et un mystère.', { sorts: .12, crit: .04 }),
  batontordu: PV('batontordu', 'Bâton tordu', 'main', 'Dégâts +15 %', 'Il était droit avant le premier sort.', { force: .15 }),
  etincelles: PV('etincelles', 'Étincelles perdues', 'pieds', 'Brûlent tout autour', 'Il les sème. Il ne les retrouve pas.'),
  runes: PV('runes', 'Runes volantes', 'autour', 'Cognent en tournant', 'Mises bout à bout, elles disent « tirer ».'),
  couronnefleurs: PV('couronnefleurs', 'Couronne de fleurs', 'tete', 'Soins +20 %, vie +5 %', 'Cueillies sans se lever.', { soin: .2, pv: .05 }),
  baguettecuite: PV('baguettecuite', 'Baguette trop cuite', 'main', 'Dégâts +12 %, soins +12 %', 'Croustille. Assomme.', { force: .12, soin: .12 }),
  petitnuage: PV('petitnuage', 'Petit nuage', 'pieds', 'Soigne l’équipe autour', 'En kit. Elle n’a pas monté la pluie.'),
  oreillers: PV('oreillers', 'Oreillers volants', 'autour', 'Cognent en tournant', 'Plume d’oie. L’oie n’est pas au courant.'),
  passoire: PV('passoire', 'Passoire de combat', 'tete', 'Vie +8 %, attaques actives +6 %', 'Pare presque tout. Sauf l’eau.', { pv: .08, sorts: .06 }),
  deuxiemesac: PV('deuxiemesac', 'Deuxième sac', 'main', 'Dégâts +15 %', 'Pour ranger le premier.', { force: .15 }),
  bricabrac: PV('bricabrac', 'Bric-à-brac', 'autour', 'Cogne en tournant', 'Un euro pièce. Il ne sait pas ce qu’est un euro.'),
  corniche: PV('corniche', 'Corniche sculptée', 'tete', 'Vie +10 %', 'Louis quelque chose. Il a oublié combien.', { pv: .1 }),
  poignee: PV('poignee', 'Poignée en laiton', 'main', 'Dégâts +14 %, portée +8 %', 'Tourne dans le vide depuis vingt ans.', { force: .14, portee: .08 }),
  cales: PV('cales', 'Pieds à griffes', 'pieds', 'Repoussent et blessent autour', 'Avec un papier plié sous le quatrième.'),
  cintres: PV('cintres', 'Cintres volants', 'autour', 'Cognent en tournant', 'Ils s’accrochent entre eux. Toujours.'),
  bandeausage: PV('bandeausage', 'Bandeau de sagesse', 'tete', 'Critiques +7 %, esquive +3 %', 'La sagesse est en dessous. Bien serrée.', { crit: .07, esquive: .03 }),
  semelleplomb: PV('semelleplomb', 'Sandale de plomb', 'main', 'Dégâts +10 %, attaque 6 % plus vite', 'Pointure quarante-quatre. Kilos.', { force: .1, cadence: .06 }),
  claquettes: PV('claquettes', 'Claquettes bénies', 'pieds', 'Attaque 10 % plus vite', 'On l’entend prier de loin.', { cadence: .1 }),
  chapelet: PV('chapelet', 'Perles de chapelet', 'autour', 'Cognent en tournant', 'Cent huit perles. Cent huit bosses.'),
  voilette: PV('voilette', 'Voilette', 'tete', 'Attaques actives +10 %, esquive +3 %', 'Elle est en deuil du soleil. Ils étaient fâchés.', { sorts: .1, esquive: .03 }),
  ombrelle: PV('ombrelle', 'Ombrelle', 'main', 'Dégâts +16 %, critiques +3 %', 'Pour ne pas prendre la lumière. Ça tache.', { force: .16, crit: .03 }),
  traine: PV('traine', 'Traîne d’encre', 'pieds', 'Ralentit et abîme autour', 'Se lave à la main. L’eau ne s’en remet pas.'),
  yeuxronds: PV('yeuxronds', 'Yeux dans le noir', 'autour', 'Cognent en tournant', 'Ils clignent chacun leur tour. Par politesse.'),
  // ---------- les treize de la 1.28
  crayon: PV('crayon', 'Crayon sur l’oreille', 'tete', 'Critiques +6 %, attaques actives +8 %', 'Taillé des deux côtés. Pour se corriger dans les deux sens.', { crit: .06, sorts: .08 }),
  gommeepee: PV('gommeepee', 'Épée gommée', 'main', 'Dégâts +15 %', 'Quelqu’un a effacé le bout. Elle pique quand même.', { force: .15 }),
  taches: PV('taches', 'Taches d’encre', 'autour', 'Cognent en tournant', 'Le dessinateur a éternué. On a gardé.'),
  bavoir: PV('bavoir', 'Bavoir de cérémonie', 'tete', 'Vie +14 %', 'Propre. C’est louche.', { pv: .14 }),
  gigot: PV('gigot', 'Gigot de combat', 'main', 'Dégâts +15 %', 'Il mange son arme. Il en a une autre. Il la mange aussi.', { force: .15 }),
  lunettesvapeur: PV('lunettesvapeur', 'Lunettes d’aviatrice', 'tete', 'Critiques +6 %, portée +6 %', 'L’avion n’existe pas encore. Elle attend.', { crit: .06, portee: .06 }),
  remontoir: PV('remontoir', 'Clé de remontoir', 'main', 'Dégâts +11 %, attaque 6 % plus vite', 'Elle remonte tout. Même le moral, une fois.', { force: .11, cadence: .06 }),
  horloges: PV('horloges', 'Horloges en vrac', 'autour', 'Cognent en tournant', 'Aucune n’est à l’heure. Une est au mois.'),
  boucles: PV('boucles', 'Boucles trop longues', 'tete', 'Critiques +6 %, esquive +3 %', 'Il en faut huit par oreille. Il y a la place.', { crit: .06, esquive: .03 }),
  doublelame: PV('doublelame', 'Double lame double', 'main', 'Dégâts +10 %, attaque 6 % plus vite', 'Quatre bouts pointus. Aucun manche.', { force: .1, cadence: .06 }),
  chaussure: PV('chaussure', 'Une seule chaussure', 'pieds', 'Attaque 10 % plus vite', 'La gauche. Il court en rond, mais vite.', { cadence: .1 }),
  feuillesnuit: PV('feuillesnuit', 'Feuilles de nuit', 'autour', 'Tranchent en tournant', 'Ramassées dans le noir. Au toucher. Aïe.'),
  nid: PV('nid', 'Nid sur la tête', 'tete', 'Vie +9 %', 'Loué à l’année. Vue dégagée.', { pv: .09 }),
  poingcaillou: PV('poingcaillou', 'Poing de rechange', 'main', 'Dégâts +15 %', 'Même modèle. Un peu plus gris.', { force: .15 }),
  cailloux: PV('cailloux', 'Cailloux fidèles', 'autour', 'Cognent en tournant', 'Il dit que ce sont ses enfants. Le grand a ses yeux.'),
  gaufrette: PV('gaufrette', 'Tricorne en gaufrette', 'tete', 'Vie +6 %, critiques +6 %', 'Il manque un coin. C’était l’heure du goûter.', { pv: .06, crit: .06 }),
  crochetsucre: PV('crochetsucre', 'Crochet en sucre d’orge', 'main', 'Dégâts +13 %, portée +8 %', 'Ne pas lécher avant l’abordage.', { force: .13, portee: .08 }),
  bouee: PV('bouee', 'Bouée canard', 'pieds', 'Armure +1, esquive +2 %', 'Au cas où il pleuvrait.', { armure: 1, esquive: .02 }),
  bonbons: PV('bonbons', 'Bonbons volants', 'autour', 'Cognent en tournant', 'Un par jour, a dit le médecin. Il n’a pas dit quel jour.'),
  nemes: PV('nemes', 'Coiffe à rayures', 'tete', 'Soins +18 %, attaques actives +8 %', 'Les rayures amincissent. Trois mille ans que ça marche.', { soin: .18, sorts: .08 }),
  ankh: PV('ankh', 'Croix décapsuleuse', 'main', 'Dégâts +14 %, soins +8 %', 'Donne la vie éternelle. Ouvre aussi les bouteilles.', { force: .14, soin: .08 }),
  scarabees: PV('scarabees', 'Scarabées du quartier', 'autour', 'Mordent en tournant', 'Ils poussent des boules. On ne demande pas de quoi.'),
  turban: PV('turban', 'Turban à œil', 'tete', 'Attaques actives +11 %, critiques +4 %', 'L’œil cligne quand elle invente.', { sorts: .11, crit: .04 }),
  pendule: PV('pendule', 'Pendule très sûr de lui', 'main', 'Dégâts +15 %', 'Il dit oui. Il dit toujours oui.', { force: .15 }),
  cartes: PV('cartes', 'Cartes qui tournent', 'autour', 'Coupent en tournant', 'Le pendu fait le tour. Ça ne le change pas.'),
  chignon: PV('chignon', 'Épingles à chignon', 'tete', 'Attaques actives +11 %, portée +6 %', 'Trente-deux. Elle les recompte après chaque combat.', { sorts: .11, portee: .06 }),
  croisillon: PV('croisillon', 'Croisillon de bois', 'main', 'Dégâts +12 %, pantins : vie et dégâts +12 %', 'Quatre fils, deux mains, aucun jour de repos.', { force: .12, invoc: .12 }),
  pantins: PV('pantins', 'Petits pantins', 'autour', 'Cognent en tournant', 'Ils applaudissent. On les y aide.'),
  grelots: PV('grelots', 'Bonnet à grelots', 'tete', 'Critiques +7 %, esquive +2 %', 'On l’entend arriver. Lui aussi, ça le fait sursauter.', { crit: .07, esquive: .02 }),
  marotte: PV('marotte', 'Marotte bavarde', 'main', 'Dégâts +11 %, attaque 6 % plus vite', 'Elle raconte ses blagues avant lui. Mieux.', { force: .11, cadence: .06 }),
  souris: PV('souris', 'Souris dressées', 'autour', 'Mordent en tournant', 'Elles tiennent le contrat. Et la caisse.'),
  serviette: PV('serviette', 'Serviette au cou', 'tete', 'Vie +12 %', 'Blanche. Elle l’était.', { pv: .12 }),
  louche: PV('louche', 'Louche d’essai', 'main', 'Dégâts +15 %', 'Une pour goûter, une pour se défendre. C’est la même.', { force: .15 }),
  fioles: PV('fioles', 'Fioles d’antidote', 'autour', 'Cognent en tournant', 'Une seule marche. Il ne sait plus laquelle.'),
  corail: PV('corail', 'Couronne de corail', 'tete', 'Soins +18 %, vie +5 %', 'Vivante. Elle a des opinions.', { soin: .18, pv: .05 }),
  trident: PV('trident', 'Trident à récurer', 'main', 'Dégâts +14 %, portée +6 %', 'Passe aussi derrière les robinets.', { force: .14, portee: .06 }),
  tapisbain: PV('tapisbain', 'Tapis de bain', 'pieds', 'Soigne l’équipe autour', 'Le seul endroit sec du royaume. C’était.'),
  canards: PV('canards', 'Canards en plastique', 'autour', 'Cognent en tournant', 'Ils font « coin ». Personne n’a appuyé.'),
  bandeaubrode: PV('bandeaubrode', 'Bandeau brodé', 'tete', 'Critiques +7 %, attaques actives +6 %', 'Brodé dessus : « Par là. » Avec une flèche. Vers le bas.', { crit: .07, sorts: .06 }),
  arcnoue: PV('arcnoue', 'Arc à l’envers', 'main', 'Dégâts +13 %, portée +6 %', 'Il l’a tendu tout seul. Ça se voit.', { force: .13, portee: .06 }),
  grimoire: { id: 'grimoire', nom: 'Grimoire annoté', effet: 'Attaques actives prêtes 7 % plus tôt', blague: 'Les notes en marge sont pires que le texte.', mods: { recharge: .07 } },
  clause: { id: 'clause', nom: 'Petites lignes', effet: 'Rend plus de vie par ennemi vaincu', blague: 'Illisibles sans loupe. C’est le but.' },
  outils: { id: 'outils', nom: 'Boîte à outils', effet: 'Tourelle et baril : vie et dégâts +20 %', blague: 'Il manque la clé de douze.', mods: { invoc: .2 } },
  fourrure: { id: 'fourrure', nom: 'Fourrure d’hiver', effet: 'Ours : 0,4 s de plus et dégâts +12 %', blague: 'Lavage à la main. Pas la tienne.' },
  os: { id: 'os', nom: 'Crâne épais', effet: 'Vie +18 %', blague: 'Rien n’y entre, rien n’en sort.', mods: { pv: .18 } },
  biceps: { id: 'biceps', nom: 'Gros bras', effet: 'Dégâts +14 %', blague: 'Surtout le gauche.', mods: { force: .14 } },
  cafe: { id: 'cafe', nom: 'Café serré', effet: 'Attaque 12 % plus vite', blague: 'N’a pas dormi depuis la Toussaint.', mods: { cadence: .12 } },
  oeil: { id: 'oeil', nom: 'Bon œil', effet: 'Coups critiques +8 %', blague: 'L’autre est en verre.', mods: { crit: .08 } },
  cotte: { id: 'cotte', nom: 'Cotte de mamie', effet: 'Armure +2', blague: 'Tricotée en fer, lavage à la main.', mods: { armure: 2 } },
  bottes: { id: 'bottes', nom: 'Bottes de sept lieues', equipe: true, effet: 'Toute l’équipe : vitesse +8 %', blague: 'Livrées par paire de trois.', mods: { vitesse: .08 } },
  aimant: { id: 'aimant', nom: 'Poches profondes', equipe: true, effet: 'Toute l’équipe : ramasse de plus loin', blague: 'On y a retrouvé un voisin.', mods: { aimant: .35 } },
  reveil: { id: 'reveil', nom: 'Coq de combat', equipe: true, effet: 'Retour des héros 15 % plus rapide', blague: 'Chante à l’aube et pendant les enterrements.', mods: { reveil: .15 } },
};
export const EQUIPE: PassiveId[] = ['bottes', 'aimant', 'reveil'];

export type MobId = 'lion' | 'dragonneau' | 'pigeon' | 'escargot' | 'gelee' | 'lapin' | 'poule' | 'belier' | 'squelette' | 'gargouille' | 'gobelin' | 'troll' | 'geleeroyale' | 'noir' | 'coffre' | 'roiescargot' | 'roilapin' | 'dragon'
  | 'fantome' | 'pouledor' | 'geolier' | 'tombeau' | 'pelerin' | 'tresorier' | 'dragonne' | 'feufollet' | 'demonmoyen' | 'belze'
  | 'taupe' | 'gardien' | 'livre' | 'encrier' | 'plume' | 'moine' | 'saucisse' | 'braisette' | 'gril' | 'golem' | 'arachnee' | 'sauteuse' | 'cocon' | 'aragne'
  | 'bonhomme' | 'tete' | 'manchot' | 'loup' | 'glacon' | 'sapin' | 'yeti' | 'mammouth' | 'enrhume' | 'nain' | 'chauvesouris' | 'wagonnet' | 'balourd'
  | 'goule' | 'banshee' | 'recousu' | 'ossidraga' | 'bloc' | 'pilone' | 'lichen'
  | 'citrouille' | 'corbeau' | 'cane' | 'louveteau' | 'epouvantard' | 'ombre' | 'petiteombre' | 'garou'
  | 'carton' | 'limace' | 'douanier' | 'jardinier' | 'percepteur' | 'barriere'
  | 'rat' | 'avion' | 'chut' | 'dico' | 'censeur' | 'auteur'
  | 'papillon' | 'penombre' | 'timide' | 'dragobert' | 'hibou' | 'luciole' | 'croquemitaine' | 'eteignoir' | 'kobold' | 'piecette' | 'salamandre' | 'notaire' | 'papy'
  | 'maitre';
/** Coup annoncé par une zone rouge : charge tout droit, rayon, coup au sol, crachat, saut sur la cible, hallebarde devant soi, crochet qui ramène */
export type Coup = 'charge' | 'laser' | 'choc' | 'crachat' | 'saut' | 'hallebarde' | 'fonce' | 'crochet';
/** `grand` : boss d'arène ou de donjon, hors du château. `invincible` : on ne peut que le fuir ou l'assommer. */
/** `solide` : ni repoussé, ni ralenti, ni immobilisé par les héros ; seul un coup de cloche l'assomme. */
export interface MobDef { solide?: boolean; grand?: boolean; invincible?: boolean; id: MobId; nom: string; pv: number; degats: number; vitesse: number; portee: number; cadence: number; r: number; xp: number; or: number; depuis: number; poids: number; boss?: boolean; semi?: boolean; coup?: Coup; groupe?: number; armure?: number; shot?: ShotKind; taille: number }
export const MOBS: Record<MobId, MobDef> = {
  escargot: { id: 'escargot', nom: 'Escargot de combat', pv: 52, degats: 14, vitesse: 46, portee: 26, cadence: 1.3, r: 17, xp: 2, or: .22, depuis: 0, poids: 10, armure: 2, taille: .5 },
  gelee: { id: 'gelee', nom: 'Gelée au citron', pv: 34, degats: 9, vitesse: 64, portee: 24, cadence: 1.1, r: 15, xp: 1, or: .17, depuis: 0, poids: 10, taille: .48 },
  lapin: { id: 'lapin', nom: 'Lapin armé', pv: 28, degats: 11, vitesse: 98, portee: 26, cadence: .9, r: 13, xp: 2, or: .2, depuis: 40, poids: 10, groupe: 2, taille: .5 },
  poule: { id: 'poule', nom: 'Poule en retard', pv: 11, degats: 5, vitesse: 182, portee: 22, cadence: 1, r: 11, xp: 1, or: .12, depuis: 70, poids: 5, groupe: 4, taille: .46 },
  belier: { id: 'belier', nom: 'Bélier de siège', pv: 72, degats: 22, vitesse: 66, portee: 28, cadence: 1.3, r: 17, xp: 4, or: .35, depuis: 95, poids: 5, coup: 'charge', taille: .54 },
  squelette: { id: 'squelette', nom: 'Squelette', pv: 40, degats: 13, vitesse: 62, portee: 165, cadence: 2.3, r: 14, xp: 3, or: .25, depuis: 130, poids: 7, shot: 'os', taille: .5 },
  gargouille: { id: 'gargouille', nom: 'Gargouille mal lunée', pv: 60, degats: 26, vitesse: 56, portee: 230, cadence: 3.4, r: 16, xp: 5, or: .4, depuis: 160, poids: 4, coup: 'laser', taille: .54 },
  gobelin: { id: 'gobelin', nom: 'Gobelin', pv: 58, degats: 16, vitesse: 84, portee: 27, cadence: 1, r: 14, xp: 3, or: .4, depuis: 200, poids: 8, taille: .5 },
  taupe: { id: 'taupe', nom: 'Taupe blindée', pv: 190, degats: 15, vitesse: 44, portee: 28, cadence: 1.5, r: 18, xp: 11, or: .8, depuis: 150, poids: 4, armure: 3, solide: true, taille: .58 },
  // les costauds de la huitième minute
  pigeon: { id: 'pigeon', nom: 'Pigeon déterminé', pv: 88, degats: 27, vitesse: 104, portee: 26, cadence: 1.2, r: 15, xp: 8, or: .55, depuis: 480, poids: 6, coup: 'fonce', taille: .6 },
  dragonneau: { id: 'dragonneau', nom: 'Dragonneau', pv: 118, degats: 19, vitesse: 64, portee: 225, cadence: 3.1, r: 17, xp: 9, or: .6, depuis: 480, poids: 5, shot: 'flammeche', taille: .66 },
  lion: { id: 'lion', nom: 'Lion pédant', pv: 215, degats: 29, vitesse: 78, portee: 36, cadence: 1.05, r: 22, xp: 14, or: .9, depuis: 480, poids: 4, armure: 3, taille: .74 },
  geleeroyale: { id: 'geleeroyale', nom: 'Gelée royale', pv: 330, degats: 20, vitesse: 50, portee: 38, cadence: 1.2, r: 28, xp: 14, or: 1, depuis: 100, poids: 0, semi: true, coup: 'crachat', taille: .86 },
  troll: { id: 'troll', nom: 'Troll de péage', pv: 400, degats: 34, vitesse: 54, portee: 44, cadence: 1.5, r: 27, xp: 16, or: 1, depuis: 150, poids: 0, semi: true, coup: 'choc', taille: .82 },
  noir: { id: 'noir', nom: 'Chevalier noir', pv: 380, degats: 30, vitesse: 78, portee: 44, cadence: 1.2, r: 22, xp: 18, or: 1, depuis: 260, poids: 0, armure: 4, semi: true, coup: 'charge', taille: .76 },
  coffre: { id: 'coffre', nom: 'Coffre à jambes', pv: 210, degats: 28, vitesse: 86, portee: 32, cadence: 1.1, r: 19, xp: 12, or: 1, depuis: 1e9, poids: 0, armure: 3, taille: .56 },
  roiescargot: { id: 'roiescargot', nom: 'Le Roi Escargot', pv: 1150, degats: 24, vitesse: 46, portee: 52, cadence: 1.4, r: 42, xp: 40, or: 1, depuis: 1e9, poids: 0, armure: 4, boss: true, taille: 1.25 },
  roilapin: { id: 'roilapin', nom: 'Sa Majesté Lapin', pv: 1050, degats: 26, vitesse: 88, portee: 46, cadence: 1.1, r: 34, xp: 40, or: 1, depuis: 1e9, poids: 0, armure: 2, boss: true, taille: 1.15 },
  dragon: { id: 'dragon', nom: 'Le Dragon', pv: 1500, degats: 32, vitesse: 58, portee: 70, cadence: 1.5, r: 48, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 5, boss: true, taille: 1.05 },
  // monstres des événements : ils n'arrivent jamais seuls
  pouledor: { id: 'pouledor', nom: 'Poule aux œufs d’or', pv: 430, degats: 0, vitesse: 150, portee: 20, cadence: 9, r: 15, xp: 8, or: 1, depuis: 1e9, poids: 0, taille: .62 },
  geolier: { id: 'geolier', nom: 'Geôlier', pv: 115, degats: 17, vitesse: 74, portee: 32, cadence: 1.15, r: 17, xp: 5, or: .5, depuis: 1e9, poids: 0, armure: 2, taille: .58 },
  tombeau: { id: 'tombeau', nom: 'Tombe agitée', pv: 150, degats: 0, vitesse: 0, portee: 0, cadence: 9, r: 22, xp: 10, or: 1, depuis: 1e9, poids: 0, armure: 2, taille: .72 },
  pelerin: { id: 'pelerin', nom: 'Escargot pèlerin', pv: 74, degats: 17, vitesse: 74, portee: 26, cadence: 1.2, r: 17, xp: 4, or: .4, depuis: 1e9, poids: 0, armure: 2, taille: .54 },
  tresorier: { id: 'tresorier', nom: 'Escargot trésorier', pv: 260, degats: 22, vitesse: 62, portee: 30, cadence: 1.3, r: 21, xp: 12, or: 1, depuis: 1e9, poids: 0, armure: 4, semi: true, taille: .66 },
  dragonne: { id: 'dragonne', nom: 'Maman Dragon', pv: 9999, degats: 24, vitesse: 120, portee: 56, cadence: 1.1, r: 38, xp: 0, or: 0, depuis: 1e9, poids: 0, invincible: true, taille: .8 },
  /** Sort de la tombe d'un ami : il a la tête d'un de ses héros */
  fantome: { id: 'fantome', nom: 'Fantôme d’équipe', pv: 78, degats: 12, vitesse: 66, portee: 28, cadence: 1.3, r: 16, xp: 6, or: 0, depuis: 1e9, poids: 0, taille: .56 },
  feufollet: { id: 'feufollet', nom: 'Mini feu follet', pv: 62, degats: 6, vitesse: 88, portee: 24, cadence: 1.1, r: 14, xp: 4, or: 1, depuis: 1e9, poids: 0, taille: .56 },
  demonmoyen: { id: 'demonmoyen', nom: 'Démon moyen', pv: 1265, degats: 27.6, vitesse: 70, portee: 48, cadence: 1.3, r: 28, xp: 24, or: 1, depuis: 1e9, poids: 0, armure: 2, boss: true, grand: true, taille: .98 },
  belze: { id: 'belze', nom: 'Belzé Ki Buth, roi des démons', pv: 1600, degats: 24, vitesse: 62, portee: 64, cadence: 1.4, r: 44, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 4, boss: true, grand: true, taille: 1.12 },
  // monstres des donjons
  gardien: { id: 'gardien', nom: 'Sire Aubergine', pv: 1000, degats: 30, vitesse: 74, portee: 50, cadence: 1.3, r: 26, xp: 34, or: 1, depuis: 1e9, poids: 0, armure: 4, semi: true, coup: 'hallebarde', taille: .92 },
  livre: { id: 'livre', nom: 'Livre qui mord', pv: 44, degats: 13, vitesse: 96, portee: 26, cadence: 1, r: 14, xp: 2, or: .22, depuis: 60, poids: 0, taille: .52 },
  encrier: { id: 'encrier', nom: 'Encrier sur pattes', pv: 48, degats: 13, vitesse: 62, portee: 175, cadence: 2.2, r: 14, xp: 3, or: .28, depuis: 90, poids: 0, shot: 'encre', taille: .52 },
  plume: { id: 'plume', nom: 'Plume qui pique', pv: 46, degats: 20, vitesse: 82, portee: 26, cadence: 1.2, r: 13, xp: 3, or: .28, depuis: 130, poids: 0, coup: 'charge', taille: .54 },
  moine: { id: 'moine', nom: 'Dom Robusta', pv: 2150, degats: 16, vitesse: 74, portee: 48, cadence: 1.2, r: 30, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 2, boss: true, grand: true, taille: .94 },
  saucisse: { id: 'saucisse', nom: 'Saucisse enflammée', pv: 52, degats: 15, vitesse: 90, portee: 27, cadence: 1.05, r: 14, xp: 3, or: .24, depuis: 1e9, poids: 0, taille: .54 },
  braisette: { id: 'braisette', nom: 'Braise sauteuse', pv: 22, degats: 9, vitesse: 118, portee: 24, cadence: .95, r: 12, xp: 1, or: .16, depuis: 1e9, poids: 0, taille: .46 },
  gril: { id: 'gril', nom: 'Gril à pattes', pv: 120, degats: 19, vitesse: 52, portee: 34, cadence: 1.4, r: 20, xp: 6, or: .5, depuis: 1e9, poids: 0, armure: 3, coup: 'crachat', taille: .62 },
  golem: { id: 'golem', nom: 'Braséro le Ventru', pv: 2500, degats: 32, vitesse: 64, portee: 66, cadence: 1.4, r: 46, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 4, boss: true, grand: true, taille: .9 },
  arachnee: { id: 'arachnee', nom: 'Petite araignée', pv: 18, degats: 7, vitesse: 124, portee: 23, cadence: .9, r: 11, xp: 1, or: .13, depuis: 1e9, poids: 0, taille: .44 },
  sauteuse: { id: 'sauteuse', nom: 'Araignée sauteuse', pv: 64, degats: 20, vitesse: 70, portee: 28, cadence: 1.2, r: 16, xp: 4, or: .32, depuis: 1e9, poids: 0, coup: 'saut', taille: .6 },
  cocon: { id: 'cocon', nom: 'Cocon', pv: 84, degats: 0, vitesse: 0, portee: 0, cadence: 9, r: 18, xp: 3, or: .3, depuis: 1e9, poids: 0, taille: .62 },
  aragne: { id: 'aragne', nom: 'Mamie Huit-Pattes', pv: 2600, degats: 26, vitesse: 78, portee: 60, cadence: 1.3, r: 42, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 3, boss: true, grand: true, taille: .9 },
  // la montagne : leur poids au tirage est dans regions.ts
  bonhomme: { id: 'bonhomme', nom: 'Bonhomme de neige rancunier', pv: 46, degats: 13, vitesse: 48, portee: 27, cadence: 1.3, r: 17, xp: 2, or: .22, depuis: 0, poids: 0, taille: .56 },
  tete: { id: 'tete', nom: 'Tête de bonhomme', pv: 13, degats: 7, vitesse: 138, portee: 22, cadence: 1, r: 11, xp: 1, or: .08, depuis: 1e9, poids: 0, taille: .5 },
  manchot: { id: 'manchot', nom: 'Manchot en retard au gala', pv: 24, degats: 8, vitesse: 84, portee: 23, cadence: 1, r: 13, xp: 1, or: .14, depuis: 0, poids: 0, groupe: 2, taille: .5 },
  loup: { id: 'loup', nom: 'Loup en doudoune', pv: 27, degats: 10, vitesse: 104, portee: 25, cadence: .95, r: 14, xp: 2, or: .17, depuis: 40, poids: 0, groupe: 3, armure: 1, taille: .54 },
  glacon: { id: 'glacon', nom: 'Glaçon ambulant', pv: 48, degats: 12, vitesse: 60, portee: 26, cadence: 1.2, r: 16, xp: 3, or: .24, depuis: 75, poids: 0, armure: 2, taille: .54 },
  sapin: { id: 'sapin', nom: 'Sapin vengeur', pv: 58, degats: 11, vitesse: 46, portee: 170, cadence: 2.6, r: 16, xp: 4, or: .3, depuis: 130, poids: 0, shot: 'aiguille', taille: .62 },
  yeti: { id: 'yeti', nom: 'Yéti frileux', pv: 390, degats: 30, vitesse: 56, portee: 44, cadence: 1.4, r: 28, xp: 16, or: 1, depuis: 100, poids: 0, semi: true, coup: 'choc', taille: .86 },
  mammouth: { id: 'mammouth', nom: 'Maurice le Mammouth', pv: 1250, degats: 26, vitesse: 54, portee: 62, cadence: 1.5, r: 48, xp: 42, or: 1, depuis: 1e9, poids: 0, armure: 4, boss: true, taille: 1.02 },
  enrhume: { id: 'enrhume', nom: 'Le Dragon enrhumé', pv: 1500, degats: 31, vitesse: 58, portee: 70, cadence: 1.5, r: 48, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 5, boss: true, taille: 1.05 },
  nain: { id: 'nain', nom: 'Nain gréviste', pv: 60, degats: 15, vitesse: 74, portee: 30, cadence: 1.15, r: 15, xp: 3, or: .34, depuis: 1e9, poids: 0, armure: 1, taille: .54 },
  chauvesouris: { id: 'chauvesouris', nom: 'Chauve-souris de l’équipe de nuit', pv: 19, degats: 8, vitesse: 126, portee: 23, cadence: .95, r: 12, xp: 1, or: .15, depuis: 1e9, poids: 0, taille: .5 },
  wagonnet: { id: 'wagonnet', nom: 'Wagonnet fou', pv: 112, degats: 21, vitesse: 46, portee: 32, cadence: 1.4, r: 20, xp: 6, or: .55, depuis: 1e9, poids: 0, armure: 3, coup: 'charge', taille: .64 },
  balourd: { id: 'balourd', nom: 'Le Balourd', pv: 2650, degats: 29, vitesse: 62, portee: 66, cadence: 1.4, r: 46, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 4, boss: true, grand: true, taille: .92 },
  // le trône givré : ses règles sont dans trone.ts
  goule: { id: 'goule', nom: 'Goule en pantoufles', pv: 40, degats: 12, vitesse: 90, portee: 26, cadence: 1, r: 14, xp: 2, or: .2, depuis: 0, poids: 0, groupe: 3, taille: .54 },
  banshee: { id: 'banshee', nom: 'Banshee enrouée', pv: 46, degats: 14, vitesse: 66, portee: 185, cadence: 2.5, r: 14, xp: 4, or: .3, depuis: 90, poids: 0, shot: 'cri', taille: .58 },
  recousu: { id: 'recousu', nom: 'Le Recousu', pv: 430, degats: 30, vitesse: 52, portee: 46, cadence: 1.4, r: 29, xp: 18, or: 1, depuis: 100, poids: 0, semi: true, coup: 'crochet', taille: .88 },
  ossidraga: { id: 'ossidraga', nom: 'Dame Ossidraga', pv: 1450, degats: 29, vitesse: 62, portee: 68, cadence: 1.4, r: 48, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 3, boss: true, taille: 1.04 },
  bloc: { id: 'bloc', nom: 'Bloc de glace', pv: 62, degats: 10, vitesse: 0, portee: 0, cadence: 9, r: 24, xp: 0, or: 0, depuis: 1e9, poids: 0, solide: true, taille: .8 },
  pilone: { id: 'pilone', nom: 'Pylône du sommeil', pv: 420, degats: 15, vitesse: 0, portee: 0, cadence: 9, r: 34, xp: 40, or: 1, depuis: 1e9, poids: 0, armure: 2, solide: true, taille: 1 },
  lichen: { id: 'lichen', nom: 'Arthrose, le Roi Lichen', pv: 2150, degats: 23, vitesse: 62, portee: 66, cadence: 1.5, r: 44, xp: 120, or: 1, depuis: 1e9, poids: 0, armure: 4, boss: true, grand: true, taille: .94 },
  // Sainte-Méfiance : ses règles sont dans village.ts
  citrouille: { id: 'citrouille', nom: 'Citrouille ricaneuse', pv: 48, degats: 12, vitesse: 84, portee: 26, cadence: 1.15, r: 16, xp: 2, or: .22, depuis: 0, poids: 0, armure: 1, taille: .56 },
  corbeau: { id: 'corbeau', nom: 'Corbeau de mauvais augure', pv: 16, degats: 7, vitesse: 122, portee: 23, cadence: .95, r: 12, xp: 1, or: .13, depuis: 0, poids: 0, groupe: 3, taille: .5 },
  cane: { id: 'cane', nom: 'Cane cancanière', pv: 42, degats: 12, vitesse: 62, portee: 175, cadence: 2.4, r: 14, xp: 3, or: .26, depuis: 90, poids: 0, shot: 'rumeur', taille: .56 },
  louveteau: { id: 'louveteau', nom: 'Louveteau stagiaire', pv: 20, degats: 8, vitesse: 116, portee: 23, cadence: .95, r: 12, xp: 1, or: .11, depuis: 1e9, poids: 0, groupe: 3, taille: .5 },
  epouvantard: { id: 'epouvantard', nom: 'L’Épouvantard', pv: 410, degats: 30, vitesse: 56, portee: 44, cadence: 1.4, r: 26, xp: 17, or: 1, depuis: 100, poids: 0, semi: true, coup: 'choc', taille: .88 },
  ombre: { id: 'ombre', nom: 'L’Ombre', pv: 520, degats: 16, vitesse: 0, portee: 0, cadence: 9, r: 30, xp: 24, or: 1, depuis: 1e9, poids: 0, solide: true, taille: .92 },
  petiteombre: { id: 'petiteombre', nom: 'Petite ombre', pv: 62, degats: 13, vitesse: 90, portee: 25, cadence: 1.1, r: 14, xp: 5, or: .35, depuis: 1e9, poids: 0, taille: .6 },
  garou: { id: 'garou', nom: 'Jean-Loup Garou', pv: 2250, degats: 25, vitesse: 84, portee: 58, cadence: 1.25, r: 38, xp: 90, or: 1, depuis: 1e9, poids: 0, armure: 3, boss: true, grand: true, taille: .96 },
  // Le Grand Déménagement : ses règles sont dans convoi.ts
  carton: { id: 'carton', nom: 'Carton à pattes', pv: 46, degats: 12, vitesse: 88, portee: 26, cadence: 1.1, r: 16, xp: 2, or: .22, depuis: 0, poids: 0, taille: .56 },
  limace: { id: 'limace', nom: 'Limace expulsée', pv: 78, degats: 14, vitesse: 52, portee: 28, cadence: 1.4, r: 17, xp: 3, or: .24, depuis: 0, poids: 0, taille: .62 },
  douanier: { id: 'douanier', nom: 'Douanier tatillon', pv: 42, degats: 12, vitesse: 64, portee: 175, cadence: 2.3, r: 14, xp: 3, or: .28, depuis: 80, poids: 0, shot: 'tampon', taille: .56 },
  jardinier: { id: 'jardinier', nom: 'Le Jardinier', pv: 430, degats: 30, vitesse: 58, portee: 44, cadence: 1.4, r: 28, xp: 17, or: 1, depuis: 100, poids: 0, semi: true, coup: 'charge', taille: .84 },
  percepteur: { id: 'percepteur', nom: 'Percepteur', pv: 96, degats: 10, vitesse: 100, portee: 26, cadence: 1.4, r: 16, xp: 6, or: .6, depuis: 1e9, poids: 0, taille: .66 },
  barriere: { id: 'barriere', nom: 'Dame Barrière', pv: 2150, degats: 22, vitesse: 78, portee: 62, cadence: 1.3, r: 38, xp: 95, or: 1, depuis: 1e9, poids: 0, armure: 3, boss: true, grand: true, taille: .92 },
  // les Archives sans fin : leurs règles sont dans archives.ts. Le livre, l'encrier et la plume de la Bibliothèque interdite y vivent aussi.
  rat: { id: 'rat', nom: 'Rat de bibliothèque', pv: 40, degats: 12, vitesse: 94, portee: 26, cadence: 1, r: 14, xp: 2, or: .22, depuis: 0, poids: 0, taille: .54 },
  avion: { id: 'avion', nom: 'Avion en papier', pv: 14, degats: 7, vitesse: 128, portee: 22, cadence: 1.1, r: 12, xp: 1, or: .12, depuis: 20, poids: 0, groupe: 3, taille: .5 },
  chut: { id: 'chut', nom: 'Surveillant de salle', pv: 44, degats: 12, vitesse: 62, portee: 175, cadence: 2.4, r: 14, xp: 3, or: .28, depuis: 80, poids: 0, shot: 'chut', taille: .54 },
  dico: { id: 'dico', nom: 'Le Dictionnaire', pv: 440, degats: 31, vitesse: 54, portee: 44, cadence: 1.5, r: 28, xp: 17, or: 1, depuis: 100, poids: 0, semi: true, coup: 'choc', taille: .84 },
  censeur: { id: 'censeur', nom: 'Le Censeur', pv: 170, degats: 15, vitesse: 112, portee: 44, cadence: 1.4, r: 17, xp: 9, or: .8, depuis: 1e9, poids: 0, taille: .66 },
  auteur: { id: 'auteur', nom: 'L’Auteur', pv: 2350, degats: 25, vitesse: 76, portee: 58, cadence: 1.3, r: 36, xp: 100, or: 1, depuis: 1e9, poids: 0, armure: 3, boss: true, grand: true, taille: .94 },
  // le Bois Éteint : leur poids au tirage est dans regions.ts
  papillon: { id: 'papillon', nom: 'Papillon de nuit', pv: 13, degats: 6, vitesse: 128, portee: 22, cadence: 1, r: 11, xp: 1, or: .11, depuis: 0, poids: 0, groupe: 4, taille: .5 },
  penombre: { id: 'penombre', nom: 'Pénombre', pv: 46, degats: 12, vitesse: 96, portee: 25, cadence: 1.1, r: 15, xp: 2, or: .2, depuis: 0, poids: 0, taille: .56 },
  timide: { id: 'timide', nom: 'Tireur timide', pv: 40, degats: 13, vitesse: 78, portee: 206, cadence: 2.6, r: 13, xp: 4, or: .34, depuis: 35, poids: 0, taille: .54 },
  hibou: { id: 'hibou', nom: 'Hibou grognon', pv: 42, degats: 12, vitesse: 64, portee: 178, cadence: 2.5, r: 14, xp: 3, or: .26, depuis: 80, poids: 0, shot: 'hou', taille: .56 },
  luciole: { id: 'luciole', nom: 'Luciole économique', pv: 26, degats: 5, vitesse: 70, portee: 22, cadence: 1.3, r: 12, xp: 2, or: .3, depuis: 25, poids: 0, taille: .5 },
  croquemitaine: { id: 'croquemitaine', nom: 'Le Croque-mitaine', pv: 420, degats: 29, vitesse: 55, portee: 44, cadence: 1.4, r: 27, xp: 17, or: 1, depuis: 100, poids: 0, semi: true, coup: 'crochet', taille: .88 },
  eteignoir: { id: 'eteignoir', nom: 'L’Éteignoir', pv: 2350, degats: 24, vitesse: 80, portee: 60, cadence: 1.3, r: 38, xp: 100, or: 1, depuis: 1e9, poids: 0, armure: 3, boss: true, grand: true, taille: .95 },
  // la montagne du Dragon : leur poids au tirage est dans regions.ts
  kobold: { id: 'kobold', nom: 'Kobold comptable', pv: 36, degats: 12, vitesse: 92, portee: 25, cadence: 1, r: 14, xp: 2, or: .24, depuis: 0, poids: 0, taille: .54 },
  piecette: { id: 'piecette', nom: 'Pièce à pattes', pv: 13, degats: 6, vitesse: 126, portee: 22, cadence: 1, r: 10, xp: 1, or: .34, depuis: 0, poids: 0, groupe: 4, taille: .46 },
  salamandre: { id: 'salamandre', nom: 'Salamandre tiède', pv: 44, degats: 13, vitesse: 62, portee: 176, cadence: 2.4, r: 14, xp: 3, or: .26, depuis: 70, poids: 0, shot: 'postillon', taille: .56 },
  notaire: { id: 'notaire', nom: 'Le Notaire', pv: 440, degats: 30, vitesse: 54, portee: 44, cadence: 1.5, r: 27, xp: 17, or: 1, depuis: 100, poids: 0, semi: true, coup: 'choc', taille: .86 },
  dragobert: { id: 'dragobert', nom: 'Dragobert', pv: 900, degats: 32, vitesse: 62, portee: 66, cadence: 1.5, r: 40, xp: 60, or: 1, depuis: 1e9, poids: 0, armure: 5, boss: true, taille: 1.3 },
  papy: { id: 'papy', nom: 'Papy Romane', pv: 2600, degats: 21, vitesse: 74, portee: 74, cadence: 1.5, r: 52, xp: 160, or: 1, depuis: 1e9, poids: 0, armure: 4, boss: true, grand: true, taille: 1.18 },
  // la fin de partie longue : ses règles sont dans maitre.ts
  maitre: { id: 'maitre', nom: 'Le Maître du Donjon', pv: 900, degats: 27, vitesse: 66, portee: 58, cadence: 1.5, r: 40, xp: 90, or: 1, depuis: 1e9, poids: 0, armure: 3, boss: true, grand: true, taille: 1 },
};
export const BOSS_EVERY = 210;
/** Vitesse générale des déplacements : héros, monstres, charges et projectiles ennemis */
export const ALLURE = 1.1;

export type Rarity = 0 | 1 | 2 | 3;
export const RARITY = [{ nom: 'Commun', k: 1, vente: 30 }, { nom: 'Rare', k: 1.7, vente: 90 }, { nom: 'Épique', k: 2.8, vente: 260 }, { nom: 'Légendaire', k: 1, vente: 1200 }] as const;
export interface ItemDef { id: string; nom: string; icone: string; mods: Partial<Mods>; blague: string; /** Objet légendaire : le seul héros qui peut le porter, et ce qu'il change */ pour?: HeroId; effet?: string }
export const ITEMS: ItemDef[] = [
  { id: 'bouclier', nom: 'Bouclier de mamie', icone: 'ecu', mods: { armure: 1.5, pv: .05 }, blague: 'Sert aussi de plat à gratin.' },
  { id: 'theiereb', nom: 'Théière ébréchée', icone: 'theiere', mods: { soin: .14, regen: .4 }, blague: 'Fuit, mais avec élégance.' },
  { id: 'epeeb', nom: 'Épée de location', icone: 'epee', mods: { force: .09 }, blague: 'À rendre propre avant lundi.' },
  { id: 'hacheb', nom: 'Hache à beurre', icone: 'hache', mods: { force: .06, crit: .03 }, blague: 'Le beurre n’a aucune chance.' },
  { id: 'couronneb', nom: 'Couronne en carton', icone: 'couronne', mods: { or: .12 }, blague: 'Il manque la fève.' },
  { id: 'craneb', nom: 'Crâne de tonton', icone: 'crane', mods: { sorts: .1 }, blague: 'Il aurait voulu servir.' },
  { id: 'torche', nom: 'Torche de poche', icone: 'flamme', mods: { sorts: .07, force: .04 }, blague: 'Ne pas mettre dans la poche.' },
  { id: 'carotte', nom: 'Carotte aiguisée', icone: 'carotte', mods: { cadence: .07 }, blague: 'Prise à un lapin. Il la cherche.' },
  { id: 'coquille', nom: 'Coquille de roi', icone: 'escargot', mods: { armure: 2, vitesse: -.02 }, blague: 'Trois pièces, vue dégagée.' },
  { id: 'chaussette', nom: 'Chaussette de sept lieues', icone: 'chaussette', mods: { vitesse: .05 }, blague: 'La gauche. La droite est à Rouen.' },
  { id: 'fromage', nom: 'Fromage béni', icone: 'fromage', mods: { pv: .1 }, blague: 'L’odeur tient les démons à distance. Et les amis.' },
  { id: 'clochette', nom: 'Clochette de chèvre', icone: 'clochette', mods: { aimant: .2, exp: .03 }, blague: 'La chèvre suit à deux jours de marche.' },
  { id: 'grimoire', nom: 'Grimoire à colorier', icone: 'livre', mods: { exp: .08 }, blague: 'Dépasser porte malheur.' },
  { id: 'dent', nom: 'Dent de dragon', icone: 'dent', mods: { crit: .05, force: .03 }, blague: 'De lait. Il faut bien commencer.' },
  { id: 'oreiller', nom: 'Oreiller de voyage', icone: 'oreiller', mods: { reveil: .1, regen: .3 }, blague: 'On meurt mieux reposé.' },
  { id: 'lunettes', nom: 'Lunettes d’archère', icone: 'lunettes', mods: { portee: .08, crit: .02 }, blague: 'Elle voit enfin l’épaule.' },
];
/** Un par héros. Ils ne sortent d'aucun coffre : seul le Maître du Donjon en donne, dans les crans élevés. */
export const LEGENDAIRES: ItemDef[] = (Object.keys(HEROES) as HeroId[]).map((h) => ({ id: `l-${h}`, pour: h, ...LEGENDES[h] }));
export const ITEM = Object.fromEntries([...ITEMS, ...LEGENDAIRES].map((i) => [i.id, i])) as Record<string, ItemDef>;
export function itemMods(tpl: string, rarity: number): Partial<Mods> {
  const k = RARITY[rarity as Rarity]?.k ?? 1, out: Partial<Mods> = {};
  for (const [m, v] of Object.entries(ITEM[tpl]?.mods ?? {}) as [Mod, number][]) out[m] = v < 0 ? v : Math.round(v * k * 1000) / 1000;
  return out;
}
const PCT = (n: number) => `${n > 0 ? '+' : '−'}${String(Math.abs(Math.round(n * 100))).replace('.', ',')} %`;
const NUM = (n: number) => `${n > 0 ? '+' : '−'}${String(Math.abs(Math.round(n * 10) / 10)).replace('.', ',')}`;
export const MOD_NOM: Record<Mod, (v: number) => string> = {
  pv: (v) => `Vie ${PCT(v)}`, force: (v) => `Dégâts ${PCT(v)}`, cadence: (v) => `Vitesse d’attaque ${PCT(v)}`, portee: (v) => `Portée ${PCT(v)}`, vitesse: (v) => `Vitesse ${PCT(v)}`,
  armure: (v) => `Armure ${NUM(v)}`, crit: (v) => `Coups critiques ${PCT(v)}`, or: (v) => `Or ${PCT(v)}`, exp: (v) => `Expérience ${PCT(v)}`, soin: (v) => `Soins ${PCT(v)}`, sorts: (v) => `Attaques actives ${PCT(v)}`,
  regen: (v) => `${NUM(v)} PV par seconde`, reveil: (v) => `Retour plus rapide ${PCT(v)}`, aimant: (v) => `Ramassage ${PCT(v)}`, esquive: (v) => `Coups bloqués ${PCT(v)}`, invoc: (v) => `Renforts ${PCT(v)}`, recharge: (v) => `Attaques actives prêtes plus tôt ${PCT(v)}`,
};
export const modsText = (m: Partial<Mods>) => (Object.entries(m) as [Mod, number][]).map(([k, v]) => MOD_NOM[k](v)).join(', ');

// ---------- taverne : or permanent
export type Track = 'pv' | 'force' | 'cadence';
export const TRACKS: Record<Track, { nom: string; effet: string; pas: number }> = {
  pv: { nom: 'Vigueur', effet: 'Vie +6 %', pas: .06 }, force: { nom: 'Force', effet: 'Dégâts +6 %', pas: .06 }, cadence: { nom: 'Adresse', effet: 'Attaque 4 % plus vite', pas: .04 },
};
export const MAX_TRACK = 10;
export const trackCost = (lvl: number) => Math.round(30 * 1.42 ** lvl / 5) * 5;
export const spentOn = (lvls: Record<Track, number>) => (Object.keys(TRACKS) as Track[]).reduce((a, t) => { for (let i = 0; i < lvls[t]; i++) a += trackCost(i); return a; }, 0);
/** Prix de la 3e, 4e, 5e et 6e place */
export const SLOT_COST = [0, 0, 120, 450, 1200];
export const ITEM_SLOTS = 3, CHEST_PITY = 4;
export const xpNeed = (lvl: number) => Math.round(15 + lvl * 5.5 + lvl * lvl * .27);
