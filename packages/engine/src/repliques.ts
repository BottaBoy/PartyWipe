// Ce que disent les héros pendant la partie. Rien ici ne change le combat : le hasard des répliques a sa propre suite de nombres.
import type { HeroId } from './data';
import type { Game } from './game';
import { rand } from './rng';

/** début de partie, un boss arrive, le héros tombe, un autre tombe, il revient, coffre, niveau, en chemin, presque mort, boss vaincu, entrée d'un donjon, la tempête se lève */
export type Quand = 'debut' | 'boss' | 'tombe' | 'ami' | 'retour' | 'coffre' | 'niveau' | 'route' | 'bas' | 'victoire' | 'donjon' | 'froid';
export const REPLIQUES: Record<HeroId, Record<Quand, string[]>> = {
  chevalier: {
    debut: ['Suivez mon panache !', 'J’ai un plan. Il est droit devant.'], boss: ['Celui-là, il est pour vous.', 'Je le retiens avec la tête.'], tombe: ['Même pas mal.', 'Dites-leur que j’étais debout.'], ami: ['Je t’avais dit : derrière moi !'], retour: ['Prêt pour le treizième tournoi !', 'Où en étais-je ? Ah oui, devant.'],
    coffre: ['Un casque ? Dites-moi que c’est un casque.'], niveau: ['Je sens que j’ai grandi.', 'Encore une bosse, encore une leçon.'], route: ['Quelqu’un a vu mon cheval ?', 'J’ai un caillou dans l’armure.', 'Au tournoi, il y avait des sièges.', 'Je ne recule pas, je prends de l’élan.'], bas: ['L’armure est tiède. C’est normal ?', 'Il reste du vernis, au moins ?'], victoire: ['Tournoi numéro treize : gagné !'], donjon: ['Je passe devant. Baissez la tête.'], froid: ['J’ai froid à l’armure. Toute l’armure.', 'Je ne tremble pas. Je tinte.'],
  },
  archere: {
    debut: ['J’ai compté mes flèches. Il en manque.', 'Restez groupés, ça m’aide à vous éviter.'], boss: ['Celui-là, même moi je le touche.', 'Grosse cible. Merci.'], tombe: ['J’avais presque visé…', 'Qui a bougé la cible ?'], ami: ['Ce n’était pas moi, cette fois.'], retour: ['Mes flèches n’ont pas bougé, j’espère.', 'J’ai visé la vie. Touché.'],
    coffre: ['Personne ne bouge, je vise la serrure.'], niveau: ['Je vois double. Ça double mes chances.'], route: ['Pardon pour le chapeau. Et pour l’autre.', 'J’ai touché un arbre. Exprès.', 'Le vent vient de la gauche. Ou de la droite.', 'Une vache me regarde. Elle sait.'], bas: ['Je vise mieux quand je ne saigne pas.'], victoire: ['En plein dans… bon, il est tombé.'], donjon: ['Un couloir. J’ai de l’expérience.'], froid: ['Le vent tourne. Ma flèche aussi.', 'Qui a visé le soleil ?'],
  },
  mage: {
    debut: ['Personne n’a de paille sur lui ?', 'Je commence à petit feu.'], boss: ['Enfin quelqu’un qui tient chaud.', 'Reculez. Encore. Encore.'], tombe: ['Je fume. C’est mauvais signe.', 'Extinction des feux…'], ami: ['Je jure que ça brûlait déjà.'], retour: ['Rallumé !', 'Une étincelle, et me voilà.'],
    coffre: ['Si c’est du papier, je sors.'], niveau: ['Je sais faire bleu, maintenant !'], route: ['Ça sent le brûlé. C’est bien moi.', 'La taverne avait mal commencé, elle aussi.', 'Quelqu’un veut des marrons ?', 'J’ai perdu un sourcil. Lequel ?'], bas: ['Je n’ai plus que des braises.'], victoire: ['Bien cuit !'], donjon: ['Ça va chauffer, là-dedans.'], froid: ['Pour une fois, on va m’en demander, du feu.', 'Je peux réchauffer tout le monde. Une fois.'],
  },
  berserk: {
    debut: ['Je suis calme.', 'Inspirer. Expirer. FRAPPER.'], boss: ['ENFIN !', 'Il est à moi. À MOI.'], tombe: ['Je me repose. C’est tout.', 'J’étais presque détendue…'], ami: ['QUI A FAIT ÇA ?'], retour: ['J’ai médité. Ça n’a pas marché.', 'Je suis revenue. Très calme.'],
    coffre: ['Je l’ouvre avec la hache.'], niveau: ['PLUS FORT !'], route: ['Je pense à une clairière.', 'Le stage disait : comptez jusqu’à dix. Un, deux, ASSEZ.', 'Ce buisson m’a regardée.', 'J’aime la nature. Elle ne répond pas.'], bas: ['Maintenant, je suis VEXÉE.'], victoire: ['Voilà. Je suis calme.'], donjon: ['Il y a de l’écho. J’AIME ÇA.'], froid: ['LA NEIGE M’ÉNERVE !', 'Je respire. Ça fait de la buée. ÇA M’ÉNERVE.'],
  },
  pretre: {
    debut: ['L’eau est à bonne température.', 'Une tasse avant de mourir ?'], boss: ['Il a l’air tendu. Tilleul ?', 'Je mets de l’eau à chauffer.'], tombe: ['Elle était encore chaude…', 'Finissez la théière.'], ami: ['Je lui garde une tasse.'], retour: ['J’ai vu la lumière. Il y avait des biscuits.', 'Le ciel n’avait plus de camomille.'],
    coffre: ['Pourvu que ce soit du thym.'], niveau: ['Deux sucres pour fêter ça ?'], route: ['Qui a mis du sel dans la théière ?', 'Trois minutes d’infusion. Pas deux.', 'Restez à portée de tasse.', 'La jambe du roi va mieux. Elle dort.'], bas: ['Je crois que je vais m’allonger.'], victoire: ['Tisane pour tout le monde !'], donjon: ['Ça sent l’humidité. Mauvais pour les feuilles.'], froid: ['Une tisane ? Elle est déjà glacée.', 'Gardez vos moufles pour la bénédiction.'],
  },
  necro: {
    debut: ['Ne vous inquiétez pas, j’ai des remplaçants.', 'Je suis venu accompagné. Plus tard.'], boss: ['Quelle belle ossature.', 'Vivant, il ne m’intéresse pas.'], tombe: ['Ah. Enfin au calme.', 'Je connais le chemin.'], ami: ['On est beaucoup plus poli, après.'], retour: ['C’était complet, en bas.', 'J’ai croisé du monde. Rien que des connaissances.'],
    coffre: ['Quelqu’un est enterré dedans ? Dommage.'], niveau: ['Mes squelettes applaudissent. En silence.'], route: ['Lui, il s’appelait Gérard.', 'Parlez moins fort, je travaille avec des morts.', 'Vous avez de très jolis fémurs.', 'Il fait vivant, ici.'], bas: ['Je me sens presque chez moi.'], victoire: ['Je garde le tibia.'], donjon: ['Ah, une cave. On respire.'], froid: ['Mes squelettes claquent des dents. Quel bruit.', 'Le froid conserve. Je prends des notes.'],
  },
  voleuse: {
    debut: ['Je ne suis pas là.', 'Comptez vos bourses. Voilà. Merci.'], boss: ['Regardez-le devant, je passe derrière.', 'Il a de belles poches. J’ai une idée.'], tombe: ['Je n’étais pas là. Je n’étais…', 'Fouillez-moi, c’est vide.'], ami: ['Je garde ses affaires. Longtemps.'], retour: ['J’ai volé une deuxième chance.', 'La mort ne ferme pas à clé.'],
    coffre: ['Trop facile. Il y a sûrement un piège. Non.'], niveau: ['Je me suis volé un peu de talent.'], route: ['PARDON ? AH, OUI, DISCRÈTE.', 'Cette bourse était par terre. Presque.', 'Quelqu’un tintait. Plus maintenant.', 'Le roi a changé de paillasson.'], bas: ['Je file à l’anglaise. En boitant.'], victoire: ['J’ai déjà ses chaussures.'], donjon: ['Chut. J’ai dit CHUT.'], froid: ['Quelqu’un a pris mes gants. Ah non, ce sont les vôtres.', 'J’ai volé une écharpe. Elle est à vous.'],
  },
  artificier: {
    debut: ['Tout est stable. Presque tout.', 'Ne touchez pas à ce fil. Ni à celui-là.'], boss: ['J’ai exactement ce qu’il faut. Oups.', 'Bouchez-vous les oreilles !'], tombe: ['Oups.', 'La mèche était courte.'], ami: ['Mes tourelles ont un alibi.'], retour: ['J’ai retrouvé presque tous mes doigts.', 'Version deux. Améliorée.'],
    coffre: ['Je peux le faire sauter ? Non ? Dommage.'], niveau: ['Plus gros ! Ça, je sais faire.'], route: ['Quelqu’un a vu ma mèche ?', 'Il me reste une pièce. Ce n’est jamais bon signe.', 'Mon permis est à jour. Et en morceaux.', 'Vous entendez « tic tac », vous aussi ?'], bas: ['Je perds des boulons.'], victoire: ['C’était prévu. À peu près.'], donjon: ['Un plafond. Je vais faire attention. Promis.'], froid: ['J’ai un chauffage. Reculez.', 'La mèche est gelée. C’est bon signe ?'],
  },
  paladine: {
    debut: ['Je ne dirai rien. Rien du tout. Pas un mot.', 'Ma modestie est légendaire.'], boss: ['Je l’avais dit. En silence.', 'Permettez que je l’éclaire.'], tombe: ['Je me tais… enfin.', 'Notez que je tombe avec grâce.'], ami: ['Je n’ai rien dit. Mais je le pense.'], retour: ['Même la mort m’a trouvée bavarde.', 'La lumière m’a dit de redescendre.'],
    coffre: ['Je ne suis pas curieuse. C’est quoi ?'], niveau: ['Encore plus humble !'], route: ['Mon vœu de silence, laissez-moi vous le raconter.', 'Je ne juge pas. Je constate.', 'Je me tais depuis au moins une minute.', 'Personne n’est plus modeste que moi.'], bas: ['Je souffre en silence. Vous m’entendez ?'], victoire: ['Je n’en parlerai pas. Sauf ce soir.'], donjon: ['Il fait sombre. Heureusement, je brille.'], froid: ['Je souffre avec élégance. Regardez.', 'Je partage ma lumière. Pas ma cape.'],
  },
  druide: {
    debut: ['Laissez-moi une minute. Ou un siècle.', 'La forêt vous dit bonjour. Longuement.'], boss: ['Il faudrait le planter plus loin.', 'GROAR. Pardon. Bonjour.'], tombe: ['Je retourne au compost.', 'Arrosez-moi…'], ami: ['Ça fera une belle fougère.'], retour: ['J’ai repoussé.', 'Un peu de terre, un peu d’eau, et voilà.'],
    coffre: ['Du bois mort. Mes condoléances.'], niveau: ['Un cerne de plus !'], route: ['Attention où vous marchez, c’est mon cousin.', 'J’ai du miel dans la barbe. Encore.', 'Les arbres parlent de vous.', 'Il va pleuvoir. Dans trois semaines.'], bas: ['Je perds mes feuilles.'], victoire: ['La nature reprend ses droits. Et sa part.'], donjon: ['Pas une plante. Quelle tristesse.'], froid: ['Les arbres dorment. Chut. Aïe, une branche.', 'C’est l’hiver. J’hiberne debout.'],
  },
  barde: {
    debut: ['Et un, et deux, et…', 'Ce combat aura douze couplets.'], boss: ['Celui-là mérite un refrain !', 'Un solo ! UN SOLO !'], tombe: ['La corde… a lâché…', 'Rappel ! Rappel !'], ami: ['Je lui écris un couplet. Il rime en « aïe ».'], retour: ['Le public m’a réclamé !', 'Deuxième acte !'],
    coffre: ['Pourvu que ce soit un public.'], niveau: ['Je monte d’un ton !'], route: ['Escargot rime avec fagot. Je note.', 'Qui a bouché ses oreilles ? Tout le monde ?', 'C’est la bonne note. C’est le monde qui est faux.', 'Je connais une chanson de marche. Très longue.'], bas: ['Je finis en mineur…'], victoire: ['Et maintenant, le même en plus fort !'], donjon: ['Quelle acoustique !'], froid: ['Mon luth est désaccordé. Enfin, encore plus.', 'Vive le vent ! Non ? Trop tôt ?'],
  },
  demoniste: {
    debut: ['Signez ici. Et là. Et là.', 'Qui veut lire l’article douze ?'], boss: ['Je connais son avocat.', 'Il n’a pas lu son contrat.'], tombe: ['C’était dans les petites lignes.', 'Prélevé. Encore.'], ami: ['Son contrat n’est pas fini, lui.'], retour: ['Clause de retour. Article neuf.', 'J’ai fait appel.'],
    coffre: ['Vice caché possible. Ouvrons.'], niveau: ['Nouvelle clause. Elle pique.'], route: ['Sauf mention contraire, je suis innocent.', 'Mon diablotin demande des congés.', 'Tout se paie. Surtout le mardi.', 'J’ai vendu mon ombre. Regardez, elle boude.'], bas: ['Je n’ai plus de quoi payer.'], victoire: ['Dossier classé.'], donjon: ['Enfin des locaux corrects.'], froid: ['Il fait plus chaud chez moi. Nettement.', 'Article neuf : le client fournit son manteau.'],
  },
  canin: {
    debut: ['Avancez. Je corrigerai en chemin.', '« Alea jacta est. » Traduction en bas de page.'], boss: ['On dit « belligérant », pas « gros méchant ».', 'Il montre les dents. Quelle vulgarité.'], tombe: ['Sic transit canis…', 'Je me couche. De mon plein gré.'], ami: ['On dit « trépassé ». Pas « tombé ».'], retour: ['Je reviens. Avec des sources.', 'Cave canem ! C’est moi, le canem.'],
    coffre: ['Ce coffre sent le parchemin. Et le saucisson.'], niveau: ['J’ajoute une ligne à mon titre.'], route: ['Ce n’est pas une balle. C’est une sphère.', 'Qui a dit « bon chien » ? Docteur bon chien.', 'Je ne renifle pas, j’enquête.', 'Ce bâton est au subjonctif.'], bas: ['Je ne gémis pas. Je déclame.'], victoire: ['Quod erat demonstrandum. Et couché.'], donjon: ['Une niche ? À cette échelle, on dit un palais.'], froid: ['Mon poil est d’hiver. Mon humeur aussi.', 'La truffe est fraîche. C’est réglementaire.'],
  },
  cuisiniere: {
    debut: ['Tout le monde a mangé ? Bon. On y va.', 'Mettez vos manches longues, il va y avoir du jus.'], boss: ['Il y a à manger pour quarante, là-dessus.', 'Celui-là, je le fais mijoter.'], tombe: ['Baissez le feu… sous la marmite…', 'Il reste du rab. Pensez au rab.'], ami: ['Il n’avait pas fini son assiette !'], retour: ['Je ne laisse pas une sauce sans surveillance.', 'Le ciel ? Ça manquait de beurre.'],
    coffre: ['Pourvu qu’il y ait du poivre.'], niveau: ['J’ai pris un peu de galon. Et de fromage.'], route: ['Tu es tout maigre. Reprends du ragoût.', 'Qui a goûté avec les doigts ?', 'Un champignon ! Reculez, je le connais.', 'Ça manque de sel. Tout ce pays manque de sel.'], bas: ['Je suis cuite à point, là.'], victoire: ['À table !'], donjon: ['Une cave ! Il y a peut-être du fromage.'], froid: ['La soupe est servie. En glaçons.', 'Mettez un bonnet. Et reprenez du pain.'],
  },
  automate: {
    debut: ['Je suis un moulin comme les autres.', 'Bonjour. Je suis né au Moyen Âge.'], boss: ['Cible large. Je monte la mèche. La bougie, donc.', 'Il est gros. Mon grand-père moulait plus gros.'], tombe: ['Bzz… d’époque… bzz…', 'Je m’éteins. Comme une bougie. Normale.'], ami: ['Il lui faut de l’huile ? Non ? Dommage.'], retour: ['On m’a remonté. Avec une clé en bois.', 'Redémarr… résurrection. J’ai dit résurrection.'],
    coffre: ['Des boulons d’époque, j’espère.'], niveau: ['Mise à j… Une bénédiction. J’ai reçu une bénédiction.'], route: ['Ce n’est pas un laser. C’est une bougie motivée.', 'Je ne suis pas anachronique. Demandez à ma montre.', 'Il est quatorze heures douze et six secondes. Au soleil.', 'Bip. Pardon. Je voulais dire « palsambleu ».'], bas: ['Je perds de la vapeur. Très médiévale.'], victoire: ['Victoire à quatre-vingt-dix-neuf virg… Victoire !'], donjon: ['Il fait noir. J’allume mes… chandelles.'], froid: ['Mes tuyaux gèlent. Comme ceux des châteaux.', 'Je fume. C’est la buée. Enfin, presque.'],
  },
  bibliothecaire: {
    debut: ['MOINS DE BRUIT, ON COMMENCE !', 'Marchez sur la pointe des pieds. Tous.'], boss: ['VOUS, LÀ-BAS ! VOTRE CARTE DE LECTEUR !', 'Il respire fort. Je note son nom.'], tombe: ['Je ferme… cinq minutes avant l’heure…', 'Que personne ne corne ma page.'], ami: ['Au moins, il fait moins de bruit.'], retour: ['J’ai laissé mon doigt à la bonne page.', 'Là-haut, tout est mal classé.'],
    coffre: ['Qui a rangé ça ici ? QUI ?'], niveau: ['Chapitre suivant. EN SILENCE.'], route: ['On tourne les pages par le coin du haut.', 'QUI MANGE DES BISCUITS ?', 'Vos épées, vous pouvez les poser DOUCEMENT ?', 'Ce livre a trois siècles. Comme votre retard.'], bas: ['Je ne crie pas ! J’insiste !'], victoire: ['Bien. On peut relire, maintenant.'], donjon: ['Enfin un endroit calme. PLUS POUR LONGTEMPS.'], froid: ['L’encre a gelé. La colère, non.', 'Ce vent n’a AUCUN respect pour les étagères.'],
  },
  duelliste: {
    debut: ['En garde ! Une seconde, je salue.', 'Mon nom est Gontran. Retenez-le, il y en a la suite.'], boss: ['Monsieur, vous me devez un duel.', 'Enfin quelqu’un à ma hauteur. Bon, au-dessus.'], tombe: ['J’ai glissé. Notez que j’ai glissé.', 'Touché. Par qui, au juste ?'], ami: ['Je le vengerai. Après le salut.'], retour: ['Première manche nulle. On reprend.', 'Même la mort a déclaré forfait.'],
    coffre: ['Je le provoque. Il s’ouvre.'], niveau: ['Ma moustache a encore gagné en pointe.'], route: ['Quelqu’un a vu mon autre gant ?', 'Le salut fait onze minutes. Ne partez pas.', 'J’ai une botte secrète. La gauche.', 'On ne pique pas, on souligne.'], bas: ['C’est une égratignure. Avec du volume.'], victoire: ['Quatre-vingt-dix-neuf, plus un !'], donjon: ['Un couloir étroit. Parfait, on se voit mieux.'], froid: ['Mes gants ! J’ai jeté mes gants !', 'Ma moustache a gelé. Quelle tenue.'],
  },
  mime: {
    debut: ['(salue la foule. Il n’y a pas de foule.)', '(ouvre une porte. Il n’y a pas de porte.)'], boss: ['(montre quelque chose de très gros. Très gros.)', '(essaie de sortir de sa boîte. Vite.)'], tombe: ['(tombe. Se relève. Retombe. Mieux.)', '(mime une plume qui se pose.)'], ami: ['(retire son béret. En retire un autre.)'], retour: ['(applaudit. Sans bruit.)', '(remonte une échelle. Il n’y a pas d’échelle.)'],
    coffre: ['(fait semblant de forcer. Le coffre aussi.)'], niveau: ['(grandit de dix centimètres. Redescend.)'], route: ['(tire sur une corde. Quelque chose tire aussi.)', '(cueille une fleur. L’offre à un gobelin.)', '(boit un verre. Il a encore soif.)', '(marche sur place. Il est quand même devant.)'], bas: ['(tient son cœur. L’époussette. Le remet.)'], victoire: ['(salue. Salue encore. Ne part plus.)'], donjon: ['(touche les murs. Surpris. Ceux-là existent.)'], froid: ['(grelotte. Pour une fois, il ne joue pas.)', '(se réchauffe à un feu. Il n’y a pas de feu.)'],
  },
  vampire: {
    debut: ['Bonsoir. Qui est à jeun ?', 'Respirez. Tant que vous pouvez.'], boss: ['Huit litres, au moins.', 'Groupe rare. Je m’en occupe.'], tombe: ['C’est mortel. J’ai l’habitude.', 'Appelez un médecin. Ah. C’est moi.'], ami: ['Il est tout pâle. Ça lui va bien.'], retour: ['La nuit porte conseil. Et le cercueil aussi.', 'Une petite sieste de cent ans. Presque.'],
    coffre: ['Une boîte en bois. On se sent chez soi.'], niveau: ['Je prends de la bouteille. Du O négatif.'], route: ['Quelqu’un a de l’ail sur lui. Je le sens.', 'Vous avez une très belle veine. Là, dans le cou.', 'Je ne bois jamais… d’eau.', 'Le soleil ? Très surfait.'], bas: ['Je suis plus pâle que d’habitude ?'], victoire: ['Prélèvement terminé. Un petit biscuit ?'], donjon: ['Ah, une crypte. Meublée, en plus.'], froid: ['Le froid conserve. Demandez à ma mère.', 'Je ne tremble pas. Je n’ai plus de circulation.'],
  },
  touriste: {
    debut: ['Comme c’est typique !', 'Ne bougez pas. Photo !'], boss: ['Il est compris dans la visite ?', 'Un habitant ! Un grand !'], tombe: ['Une étoile. Une seule étoile.', 'Rose… Ouelle… appeler… maison…'], ami: ['Il pose très bien, comme ça.'], retour: ['J’avais un billet aller-retour.', 'Le ciel était complet. J’en viens.'],
    coffre: ['Un souvenir ! Pourvu que ce soit un bol.'], niveau: ['Je parle la langue, maintenant. « Beurre. »'], route: ['Chez moi aussi il pleut. Du fer.', 'Je suis bretonne. De la Bretagne du haut. Très haut.', 'Combien de bras avez-vous, normalement ?', 'Cet escargot, il se visite ?'], bas: ['Mon sang est vert. C’est le cidre.'], victoire: ['Cinq étoiles ! Je recommande.'], donjon: ['La visite guidée, c’est par où ?'], froid: ['Moins douze ? Chez moi, c’est l’été.', 'La brochure disait « doux et humide ».'],
  },
  mouton: {
    debut: ['Wouf. Je suis un loup.', 'La meute est là ! Enfin, moi.'], boss: ['Je vais le croquer. Avec de la vinaigrette.', 'Bêê… BRRR. Je grognais.'], tombe: ['Bêê… Je voulais dire « argh ».', 'Ne tondez pas… mon costume…'], ami: ['Il en reste un peu pour la meute ? Non ? Ouf.'], retour: ['On m’a compté. J’étais le dernier.', 'Le loup est revenu. Le même.'],
    coffre: ['J’espère que c’est du foin. DE LA VIANDE. J’ai dit viande.'], niveau: ['J’ai les crocs qui poussent. En carton.'], route: ['Cette herbe est délicieuse. Pour un loup.', 'Mère-grand va très bien. Je n’y suis pour rien.', 'J’ai soufflé sur une maison. J’ai éternué, surtout.', 'Qui a dit « gigot » ?'], bas: ['Je perds ma laine. MES POILS.'], victoire: ['Aouuu ! Pardon, un chat dans la gorge. Un loup.'], donjon: ['Une tanière. Comme chez moi. Où est la porte ?'], froid: ['Moi, j’ai de la laine. Enfin, on me l’a dit.', 'Un vrai loup n’a pas froid. J’ai très chaud.'],
  },
  aventurier: {
    debut: ['Ne touchez à rien. Moi, je touche.', 'J’ai un plan. Il a brûlé.'], boss: ['Celui-là, il lui faut une vitrine.', 'Pourvu que ce ne soit pas une poule.'], tombe: ['Mon chapeau… prenez… mon chapeau…', 'Ça, ce n’était pas sur la carte.'], ami: ['Il a marché sur la dalle. Je lui avais dit : la dalle.'], retour: ['J’ai raté la sortie. Deux fois.', 'Je suis passé sous la porte. De justesse.'],
    coffre: ['Personne n’a un sac de sable ?'], niveau: ['Je m’améliore. Le fouet aussi.'], route: ['Pourquoi fallait-il que ce soit des poules ?', 'La croix n’indique jamais l’endroit. Sauf hier.', 'Ma place est au musée. Le gardien n’est pas d’accord.', 'J’ai entendu une boule rouler. Non ? Bon.'], bas: ['Je ne suis pas vieux. J’ai des kilomètres.'], victoire: ['Et le chapeau est toujours là !'], donjon: ['Enfin un couloir avec des pièges. On respire.'], froid: ['La dernière fois qu’il faisait froid, c’était une malédiction.', 'Le fouet a gelé. J’ai une canne.'],
  },
  barbare: {
    debut: ['Neuf heures. On commence.', 'Tout le monde a signé la feuille ?'], boss: ['Lui, c’est la ligne sept.', 'Gros morceau. Je l’avais prévu en deux fois.'], tombe: ['Ce n’était pas au planning.', 'Notez l’heure. S’il vous plaît.'], ami: ['Absence non justifiée.'], retour: ['Pause terminée.', 'Vingt secondes. Pile.'],
    coffre: ['Je l’ouvre, je trie, je recycle.'], niveau: ['Objectif atteint. J’en fixe un autre.'], route: ['Qui a laissé traîner ce gobelin ?', 'D’abord on casse. Ensuite on balaie.', 'Cette clôture n’est pas droite. ÇA M’ÉNERVE.', 'Il reste quatre villages, et on finit à cinq heures.'], bas: ['Je déborde un peu. Du bras.'], victoire: ['Fait. Coché. Suivant !'], donjon: ['Il n’y a même pas de sortie de secours.'], froid: ['Neige non déclarée. J’écris un rapport.', 'On garde le rythme ! Le froid était prévu en janvier.'],
  },
  ecchymose: {
    debut: ['Nul ne passera ! Ah, c’est vous.', 'Je suis invincible. Aïe.'], boss: ['Viens ici, que je te saigne dessus.', 'On va dire match nul.'], tombe: ['Ce n’est qu’une égratignure.', 'Bon. Deux égratignures.'], ami: ['Il s’écoute trop, celui-là.'], retour: ['J’ai connu pire. Ce matin.', 'Je me suis recousu. À l’envers.'],
    coffre: ['Un bras ? Non. Dommage.'], niveau: ['Je me sens mieux. Je ne sens rien, donc mieux.'], route: ['Cette flèche ? Elle est d’hier.', 'Je gardais un pont. Il est tombé avant moi.', 'Un pansement, c’est pour les faibles. J’en ai six.', 'Je n’ai pas mal. C’est l’armure qui grince.'], bas: ['Enfin, on s’échauffe !'], victoire: ['Et j’ai encore presque tout.'], donjon: ['Un couloir. Nul ne passera. Même nous.'], froid: ['Je ne sens plus mes doigts. Lesquels ?', 'Ce n’est qu’une engelure.'],
  },
  faucheuse: {
    debut: ['Rien de personnel. J’ai une liste.', 'Je ne fais que passer. En général, on me suit.'], boss: ['Ah. Rendez-vous de quinze heures.', 'Il est noté en gros.'], tombe: ['Ridicule. On me doit des explications.', 'Je me suis noté moi-même. Quelle étourdie.'], ami: ['Je note. Je note.', 'Trois minutes d’avance. Très ponctuel.'], retour: ['J’ai parlé au responsable. C’est moi.', 'Je connais la sortie de service.'],
    coffre: ['Tout le monde finit dans une boîte.'], niveau: ['Une promotion. Quelqu’un est donc parti.'], route: ['Vous avez une petite mine. J’aime bien.', 'Il est tard. Pour vous, surtout.', 'Mon masque ? Il n’y a rien dessous. Un autre masque.', 'J’aimais bien ce bal. Avant que j’arrive.'], bas: ['Je n’ai pas inscrit mon nom. Vérifiez.'], victoire: ['Rayé.'], donjon: ['Je connais les lieux. J’y ai beaucoup de clients.'], froid: ['Froid comme moi. C’est gentil.', 'Les pages collent. C’est très agaçant.'],
  },
  prince: {
    debut: ['Tremblez ! S’il vous plaît.', 'Un jour, tout ça sera à moi. Même toi.'], boss: ['Il est à qui, ce gros ?', 'Je suis presque aussi grand que lui. De loin.'], tombe: ['Maman…', 'Mon or ! Comptez mon or !'], ami: ['Je peux avoir sa part ?'], retour: ['J’étais dans l’œuf. C’est privé.', 'Me revoilà ! J’ai gardé la couronne.'],
    coffre: ['À moi ! À MOI ! On partage, d’accord.'], niveau: ['J’ai grandi ! Regardez ! D’un doigt !'], route: ['Cette pièce me connaît. Elle a souri.', 'Mon armure n’est pas à l’envers. C’est vous.', 'Quand je serai grand, j’aurai une grotte.', 'J’ai avalé une mouche. Avec le feu.'], bas: ['Je veux ma grotte. Tout de suite.'], victoire: ['C’est moi qui l’ai fait ! Presque tout seul !'], donjon: ['Une grotte ! Il y a de l’or ? Il y a de l’or.'], froid: ['Je crache du feu. Ça fait de la soupe.', 'J’ai le museau qui coule. C’est de la lave.'],
  },
};
/** Le lion, lui, ne se bat pas sans public */
export const VANTARD = ['Admirez la crinière !', 'Vous pouvez applaudir.', 'Mon meilleur profil ? Les deux.', 'Roi de quoi ? De tout.', 'Regardez-moi. Encore.', 'J’ai été sculpté, vous savez.'];

