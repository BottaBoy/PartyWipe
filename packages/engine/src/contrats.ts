// Contrats du tavernier : trois petits défis affichés à la taverne, un facile, un moyen, un dur. Le dur donne un héros épique.
// Les parties les font avancer, le serveur les garde.
import { HEROES, HERO_IDS, MOBS, type HeroId, type MobId, type Rarity } from './data';
import type { Game, Party } from './game';
import { poidsDe, type RegionId } from './regions';

export type Fait = 'tue' | 'par' | 'gros' | 'boss' | 'donjon' | 'coffre' | 'or' | 'dinde' | 'niveau' | 'temps' | 'maudit' | 'intact' | 'duo';
/** Avancement d'un contrat pendant la partie */
export interface EtatContrat { id: string; n: number }
export interface Contrat { id: string; taille: 0 | 1 | 2; nom: string; texte: string; blague: string; but: number; fait: Fait; /** Monstre ou héros précis */ quoi?: string; /** En une seule partie : on repart de zéro à chaque fois */ une?: boolean; /** Héros qui doit être dans l'équipe */ avec?: HeroId; or: number; objet?: Rarity; hero?: HeroId }
export const TAILLES = ['Petit contrat', 'Contrat sérieux', 'Grand contrat'] as const;
/** Ce que coûte un contrat déchiré, par taille */
export const DECHIRER = [20, 40, 80] as const;
/** Bonus d'un héros épique */
export const EPIQUE = .06;

