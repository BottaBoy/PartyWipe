// Textes de la fin de partie longue : un objet légendaire par héros (crans élevés), et une forme ultime par héros (une attaque au niveau 5, jusqu'à la fin de la partie). Les règles sont dans ultimes.ts.
import type { HeroId, Mods } from './data';

/** À partir de quel cran les objets légendaires tombent */
export const CRAN_LEGENDE = 3;
/** Chance d'en gagner un quand le Maître du Donjon est battu : 40 % au cran 3, certain au cran 9 */
export const chanceLegende = (cran: number): number => cran < CRAN_LEGENDE ? 0 : Math.min(1, .4 + .1 * (cran - CRAN_LEGENDE));
interface L { nom: string; icone: string; effet: string; blague: string; mods: Partial<Mods> }
export const LEGENDES: Record<HeroId, L> = {
  chevalier: { nom: 'Lettre de réembauche', icone: 'lettre', effet: 'Garde : son cheval revient, et piétine tout autour de l’équipe pendant 6 s.', blague: 'Le cheval a négocié. Durement.', mods: { pv: .15, armure: 2 } },
  archere: { nom: 'La vache du couloir', icone: 'vache', effet: 'Tir perçant : elle tire la vache, qui traverse l’écran.', blague: 'On la lui a rendue. La vache n’a pas été consultée.', mods: { force: .15, portee: .1 } },
  mage: { nom: 'Allumette de concours', icone: 'allumette', effet: 'Les ennemis vaincus par Pyrus explosent à leur tour.', blague: 'Médaille d’or. Fondue.', mods: { sorts: .2 } },
  berserk: { nom: 'Coussin de méditation', icone: 'coussin', effet: 'Son Tourbillon dure trois fois plus longtemps.', blague: 'Elle médite. En tournant. En criant.', mods: { force: .15, pv: .1 } },
  pretre: { nom: 'Samovar sans fond', icone: 'samovar', effet: 'Chacun de ses soins ébouillante aussi l’ennemi le plus proche du blessé.', blague: 'Il fuit depuis l’an 1003. C’est sa fonction.', mods: { soin: .25 } },
  necro: { nom: 'Fémur de Gérard', icone: 'femur', effet: 'Relève-toi : un seul squelette, énorme, qui ne repart plus. Il s’appelle Gérard.', blague: 'Gérard y tient beaucoup. Rends-le-lui.', mods: { invoc: .15, pv: .1 } },
  demoniste: { nom: 'Contrat en or massif', icone: 'contratdor', effet: 'Ses attaques ne lui coûtent plus de vie, et deux diablotins viennent en plus.', blague: 'Signé par le Diable. Il a relu trop tard.', mods: { sorts: .15 } },
  voleuse: { nom: 'Double des clés du roi', icone: 'cles', effet: 'Dans le dos : si l’ennemi tombe, elle recommence aussitôt.', blague: 'Le roi en avait six. Il lui en reste une.', mods: { crit: .1, cadence: .08 } },
  artificier: { nom: 'Permis définitif', icone: 'permis', effet: 'Sa tourelle a des pattes : elle suit l’équipe et ne s’arrête plus.', blague: 'Recollé trois fois. Le bureau ne répond plus.', mods: { invoc: .2 } },
  paladine: { nom: 'Vœu de silence encadré', icone: 'cadre', effet: 'Sa Terre sainte marche avec elle, et dure deux fois plus longtemps.', blague: 'Elle le montre à tout le monde. Avec les commentaires.', mods: { pv: .12, soin: .15 } },
  druide: { nom: 'Miel de contrebande', icone: 'miel', effet: 'Reste ours deux fois plus longtemps. Chaque ennemi vaincu en ours prolonge la forme.', blague: 'On avait pourtant dit de ne pas lui en proposer.', mods: { force: .15, pv: .1 } },
  barde: { nom: 'Partition sans fin', icone: 'partition', effet: 'Sa Ritournelle ne s’arrête plus tant qu’il est debout.', blague: 'Le public a retrouvé la dernière page. Il l’a brûlée.', mods: { sorts: .12, pv: .1 } },
  canin: { nom: 'Dictionnaire à mâcher', icone: 'dico', effet: 'Correction : il corrige aussi les quatre plus gros du voisinage.', blague: 'Relié pleine peau. Il en est au « M ».', mods: { force: .12, crit: .06 } },
  cuisiniere: { nom: 'Louche de géante', icone: 'louche', effet: 'Autour de sa Marmite, un ennemi vaincu sur trois devient un rôti.', blague: 'Elle ne dit pas de quoi. Mange.', mods: { pv: .15, soin: .1 } },
  automate: { nom: 'Certificat d’époque', icone: 'certificat', effet: 'Il ne surchauffe plus jamais.', blague: 'Tamponné en l’an mille. Au stylo bille.', mods: { force: .1 } },
  bibliothecaire: { nom: 'Carte de membre à vie', icone: 'carte', effet: 'Bibliothèque Ikoa : elles tombent par trois, en dominos.', blague: 'À sa vie à elle. Pas à la tienne.', mods: { exp: .08, sorts: .12 } },
  duelliste: { nom: 'L’autre gant', icone: 'gant', effet: 'Un duel gagné compte double, et le suivant est déjà prêt.', blague: 'Il cherchait la paire depuis onze ans.', mods: { cadence: .1, pv: .08 } },
  mime: { nom: 'La boîte', icone: 'boite', effet: 'Son Mur invisible devient une boîte, fermée autour de l’équipe.', blague: '(il a trouvé la porte. Elle est fermée.)', mods: { esquive: .06, pv: .1 } },
  vampire: { nom: 'Carte du groupe universel', icone: 'cartesang', effet: 'Sa poche se remplit deux fois plus vite, et la Transfusion n’en vide que la moitié.', blague: 'Compatible avec tout le monde. Surtout à table.', mods: { pv: .1, soin: .15 } },
  touriste: { nom: 'Boule à neige de Brest', icone: 'bouleneige', effet: 'Enlèvement : trois soucoupes au lieu d’une.', blague: 'Quand on la secoue, il y a des gens dedans.', mods: { force: .12, portee: .08 } },
  mouton: { nom: 'Sonnette du berger', icone: 'sonnette', effet: 'Le troupeau : il passe, puis repasse dans l’autre sens.', blague: 'Elle sonne, ils viennent. Le berger, lui, a déménagé.', mods: { force: .1, pv: .12 } },
  aventurier: { nom: 'Le treizième chapeau', icone: 'chapeau13', effet: 'Son fouet claque tout autour de lui.', blague: 'Il n’en avait que douze. Celui-là est venu tout seul.', mods: { force: .12, esquive: .04 } },
  barbare: { nom: 'Planning validé', icone: 'planning', effet: 'Coup planifié : il le donne deux fois.', blague: 'Signé par le gobelin. Juste avant.', mods: { force: .12, armure: 1 } },
  ecchymose: { nom: 'Certificat de bonne santé', icone: 'certifsante', effet: 'À zéro, il se bat 8 s, et chaque ennemi vaincu lui rend de la vie.', blague: 'Le médecin a signé de loin. De très loin.', mods: { pv: .15 } },
  faucheuse: { nom: 'Le carnet plein', icone: 'carnet', effet: 'C’est l’heure : chaque ennemi achevé recharge ses autres attaques.', blague: 'Toutes les pages sont prises. La tienne est cornée.', mods: { sorts: .15 } },
  prince: { nom: 'Cassette du royaume', icone: 'cassette', effet: 'Chaque pièce ramassée le soigne.', blague: 'Il l’a cachée. Il ne sait plus où. Il est assis dessus.', mods: { pv: .12, or: .1 } },
};

