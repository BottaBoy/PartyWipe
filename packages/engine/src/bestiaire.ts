// Le bestiaire du moine : une fiche par monstre vaincu, écrite par Dom Robusta. Une note en marge vient au deuxième sceau, une rature au troisième.
import { MOBS, type MobId } from './data';

/** Fiche : ce qu'il observe, ce qu'il ajoute dans la marge, ce qu'il a raturé */
type Fiche = [string, string, string];
/** Jamais vaincue : elle est chez elle partout. Elle n'a donc pas de fiche. */
export const SANS_FICHE = ['dragonne'] as const satisfies readonly MobId[];
export type BeteId = Exclude<MobId, (typeof SANS_FICHE)[number]>;
export const FICHES: Record<BeteId, Fiche> = {
  // ---------- la plaine
  escargot: ['Lent. Très lent. Il arrive quand même. Personne n’a su m’expliquer.', 'Mon confrère en a dessiné un en 1294. L’escargot a gagné.', 'Il laisse une trace. C’est sa signature. Il est très fier.'],
  gelee: ['Tremble en permanence. Ce n’est pas de la peur. C’est du citron.', 'Goûtée par erreur. Trop sucrée. Elle a dit la même chose de moi.', 'Se sert fraîche. Se défend aussi.'],
  lapin: ['Petit, doux, armé. Deux de ces mots sont un piège.', 'Il ne tient pas son épée par la lame. Il a essayé. Une fois.', 'Quatre-vingt-dix-huit cousins. Tous témoins.'],
  poule: ['En retard. On ignore à quoi. Elle aussi.', 'J’ai couru à côté d’elle pour l’interroger. J’ai perdu une sandale.', 'Elle est arrivée. C’était hier.'],
  belier: ['Frappe avant d’entrer. Ne s’essuie pas les pieds.', 'Compté pour m’endormir. Au troisième, j’étais assommé.', 'Il vise les portes. Vous étiez devant.'],
  squelette: ['Rien dans la tête, rien dans le ventre. Beaucoup dans les bras.', 'Il a rendu son manteau. Il n’avait plus où l’accrocher.', 'Sourit tout le temps. Il n’a pas vraiment le choix.'],
  gargouille: ['Devrait cracher de l’eau. Crache autre chose. Le plombier est mort.', 'Assise sur le même coin de toit depuis trois cents ans. Forcément.', 'Elle préfère qu’on dise « statue de caractère ».'],
  gobelin: ['Prend tout. Même ce qu’on ne lui propose pas. Surtout ça.', 'Il m’a volé une page. La voici. Il me l’a revendue.', 'Son cousin rachète les objets à la taverne. Ne lui dites rien.'],
  taupe: ['Ne voit rien. Ne s’excuse pas non plus.', 'L’armure, c’était une cloche. Le clocher la cherche encore.', 'Elle creuse vers le bas. Elle finit toujours en haut.'],
  pigeon: ['A décidé quelque chose. Quoi, c’est secret. Mais c’est décidé.', 'Trois cartes à la patte. Aucune n’est pour vous.', 'Il s’est posé sur mon encrier. Il y est encore.'],
  dragonneau: ['Trop petit pour voler loin. Assez grand pour brûler ce livre.', 'Sa mère m’a demandé une copie de la fiche. J’ai dit oui très vite.', 'Dort avec un doudou. C’est un bouclier.'],
  lion: ['Pose de profil. Toujours. Il appelle ça « héraldique ».', 'J’ai dessiné sa crinière trop courte. Il a refusé de signer.', 'De face, il louche. Je n’ai rien écrit.'],
  geleeroyale: ['Une gelée avec une couronne. Le reste est du protocole.', 'Son règne tremble. Elle aussi. C’est assorti.', 'Prière de ne pas utiliser de cuillère devant elle.'],
  troll: ['Fait payer le passage. Il n’y a pas de pont. Il fait payer aussi l’absence de pont.', 'J’ai demandé un reçu. Il me l’a donné. Dans l’épaule.', 'Il rend la monnaie. En cailloux. Le compte y est.'],
  noir: ['Personne ne sait qui il est. Lui, il aimerait bien qu’on demande.', 'Son armure est bleue, au soleil. N’en parlez pas.', 'Il a un prénom. C’est Bertrand.'],
  coffre: ['Contient des dents. L’inventaire s’arrête là.', 'Je l’ai pris pour un banc. Il a attendu que je m’asseye.', 'Les vrais coffres le trouvent vulgaire.'],
  roiescargot: ['Le même, avec une couronne. Le trajet jusqu’au trône a pris onze ans.', 'Il a levé une armée. Elle arrive. Bientôt. Un jour.', 'Son carrosse avance moins vite que lui.'],
  roilapin: ['On dit « Sa Majesté ». On le dit vite.', 'Elle a deux cents héritiers. Depuis mardi.', 'Le trône est un clapier. Un très beau clapier.'],
  dragon: ['Dort sur l’or des autres. Il dit que c’est pour son dos.', 'Cette page est la troisième. Les deux autres ont brûlé.', 'Il ronfle en do. C’est assez juste.'],
  // ---------- le Bois Éteint
  papillon: ['Vole vers la lumière. Puis vers mon pull.', 'J’ai soufflé ma bougie. Il est allé voir le voisin.', 'Il a mangé mon capuchon. Il a laissé la couture.'],
  penombre: ['Une demi-ombre. L’autre moitié arrive toujours en retard.', 'Elle ralentit à la lumière. Moi aussi, le matin.', 'J’ai voulu la dessiner. J’ai renversé l’encrier. C’était très ressemblant.'],
  timide: ['Il crache des noyaux depuis le noir. À la lumière, il devient rouge, et il s’excuse.', 'Je lui ai demandé son nom. Il l’a murmuré à sa sarbacane.', 'Il vise très bien, tant que personne ne regarde. Comme moi au billard.'],
  hibou: ['Il fait « hou ». Il le pense.', 'Voit tout, la nuit. Commente tout, la nuit.', 'Je lui ai demandé l’heure. Il m’a dit « hou ». Il avait raison.'],
  luciole: ['Éclaire à vingt pour cent. Le reste est en option.', 'Qui la bat garde un peu de sa lumière. Elle n’a rien signé pour ça.', 'Je lisais grâce à elle. Elle s’est éteinte au dernier chapitre. Exprès.'],
  croquemitaine: ['Ne croque que les mitaines. Il oublie d’enlever les mains.', 'Il attrape de loin, et il ramène dans le noir. Rentrez vos manches.', 'Il habite sous un lit. Je ne dirai pas lequel. C’est le mien.'],
  // ---------- la montagne du Dragon
  kobold: ['Compte l’or du dragon. Il en manque toujours une pièce. C’est lui.', 'Il m’a demandé mes notes de frais. J’ai donné mon encrier. Il l’a gardé.', 'Trois kobolds, quatre opinions sur la retenue.'],
  piecette: ['Une pièce qui a trouvé des pattes. Elle n’a pas dit où.', 'Court plus vite que la main. C’est très bien pour les économies.', 'Côté pile, elle mord. Côté face, aussi, mais avec un profil.'],
  dragobert: ['Petit-fils de Papy Romane. Il est venu voir si l’héritage était prêt.', 'Il a compté l’or de son grand-père à voix basse. Il s’est trompé en sa faveur.', 'Il a embrassé son papy sur le front, et il est reparti avec la lampe.'],
  salamandre: ['On la dit de feu. Elle est à trente-huit. C’est de la fièvre.', 'Elle tousse des braises. Je lui ai conseillé une écharpe. Elle l’a brûlée.', 'Cousine pauvre du dragon. Elle vient aux repas de famille. Elle repart avec les restes.'],
  notaire: ['Il tamponne d’abord. On signe ensuite, si on peut encore.', 'Il attend l’héritage de Papy Romane depuis neuf cents ans. Il garde le sourire. C’est le même.', 'J’ai lu tout le testament. Il y a une cuiller pour moi. Je suis très ému.'],
  papy: ['Deux mille ans. Il en avoue neuf cents. Il ronfle comme trois mille.', 'Ses dents dorment dans un verre. Quand elles sortent, courez.', 'Il s’est rendormi. J’ai refermé le livre tout doucement. Chut.'],
  eteignoir: ['Passe derrière tout le monde pour éteindre. Le soleil l’évite.', 'Trois bougies ensemble, et il ne voit plus que la facture.', 'Il a soufflé la lune, puis il l’a rangée. Dans un tiroir. Avec les piles.'],
  // ---------- les Archives sans fin
  rat: ['Il a tout lu. Il a mangé le reste. Il préfère les classiques, bien secs.', 'Je lui ai demandé un résumé. Il m’a rendu la couverture.', 'Il porte des lunettes. Ce sont les miennes.'],
  avion: ['Une feuille, sept plis, et beaucoup de rancune.', 'Je l’ai déplié. C’était une interrogation surprise. Je l’ai repliée.', 'Vole droit tant qu’on ne souffle pas. J’ai soufflé. Il est revenu.'],
  chut: ['Il n’a jamais élevé la voix. C’est la seule qu’il abaisse sur les gens.', 'J’ai tourné une page. Trop fort, paraît-il.', 'Il dort. Il ronfle. J’ai dit chut. Quelle journée.'],
  dico: ['Je le consultais. Maintenant, c’est lui qui me consulte.', 'Il connaît cent mots pour « tomber sur quelqu’un ». Il les pratique.', 'À la lettre M, il y a « moine : petit, rond ». J’ai arraché la page.'],
  censeur: ['Il a coupé ma première phrase. Elle était bien.', 'Il trouve que ce [coupé] devrait [coupé]. Je ne suis pas d’accord.', '[coupé], et même [coupé]. Voilà. C’est dit.'],
  auteur: ['Son roman a quatre chapitres et aucune fin. Il s’en prend aux lecteurs.', 'Il m’a demandé mon avis. J’ai dit « intéressant ». Il a pleuré, puis chargé.', 'Il m’a mis dans son prochain livre. Je meurs page 3.'],
  // ---------- le Grand Déménagement
  carton: ['Fragile. C’est écrit dessus. Il ne l’est pas.', 'J’en ai ouvert un. Il y avait un carton plus petit, très fâché.', 'Sur le côté : « Haut ». Il se promène la tête en bas.'],
  limace: ['Elle avait une maison. Elle a joué aux dés. Elle a un champignon.', 'Elle dit qu’elle est entre deux coquilles. Depuis onze ans.', 'Je lui ai prêté mon capuchon. Elle a emménagé.'],
  douanier: ['Il vérifie tout. Il a vérifié ma plume. Elle est en règle, provisoirement.', 'Il a deux tampons : NON, et NON en rouge.', 'J’ai déclaré « rien ». Il a voulu savoir combien.'],
  jardinier: ['Il a compté ses laitues hier soir. Il les a recomptées ce matin. Depuis, il sale.', 'Une brouette, une pelle, douze kilos de sel. Pas une seule graine.', 'Dame Coquille dit qu’elle ne le connaît pas. Il a gardé la photo.'],
  percepteur: ['Poli, ponctuel, et relié à vous par une chaîne.', 'Il m’a taxé sur l’encre qui a servi à écrire ceci.', 'Il a compté mes orteils. J’en ai un de trop, selon lui.'],
  barriere: ['Trente ans qu’elle lève et qu’elle baisse. Elle préfère quand elle baisse.', 'J’ai franchi la ligne pour dessiner. Il me reste deux sous.', 'Un coup de klaxon, et ses bras partent tout seuls. Elle en rêve la nuit.'],
  // ---------- Sainte-Méfiance
  citrouille: ['Creuse, éclairée de l’intérieur. Comme certains évêques.', 'Elle ricane avant la blague. Cela gâche tout.', 'J’ai demandé qui l’avait sculptée. Elle a dit : « Et vous ? »'],
  corbeau: ['Annonce les malheurs. Se trompe rarement, puisqu’il vient avec.', 'Il se pose sur mon épaule et soupire. Je n’écris plus rien de bon.', 'Il avait prédit que je finirais cette page. Il est très vexé.'],
  cane: ['Elle sait tout sur tout le monde. Le reste, elle l’invente.', 'Je lui ai confié un secret. Il est revenu avant moi au couvent.', 'On raconte que je raconte. C’est elle qui raconte.'],
  louveteau: ['En stage. Il apprend à hurler. Pour l’instant, il éternue.', 'Il m’a apporté un formulaire à signer. Avec des traces de dents.', 'Note finale : 14 sur 20. Mord bien. Écoute peu.'],
  epouvantard: ['Il a tout vu, tout fait, tout battu. Il est planté là depuis avril.', 'Il dit qu’il connaît le roi. Le roi dit qu’il ne connaît pas de paille.', 'Un moineau niche dans sa manche. Il m’a demandé de ne pas l’écrire.'],
  petiteombre: ['Elles se tiennent par la main. La dernière tient un coffre.', 'Trop petites pour gratter aux portes. Elles sonnent, et elles restent.', 'J’en ai trouvé une dans ma capuche. Il faisait plus frais.'],
  ombre: ['Très grande, très noire, et personne devant.', 'Elle gratte aux portes. J’ai laissé la mienne ouverte. Elle a été déçue.', 'À midi, elle est toute petite. Je l’ai caressée.'],
  garou: ['Charmant le jour. La nuit, il perd ses poils et ses manières.', 'Il s’excuse beaucoup. J’ai onze lettres. Elles sont mâchées.', 'J’ai lancé un bâton. Il l’a rapporté. Nous n’en avons plus reparlé.'],
  // ---------- la montagne
  bonhomme: ['Rancunier. Quelqu’un lui a pris sa carotte. Il n’a pas vu qui. Donc tout le monde.', 'En été, il écrit des lettres. Elles arrivent mouillées.', 'Il a eu trois boutons. Il en parle encore.'],
  tete: ['Une partie de l’autre. La partie qui parle.', 'Elle roule. Le reste cherche. C’est assez triste.', 'Elle a gardé l’écharpe. Elle n’a pas de cou.'],
  manchot: ['En tenue de gala. Le gala est fini depuis longtemps.', 'Il glisse sur le ventre pour ne pas froisser le dos.', 'Son carton d’invitation dit « ou accompagné ». Il fait semblant de ne pas l’avoir lu.'],
  loup: ['Porte une doudoune par-dessus sa fourrure. Il dit que c’est la mode.', 'Il hurle à la lune parce que la fermeture est coincée.', 'La grand-mère va bien. Elle a tricoté la doublure.'],
  glacon: ['Un glaçon. Avec des jambes. Vers un verre qui n’existe pas.', 'Mis près du feu pour l’étudier. L’étude a été courte.', 'Il a laissé une flaque. Je la garde. On ne sait jamais.'],
  sapin: ['Se venge de décembre. De tous les décembres.', 'Il porte encore une étoile. Il refuse d’en parler.', 'Perd ses aiguilles. Volontairement. Sur votre passage.'],
  yeti: ['Personne ne le croit quand il dit qu’il a froid.', 'Ses empreintes sont immenses. Ce sont ses chaussons.', 'Il existe. Il est au courant. Ça l’angoisse.'],
  mammouth: ['S’appelle Maurice. N’a jamais oublié personne. Surtout vous.', 'Il a demandé si les autres mammouths étaient en voyage. J’ai dit oui.', 'Il sent le tapis mouillé. C’est ce que répond le tapis.'],
  enrhume: ['Un dragon qui éternue. Couvrez-vous. Couvrez aussi le village.', 'Frère Tisane lui a apporté une infusion. Il n’a plus de sourcils.', 'Le mouchoir était un drapeau. Celui d’un pays.'],
  // ---------- le trône givré
  goule: ['Se traîne en pantoufles, pour ne pas réveiller le roi. Le parquet craque quand même.', 'Pointure quarante-trois. À gauche. À droite, on ne sait plus.', 'Elle cherche l’autre pantoufle depuis 1212. Je suis assis dessus.'],
  banshee: ['Elle annonce les morts en hurlant. Elle est enrouée. On apprend tout en retard.', 'Miel, citron, repos. Elle a hurlé que non. Enfin, elle a essayé.', 'Son pot de miel est vide. Il lui reste le pot. Elle vise bien.'],
  recousu: ['Fait de plusieurs personnes. Elles ne sont pas d’accord.', 'Il lui manque un bouton. Et une hanche. Il accepte les dons.', 'Le bras gauche m’a salué. Le droit m’a repris mon sandwich.'],
  ossidraga: ['Une dragonne sans la viande. Elle dit qu’elle fait attention.', 'Ses côtes font xylophone. J’ai joué deux notes. J’ai couru.', 'Tous les chiens du royaume l’aiment. Ce n’est pas réciproque.'],
  pilone: ['Un très grand caillou bleu et noir. Il y en a trois. Ils font la nuit, et ils la font bien.', 'Il est gravé dessus : « Ne pas déranger ». En onze langues. Et un dessin.', 'J’ai collé l’oreille. Il ronfle. C’est le roi qu’on entend, à l’autre bout de la carte.'],
  bloc: ['De la glace, avec un ami dedans. Tapez. Plus fort. Pas là.', 'Conserve très bien. On sort de là avec dix ans de moins.', 'Il m’a servi de table. Je ne savais pas. Pardon, Hubert.'],
  lichen: ['Assis depuis onze siècles. Le lichen a commencé par le bas. Il s’est installé.', 'Son épée parle. Elle dit « Coin ». Il l’écoute beaucoup.', 'Le royaume est tombé. Pas lui. Il aurait fallu qu’il se lève.'],
  // ---------- les donjons
  gardien: ['Garde une porte, derrière un paravent. La vue est mauvaise. Il insiste.', 'On l’appelle Sire Aubergine à cause de la couleur. Il croit que c’est pour la noblesse.', 'Il a demandé un tabouret en 1187. Le dossier avance.'],
  livre: ['Mord au chapitre deux. Lisez vite.', 'Rendu en retard une fois. Une seule.', 'La fin est décevante. Il le sait. C’est pour ça.'],
  encrier: ['Laisse des taches partout. J’ai longtemps été accusé à sa place.', 'Il est vide depuis midi. Il vous en veut quand même.', 'Cette tache-là, c’est lui.'],
  plume: ['Pique. Au sens propre, puis au sens de la phrase.', 'Elle corrige mes fautes. Je n’en fais pas. Je n’en fessais pas.', 'Elle vient d’une oie. L’oie est au courant.'],
  moine: ['C’est moi. Je ne commente pas. J’étais très en forme.', 'Encore moi. Vous pourriez prévenir. Je mangeais.', 'Je retire cette page. On me la remet. Je la retire.'],
  saucisse: ['Cuite. Très cuite. Elle le prend mal.', 'La moutarde n’a rien arrangé.', 'Son rêve est un pain. Un grand pain. Loin d’ici.'],
  braisette: ['Saute partout. Aucune éducation. Une braise élevée au soufflet.', 'Elle a sauté sur ma manche. Voici ma manche.', 'S’éteint si on l’ignore. Personne n’y arrive.'],
  gril: ['Quatre pattes, douze barreaux, un seul sujet de conversation.', 'Il vous regarde comme un légume. C’est un compliment.', 'On le nettoie une fois par siècle. C’était le siècle dernier.'],
  golem: ['Un four avec des opinions. Il mange d’abord, il brûle après.', 'Son ventre est à deux cent vingt degrés. Chaleur tournante.', 'Il s’excuse pour la soupe de 1204. Personne n’a oublié la soupe.'],
  arachnee: ['Petite. C’est la seule bonne nouvelle. Il y en a cent.', 'Huit yeux, et elle ne regarde jamais où elle marche.', 'Elle a une grand-mère. Vous allez la rencontrer.'],
  sauteuse: ['Comme l’autre, mais elle arrive par au-dessus.', 'Je l’ai mise sous un verre. Elle est partie avec le verre.', 'Elle compte jusqu’à trois. Elle saute à deux.'],
  cocon: ['Quelqu’un dedans. Ou quelque chose. Ça ronfle.', 'J’ai frappé. On m’a répondu « occupé ».', 'Une très bonne literie. D’après les bruits.'],
  aragne: ['Tricote. Huit aiguilles, zéro patience.', 'Elle m’a fait une écharpe. Je ne peux plus en sortir.', 'Ses petits ne l’appellent jamais. Elle le dit à chaque fois.'],
  nain: ['En grève. Les revendications tiennent sur une hache.', 'Il a barré le mot « petit » partout dans ce livre. Partout.', 'La pause dure depuis 1160. Elle est méritée.'],
  chauvesouris: ['Équipe de nuit. Ne pas déranger le jour. Ni la nuit.', 'Elle dort la tête en bas. C’est nous qui sommes à l’envers. D’après elle.', 'Elle a demandé une prime de panier. Elle voulait le panier.'],
  wagonnet: ['Pas de frein. Pas de conducteur. Beaucoup d’avis.', 'Il fait « ding ding » par politesse. Après.', 'Son terminus est un mur. Il y retourne chaque jour.'],
  balourd: ['Tombe sur les gens. Il appelle ça « saluer ».', 'Le casque est obligatoire. Il le porte sur le genou.', 'Il a demandé si j’étais blessé. Longtemps. Assis sur moi.'],
  // ---------- les missions, et les grandes occasions
  pouledor: ['Pond de l’or. Court pour ne pas le déclarer.', 'La Poule en retard est sa sœur. Elles ne se parlent plus. Question d’argent.', 'Une omelette coûte trois châteaux.'],
  geolier: ['Garde les gens. Perd les clés. Toujours dans cet ordre.', 'Il compte ses prisonniers chaque soir. Il en a parfois un de trop.', 'Les clés étaient dans l’autre poche.'],
  tombeau: ['Une tombe agitée. À l’intérieur, on a des choses à dire.', 'Gravé dessus : « Je vous l’avais bien dit. » Daté de demain.', 'On a frappé de l’intérieur. J’ai répondu « plus tard ».'],
  pelerin: ['Va quelque part de très loin. À cette vitesse, tout est très loin.', 'Il s’est arrêté pour prier. Ou pour marcher. On ne voit pas la différence.', 'Il est parti jeune.'],
  tresorier: ['Porte le trésor sur le dos. Le comptable a trouvé ça moderne.', 'Il connaît le chiffre exact. Il ne le dira pas. Il est très lent à ne pas le dire.', 'Son coffre a une petite fenêtre. Pour aérer l’or.'],
  feufollet: ['Un tout petit feu, sans adresse fixe.', 'Éteint deux fois. Rallumé trois. Mes comptes ne sont pas bons.', 'Il se croit grand. On ne l’a pas détrompé.'],
  demonmoyen: ['Démon. Moyen. Tout est dans le nom, et il en souffre.', 'Il a redoublé les flammes. Deux fois.', 'Sa mère le trouve très démoniaque.'],
  belze: ['Roi des démons. Les vaches, elles, sont restées neutres.', 'Il signe tout en rouge. L’encre, dit-il. Le rapport dit autre chose.', 'Il craint les courants d’air. Fermez derrière vous.'],
  maitre: ['Lance un dé pour savoir s’il va vous frapper. Il lance deux fois.', 'Il dit que ce jet ne comptait pas. Je l’ai noté. Il a fait une tache dessus.', 'Dessous, il est en pyjama. Je n’ai rien vu. Il y avait des petits dragons.'],
  fantome: ['Un héros, en plus clair. Il traverse les murs et les conversations.', 'Il ne vous en veut pas. Il répète juste ce qu’on lui a dit.', 'Il a demandé si son équipe avait gagné. J’ai regardé ailleurs.'],
};
/** Les pages du livre */
export const PAGES: { titre: string; intro: string; l: BeteId[] }[] = [
  { titre: 'La plaine', intro: 'Observés depuis un buisson. Le buisson a peu apprécié.', l: ['escargot', 'gelee', 'lapin', 'poule', 'belier', 'squelette', 'gargouille', 'gobelin', 'taupe', 'coffre', 'pigeon', 'dragonneau', 'lion', 'geleeroyale', 'troll', 'noir', 'roiescargot', 'roilapin', 'dragon'] },
  { titre: 'La montagne', intro: 'Page écrite avec des moufles. Pardon pour les g.', l: ['bonhomme', 'tete', 'manchot', 'loup', 'glacon', 'sapin', 'yeti', 'mammouth', 'enrhume'] },
  { titre: 'Le trône givré', intro: 'Écrit très vite, et de dos. Je courais.', l: ['goule', 'banshee', 'recousu', 'bloc', 'ossidraga', 'pilone', 'lichen'] },
  { titre: 'Le Grand Déménagement', intro: 'J’ai suivi l’escargot à pied. J’ai dû l’attendre deux fois. Elle m’a dépassé une.', l: ['carton', 'limace', 'douanier', 'jardinier', 'percepteur', 'barriere'] },
  { titre: 'Les Archives sans fin', intro: 'Je connais bien l’endroit. Je m’y suis perdu onze fois, dont quatre exprès.', l: ['rat', 'avion', 'chut', 'dico', 'censeur', 'auteur'] },
  { titre: 'Le Bois Éteint', intro: 'Page écrite dans le noir. Les lignes se croisent. Moi aussi, avec quelque chose.', l: ['papillon', 'penombre', 'timide', 'hibou', 'luciole', 'croquemitaine', 'eteignoir'] },
  { titre: 'La montagne du Dragon', intro: 'Écrite tout en haut, sur la pointe des pieds. La dernière page. Enfin, la dernière pour l’instant.', l: ['kobold', 'piecette', 'salamandre', 'notaire', 'dragobert', 'papy'] },
  { titre: 'Sainte-Méfiance', intro: 'Village charmant. On m’a demandé onze fois où j’étais la nuit dernière.', l: ['citrouille', 'corbeau', 'cane', 'louveteau', 'epouvantard', 'petiteombre', 'ombre', 'garou'] },
  { titre: 'Les donjons', intro: 'J’y suis entré par conscience. J’en suis sorti par la fenêtre.', l: ['gardien', 'livre', 'encrier', 'plume', 'moine', 'saucisse', 'braisette', 'gril', 'golem', 'arachnee', 'sauteuse', 'cocon', 'aragne', 'nain', 'chauvesouris', 'wagonnet', 'balourd'] },
  { titre: 'Les occasions', intro: 'Ceux qui ne viennent pas tous les jours. Remercions-les.', l: ['pouledor', 'geolier', 'tombeau', 'pelerin', 'tresorier', 'feufollet', 'demonmoyen', 'belze', 'fantome', 'maitre'] },
];
/** Combien en vaincre pour chaque sceau */
export const sceauxDe = (k: BeteId): [number, number, number] => k === 'lichen' || k === 'garou' || k === 'barriere' || k === 'auteur' || k === 'eteignoir' || k === 'papy' ? [1, 2, 5] : MOBS[k].boss ? [1, 3, 10] : ['geolier', 'tombeau', 'pelerin', 'tresorier', 'gardien', 'pouledor', 'yeti', 'troll', 'noir', 'geleeroyale', 'fantome', 'feufollet', 'cocon', 'recousu', 'bloc', 'pilone', 'epouvantard', 'ombre', 'jardinier', 'percepteur', 'dico', 'censeur', 'croquemitaine', 'notaire'].includes(k) ? [1, 10, 40] : [1, 50, 300];
/** Ce que le moine paie pour chaque sceau */
export const OR_SCEAU = [20, 80, 250] as const;
/** Sceaux gagnés, de 0 à 3 */
export const sceaux = (k: BeteId, n: number): number => sceauxDe(k).filter((s) => n >= s).length;
/** Or dû pour passer de `deja` sceaux payés à ceux que `n` donne */
export const duMoine = (k: BeteId, n: number, deja: number): number => OR_SCEAU.slice(deja, sceaux(k, n)).reduce((a, b) => a + b, 0);
export const estBete = (k: string): k is BeteId => Object.hasOwn(FICHES, k);