const minutes = (n: number) => `${n} minute${n > 1 ? 's' : ''}`, somme = (n: number) => n.toLocaleString('fr-FR');
const CHASSES: Partial<Record<MobId, [string, string, number, string]>> = {
  escargot: ['Salade en danger', 'escargots de combat', 60, 'Ils avancent vers le potager. Il reste onze jours.'],
  gelee: ['Le parquet colle', 'gelées au citron', 70, 'Un client est resté debout depuis mardi. Il ne peut plus partir.'],
  lapin: ['Carottes sous escorte', 'lapins armés', 45, 'Le cuisinier négocie. Il recule en négociant.'],
  poule: ['Omelette pour douze', 'poules en retard', 40, 'Elles ont surtout peur d’être en avance.'],
  squelette: ['Un os pour la soupe', 'squelettes', 30, 'La recette dit « un os ». Le tavernier voit large.'],
  gobelin: ['Il manque des fourchettes', 'gobelins', 35, 'Onze fourchettes, et une cuisse de dinde encore chaude.'],
  belier: ['La porte n’a rien fait', 'béliers de siège', 22, 'La porte était ouverte, en plus.'],
  bonhomme: ['Rendez la carotte', 'bonshommes de neige', 45, 'Le cuisinier a compté. Il en manque quarante-cinq.'],
  manchot: ['Gala interrompu', 'manchots', 60, 'Ils ont réservé pour deux. Ils sont venus à soixante.'],
  goule: ['Pantoufles à rendre', 'goules en pantoufles', 60, 'Le cordonnier les veut par paires. Les goules, elles, sont impaires.'],
  carton: ['Cartons à plat', 'cartons à pattes', 55, 'À recycler. Pliez les pattes d’abord, sinon ils repartent.'],
  rat: ['Pages à recoller', 'rats de bibliothèque', 55, 'Le relieur demande les pages. Le tavernier demande pourquoi elles sentent le fromage.'],
  citrouille: ['Soupe du soir', 'citrouilles ricaneuses', 55, 'Le cuisinier les veut silencieuses. Vous commencez à comprendre.'],
  papillon: ['Rideaux à repriser', 'papillons de nuit', 70, 'Ils ont mangé les rideaux. Le tavernier dormait dedans.'],
  piecette: ['Petite monnaie', 'pièces à pattes', 70, 'Le tavernier rend la monnaie. La monnaie, elle, ne veut pas être rendue.'],
  loup: ['Doudounes à recoudre', 'loups en doudoune', 55, 'Le tailleur veut ses plumes. Toutes.'],
};
/** Où trouver ces monstres-là, quand ils ne vivent que d'un côté */
const PAYS: Partial<Record<MobId, string>> = { escargot: 'dans la plaine', gelee: 'dans la plaine', lapin: 'dans la plaine', poule: 'dans la plaine', bonhomme: 'en montagne', manchot: 'en montagne', loup: 'en montagne', goule: 'au trône givré', citrouille: 'à Sainte-Méfiance', carton: 'sur la route du Grand Déménagement', rat: 'aux Archives sans fin', papillon: 'au Bois Éteint', piecette: 'à la montagne du Dragon' };
/** Un contrat de chasse que ce joueur ne peut pas remplir : il n'a pas encore ouvert la région où vit ce monstre */
export const horsZone = (code: string, zones?: RegionId[]): boolean => !!zones && Object.hasOwn(CHASSES, code) && !zones.some((z) => poidsDe(z, code as MobId) > 0);
/** Le grand contrat de chaque héros */
const EPREUVES: Record<HeroId, [string, string, string, Fait, number, boolean?, string?]> = {
  chevalier: ['Tournoi de rattrapage', 'Battre 6 boss', 'Le jury accepte de tout revoir. Sauf la fois du poney.', 'boss', 6],
  archere: ['Rendez la vache', 'Fléchette élimine 800 ennemis', 'La vache reviendra quand le couloir sera sûr.', 'par', 800],
  mage: ['Rembourser les tavernes', 'Ramasser 1 800 pièces d’or', 'Trois tavernes, avec les intérêts. Et les rideaux.', 'or', 1800],
  berserk: ['Stage de méditation, niveau 2', 'Gudrun élimine 1 000 ennemis', 'Le professeur a demandé à être loin.', 'par', 1000],
  pretre: ['L’autre jambe du roi', 'Ramasser 12 dindes', 'Un bon bouillon, et le roi remarche. Vers son lit.', 'dinde', 12],
  necro: ['Chercher Gérard', 'Éliminer 150 squelettes', 'Il est grand, plutôt mince, et sourit tout le temps.', 'tue', 150, false, 'squelette'],
  voleuse: ['Le treizième cambriolage', 'Ouvrir 30 coffres', 'Le roi a laissé un mot : « Servez-vous. »', 'coffre', 30],
  artificier: ['Contrôle technique', 'Finir 3 donjons', 'Le contrôleur veut voir les murs avant. Et après, s’il en reste.', 'donjon', 3],
  paladine: ['Vœu de patience', 'Tenir 6 minutes sans qu’un héros tombe', 'Elle ne dira rien. Elle le répétera souvent.', 'intact', 360, true],
  druide: ['L’ours au régime', 'Éliminer 40 monstres costauds', 'Il ne mange que du gros. C’est écrit sur l’ordonnance.', 'gros', 40],
  barde: ['Le cinquième royaume', 'Atteindre le niveau 22 en une seule partie', 'Il veut finir la chanson. Elle a vingt-deux couplets.', 'niveau', 22, true],
  demoniste: ['L’article treize', 'Tenir 9 minutes sous une malédiction', 'Tout est prévu dans l’article treize. Il manque la page.', 'maudit', 540, true],
  canin: ['Thèse sur les os', 'Sieur Canin élimine 700 ennemis', 'Sept cents pages. Une par ennemi. Il compte tout relire.', 'par', 700],
  cuisiniere: ['Le banquet des trois armées', 'Ramasser 20 dindes', 'Elles viennent toutes les trois. Et elles ont faim.', 'dinde', 20],
  automate: ['Certificat d’époque', 'Battre 8 boss', 'Le notaire veut huit témoins. Il n’a pas dit vivants.', 'boss', 8],
  bibliothecaire: ['Tout lire, dans l’ordre', 'Atteindre le niveau 25 en une seule partie', 'Il y a vingt-cinq tomes. Le premier est emprunté.', 'niveau', 25, true],
  duelliste: ['Le centième duel', 'Éliminer 50 monstres costauds', 'Les petits ne comptent pas. Il a vérifié le règlement.', 'gros', 50],
  mime: ['Le numéro à deux', 'Tenir 6 minutes à deux joueurs', '(montre deux doigts. Puis vous. Puis lui.)', 'duo', 360, true],
  vampire: ['La grande collecte', 'Comte Globule élimine 900 ennemis', 'Un jus d’orange sera offert après. Aux survivants.', 'par', 900],
  touriste: ['Séjour organisé', 'Finir 4 donjons', 'Elle veut des photos de l’intérieur. Avec les habitants.', 'donjon', 4],
  mouton: ['Dîner de meute', 'Éliminer 90 loups en doudoune', 'Pour l’intégration, c’est mal parti.', 'tue', 90, false, 'loup'],
  aventurier: ['Rendre au musée', 'Ouvrir 35 coffres', 'Le musée veut tout. Sauf le coffre qui a des jambes.', 'coffre', 35],
  barbare: ['Fin de chantier', 'Éliminer 60 monstres costauds', 'Cochés un par un. Au stylo vert.', 'gros', 60],
  ecchymose: ['Visite médicale', 'Tenir 14 minutes en une seule partie', 'Le médecin a dit « repos ». Il a compris « assaut ».', 'temps', 840, true],
  faucheuse: ['Le quota du mois', 'Blasphemouser élimine 1 100 ennemis', 'Elle est en retard. Eux aussi, d’après le carnet.', 'par', 1100],
  prince: ['Remplir la cassette', 'Ramasser 2 500 pièces d’or', 'Il les compte en dormant dessus.', 'or', 2500],
  soleil: ['Bronzage intégral', 'Tenir 15 minutes en une seule partie', 'Et on se retourne à la moitié. C’est important.', 'temps', 900, true],
  lune: ['Nuit blanche', 'Tenir 10 minutes sous une malédiction', 'Elle ne sera pas au courant. Personne n’osera lui dire.', 'maudit', 600, true],
  cavalier: ['Le Grand Prix de la haie', 'Sieur Galopin élimine 900 ennemis', 'La haie compte pour un. Il l’a prise neuf cents fois.', 'par', 900],
  paysan: ['Le potager d’abord', 'Éliminer 300 escargots de combat', 'Il a mis des petits panneaux. Ils ne savent pas lire.', 'tue', 300, false, 'escargot'],
  roi: ['L’impôt sur les impôts', 'Ramasser 3 000 pièces d’or', 'Sire Mené portera le sac. Et le roi, si besoin.', 'or', 3000],
  arcaniste: ['Examen de rattrapage', 'Atteindre le niveau 28 en une seule partie', 'Le jury est composé de deux grenouilles et d’un prince.', 'niveau', 28, true],
  fee: ['Dormir sur ses lauriers', 'Tenir 8 minutes sans qu’un héros tombe', 'Se relever, c’est fatigant. Autant ne pas tomber.', 'intact', 480, true],
  porteur: ['Vide-grenier annuel', 'Ouvrir 45 coffres', 'Il manque quarante-cinq objets. Il ne sait plus lesquels.', 'coffre', 45],
  armoire: ['Livraison à domicile', 'Finir 5 donjons', 'Au troisième sous-sol. Sans ascenseur.', 'donjon', 5],
  tatane: ['Dan supplémentaire', 'Éliminer 70 monstres costauds', 'Un par orteil. Il a beaucoup d’orteils, dit-il.', 'gros', 70],
  ombeline: ['Traitement contre les mites', 'Éliminer 250 papillons de nuit', 'Ils mangent les robes noires. Elle EST la robe noire.', 'tue', 250, false, 'papillon'],
  beta: ['Rapport de test', 'Tenir 12 minutes en une seule partie', 'Noter tout ce qui cloche. Prévoir du papier.', 'temps', 720, true],
  ogre: ['Le petit creux', 'Ramasser 25 dindes', 'Ça, c’était l’entrée.', 'dinde', 25],
  anna: ['Rendre avant d’avoir pris', 'Tenir 13 minutes en une seule partie', 'Elle a déjà signé le reçu. Demain.', 'temps', 780, true],
  elfe: ['Dix mille ans de retard', 'Elfonse Danlanuit élimine 1 000 ennemis', 'Un par décennie. Il a de l’avance, au fond.', 'par', 1000],
  pierre: ['Réfection de la chaussée', 'Éliminer 65 monstres costauds', 'La route est plate. Eux aussi, maintenant.', 'gros', 65],
  pirate: ['La carte au trésor', 'Ouvrir 40 coffres', 'La croix est partout. Il l’a dessinée après avoir mangé.', 'coffre', 40],
  momie: ['Restauration complète', 'Finir 5 donjons', 'Il cherche son petit orteil. Il est forcément en bas.', 'donjon', 5],
  voyante: ['Elle l’avait dit', 'Atteindre le niveau 27 en une seule partie', 'Elle a déjà vu la fin. Elle ne veut pas gâcher.', 'niveau', 27, true],
  marionnette: ['La grande tournée', 'Battre 9 boss', 'Neuf dates. Aucune salle n’a survécu.', 'boss', 9],
  chatpitre: ['La neuvième vie', 'Tenir 7 minutes sans qu’un héros tombe', 'Il en a neuf. Il aimerait en garder une pour dimanche.', 'intact', 420, true],
  gouteur: ['Le menu en douze services', 'Tenir 10 minutes sous une malédiction', 'Tout avait un goût bizarre. Il a fini l’assiette.', 'maudit', 600, true],
  sirene: ['Dégât des eaux', 'Éliminer 250 manchots', 'Ils ont vidé la baignoire. Pendant qu’il était dedans.', 'tue', 250, false, 'manchot'],
  maillard: ['Chat perché', 'Colin Maillard élimine 900 ennemis', 'Il croit que ce sont les mêmes. Il trouve qu’ils courent bien.', 'par', 900],
};
/** Noms de scène des héros épiques */
export const EPIQUES: Record<HeroId, [string, string]> = {
  chevalier: ['Sire Cabosse l’Étincelant', 'Armure en or. Les bosses se voient deux fois plus.'],
  archere: ['Fléchette Œil-de-Nuit', 'Voit très bien dans le noir. En plein jour, rien n’a changé.'],
  mage: ['Pyrus le Grand Brasier', 'La cape est garantie contre le feu. Pas la taverne.'],
  berserk: ['Gudrun la Très Calme', 'Diplômée du stage. Le diplôme est en deux morceaux.'],
  pretre: ['Frère Tisane, infusé en chef', 'Bénit les tasses par douze.'],
  necro: ['Mortimer, roi du silence', 'Couronné par acclamation. Personne n’a rien entendu.'],
  voleuse: ['Violette Mille-Bruits', 'Toute en or, avec des grelots. La discrétion attendra.'],
  artificier: ['Barnabé Grand-Oups', 'Le sac à dos chauffe. C’est prévu. Enfin, c’est arrivé.'],
  paladine: ['Dame Vertu la Très Modeste', 'Ses ailes sont toutes simples. Elle vous les montre ?'],
  druide: ['Père Racine d’Automne', 'Perd ses feuilles à chaque combat. Merci de ratisser.'],
  barde: ['Fanfaron Bémol en tournée', 'Trois dates. Deux villes ont déjà fermé leurs portes.'],
  demoniste: ['Maître Clause, associé', 'Il a enfin sa part du cabinet. Elle brûle un peu.'],
  canin: ['Sieur Canin de la Haute-Niche', 'Trois particules, deux laquais, un seul os.'],
  cuisiniere: ['Tallina, trois louches d’or', 'La quatrième louche est encore dans quelqu’un.'],
  automate: ['Robertron d’apparat', 'Doré à la feuille. Garanti sans pile. Ne cherchez pas la trappe.'],
  bibliothecaire: ['Heurmione, gardienne des réserves', 'Elle a la clé des livres interdits. ET ELLE LES A LUS.'],
  duelliste: ['Gontran d’Estoc et de Taille', 'Son salut dure maintenant vingt-deux minutes.'],
  mime: ['Firmin Lemur en couleurs', '(très fier. Montre ses manches. Il y en a deux.)'],
  vampire: ['Comte Globule, donneur d’honneur', 'Il a une médaille. On ne sait pas ce qu’il a donné.'],
  touriste: ['Rose Ouelle, carte platine', 'Elle voyage en première. La soucoupe n’avait qu’une classe.'],
  mouton: ['Le Mêêêchant Loup d’argent', 'Même la fermeture éclair brille.'],
  aventurier: ['Indigo Jaune et la Veste d’Or', 'La suite est moins bien. Tout le monde le dit.'],
  barbare: ['Orcan Izé, certifié', 'Trois tampons, un cadre, et un gobelin témoin.'],
  ecchymose: ['Sire Ecchymose, remis à neuf', 'Presque toutes les pièces sont d’origine. Presque.'],
  faucheuse: ['Blasphemouser en grand deuil', 'Le même rouge. En beaucoup plus cher.'],
  prince: ['Dragobert le Presque Grand', 'L’armure est en or. Toujours à l’envers.'],
  soleil: ['Râ Dieuse, plein sud', 'Se regarde avec un verre fumé.'],
  lune: ['Claire Delune en voie lactée', 'Le pyjama est tissé d’étoiles. Lavage délicat.'],
  cavalier: ['Sieur Galopin de la Haute-Selle', 'Tonnerre a eu le caparaçon. Et la plus belle part.'],
  paysan: ['Jacques Rie, élu du peuple', 'Il a une écharpe. Elle est taxée.'],
  roi: ['Égo Iᵉʳ le Très Très Grand', 'Le trône a pris un étage.'],
  arcaniste: ['Perlin Pinpin, hors catégorie', 'Le chapeau a son propre chapeau.'],
  fee: ['La Fée Néante en grasse matinée', 'La robe de chambre est cousue de fil d’or. Au ralenti.'],
  porteur: ['Nain Porte-Quoi, antiquaire', 'Même camelote. Trois fois le prix.'],
  armoire: ['Norman Darmoire, Louis d’Or', 'Marqueterie, dorures, et toujours le papier sous le pied.'],
  tatane: ['Frère Tatane, ceinture dorée', 'La ceinture tient la robe. La robe ne tient plus rien.'],
  ombeline: ['Ombeline en plein midi', 'Toute petite, toute blanche, et très chic. Dure cinq minutes.'],
  beta: ['Sire Bêta, version bêta', 'Le même, mais encadré. Avec la signature.'],
  ogre: ['Ogrégoire, tenue de gala', 'Une nappe blanche, un nœud papillon. Le nœud est déjà mordu.'],
  anna: ['Anna Chronique, collection d’après-demain', 'La mode reviendra. Elle est allée vérifier.'],
  elfe: ['Elfonse Danlanuit, sous la pleine lune', 'Argent et violet. Toujours une seule chaussure.'],
  pierre: ['Pierre Kiroule, marbre de luxe', 'Taillé par un grand sculpteur. Il manque les bras à l’original.'],
  pirate: ['Capitaine Barbe-à-Papa, grande fête foraine', 'Trois parfums, un ruban, et un ticket pour le manège.'],
  momie: ['Ramsès Miettes, soie d’Orient', 'Du tissu neuf. Il gratte un peu, mais il n’ose pas le dire.'],
  voyante: ['Eva Savoir, grand cabaret', 'Des étoiles partout. Elle les avait prévues.'],
  marionnette: ['Marion Nette, soir de première', 'La robe est rouge, les gants sont blancs, les fils sont en or.'],
  chatpitre: ['Le Chat Pitre, bouffon impérial', 'Deux fois plus de grelots. Les voisins ont déménagé.'],
  gouteur: ['Jean Goûte, trois fourchettes', 'La veste est brodée. L’assurance-vie aussi.'],
  sirene: ['Sire Ène, robinetterie royale', 'Baignoire en porcelaine, pieds de lion, eau tiède.'],
  maillard: ['Colin Maillard, prince des taillis', 'Tout est assorti. On le lui a décrit.'],
};
const deja = new Map<string, Contrat | null>();
/** Un contrat à partir de son code : « gelee », « temps:8 », « epique:mage » */
export function contrat(code: string): Contrat | null { let c = deja.get(code); if (c === undefined) { c = ecrit(code); if (deja.size > 300) deja.clear(); deja.set(code, c); } return c; }
function ecrit(code: string): Contrat | null {
  const [k, q] = code.split(':'), n = Number(q);
  const petit = (nom: string, texte: string, blague: string, fait: Fait, but: number, or: number, o: Partial<Contrat> = {}): Contrat => ({ id: code, taille: 0, nom, texte, blague, but, fait, or, ...o });
  const moyen = (nom: string, texte: string, blague: string, fait: Fait, but: number, or: number, objet: Rarity, o: Partial<Contrat> = {}): Contrat => ({ id: code, taille: 1, nom, texte, blague, but, fait, or, objet, ...o });
  const grand = (nom: string, texte: string, blague: string, fait: Fait, but: number, o: Partial<Contrat> = {}): Contrat => ({ id: code, taille: 2, nom, texte, blague, but, fait, or: 400, objet: 2, ...o });
  const ch = Object.hasOwn(CHASSES, k) ? CHASSES[k as MobId] : undefined; if (ch) return petit(ch[0], `Éliminer ${ch[2]} ${ch[1]}${PAYS[k as MobId] ? `, ${PAYS[k as MobId]}` : ''}`, ch[3], 'tue', ch[2], 80, { quoi: k });
  switch (k) {
    case 'menage': return petit('Un peu de ménage', 'Éliminer 300 ennemis', 'La taverne ouvre dans une heure.', 'tue', 300, 70);
    case 'coffres': return petit('Livraison sans reçu', 'Ouvrir 4 coffres', 'Le livreur a tout laissé dehors. Encore.', 'coffre', 4, 90);
    case 'dindes': return petit('Dinde à emporter', 'Ramasser 4 dindes', 'Tièdes, c’est mieux. Entières, c’est mieux aussi.', 'dinde', 4, 80);
    case 'caisse': return petit('La caisse est vide', 'Ramasser 250 pièces d’or', 'Le tavernier n’a accusé personne. Il a regardé la voleuse.', 'or', 250, 90);
    case 'grade': return n >= 5 && n <= 40 ? petit('Montée en grade', `Atteindre le niveau ${n} en une seule partie`, 'La nouvelle carte de visite est déjà imprimée.', 'niveau', n, 90, { une: true }) : null;
    case 'boss': return n >= 1 && n <= 12 ? moyen('Plainte du château', `Battre ${n === 1 ? 'un' : n} boss`, 'Le château trouve qu’ils font trop de bruit en partant.', 'boss', n, 140 + n * 15, 1) : null;
    case 'donjon': return moyen('Visite guidée', 'Finir un donjon', 'Prévoir une petite laine et un testament.', 'donjon', 1, 200, 1);
    case 'temps': return n >= 4 && n <= 20 ? moyen('Heures supplémentaires', `Tenir ${minutes(n)} en une seule partie`, 'Payées double. Le tavernier n’a pas dit le double de quoi.', 'temps', n * 60, 120 + n * 10, 1, { une: true }) : null;
    case 'gros': return n >= 5 && n <= 60 ? moyen('Chasse aux costauds', `Éliminer ${n} monstres costauds`, 'Les trolls, les gelées royales, les chevaliers noirs et tout ce qui porte une couronne.', 'gros', n, 130 + n * 4, 1) : null;
    case 'maudit': return n >= 3 && n <= 15 ? moyen('Esprit de contradiction', `Tenir ${minutes(n)} sous une malédiction`, 'Il a parié avec le moine. Le moine triche.', 'maudit', n * 60, 130 + n * 10, 1, { une: true }) : null;
    case 'razzia': return n >= 3 && n <= 50 ? moyen('Grand ménage', `Éliminer ${somme(n * 100)} ennemis`, 'Même sous les meubles.', 'tue', n * 100, 120 + n * 4, 1) : null;
    case 'intact': return moyen('Zéro brancard', 'Tenir 3 minutes sans qu’un héros tombe', 'Le brancard est au lavage.', 'intact', 180, 160, 1, { une: true });
    case 'duo': return moyen('En petit comité', 'Tenir 5 minutes avec deux héros au plus', 'La table du fond n’a que deux chaises.', 'duo', 300, 180, 1, { une: true });
    case 'lions': return moyen('Descendre du piédestal', 'Éliminer 5 lions pédants', 'Il a demandé une statue de lui. En plus grand.', 'tue', 5, 220, 1, { quoi: 'lion' });
    case 'couronnes': return grand('Trois petits tours', 'Battre 12 boss', 'Et puis s’en vont. En morceaux.', 'boss', 12);
    case 'caves': return grand('Tournée des caves', 'Finir 5 donjons', 'Le tavernier compare. Pour ses travaux.', 'donjon', 5);
    case 'legende': return n >= 8 && n <= 30 ? grand('Entrer dans la légende', `Tenir ${minutes(n)} en une seule partie`, 'Le moine a déjà taillé sa plume. Et une autre, au cas où.', 'temps', n * 60, { une: true }) : null;
    case 'epique': { if (!q || !Object.hasOwn(EPREUVES, q)) return null; const e = EPREUVES[q as HeroId]; const h = q as HeroId, d = HEROES[h]; return { id: code, taille: 2, nom: e[0], texte: `${e[1]}${e[3] === 'par' ? '' : `, avec ${d.nom}`}`, blague: e[2], fait: e[3], but: e[4], avec: h, hero: h, or: 300, ...(e[5] ? { une: true } : {}), ...(e[3] === 'par' ? { quoi: h } : e[6] ? { quoi: e[6] } : {}) }; }
    default: return null;
  }
}
/** Ce que le tavernier sait du joueur au moment d'écrire un contrat */
export interface Client { /** Héros déjà à la taverne */ heros: HeroId[]; epiques: HeroId[]; /** Record, en secondes */ record: number; /** Codes à éviter : déjà affichés, ou tout juste finis */ sauf: string[]; /** Régions ouvertes */ zones?: RegionId[] }
/** Écrit un nouveau contrat de cette taille */
export function nouveau(taille: 0 | 1 | 2, c: Client, hasard: () => number = Math.random): string {
  const min = c.record / 60, borne = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(n)));
  const L: string[] = taille === 0 ? [...Object.keys(CHASSES).filter((k) => !horsZone(k, c.zones)).filter((k) => k === 'gobelin' ? min >= 6.5 : k === 'squelette' || k === 'belier' ? min >= 5 : true), 'menage', 'coffres', 'dindes', 'caisse', `grade:${borne(min * 1.8, 7, 22)}`]
    : taille === 1 ? [`boss:${borne((min - 3) * .6, 1, 8)}`, `gros:${borne(min * 2.2, 8, 30)}`, `razzia:${borne(min * 1.6, 6, 30)}`, 'intact', 'duo', `temps:${borne(min * .9, 4, 14)}`, `maudit:${borne(min * .8, 3, 12)}`, ...(min >= 7 ? ['donjon'] : []), ...(min >= 9 ? ['lions'] : [])]
      : c.heros.filter((h) => !c.epiques.includes(h)).map((h) => `epique:${h}`);
  if (!L.length) L.push('couronnes', 'caves', `legende:${borne(min * 1.05 + 1, 8, 25)}`);
  const base = (s: string) => taille === 2 ? s : s.split(':')[0], non = new Set(c.sauf.map(base)), l = L.filter((x) => !non.has(base(x)));
  const M = l.length ? l : L; return M[Math.min(M.length - 1, Math.floor(hasard() * M.length))];
}
const seconde = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
/** Où on en est, en clair : « 34 sur 60 », ou « 3:20 sur 8:00 » */
export const avance = (c: Contrat, n: number): string => ['temps', 'maudit', 'intact', 'duo'].includes(c.fait) ? `${seconde(Math.min(n, c.but))} sur ${seconde(c.but)}` : `${somme(Math.min(Math.floor(n), c.but))} sur ${somme(c.but)}`;