/** Forme ultime : elle vient quand une attaque atteint le niveau 5, et reste jusqu'à la fin de la partie */
export const ULTIMES: Record<HeroId, { nom: string; effet: string; cri: string }> = {
  chevalier: { nom: 'Sire Cabosse, intégral', effet: 'Toutes les 6 s, un bouclier pour toute l’équipe.', cri: 'Je ne vois plus rien. En avant !' },
  archere: { nom: 'Fléchette, œil de lynx', effet: 'Deux flèches de plus, et toutes traversent.', cri: 'L’épaule. Cette fois, je vise l’épaule.' },
  mage: { nom: 'Pyrus, Grand Feu', effet: 'Une météorite tombe toutes les 4 s.', cri: 'Quelqu’un a une taverne ?' },
  berserk: { nom: 'Gudrun, vraiment calme', effet: 'Frappe tout autour d’elle, et chaque coup la soigne.', cri: 'Je suis calme. JE SUIS CALME !' },
  pretre: { nom: 'Frère Tisane, bien infusé', effet: 'Toutes les 4 s, soigne toute l’équipe.', cri: 'Trois minutes. Il fallait trois minutes.' },
  necro: { nom: 'Mortimer Premier, roi des os', effet: 'Un ennemi vaincu sur cinq se relève pour lui.', cri: 'Mes sujets ! Enfin, ce qu’il en reste.' },
  demoniste: { nom: 'Maître Clause, associé', effet: 'Un diablotin gratuit toutes les 3 s.', cri: 'Relisez la page neuf. Trop tard.' },
  voleuse: { nom: 'Violette, introuvable', effet: 'Esquive +25 %, coups critiques +25 %.', cri: 'Je suis derrière toi. Non, l’autre derrière.' },
  artificier: { nom: 'Barnabé, Grand Oups', effet: 'Une bombe sur trois est énorme.', cri: 'Celle-là, je ne l’ai pas testée.' },
  paladine: { nom: 'Dame Vertu, à pleine voix', effet: 'Un marteau tombe sur le plus gros toutes les 4 s.', cri: 'MON SILENCE EST TERMINÉ !' },
  druide: { nom: 'Père Racine, vieux chêne', effet: 'Toutes les 5 s, ses racines clouent les voisins et soignent l’équipe.', cri: 'Deux cents ans. Je les fais, là.' },
  barde: { nom: 'Fanfaron, fanfare royale', effet: 'Toutes les 3 s, une fausse note repousse et blesse autour.', cri: 'Et maintenant, tous ensemble. Non ?' },
  canin: { nom: 'Canis Maximus', effet: 'Toutes les 5 s, il aboie : les petits fuient, les gros vacillent.', cri: 'Ouaf. Pardon. « Latravi. »' },
  cuisiniere: { nom: 'Tallina, trois étoiles', effet: 'Toutes les 9 s, un rôti sort du four, avec son bouclier.', cri: 'Service ! Et personne ne se lève !' },
  automate: { nom: 'Robertron, modèle de luxe', effet: 'Un deuxième rayon, sur un deuxième ennemi.', cri: 'Une option d’époque. Regardez la facture.' },
  bibliothecaire: { nom: 'Heurmione, grande archiviste', effet: 'Un dictionnaire tombe sur un groupe toutes les 4 s.', cri: 'J’AI DIT : SILENCE !' },
  duelliste: { nom: 'Gontran, fine lame', effet: 'Un coup sur trois transperce toute une ligne.', cri: 'Cette fois, j’ai répété.' },
  mime: { nom: 'Firmin, le Grand Muet', effet: 'Il refait les attaques de l’équipe, en plus petit.', cri: '(ouvre la bouche. Tout le monde attend. Il la referme.)' },
  vampire: { nom: 'Comte Globule, chef de service', effet: 'Toutes les 5 s, mord trois ennemis à distance et soigne l’équipe.', cri: 'Au suivant. Au suivant. AU SUIVANT !' },
  touriste: { nom: 'Rose Ouelle, sans déguisement', effet: 'Une vache tombe du ciel toutes les 5 s.', cri: 'Je viens en paix. Enfin, je venais.' },
  mouton: { nom: 'Le Très Grand Mêêêchant Loup', effet: 'Toutes les 5 s, cinq moutons chargent.', cri: 'WOUF ! Cette fois, sans accent !' },
  aventurier: { nom: 'Indigo Jaune, le retour', effet: 'Un gros rocher roule toutes les 6 s.', cri: 'J’ai déjà vécu cette scène. COUREZ !' },
  barbare: { nom: 'Orcan Izé, chef de chantier', effet: 'Toutes les 5 s, un coup au sol assomme autour.', cri: 'On est dans les temps. ON EST DANS LES TEMPS !' },
  ecchymose: { nom: 'Sire Ecchymose, comme neuf', effet: 'Toutes les 4 s, une onde de feu noir autour de lui.', cri: 'Je ne sens rien. Littéralement plus rien.' },
  faucheuse: { nom: 'Blasphemouser, heures sup’', effet: 'Toutes les 4 s, une faux tombe sur le plus blessé.', cri: 'J’ai pris de l’avance. Vous aussi.' },
  prince: { nom: 'Dragobert, grand pour de vrai', effet: 'Toutes les 5 s, un cercle de feu autour de lui.', cri: 'JE SUIS GRAND ! Qui a dit « presque » ?' },
};