/** Qui a parlé, et quand. Rangé à part de l'état du combat. */
export interface Bla { rs: number; /** Dernière réplique de chaque équipe, en secondes */ p: number[]; /** Prochaine phrase en chemin, et combien de fois l'heure est venue */ route: number[]; n: number[]; /** Dernière réplique de chaque héros */ h: Record<string, number>; /** Dernières phrases dites, pour ne pas radoter */ vu: string[] }
/** Chance de parler, et silence demandé à l'équipe avant : un boss passe devant une remarque sur le temps */
const ENVIE: Record<Quand, [number, number]> = { debut: [1, 0], boss: [1, 1.2], tombe: [.85, .8], ami: [.35, 3], retour: [.8, 2], coffre: [.6, 4], niveau: [.16, 9], route: [1, 7], bas: [.5, 6], victoire: [1, 1.2], donjon: [1, 1], froid: [1, 1] };
const bla = (g: Game): Bla => g.bla ??= { rs: g.seed ^ 0x2f6b1e, p: [], route: [], n: [], h: {}, vu: [] };
const choix = (b: Bla, l: string[]): string => { const neuf = l.filter((t) => !b.vu.includes(t)), s = neuf.length ? neuf : l, t = s[Math.floor(rand(b) * s.length) % s.length]; b.vu.push(t); if (b.vu.length > 40) b.vu.shift(); return t; };
/** Un héros parle, ou se tait. Sans numéro de héros, on en tire un parmi ceux qui sont debout. */
export function dit(g: Game, q: Quand, pi: number, hi = -1): void {
  const b = bla(g), p = g.players[pi], [envie, silence] = ENVIE[q]; if (!p || g.t - (b.p[pi] ?? -99) < silence || rand(b) > envie) return;
  const l = p.heroes.map((_, i) => i).filter((i) => p.heroes[i].dead <= 0), calmes = l.filter((i) => g.t - (b.h[`${pi}/${i}`] ?? -99) > 14), s = calmes.length ? calmes : l;
  if (hi < 0) { if (!s.length) return; hi = s[Math.floor(rand(b) * s.length) % s.length]; }
  b.p[pi] = b.h[`${pi}/${hi}`] = g.t; g.ev.push({ e: 'dit', p: pi, h: hi, t: choix(b, REPLIQUES[p.heroes[hi].id][q]) });
}
/** Toutes les équipes : chacune a son mot à dire */
export const disent = (g: Game, q: Quand): void => g.players.forEach((_, i) => dit(g, q, i));
export const vante = (g: Game, id: number): void => { g.ev.push({ e: 'dit', m: id, t: choix(bla(g), VANTARD) }); };
/** Bavardages en chemin, et le premier mot de la partie */
export function bavarde(g: Game): void {
  const b = bla(g);
  g.players.forEach((_, i) => {
    if (b.route[i] === undefined) { b.route[i] = g.t + 2.5; b.n[i] = g.t > 20 ? 1 : 0; }
    if (g.t < b.route[i]) return;
    b.route[i] = g.t + 24 + rand(b) * 20; if (!b.n[i]++) dit(g, 'debut', i); else if (!g.mobs.some((m) => m.st === 'arme' && m.hp > 0)) dit(g, 'route', i); // personne ne bavarde devant un coup annoncé
  });
}