// ---------- pendant la partie
/** Un fait vient d'arriver à cette équipe. `v` s'ajoute, ou remplace pour les contrats « en une seule partie ». */
export function compte(g: Game, p: Party, fait: Fait, v = 1, quoi?: string): void {
  if (!p.ct?.length) return;
  for (const e of p.ct) {
    const c = contrat(e.id); if (!c || c.fait !== fait || e.n >= c.but || (c.quoi && c.quoi !== quoi) || (c.avec && !p.heroes.some((h) => h.id === c.avec))) continue;
    e.n = c.une ? Math.max(e.n, v) : e.n + v;
    if (e.n >= c.but) { e.n = c.but; g.ev.push({ e: 't', t: `Contrat rempli : ${c.nom}`, s: 'bien', to: p.id }); g.ev.push({ e: 'x', k: 'reussi', x: p.x, y: p.y, p: g.players.indexOf(p) }); }
  }
}
/** Les contrats qui comptent le temps, une fois par seconde */
export function chrono(g: Game): void {
  if (Math.floor(g.t) === Math.floor(g.t - 1 / 30)) return; const t = Math.floor(g.t);
  for (const p of g.players) if (p.ct?.length) { compte(g, p, 'temps', t); compte(g, p, 'niveau', p.lvl); if (g.mal) compte(g, p, 'maudit', t); if (!p.chute) compte(g, p, 'intact', t); if (p.heroes.length <= 2) compte(g, p, 'duo', t); }
}
/** Au départ : les contrats cumulés reprennent où ils en étaient, les autres repartent de zéro */
export const debutContrats = (l: EtatContrat[] | undefined): EtatContrat[] => (l ?? []).flatMap((e) => { const c = contrat(e.id); return c && e.n < c.but ? [{ id: e.id, n: c.une ? 0 : e.n }] : []; });
export const codesPossibles = (): string[] => [...Object.keys(CHASSES), 'menage', 'coffres', 'dindes', 'caisse', 'grade:10', 'boss:3', 'donjon', 'temps:8', 'gros:14', 'maudit:5', 'razzia:15', 'intact', 'duo', 'lions', 'couronnes', 'caves', 'legende:12', ...HERO_IDS.map((h) => `epique:${h}`)];
