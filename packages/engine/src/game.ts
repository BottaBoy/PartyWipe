// Moteur de Party Wipe : état en données simples (enregistrable tel quel), avance par pas fixes de 1/30 s.
// Le même code tourne sur l'appareil en solo et sur le serveur à plusieurs.
import { ALLURE, BOSS_EVERY, CHEST_PITY, EQUIPE, HEROES, HEROS_COFFRES, ITEM, ITEMS, MAX_PASSIVE_LVL, MAX_SKILL_LVL, MOBS, PASSIVES, RESPAWN, SKILLS, TRACKS, heroDe, itemMods, noMods, xpNeed, type HeroId, type MobId, type Mod, type Mods, type PassiveId, type Rarity, type ShotKind, type SkillId, type Track } from './data';
import { GRANDS, IA, age, areneStep, evenements, grand, offre, type Chose, type Dehors, type Evt, type Lieu } from './events';
import { glisse, lentVent, meteo, type Meteo } from './meteo';
import { MALUS, abattu, acces, festin, presses, retient, type Faits } from './acces';
import { REGIONS, poidsDe, regionDe, type RegionId } from './regions';
import { donjonStep, treveStep, estDonjon, guide, mondeDonjon } from './donjon';
import { portes, type Porte } from './portes';
import { ombreChassee, ombresStep, simple } from './ombres';
import { gain, horsSac, laisse, leSac, soldeButin, trepas, type Trepas } from './trepas';
import { reposStep } from './repos';
import { BOUCLIER, PORTEE_AIDE, PORTEE_AURA, XP_GROUPE, abri, amisDe, aura, bonusEquipe, errance, montre, partage, photo, plus, retour } from './ensemble';
import { bonusTaverne } from './taverne';
import { garde, voleur } from './salles';
import { SIZE, makeWorld, type Rock, type World } from './map';
import { between, pick, rand } from './rng';
import { coupsA, fouleA, poidsA, viesA } from './courbe';
import { MALEDICTIONS, MAL_TEMPS, type MalId } from './maledictions';
import { bavarde, disent, dit, vante, type Bla } from './repliques';
import { EPIQUE, chrono, compte, debutContrats, type EtatContrat } from './contrats';
import { TALENTS, adieu, estOurs, forceOurs, formeDe, sbire } from './talents';
import { GLOIRE, adversaire, arrete, chute, etats, fuit, laser, lectrice, murs, pare, zoneTroupe } from './troupe';
import { OR_CRAN, CRAN_TEMPS, abriPar, aCran, maitre, maitreBattu, maitreLa, maitreStep, objetsCran, suiteCoups, suiteVie, type Maitre } from './maitre';
import { ULT_FORCE, ULT_PV, apres, deborde, gerard, pouls, tombeLegende, transperce, ultime, zoneUltime } from './ultimes';
import { AU_SOL, LENTS, RONDE, SOUS, foyer, pique, tireur } from './loin';
import { bonusNiveau } from './experience';
import { tutoStep, type Tuto } from './tuto';
import { RENFORT, bonusR, calmeR, certifie, decouvre, elanR, encaisse, envieR, etatsR, note, sursis, touche, tresor, zoneRenfort, type Acte } from './renfort';
import { COUR, apresC, auContact, bonusC, calmeC, canard, charge, elanC, encaisseC, envieC, envieSire, etatsC, eveil, galope, grince, heurt, lenteur, mortsDe, objet, recolte, sursisC, tireC, toucheC, vassal, vise, zoneCour, type ActeC, type Galop } from './cour';
import { assis, crochet, piloneCasse, roi, roiBattu, roiStep, zoneTrone, type Roi } from './trone';
import { barriereBattue, convoiStep, fouleC, percepteurBattu, type Convoi } from './convoi';
import { archStep, auteurBattu, bati, fouleB, type Arch } from './archives';
import { approche, chemin, pousse, vue } from './labyrinthe';
import { boisStep, eteignoirBattu, fouleN, lucioleEteinte, timides, type Bois } from './bois';
import { lumiere } from './lumiere';
import { fouleS, murailles, papyBattu, sommetStep, zoneSommet, type Sommet } from './sommet';
import { boussole } from './falaises';
import { OMBRES, doublure, egare, zoneOmbre } from './ombeline';
import { HATE, SERRES, place } from './ralliement';
import { BANDE_SK, apresCoupB, boit, bonusB, boude, calmeB, enBond, enTour, encaisseB, etatsB, hateB, noteTir, predit, premier, rebB, sursisB, viseB, zoneBande, type EtatB } from './bande';
import { credite, duosStep, etatsDuo, mortDuo, surScene, tapDuo, zoneDuo, type Charge, type ZoneDuo } from './duos';
import type { DuoId } from './duoliste';
import { DELAI, attaques, commandee, coutRelance, cupide, doublee, encaissePrix, marches, marcheStep, prixPossibles, type PrixId } from './marche';
import { fouleV, garouBattu, ombreBattue, villageStep, type Village } from './village';
import { ANNONCES, cause } from './texts';
import { lieuChute, prepare, tombes, type EtatTombe, type Tombe } from './tombes';
import type { BeteId } from './bestiaire';
import { MJ_FOULE, maitreJoue, orMaitre, tableStep, type Mj } from './table';
import { abattuB, cercleB, coupB, justeB, poidsB, prefereB, repos, reposB, tombeB, batailleDe, type Annonce, type BatMob } from './bataille';

export const DT = 1 / 30;
/** Durée du cercle qui se referme, et moment parfait (en proportion) */
export const RING = 1.7, SWEET = [.68, .94] as const, CONTACT = .81;
export interface HeroSetup { id: HeroId; up: Record<Track, number>; items: { tpl: string; r: number }[]; /** Héros épique : un petit bonus, et sa tenue s'il la porte */ epi?: boolean; tenue?: boolean; /** Niveau d'expérience, de 1 à 10 */ niv?: number }
export interface PlayerSetup { id: string; name: string; heroes: HeroSetup[]; owned: HeroId[]; pity: number; /** Héros dont il a déjà l'objet légendaire */ leg?: HeroId[]; /** Régions déjà ouvertes, et compteurs gardés d'une partie à l'autre */ zones?: RegionId[]; faits?: Faits; /** Contrats du tavernier en cours */ contrats?: EtatContrat[]; /** Travaux finis à la taverne : un tout petit bonus */ taverne?: number; /** Un guide accompagne le groupe : personne ne paie d'être pressé */ guide?: boolean }
export interface SkillState { id: SkillId; lvl: number; cd: number; max: number; ring: number; /** « Bataille de château » : prête depuis tant de secondes, elle attend la barre d'espace */ pret?: number }
export interface Hero { /** Prix d'une carte cupide : les monstres s'en prennent à lui, en secondes ; part de soins et part de vie en moins jusqu'à la fin */ vis?: number; mso?: number; mpv?: number; /** Il joue dans une attaque en duo : hors de sa place, intouchable, en secondes */ scene?: number; /** « Bataille de château » : qui l'a frappé en dernier (camp, équipe, héros), et quand */ frap?: [number, number, number, number]; /** Héros à distance : où sont sa zone et ses objets, partis sur sa cible (loin.ts) */ ox?: number; oy?: number; /** Rassemblement : secondes encore à passer serré contre les autres. Ne s'écoule pas tant qu'un geste l'emporte ailleurs. */ ras?: number; /** Bouclier du retour : rien ne le blesse, en secondes */ inv?: number; /** Dernière fois qu'on a montré qui son aura soigne */ lienT?: number; /** Bois Éteint : jusqu'où il voit */ vu?: number; id: HeroId; x: number; y: number; hp: number; max: number; dead: number; atk: number; tgt: number; face: number; sk: SkillState[]; pa: Partial<Record<PassiveId, number>>; base: Mods; m: Mods; sh: number; shT: number; haste: number; bless: number; hit: number; swing: number; sx: number; sy: number; dash: number; aura: number; orb: number; kills: number; repli?: boolean; /** Tenue de héros épique */ epi?: boolean; /** Il porte son objet légendaire */ leg?: boolean; /** Forme ultime jusqu'à la fin de la partie : prochain effet en secondes, coups comptés */ ult?: boolean; ultT?: number; ultN?: number; /** Partition sans fin : la chanson est lancée */ refrain?: boolean; /** Pris dans un fil d'araignée, en secondes */ toile?: number; /** Fumigène : il esquive, en secondes */ fum?: number; /** Hardi : points d'armure, et secondes restantes */ arm?: number; armT?: number; /** Sève : soin par seconde, secondes restantes, prochain soin */ hot?: number; hotT?: number; hotN?: number; /** Forme d'ours : secondes restantes, niveau */ ours?: number; oursL?: number; /** Automate : chaleur de 0 à 1, surchauffe et répit en secondes, cible chauffée */ chauf?: number; surch?: number; tiede?: number; cib?: number; /** Coup de poêle : il renvoie les tirs, en secondes */ renv?: number; /** Riposte : secondes, coups à parer, dégâts rendus */ rip?: number; ripN?: number; ripD?: number; /** Duel : adversaire, secondes, duels gagnés */ duel?: number; duelT?: number; gloire?: number; /** Fait le mort : secondes, dégâts et rayon du réveil */ feint?: number; feintD?: number; feintR?: number; /** Bilan de la partie : dégâts faits, soins rendus, attaques parfaites */ deg?: number; soi?: number; parf?: number; /** Qui a posé la Sève en cours : équipe, rang */ hotP?: [number, number]; /** Jauge du héros : poche du vampire (0 à 1), carnet de la mort rouge, taille du prince */ jg?: number; /** Prince : or ramassé */ tr?: number; /** Geste en cours, qui le prend tout entier */ act?: Acte; /** Mouton sans costume : secondes, force */ masq?: number; masqF?: number; /** Garde noire : secondes, dégâts rangés, force et rayon du retour */ gn?: number; gnD?: number; gnF?: number; gnR?: number; /** Égratignure : secondes à tenir, repos avant la prochaine, et qui l'a mis à zéro */ agon?: number; agonR?: number; agonK?: string; /** Voir cour.ts. Ce qui le prend tout entier, son galop, et la minuterie de sa jauge */ ac?: ActeC; gal?: Galop; jgT?: number; /** Crème solaire : secondes, part de dégâts en moins ; équilibre : secondes, dégâts rendus ; midi : secondes ; armoire : secondes avant de pouvoir ranger quelqu'un */ creme?: number; cremeF?: number; eq?: number; eqD?: number; mid?: number; rang?: number; /** Voir bande.ts. Ce que le héros garde en tête ; vie perdue ces dernières secondes ; coups qu'on lui a prédits, et pour combien de temps */ b?: EtatB; per?: number; prev?: number; prevT?: number; /** Le sort qui repart une deuxième fois */ echo?: { id: SkillId; lvl: number; ok: boolean; t: number } }
/** `lvl` : le niveau qu'on aura. `n` : niveaux gagnés d'un coup, un seul si rien n'est dit. `m` et `px` : son marché et son prix (marche.ts). */
export interface Card { h: HeroId | null; k: 's' | 'p'; id: SkillId | PassiveId; lvl: number; n?: number; m?: 'tard' | 'cupide'; px?: PrixId }
export interface Item { tpl: string; r: Rarity }
export interface Party { /** Cartes choisies jusqu'ici ; cartes « plus tard » en route ; secondes avant les costauds d'une carte cupide ; relances payées dans la partie */ nc?: number; att?: { c: Card; t: number }[]; cost?: number; nrl?: number; /** Il a rejoint la partie en cours, à cette seconde-là */ t0?: number; /** « Bataille de château » : dernière fois qu'elle a frappé un héros ; secondes depuis qu'elle est toute à terre ; retour au château en préparation ; elle vise d'abord les héros ; elle trotte, de 0 à 1 : personne autour depuis un moment ; et depuis quand */ trot?: number; libre?: number; /** Vitesse en plus, tant que joue la Fanfare */ fanf?: number; agr?: number; bas?: number; rap?: { t: number }; vise?: boolean; /** Rassemblement en cours, en secondes */ ras?: number; /** Secondes avant de pouvoir se rassembler de nouveau */ rasR?: number; /** Secondes sans prendre un coup, prochain soin, et le jeu lui a déjà dit comment on se soigne */ calme?: number; souT?: number; souN?: boolean; /** Montagne du Dragon : sur quelle terrasse, de 0 à 4 */ et?: number; /** Bois Éteint : secondes de torche, et la première ramassée */ torche?: number; torN?: number; /** À terre : ce que regarde son joueur */ oeil?: { x: number; y: number }; /** Toute l'équipe était à terre, et tous ne sont pas encore revenus */ wipe?: boolean; /** Bonus d'équipe donnés par les voisins, et leurs rangs */ recu?: Partial<Record<PassiveId, number>>; voisins?: number[]; /** Un peu plus de chance de tirer un bel objet */ chance?: number; id: string; name: string; x: number; y: number; ix: number; iy: number; dx: number; dy: number; tx: number; ty: number; heroes: Hero[]; team: Partial<Record<PassiveId, number>>; lvl: number; xp: number; gold: number; pend: number; cards: Card[] | null; reroll: number; kills: number; bosses: number; owned: HeroId[]; fresh: HeroId[]; pity: number; chests: number; items: Item[]; on: boolean; lent?: number; /** Donjon : tous serrés derrière leur chef, en secondes */ serre?: number; /** Ritournelle : l'équipe marche plus vite, en secondes */ elan?: number; /** Contrats du tavernier */ ct?: EtatContrat[]; /** Un héros est déjà tombé */ chute?: boolean; /** Montagne : pris dans la tempête, froid de 0 à 1, prochain coup de froid */ vent?: boolean; froid?: number; gelT?: number; /** Secondes passées loin d'un feu pendant cette tempête, puis secondes passées gelé */ dehors?: number; gele?: number; /** Gelé par un monstre : marche au ralenti, en secondes */ gel?: number; /** Vitesse sur la glace */ gx?: number; gy?: number; /** Dernière attaque active de l'équipe, pour le mime */ der?: { id: SkillId; l: number }; /** Expérience en plus, pas encore affichée */ xpb?: number; /** Héros dont il a déjà l'objet légendaire */ leg?: HeroId[]; /** Régions ouvertes, celles ouvertes pendant la partie, compteurs, et part de vie gardée quand un joueur est trop pressé */ zo?: RegionId[]; zn?: RegionId[]; fa?: Faits; malus?: number; /** Il tourne en rond : direction, angle parcouru, demi-tour, arrêt, départ */ ron?: { a: number; s: number; v: number; t: number; x: number; y: number }; /** Archives : de l'eau jusqu'aux genoux, en secondes */ eau?: number; /** En selle : secondes au galop. Immobile depuis, en secondes. Bords de la carte touchés, et quand. */ selle?: number; imm?: number; bords?: number[]; /** Dans cette partie : ses héros tombés, ses lions battus, et ses faits déjà retenus */ nch?: number; lions?: number; dindes?: number; dej?: string[]; /** Monstres vaincus, sorte par sorte, pour le bestiaire */ be?: Partial<Record<MobId, number>> }
export interface Mob { /** « Bataille de château » : camp, rôle, route */ b?: BatMob; /** Papy Romane est en l'air */ aile?: boolean; /** Équipes dont l'elfe l'a déjà surpris ; instant où il pourra de nouveau rester collé */ elf?: number[]; colle?: number; /** Bois Éteint : il est dans le noir, personne ne le vise. Aveuglé par Ombeline, en secondes */ noir?: boolean; perdu?: number; /** De la meute du Maître : il court */ vite?: number; id: number; k: MobId; x: number; y: number; hp: number; max: number; dmg: number; atk: number; born: number; stun: number; slow: number; vuln: number; elite: boolean; face: number; hit: number; swing: number; hop: number; kx: number; ky: number; st: string; stT: number; ax: number; ay: number; n: number; small?: boolean; ox?: number; oy?: number; tp?: number; fixe?: boolean; dort?: boolean; cafe?: number; /** Point d'arrivée du pigeon */ ex?: number; ey?: number; /** Sans armure, effrayé, en retard de prêt : secondes restantes */ nu?: number; peur?: number; du?: number; duL?: number; /** En duel avec ce héros (équipe, rang) */ dp?: number; dh?: number; /** Dernier jet de dé du Maître */ de?: number; /** Fantôme : le héros qu'il était, et sa tombe ; pylône : sa place sur la carte */ fh?: HeroId; tb?: number; /** Phase du Roi Lichen */ ph?: number; /** Bloc de glace : le héros dedans (équipe, rang) */ cap?: [number, number]; /** Soulevé par une soucoupe, en secondes */ air?: number; /** Donjon : intouchable tant que ses totems tiennent ; casque sur la tête ; il a la clé */ prot?: boolean; casq?: boolean; vole?: boolean; /** A entendu grincer l'armoire : secondes, équipe, rang. Changé en canard : secondes. */ gr?: number; grp?: number; grh?: number; cn?: number }
export interface Shot { id: number; k: ShotKind; x: number; y: number; vx: number; vy: number; ttl: number; r: number; dmg: number; p: number; h: number; pierce: number; boom: number; hits: number[]; crit: boolean; slow: number; big: boolean; /** Qui l'a lancé ; « foule » : le village, et ses tomates */ src?: MobId | 'foule'; /** Rebonds restants */ reb?: number; /** Missile : le monstre qu'il cherche */ vise?: number }
export interface Zone { id: number; k: 'pluie' | 'ebouillante' | 'rage' | 'bave' | 'flammes' | 'alerte' | 'ligne' | 'cone' | 'fil' | 'portail' | 'fumee' | 'mine' | 'sainte' | 'givre' | 'marmite' | 'balai' | 'miroirs' | 'ikoa' | 'lecture' | 'botte' | 'mur' | 'ult' | 'cheval' | 'pic' | 'anneau' | 'rang' | 'lichen' | 'soucoupe' | 'crop' | 'troupeau' | 'rocher' | 'musee' | 'hache' | 'feunoir' | 'feuami' | 'moisson' | 'confiture' | 'souffle' | 'insolation' | 'lame' | 'galopade' | 'navet' | 'epouvantail' | 'contretemps' | 'sieste' | 'enclume' | 'grenier' | 'bowling' | 'barriere' | 'longueombre' | 'chinoise' | 'double' | 'epeefinale' | 'grillepain' | 'chouette' | 'mousse' | 'emballe' | 'sarcophage' | 'bouledecristal' | 'presage' | 'guignol' | 'poison' | 'plat' | 'flaqueeau' | 'vague' | 'coulee' | `d_${DuoId}` | 'd_trace' | 'd_theiere'; /** Attaque en duo : ce qu'elle doit savoir en plus (duos.ts) */ duo?: ZoneDuo; x: number; y: number; r: number; a: number; w: number; t: number; dur: number; dmg: number; next: number; every: number; p: number; h: number; foe: boolean; mob: number; /** Une alerte qui laisse des flammes, en secondes */ suite?: number; /** Hache : où elle se plante. Et qui a déjà pris ce coup ; barrière : de quel côté se trouve chaque équipe. */ px?: number; py?: number; vus?: number[] }
export interface Pick { /** Butin de boss : encore par terre, en secondes */ sol?: number; id: number; k: 'xp' | 'or' | 'dinde'; x: number; y: number; v: number; to: number }
export interface Minion { id: number; p: number; x: number; y: number; hp: number; max: number; ttl: number; atk: number; dmg: number; face: number; swing: number; hero?: HeroId; /** Posé par une attaque */ k?: 'demon' | 'tourelle' | 'diablotin' | 'baril' | 'sire' | 'paysan' | 'pantin'; /** Pantin : l'ennemi qu'il était */ mk?: MobId; /** Sire Mené : assis, bouclier (et part des coups qui passe), pressé (et combien de fois plus vite), essoufflé, en secondes */ repos?: number; garde?: number; gardeF?: number; vite?: number; viteF?: number; souffle?: number; /** Gérard */ geant?: boolean; /** Tourelle à pattes, en route */ pas?: boolean; h?: number; boom?: number; cible?: number }
export type Ev = Annonce | /** Une carte « plus tard » vient d'arriver */ { e: 'gain'; c: Card; to: string } | { e: 'd' | 'o' | 'h'; x: number; y: number; v: number; c?: number } | { e: 'k'; k: MobId; x: number; y: number; b?: number } | { e: 's'; id: SkillId; x: number; y: number; x2: number; y2: number; ok: number; r: number; p: number } | { e: 'boom'; k: string; x: number; y: number; r: number } | { e: 'zap'; pts: number[] } | /** Une attaque en duo part, pour ce joueur ; `neuf` : il la découvre */ { e: 'duo'; d: DuoId; x: number; y: number; neuf: 0 | 1; ok: 0 | 1; to: string } | /** Un héros prend sa forme ultime : équipe, rang */ { e: 'ult'; p: number; h: number; x: number; y: number } | /** Un héros en soigne (0) ou en renforce (1) d'autres : équipe, rang ; portée */ { e: 'aide'; k: 0 | 1; de: [number, number]; a: [number, number][]; r: number } | /** Expérience en plus */ { e: 'j'; x: number; y: number; v: number } | /** Rayon de l'automate, et sa chaleur en % */ { e: 'l'; x: number; y: number; x2: number; y2: number; c: number } | { e: 'x'; k: string; x: number; y: number; p: number } | { e: 't'; t: string; s: 'info' | 'boss' | 'bien' | 'evt'; to?: string; /** Mission secondaire : de quoi dessiner son annonce */ k?: string } | { e: 'rayon'; x: number; y: number; x2: number; y2: number } | { e: 'coffre'; to: string; quoi: ChestKind; hero: HeroId | null; or: number; it?: Item; /** D'où ça sort, sur la carte */ x?: number; y?: number } | /** Une réplique : d'un héros (équipe, rang), d'un monstre, ou de Dame Coquille */ { e: 'dit'; t: string; p?: number; h?: number; m?: number; c?: number };
/** Ce qu'un coffre contient : héros neuf, héros déjà connu, bourse, grimoire, festin ou objet. « butin » : objet gagné sans coffre. */
/** Un coffre qui s'ouvre : il saute, il grossit, puis il éclate. `pi` : à qui il est, −1 pour toute la troupe. `xp` : le grimoire se lit un instant après, pour qu'on voie d'abord ce qui sort. */
export interface Ouverture { pi: number; x: number; y: number; t: number; xp?: number }
export const OUVRE = 1.25, LIT = 1.1;
export type ChestKind = 'neuf' | 'doublon' | 'or' | 'exp' | 'festin' | 'objet' | 'butin';
export interface Over { killer: string; hero: HeroId | null; cause: string; t: number }
export interface Game { /** Attaques en duo en train de se charger */ duos?: Charge[]; /** « Bataille de château » : le camp de cette équipe, 0 en bas, 1 en haut */ bat?: number; /** Coffres en train de s'ouvrir */ cof?: Ouverture[]; /** Boss en train de tomber, et ce qu'ils gardaient */ trep?: Trepas[]; /** Prochaine fois qu'on regarde quelles équipes sont voisines */ voisT?: number; /** Ce que regarde chaque spectateur */ yeux?: Record<string, { x: number; y: number }>; /** La première leçon */ tuto?: Tuto; v: number; seed: number; rs: number; t: number; next: number; players: Party[]; mobs: Mob[]; shots: Shot[]; zones: Zone[]; picks: Pick[]; minions: Minion[]; ev: Ev[]; spawn: number; wave: number; bossT: number; bossN: number; used: Record<number, number>; over: Over | null; last: { k: string; h: HeroId | null }; semi?: number; evt?: Evt; choses?: Chose[]; neutres?: Mob[]; lieu?: Lieu | null; dehors?: Dehors | null; hors?: number; /** On sort d'un donjon : secondes avant que les monstres du dehors reviennent */ treve?: number; porte?: Porte; /** Malédiction de la partie */ mal?: MalId; bla?: Bla; /** Costauds déjà présentés */ vus?: MobId[]; /** Montagne : le temps qu'il fait */ meteo?: Meteo; /** Cran de difficulté, 0 sans */ cran?: number; /** Joueurs qui n'ont pas encore ouvert cette région */ presse?: string[]; /** Le Maître du Donjon : prochaine visite, défaites */ maitre?: Maitre; /** « Contre le Maître » : le joueur qui tient l'encrier */ mj?: Mj; /** Tombes d'amis de cette partie, et celles qu'on a vengées */ tombes?: EtatTombe[]; venges?: number[]; /** Le trône givré : son roi */ roi?: Roi; /** Sainte-Méfiance : l'enquête */ vil?: Village; /** Le Grand Déménagement : Dame Coquille */ conv?: Convoi; /** Les Archives sans fin : chapitres et étagères */ arch?: Arch; /** Le Bois Éteint : torches et lanternes */ bois?: Bois; /** La montagne du Dragon : l'ascension, et Papy Romane */ som?: Sommet; /** Heure de Paris au départ, en minutes, donnée par l'appelant ; secondes jouées tard la nuit */ mn?: number; nuit?: number; }

const worlds = new Map<number, World>();
export function worldOf(seed: number): World {
  let w = worlds.get(seed);
  if (!w) { w = makeWorld(seed); if (worlds.size > 12) worlds.delete(worlds.keys().next().value!); worlds.set(seed, w); }
  return w;
}
/** Le terrain du moment : la carte, la carte bornée par une arène, ou un donjon */
export const placeOf = (g: Game): World => { if (estDonjon(g.lieu)) return mondeDonjon(g.lieu); const w = bati(g, worldOf(g.seed)); return g.lieu ? { ...w, ring: g.lieu } : w; };
export const d2 = (a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const addMods = (to: Mods, m: Partial<Mods>, k = 1) => { for (const [n, v] of Object.entries(m) as [Mod, number][]) to[n] += v * k; };

/** Temps entre deux boss */
export const chaque = (mal?: MalId | null, cran = 0) => (mal === 'horaires' ? 140 : BOSS_EVERY) - (cran >= 4 ? 30 : 0);
/** L'or gagné, malédiction et région comprises. Une pièce et demie, c'est deux pièces une fois sur deux : les petites sommes comptent aussi. */
export const paie = (g: Game, or: number): number => { const k = 1 + (g.mal ? MALEDICTIONS[g.mal].or : 0) + REGIONS[regionDe(g.seed)].or + OR_CRAN * (g.cran ?? 0), v = or * k; return k === 1 ? Math.round(v) : Math.floor(v) + (rand(g) < v % 1 ? 1 : 0); };
/** Là où commence la partie : au centre, au début de la route, ou au pied de la montagne */
const depart = (seed: number): { x: number; y: number } => { const w = worldOf(seed), l = w.route?.t[0]; if (w.fal) return { x: w.places[0].x, y: w.places[0].y }; return l ? { x: l[0] + 190, y: l[1] + 20 } : { x: SIZE / 2, y: SIZE / 2 + (w.murs ? 80 : 0) }; };
export function newGame(seed: number, setups: PlayerSetup[], startAt = 0, mal: MalId | null = null, cran = 0, amis: Tombe[] = []): Game {
  const g: Game = { v: 1, seed, rs: seed ^ 0x5bd1e995, t: startAt, next: 1, players: [], mobs: [], shots: [], zones: [], picks: [], minions: [], ev: [], spawn: 1.2, wave: startAt + 62, bossT: startAt ? 60 : chaque(mal, cran), bossN: startAt ? Math.floor(startAt / BOSS_EVERY) : 0, used: {}, over: null, last: { k: 'escargot', h: null }, semi: startAt ? 8 : 104, ...(mal ? { mal } : {}), ...(cran > 0 ? { cran } : {}), ...(amis.length ? { tombes: prepare(amis, startAt) } : {}) };
  setups.forEach((p, i) => { const a = i / Math.max(1, setups.length) * 6.283, d = setups.length > 1 ? 90 : 0, o = depart(seed); g.players.push(equipe(p, o.x + Math.cos(a) * d, o.y + 70 + Math.sin(a) * d, !startAt)); });
  presses(g, setups); for (const p of g.players) { refresh(p); for (const h of p.heroes) h.hp = h.max; }
  if (startAt) for (const p of g.players) { p.pend = Math.floor(startAt / 40); deal(g, p); }
  return g;
}
/** L'équipe d'un joueur, au niveau 1, posée là. Les contrats ne comptent que dans une partie jouée depuis le début. */
function equipe(p: PlayerSetup, x: number, y: number, contrats: boolean): Party {
  const q: Party = { id: p.id, name: p.name, x, y, ix: 0, iy: 0, dx: 0, dy: -1, tx: 0, ty: -1, team: {}, lvl: 1, xp: 0, gold: 0, pend: 0, cards: null, reroll: 0, kills: 0, bosses: 0, owned: [...p.owned], fresh: [], pity: p.pity, chests: 0, items: [], on: true, ...(p.leg?.length ? { leg: [...p.leg] } : {}), ...(p.contrats?.length && contrats ? { ct: debutContrats(p.contrats) } : {}), ...(p.zones ? { zo: [...p.zones], fa: { ...p.faits } } : {}),
    heroes: p.heroes.map((h, j) => newHero(h, x + (j % 3 - 1) * 34, y + Math.floor(j / 3) * 34)) };
  const b = bonusTaverne(p.taverne ?? 0); for (const h of q.heroes) plus(h.base, b.mods); if (b.chance) q.chance = b.chance; return q;
}
/** Choix laissés à celui qui rejoint une partie en cours. Les autres sont faits pour lui : vingt cartes d'affilée au milieu des monstres, ce n'est pas un accueil. */
export const CHOIX_ARRIVEE = 4;
/** Un joueur rejoint la partie en cours : près des autres, à l'abri, avec un bouclier, au niveau de l'équipe la moins avancée. Il ne compte que le temps qu'il joue. */
export function rejoint(g: Game, s: PlayerSetup): boolean {
  if (g.over || g.tuto || !s.heroes.length || g.players.some((p) => p.id === s.id)) return false;
  const la = g.players.filter(alive), pres = la.filter((p) => p.on)[0] ?? la[0] ?? g.players[0], o = pres ? abri(g, placeOf(g), pres) : depart(g.seed), p = equipe(s, o.x, o.y, false); p.t0 = Math.round(g.t);
  const r = regionDe(g.seed); if (s.zones && !s.guide && !s.zones.includes(r)) p.malus = 1 - MALUS; // il est pressé : c'est son équipe à lui qui le paie, pas les autres
  p.lvl = Math.max(1, Math.min(...(g.players.length ? g.players : [p]).map((q) => q.lvl))); p.pend = p.lvl - 1; p.nc = Math.min(0, CHOIX_ARRIVEE - p.pend); g.players.push(p); refresh(p); deal(g, p); // les choix faits pour lui sont sans marché
  while (p.pend > CHOIX_ARRIVEE && p.cards?.length) choose(g, p.id, Math.floor(rand(g) * p.cards.length));
  refresh(p); for (const h of p.heroes) { h.hp = h.max; h.inv = BOUCLIER; } g.ev.push({ e: 'x', k: 'appel', x: Math.round(p.x), y: Math.round(p.y), p: g.players.length - 1 }, { e: 't', t: `${p.name} rejoint la partie.`, s: 'bien' }); return true;
}
function newHero(s: HeroSetup, x: number, y: number): Hero {
  const base = noMods();
  for (const t of Object.keys(TRACKS) as Track[]) base[t] += TRACKS[t].pas * (s.up[t] ?? 0);
  for (const it of s.items) addMods(base, itemMods(it.tpl, it.r));
  if (s.epi) { base.pv += EPIQUE; base.force += EPIQUE; } if (s.niv) addMods(base, bonusNiveau(s.id, s.niv));
  const id = HEROES[s.id].skills[0];
  return { id: s.id, x, y, hp: 1, max: 1, dead: 0, atk: .5, tgt: 0, face: 1, sk: [{ id, lvl: 1, cd: 3, max: SKILLS[id].cd, ring: 0 }], pa: {}, base, m: base, sh: 0, shT: 0, haste: 0, bless: 0, hit: 0, swing: 0, sx: 0, sy: 0, dash: 0, aura: 0, orb: 0, kills: 0, ...(s.epi && s.tenue !== false ? { epi: true } : {}), ...(s.items.some((i) => ITEM[i.tpl]?.pour === s.id) ? { leg: true } : {}) };
}
/** Recalcule les bonus d'une équipe après un choix */
export function refresh(p: Party): void {
  for (const h of p.heroes) {
    const m = { ...noMods(), ...h.base };
    for (const [id, l] of Object.entries(h.pa) as [PassiveId, number][]) if (PASSIVES[id].mods) addMods(m, PASSIVES[id].mods!, l);
    for (const [id, l] of Object.entries(bonusEquipe(p)) as [PassiveId, number][]) if (PASSIVES[id].mods) addMods(m, PASSIVES[id].mods!, l);
    if (h.gloire) m.force += GLOIRE * h.gloire; bonusR(p, h, m); bonusC(p, h, m); bonusB(h, m);
    if (h.ult) { m.pv += ULT_PV; m.force += ULT_FORCE; if (h.id === 'voleuse') { m.esquive += .25; m.crit += .25; } }
    const max = Math.round(HEROES[h.id].pv * (1 + m.pv) * (estOurs(h) ? 1.7 : 1) * (p.malus ?? 1) * (1 - (h.mpv ?? 0))), k = h.max > 1 ? h.hp / h.max : 1;
    h.m = m; h.hp = Math.min(max, max * k); h.max = max;
  }
}
const teamMod = (p: Party, m: Mod) => p.heroes.reduce((a, h) => Math.max(a, h.m[m]), 0);
export const alive = (p: Party) => p.heroes.some((h) => h.dead <= 0);
/** « Bataille de château » : loin de tout ennemi, une équipe avance jusqu'à tant de fois plus vite */
export const TROT = .7;
export const speedOf = (p: Party) => 122 * ALLURE * (1 + Math.min(.6, teamMod(p, 'vitesse'))) * ((p.elan ?? 0) > 0 ? 1.25 : 1) * ((p.selle ?? 0) > 0 ? 1.7 : 1) * (p.lent ?? 1) * ((p.gel ?? 0) > 0 ? .72 : 1) * (p.vent ? lentVent(p) : 1) * ((p.eau ?? 0) > 0 ? .64 : 1) * (1 + TROT * (p.trot ?? 0)) * (1 + (p.fanf ?? 0));

// ---------- commandes des joueurs
export function setInput(g: Game, id: string, x: number, y: number): void {
  const p = g.players.find((q) => q.id === id); if (!p || !Number.isFinite(x) || !Number.isFinite(y)) return;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  p.ix = x; p.iy = y;
}
/** `hi` = −1 : une attaque en duo, et `si` est son numéro */
export function tap(g: Game, id: string, hi: number, si: number, q?: number): void {
  if (hi === -1) { tapDuo(g, id, si, q); return; }
  const pi = g.players.findIndex((p) => p.id === id), h = g.players[pi]?.heroes[hi], s = h?.sk[si];
  if (!h || !s || h.dead > 0 || s.ring <= 0) return;
  const at = q !== undefined && Number.isFinite(q) ? q : s.ring / RING; if (g.tuto) g.tuto.gel = false;
  cast(g, pi, hi, s, g.bat !== undefined ? justeB(s, at) : at >= SWEET[0] && at <= SWEET[1]);
}
export function choose(g: Game, id: string, i: number): void {
  const p = g.players.find((q) => q.id === id), c = p?.cards?.[i]; if (!p || !c) return;
  if (c.m === 'tard') (p.att ??= []).push({ c, t: g.t + DELAI }); else { if (c.px) encaissePrix(g, p, c); applique(g, p, c); }
  p.nc = (p.nc ?? p.lvl - 1 - p.pend) + 1; p.pend--; p.cards = null; p.reroll = 0; deal(g, p);
}
/** L'équipe reçoit ce que dit la carte : un niveau, ou deux */
export function applique(g: Game, p: Party, c: Card): void {
  const n = c.n ?? 1, h = p.heroes.find((x) => x.id === c.h), id = c.id as PassiveId;
  if (c.k === 's') {
    const s = h!.sk.find((x) => x.id === c.id), lvl = Math.min(MAX_SKILL_LVL, (s?.lvl ?? 0) + n);
    if (s) s.lvl = lvl; else h!.sk.push({ id: c.id as SkillId, lvl, cd: 1.5, max: SKILLS[c.id as SkillId].cd, ring: 0 });
    if (lvl >= MAX_SKILL_LVL) ultime(g, g.players.indexOf(p), h!);
  } else { const l = h ? h.pa : p.team; l[id] = Math.min(MAX_PASSIVE_LVL, (l[id] ?? 0) + n); }
  refresh(p);
}
/** Une relance gratuite par niveau ; les suivantes se paient, de plus en plus cher */
export function reroll(g: Game, id: string): void {
  const p = g.players.find((q) => q.id === id); if (!p?.cards || aCran(g, 8)) return;
  if (p.reroll >= 1) { const prix = coutRelance(g, p); if (prix === undefined || p.gold < prix) return; p.gold -= prix; p.nrl = (p.nrl ?? 0) + 1; } else p.reroll++;
  const old = new Set(p.cards.map((c) => c.id + (c.h ?? ''))); p.cards = null; deal(g, p, old);
}
export function setOnline(g: Game, id: string, on: boolean): void { const p = g.players.find((q) => q.id === id); if (p) { p.on = on; if (!on) p.ix = p.iy = 0; } }
export function abandon(g: Game): void { if (!g.over) end(g, 'abandon', null); }

/** Plus une attaque est avancée, plus sa carte revient : la forme ultime, au niveau 5, reste à portée d'une vraie partie. Une fois le héros transformé, elle redevient une carte comme les autres. */
const ELAN = [1, 1, 1.7, 3.2, 6];
function deal(g: Game, p: Party, avoid = new Set<string>()): void {
  if (p.pend <= 0 || p.cards) return;
  const pool: { c: Card; w: number }[] = [], put = (c: Card, w: number) => { if (!avoid.has(c.id + (c.h ?? '')) && !commandee(p, c)) pool.push({ c, w }); };
  for (const h of p.heroes) {
    const d = HEROES[h.id];
    if (attaques(p, h) < 3) for (const s of d.skills) if (!h.sk.some((x) => x.id === s) && (s !== 'debout' || p.heroes.length > 1 || g.players.length > 1)) put({ h: h.id, k: 's', id: s, lvl: 1 }, 2.4);
    for (const s of h.sk) if (s.lvl < MAX_SKILL_LVL) put({ h: h.id, k: 's', id: s.id, lvl: s.lvl + 1 }, 2 * (h.ult ? 1 : ELAN[s.lvl] * Math.max(1, p.heroes.length / 3)));
    for (const a of d.visibles) { const l = h.pa[a] ?? 0; if (l < MAX_PASSIVE_LVL) put({ h: h.id, k: 'p', id: a, lvl: l + 1 }, l ? 1.9 : 2); }
    for (const a of d.stats) { const l = h.pa[a] ?? 0; if (l < MAX_PASSIVE_LVL) put({ h: h.id, k: 'p', id: a, lvl: l + 1 }, .8); }
  }
  for (const a of EQUIPE) { const l = p.team[a] ?? 0; if (l < MAX_PASSIVE_LVL) put({ h: null, k: 'p', id: a, lvl: l + 1 }, 1.5); }
  const out: Card[] = [], M = marches(g, p);
  while (out.length < 3 && pool.length) {
    // au moins deux héros différents : la 3e carte évite le héros déjà tiré deux fois. À partir du 3e choix, la 2e et la 3e valent deux niveaux.
    const rang = out.length, same = rang === 2 && out[0].h === out[1].h ? out[0].h : undefined, autres = same === undefined ? pool : pool.filter((x) => x.c.h !== same), bons = M && rang ? autres.filter((x) => doublee(x.c) && (rang === 1 || prixPossibles(g, p, x.c).length)) : autres, src = bons.length ? bons : autres.length ? autres : pool;
    let r = rand(g) * src.reduce((a, x) => a + x.w, 0), k = src[0];
    for (const x of src) { r -= x.w; if (r <= 0) { k = x; break; } }
    const d = M && rang ? rang === 1 ? doublee(k.c) : cupide(g, p, k.c) : null; out.push(d ? rang === 1 ? { ...d, m: 'tard' } : d : k.c); pool.splice(pool.indexOf(k), 1);
  }
  if (out.length) p.cards = out; else p.pend = 0;
}

// ---------- dégâts, soins, récompenses
export function hurtMob(g: Game, m: Mob, v: number, pi: number, o: { crit?: boolean; kx?: number; ky?: number; k?: number; quiet?: boolean; /** Passe entre les plaques d'armure */ fin?: boolean; h?: number } = {}): number {
  const d = MOBS[m.k]; if (m.hp <= 0 || m.born > 0 || d.invincible) return 0; if (assis(m) || m.prot) { if (!o.quiet) clang(g, m); return 0; } if (g.bat !== undefined && m.b) { const n = coupB(g, m, v, pi, o); if (n !== null) { if (o.h !== undefined) boit(g, g.players[pi]?.heroes[o.h], n); return n; } v *= poidsB(g, m); }
  const du = o.h !== undefined ? g.players[pi]?.heroes[o.h] : undefined; if (du?.duel === m.id) v *= 1.5; if (du?.id === 'elfe' && !o.quiet) v *= premier(g, du, m, pi); if (g.presse && pi >= 0) v *= 1 - MALUS;
  const n = Math.max(1, v * (m.vuln > 0 ? 1.3 : 1) * abriPar(m) * garde(m) - ((m.nu ?? 0) > 0 ? 0 : d.armure ?? 0) * (o.quiet || o.fin ? .3 : 1));
  const par = o.h !== undefined ? g.players[pi]?.heroes[o.h] : undefined; if (par) { par.deg = (par.deg ?? 0) + Math.min(n, m.hp); boit(g, par, Math.min(n, m.hp)); }
  m.hp -= n; m.hit = .12;
  if (m.k === 'pouledor' && m.stT <= 0) { m.stT = .32; drop(g, 'or', m.x, m.y, 1 + Math.round(age(g) / 100)); }
  if (d.solide && (o.k ?? 0) > 200) clang(g, m);
  if (o.k && !d.boss && !d.solide && !m.st && d.vitesse) { o.k *= d.semi ? .25 : m.elite ? .5 : 1; const l = Math.hypot(o.kx ?? 0, o.ky ?? 0) || 1; m.kx += (o.kx ?? 0) / l * o.k; m.ky += (o.ky ?? 0) / l * o.k; }
  if (!o.quiet) g.ev.push({ e: 'd', x: Math.round(m.x), y: Math.round(m.y), v: Math.round(n), c: o.crit ? 1 : 0 });
  if (m.hp <= 0) killMob(g, m, pi, o.h);
  return n;
}
const clang = (g: Game, m: Mob) => g.ev.push({ e: 'x', k: 'clang', x: Math.round(m.x), y: Math.round(m.y), p: -1 });
/** Cloue un monstre sur place, sauf s'il est trop solide */
export const fige = (g: Game, m: Mob, s: number) => { if (MOBS[m.k].solide) clang(g, m); else m.stun = Math.max(m.stun, s * (MOBS[m.k].boss ? .3 : 1)); };
function killMob(g: Game, m: Mob, pi: number, hi?: number): void { if (g.bat !== undefined) abattuB(g, m, pi, hi); else if (MOBS[m.k].boss) laisse(g, m, () => meurt(g, m, pi, hi)); else horsSac(() => meurt(g, m, pi, hi)); }
function meurt(g: Game, m: Mob, pi: number, hi?: number): void {
  const d = MOBS[m.k], min = age(g) / 60, p = g.players[pi];
  if (p) { p.kills++; compte(g, p, 'tue', 1, m.k); if (d.semi || m.elite) compte(g, p, 'gros'); const h = hi !== undefined ? p.heroes[hi] : undefined; if (h) { h.kills++; compte(g, p, 'par', 1, h.id); certifie(g, h); if (h.id === 'demoniste') healHero(g, h, h.max * (d.boss ? .3 : d.semi || m.elite ? .12 : .03) * (1 + .35 * (h.pa.clause ?? 0)), true, h); } }
  if (pi >= 0) for (const q of g.players) if (q === p || d.boss || d.semi || COLLECTIF.includes(m.k)) { const b = (q.be ??= {}), neuf = !b[m.k]; b[m.k] = (b[m.k] ?? 0) + 1; if (neuf) decouvre(g, q); } // les gros comptent pour toute l'équipe
  if (pi >= 0) { tombeLegende(g, m, pi, hi); mortDuo(g, m); } if (p) recolte(g, p); predit(g, m); if (p && hi !== undefined && p.heroes[hi]?.id === 'archere') retient(g, 'flechette', 1, pi);
  for (const id of heroDe(m.k)) for (const q of g.players) if (!q.owned.includes(id)) { q.owned.push(id); q.fresh.push(id); gain(g, { e: 'coffre', to: q.id, quoi: 'neuf', hero: id, or: 0 }); } // le démoniste connaissait bien Belzé ; d'autres attendaient au fond d'un donjon
  g.ev.push({ e: 'k', k: m.k, x: m.x, y: m.y, b: d.boss || d.semi || m.elite || COLLECTIF.includes(m.k) ? 1 : 0 }); if (pi >= 0 || d.boss) abattu(g, m.k, pi);
  const xp = m.small ? 1 : Math.round(d.xp * (m.elite ? 4 : 1) * (1 + min * .05));
  drop(g, 'xp', m.x, m.y, xp + chute(g, m, xp));
  if (rand(g) < d.or) drop(g, 'or', m.x, m.y, Math.max(1, Math.round((d.semi ? 9 : m.elite ? 6 : 1) * (1 + min * .16))));
  if (rand(g) < (d.semi || m.elite ? .35 : m.k === 'poule' ? .02 : .008)) drop(g, 'dinde', m.x, m.y, 1);
  if (m.k === 'gelee' && !m.small) for (let i = 0; i < 2; i++) { const b = addMob(g, 'gelee', m.x + between(g, -14, 14), m.y + between(g, -10, 10)); b.small = true; b.max = b.hp = b.max * .42; b.dmg *= .6; b.born = 0; b.kx = (i ? 1 : -1) * 120; }
  if (m.k === 'coffre') { for (let i = 0; i < 5; i++) drop(g, 'or', m.x + between(g, -30, 30), m.y + between(g, -20, 20), 3 + Math.round(min)); ouvreCoffre(g, m.x, m.y, ouvreur(g, m, pi)); }
  if ((m.st === 'arme' || m.st === 'roule') && !d.boss) calm(g, m);
  if (m.k === 'geleeroyale') for (let i = 0; i < 4; i++) { const b = addMob(g, 'gelee', m.x + Math.cos(i * 1.57) * 22, m.y + Math.sin(i * 1.57) * 18); b.born = 0; b.kx = Math.cos(i * 1.57) * 170; b.ky = Math.sin(i * 1.57) * 130; }
  if (m.k === 'pouledor') for (let i = 0; i < 12; i++) drop(g, 'or', m.x + between(g, -50, 50), m.y + between(g, -36, 36), 3 + Math.round(min * .8));
  if (m.k === 'tresorier') { for (let i = 0; i < 7; i++) drop(g, 'or', m.x + between(g, -40, 40), m.y + between(g, -28, 28), 3 + Math.round(min)); ouvreCoffre(g, m.x, m.y, ouvreur(g, m, pi)); }
  if (m.k === 'cocon') for (let i = 0; i < 4; i++) { const b = addMob(g, 'arachnee', m.x + Math.cos(i * 1.57) * 20, m.y + Math.sin(i * 1.57) * 16); b.born = .15; b.fixe = true; b.kx = Math.cos(i * 1.57) * 190; b.ky = Math.sin(i * 1.57) * 150; }
  if (m.k === 'bonhomme') { const b = addMob(g, 'tete', m.x, m.y - 6), a = pi >= 0 && hi !== undefined ? Math.atan2(m.y - g.players[pi].heroes[hi]?.y, m.x - g.players[pi].heroes[hi]?.x) || 0 : rand(g) * 6.283; b.born = .12; b.kx = Math.cos(a) * 210; b.ky = Math.sin(a) * 170; if (m.elite) { b.hp = b.max *= 2.4; } } // la tête n'est pas d'accord
  if (m.k === 'saucisse') zone(g, { k: 'flammes', x: m.x, y: m.y, r: 36, dur: 2.2, every: .5, dmg: m.dmg * .3, foe: true, mob: m.id });
  if (g.mal === 'haricots' && !d.boss && !m.small && pi >= 0 && rand(g) < .4 && g.zones.length < 26) zone(g, { k: 'alerte', x: m.x, y: m.y, r: d.semi || m.elite ? 74 : 50, dur: 1.05, dmg: m.dmg * .8, foe: true, mob: -1, w: 1 });
  if (m.k === 'recousu') { g.ev.push({ e: 'x', k: 'decoud', x: Math.round(m.x), y: Math.round(m.y), p: -1 }); for (let i = 0; i < 3; i++) { const b = addMob(g, 'goule', m.x + Math.cos(i * 2.1) * 24, m.y + Math.sin(i * 2.1) * 18); b.born = .2; b.kx = Math.cos(i * 2.1) * 170; b.ky = Math.sin(i * 2.1) * 130; } } // il y avait du monde dedans
  if (m.k === 'pilone') piloneCasse(g, m); if (m.k === 'lichen') roiBattu(g, m); if (m.k === 'ombre') ombreBattue(g, m); if (m.k === 'garou') garouBattu(g, m); if (m.k === 'percepteur') percepteurBattu(g, m); if (m.k === 'barriere') barriereBattue(g, m); if (m.k === 'auteur') auteurBattu(g, m); if (m.k === 'eteignoir') eteignoirBattu(g, m); if (m.k === 'papy') papyBattu(g, m); if (m.k === 'luciole') lucioleEteinte(g, m); if (m.k === 'maitre') maitreBattu(g, m);
  else if (d.grand) g.zones = g.zones.filter((z) => z.mob !== m.id);
  else if (d.boss) { g.zones = g.zones.filter((z) => z.mob !== m.id); butinBoss(g, m.x, m.y, `${d.nom} est tombé !`); }
  if (m.k === 'petiteombre') ombreChassee(g, m);
}
/** Ce que laisse un boss du château, ou une bande d'ombres chassée jusqu'à la dernière */
export function butinBoss(g: Game, x: number, y: number, mot: string): void {
  const min = age(g) / 60; for (const q of g.players) { q.bosses++; compte(g, q, 'boss'); }
  for (let i = 0; i < 14; i++) drop(g, i % 2 ? 'or' : 'xp', x + between(g, -70, 70), y + between(g, -50, 50), 5 + Math.round(min * 1.2));
  drop(g, 'dinde', x, y + 30, 1); g.ev.push({ e: 't', t: mot, s: 'bien' }); disent(g, 'victoire');
  if (g.mj && ++g.mj.prix > 2) return; // un Maître complaisant ne remplit pas les coffres
  offre(g, (p) => rollItem(g, 1, p.chance)); // chacun son objet, chacun sa chance
  ouvreCoffre(g, x, y + 26);
}
/** Un monstre qui disparaît sans être frappé */
export function tue(g: Game, m: Mob): void { if (m.hp > 0) { m.hp = 0; killMob(g, m, -1); } }
/** `chance` : le petit coup de pouce de la taverne */
export function rollItem(g: { rs: number }, luck: number, chance = 0): Item {
  const r = rand(g), rar: Rarity = r < .06 + luck * .08 + chance ? 2 : r < .28 + luck * .22 + chance * 2 ? 1 : 0;
  return { tpl: pick(g, ITEMS).id, r: rar };
}
export function drop(g: Game, k: Pick['k'], x: number, y: number, v: number, to = -1, sol = 0): void {
  const s = leSac(); if (s) { s.p.push([k, x + between(g, -54, 54), y + between(g, -42, 42), v, to]); return; } // un boss qui tombe garde tout jusqu'à ce qu'il soit par terre
  if (sol) { g.picks.push({ id: g.next++, k, x, y, v, to, sol }); return; }
  if (g.picks.length > 130 && k !== 'dinde') { let b: Pick | null = null, bd = 1e9; for (const q of g.picks) if (q.k === k) { const d = d2(q, { x, y }); if (d < bd) { bd = d; b = q; } } if (b) { b.v += v; return; } }
  g.picks.push({ id: g.next++, k, x: x + between(g, -9, 9), y: y + between(g, -7, 7), v, to });
}
/** À qui est ce coffre : à celui qui l'a vaincu, sinon au plus proche */
const ouvreur = (g: Game, m: Mob, pi: number): number => pi >= 0 ? pi : g.players.reduce((a, p, i) => d2(p, m) < d2(g.players[a], m) ? i : a, 0);
/** Un coffre ne profite qu'au joueur `pi` qui l'ouvre : parfois le CV d'un héros, sinon une bourse, un grimoire, un festin, un objet, ou un héros déjà connu. Sans `pi`, c'est la récompense d'un combat mené ensemble : elle est pour tout le monde, mais sans CV. */
export function openChest(g: Game, pi?: number, ou?: Ouverture): void {
  for (const p of pi === undefined ? g.players : [g.players[pi]]) {
    p.chests++; charge(g, p); compte(g, p, 'coffre'); const miss = pi === undefined ? [] : HEROS_COFFRES.filter((h) => !p.owned.includes(h)), min = age(g) / 60, say = (quoi: ChestKind, o: { hero?: HeroId; or?: number; it?: Item } = {}) => g.ev.push({ e: 'coffre', to: p.id, quoi, hero: null, or: 0, ...o, ...(ou ? { x: Math.round(ou.x), y: Math.round(ou.y) } : {}) });
    if (miss.length && (p.pity >= CHEST_PITY - 1 || rand(g) < .16 + p.pity * .16)) { const h = pick(g, miss); p.owned.push(h); p.fresh.push(h); p.pity = 0; say('neuf', { hero: h }); dit(g, 'coffre', g.players.indexOf(p)); continue; }
    if (miss.length) p.pity++;
    const r = rand(g);
    if (r < .15) { const or = paie(g, 20 + min * 4); p.gold += or; compte(g, p, 'or', or); gainXp(g, p, xpNeed(p.lvl) * .5); say('doublon', { hero: pick(g, p.owned), or }); }
    else if (r < .48) { const or = paie(g, 34 + min * 7); p.gold += or; compte(g, p, 'or', or); say('or', { or }); }
    else if (r < .72) { if (ou) (g.cof ??= []).push({ pi: g.players.indexOf(p), x: ou.x, y: ou.y, t: LIT, xp: 1 }); else gainXp(g, p, xpNeed(p.lvl)); say('exp'); }
    else if (r < .88) { for (const h of p.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max * .6); } say('festin'); }
    else { const it = rollItem(g, .4, p.chance); p.items.push(it); say('objet', { it }); }
    dit(g, 'coffre', g.players.indexOf(p));
  }
}
/** Le coffre saute, grossit, éclate : ce qu'il contient sort au bout de `OUVRE` secondes. Sans `pi`, il est pour toute la troupe. */
export function ouvreCoffre(g: Game, x: number, y: number, pi?: number): void { const s = leSac(); if (s) { s.c.push([x, y, pi ?? -1]); return; } (g.cof ??= []).push({ pi: pi ?? -1, x, y, t: OUVRE }); g.ev.push({ e: 'x', k: 'coffre', x: Math.round(x), y: Math.round(y), p: pi ?? -1 }); }
function ouvertures(g: Game): void {
  if (!g.cof?.length) return; const l = g.cof; g.cof = [];
  for (const c of l) { if ((c.t -= DT) > 0) { g.cof.push(c); continue; } if (c.xp) { const p = g.players[c.pi]; if (p) gainXp(g, p, xpNeed(p.lvl)); } else openChest(g, c.pi < 0 ? undefined : c.pi, c); }
}
/** La partie s'arrête : ce qui était en train de s'ouvrir est quand même gagné */
function finitCoffres(g: Game): void { const l = g.cof ?? []; g.cof = []; for (const c of l) if (!c.xp) openChest(g, c.pi < 0 ? undefined : c.pi); }
/** Niveaux offerts, sans passer par l'expérience */
export function givesLevels(g: Game, p: Party, n: number): void { const s = leSac(); if (s) { s.n.push([g.players.indexOf(p), n]); return; } p.lvl += n; p.pend += n; for (const h of p.heroes) if (h.dead <= 0) h.hp = Math.min(h.max, h.hp + h.max * .06 * n); g.ev.push({ e: 'x', k: 'niveau', x: p.x, y: p.y, p: g.players.indexOf(p) }); deal(g, p); }
export function gainXp(g: Game, p: Party, v: number): void {
  v *= 1 + (REGIONS[regionDe(g.seed)].xp ?? 0); const plus = v * lectrice(g); p.xp += v * (1 + teamMod(p, 'exp')) + plus; if (plus) p.xpb = (p.xpb ?? 0) + plus;
  while (p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); p.lvl++; p.pend++; for (const h of p.heroes) if (h.dead <= 0) h.hp = Math.min(h.max, h.hp + h.max * .06); g.ev.push({ e: 'x', k: 'niveau', x: p.x, y: p.y, p: g.players.indexOf(p) }); dit(g, 'niveau', g.players.indexOf(p)); }
  deal(g, p);
}
export function hurtHero(g: Game, pi: number, h: Hero, v: number, killer: string): void {
  if (h.dead > 0 || h.dash > 0 || (h.inv ?? 0) > 0 || surScene(h) || g.over) return; g.players[pi].calme = 0; if (pare(g, pi, h, killer)) return; v = encaisse(g, h, v, killer); if (v > 0) v = encaisseC(g, pi, h, v, killer); if (v > 0) v = encaisseB(g, pi, h, v, killer); if (v <= 0) return;
  if (rand(g) < Math.min(.5, h.m.esquive + (HEROES[h.id].esquive ?? 0)) + ((h.fum ?? 0) > 0 ? .4 : 0) + ((h.duelT ?? 0) > 0 ? .3 : 0)) { g.ev.push({ e: 'x', k: 'pare', x: h.x, y: h.y, p: pi }); return; }
  const arm = HEROES[h.id].armure + h.m.armure + ((h.armT ?? 0) > 0 ? h.arm ?? 0 : 0) + (estOurs(h) ? 6 : 0); let n = Math.max(v * .5, v - arm);
  if (h.sh > 0) { const a = Math.min(h.sh, n); h.sh -= a; n -= a; }
  if (n <= 0) return;
  h.per = (h.per ?? 0) + Math.min(n, h.hp); h.hp -= n; h.hit = .14; heurt(h); g.ev.push({ e: 'o', x: h.x, y: h.y, v: Math.round(n) });
  if (h.hp > 0) { if (h.hp < h.max * .22 && h.hp + n >= h.max * .22) dit(g, 'bas', pi, g.players[pi].heroes.indexOf(h)); return; }
  if (!sursis(g, pi, h, killer) && !sursisB(g, pi, h) && !sursisC(g, pi, h)) tombeHero(g, pi, h, killer);
}
/** Un héros tombe pour de bon, jusqu'à son retour */
export function tombeHero(g: Game, pi: number, h: Hero, killer: string): void {
  g.players[pi].chute = true; g.players[pi].nch = (g.players[pi].nch ?? 0) + 1; if (g.mj) g.mj.chutes++; calmeR(h); calmeC(h); calmeB(h); delete h.scene; delete h.ox; delete h.oy; h.hp = 0; h.dead = (g.bat !== undefined ? repos(batailleDe(g)!) : RESPAWN) * (1 - Math.min(.6, h.m.reveil)) * (aCran(g, 5) ? 1.3 : 1); h.sk.forEach((s) => { s.ring = 0; delete s.pret; s.cd = Math.max(s.cd, 3); });
  h.fum = h.armT = h.hotT = h.renv = h.rip = h.duelT = h.surch = h.chauf = 0; h.duel = undefined; if (estOurs(h)) { h.ours = 0; refresh(g.players[pi]); }
  g.last = { k: killer, h: h.id }; g.ev.push({ e: 'x', k: 'mort', x: h.x, y: h.y, p: pi });
  dit(g, 'tombe', pi, g.players[pi].heroes.indexOf(h)); dit(g, 'ami', pi); note(g, h);
  if (g.bat !== undefined) tombeB(g, pi, h, killer); else if (g.players.every((p) => !alive(p))) end(g, killer, h.id);
}
/** Soigne. `par` : le héros à qui revient ce soin, pour le bilan de la partie */
export function healHero(g: Game, h: Hero, v: number, quiet = false, par?: Hero): void {
  if (h.dead > 0 || h.hp >= h.max) return;
  const n = Math.min(v * (g.mal === 'tisane' ? .5 : 1) * (aCran(g, 9) ? .8 : 1) * (g.presse ? 1 - MALUS : 1) * (1 - (h.mso ?? 0)), h.max - h.hp); h.hp += n; if (par) par.soi = (par.soi ?? 0) + n; if (!quiet && n >= 1) { g.ev.push({ e: 'h', x: h.x, y: h.y, v: Math.round(n) }); if (par?.leg && par.id === 'pretre') deborde(g, h, n, par); }
}
/** Un objet de fin de partie à partir de 3 minutes, un deuxième à 12, un troisième à 20 */
export const OBJETS_FIN = [180, 720, 1200];
export function end(g: Game, killer: string, h: HeroId | null): void {
  if (g.over) return; if (g.mj && !g.mj.gagne && killer !== 'abandon') g.mj.gagne = 'maitre';
  g.over = { killer, hero: h, cause: cause(killer as MobId, h, rand(g)), t: g.t };
  // butin de fin de partie : le reste se gagne sur le terrain (coffres, boss, missions)
  const deja = new Set(g.picks.filter((k) => !k.sol)); soldeButin(g); finitCoffres(g); for (const k of g.picks) if (k.k === 'or' && !deja.has(k)) for (const q of g.players) gagneOr(g, q, k.v); // l'or d'un boss tombé au même moment n'est pas perdu
  for (const p of g.players) { const n = OBJETS_FIN.filter((s) => g.t >= s).length; for (let i = 0; i < n + (g.mal && g.t >= MAL_TEMPS ? MALEDICTIONS[g.mal].objets : 0) + (g.t >= CRAN_TEMPS ? objetsCran(g.cran ?? 0) : 0); i++) p.items.push(rollItem(g, Math.min(1.5, g.t / 900) + (g.cran ?? 0) * .08, p.chance)); }
}

// ---------- attaques actives
export const mobsIn = (g: Game, x: number, y: number, r: number) => g.mobs.filter((m) => m.hp > 0 && m.born <= 0 && (m.x - x) ** 2 + (m.y - y) ** 2 < (r + MOBS[m.k].r) ** 2);
export function densest(g: Game, h: { x: number; y: number }, reach: number, r: number): Mob | null {
  let b: Mob | null = null, bs = 0; const near = mobsIn(g, h.x, h.y, reach).filter((m) => !m.noir);
  for (const m of near) { let s = MOBS[m.k].boss ? 3 : m.elite ? 2 : 1; for (const n of near) if (n !== m && d2(m, n) < r * r) s++; s -= dist(h, m) / 900; if (s > bs) { bs = s; b = m; } }
  return b;
}
export const zone = (g: Game, z: Partial<Zone> & Pick2): void => { g.zones.push({ id: g.next++, a: 0, w: 0, t: 0, dmg: 0, next: 0, every: .5, p: -1, h: -1, foe: false, mob: 0, ...z }); };
type Pick2 = { k: Zone['k']; x: number; y: number; r: number; dur: number };
export function cast(g: Game, pi: number, hi: number, s: SkillState, ok: boolean): void {
  const h = g.players[pi].heroes[hi], L = s.lvl;
  if (ok) { h.parf = (h.parf ?? 0) + 1; if (g.bat === undefined && !g.tuto) credite(g, pi, hi); }
  s.ring = 0; delete s.pret; s.max = SKILLS[s.id].cd * (1 - .05 * (L - 1)) * (1 - Math.min(.4, h.m.recharge ?? 0)); s.cd = s.max;
  if (h.id === 'demoniste' && !h.leg && h.hp > h.max * .12) { const v = Math.min(h.max * .06, h.hp - h.max * .1); h.hp -= v; g.ev.push({ e: 'o', x: h.x, y: h.y, v: Math.round(v) }); } // tout se paie
  const tues = h.kills, avant = photo(g); effet(g, pi, hi, s, ok, eveil(h)); montre(g, pi, hi, avant); apres(g, pi, h, s, tues); apresC(g, h, s, ok);
}
/** Au-delà, une attaque ne vise personne : sans cette limite, un héros qui bondit sur « le plus proche » traversait toute la carte */
const TROP_LOIN = 700;
/** Ce que fait une attaque active, à cette puissance. Le mime s'en sert pour refaire celle d'un autre. */
export function effet(g: Game, pi: number, hi: number, s: { id: SkillId; lvl: number }, ok: boolean, puissance = 1): void {
  const p = g.players[pi], h = p.heroes[hi], L = s.lvl, d = SKILLS[s.id], K = (ok ? 1.6 : 1) * (1 + h.m.sorts) * puissance, F = (1 + h.m.force * .7) * (h.bless > 0 ? 1.25 : 1) * elanR(h) * elanC(h), H = (1 + h.m.soin) * K;
  const x0 = h.x, y0 = h.y;
  if (h.id !== 'mime') p.der = { id: s.id, l: L };
  let x2 = h.x, y2 = h.y, r = d.reach;
  const friends = () => amisDe(g, p, h);
  const near = [...g.mobs].filter((m) => m.hp > 0 && m.born <= 0 && !m.noir && d2(m, h) < TROP_LOIN * TROP_LOIN).sort((a, b) => d2(a, h) - d2(b, h));
  const T = TALENTS[s.id] ?? RENFORT[s.id] ?? COUR[s.id] ?? OMBRES[s.id] ?? BANDE_SK[s.id]; if (T) { const o = T({ g, pi, hi, h, p, s, ok, L, K, F, H, D: ok ? 1.4 : 1, amis: friends(), pres: near }); x2 = o.x; y2 = o.y; r = o.r; }
  else switch (s.id) {
    case 'garde': for (const f of friends()) { f.sh = (14 + 11 * L) * K; f.shT = 4; } r = 95; if (h.leg) zone(g, { k: 'cheval', x: p.x, y: p.y, r: 122, dur: 6, every: .11, a: rand(g) * 6.283, dmg: (9 + 5 * L) * F * K * (1 + age(g) / 400), p: pi, h: hi }); for (const m of mobsIn(g, h.x, h.y, 95)) hurtMob(g, m, (8 + 5 * L) * F * K, pi, { kx: m.x - h.x, ky: m.y - h.y, k: 330, h: hi }); break;
    case 'charge': { const m = densest(g, h, 190, 60) ?? near[0], a = m ? Math.atan2(m.y - h.y, m.x - h.x) : 0, l = 180; x2 = h.x + Math.cos(a) * l; y2 = h.y + Math.sin(a) * l;
      for (const q of g.mobs) { const t = Math.max(0, Math.min(l, (q.x - h.x) * Math.cos(a) + (q.y - h.y) * Math.sin(a))); if (Math.hypot(q.x - h.x - Math.cos(a) * t, q.y - h.y - Math.sin(a) * t) < 34 + MOBS[q.k].r) { hurtMob(g, q, (34 + 14 * L) * F * K, pi, { kx: -Math.sin(a) * (((q.y - h.y) * Math.cos(a) - (q.x - h.x) * Math.sin(a)) >= 0 ? 1 : -1) + Math.cos(a) * .6, ky: Math.cos(a) * (((q.y - h.y) * Math.cos(a) - (q.x - h.x) * Math.sin(a)) >= 0 ? 1 : -1) + Math.sin(a) * .6, k: 360, h: hi }); if (!MOBS[q.k].solide) q.stun = Math.max(q.stun, .5); } }
      h.dash = .3; h.x = x2; h.y = y2; break; }
    case 'cloche': r = 105 + 6 * L; for (const m of mobsIn(g, h.x, h.y, r)) { hurtMob(g, m, (14 + 7 * L) * F * K, pi, { h: hi }); m.stun = Math.max(m.stun, (1.3 + .2 * L) * (ok ? 1.5 : 1) * (MOBS[m.k].boss ? .3 : 1)); } break;
    case 'rage': r = 84 + 5 * L; zone(g, { k: 'rage', x: h.x, y: h.y, r, dur: h.leg ? 3.75 : 1.25, every: .4, dmg: (17 + 7 * L) * F * K, p: pi, h: hi }); break;
    case 'saut': { const m = densest(g, h, 215, 70) ?? near[0]; if (m) { x2 = m.x; y2 = m.y; } r = 74 + 4 * L; h.dash = .35; h.x = x2; h.y = y2 + 4; for (const q of mobsIn(g, x2, y2, r)) hurtMob(g, q, (40 + 17 * L) * F * K, pi, { kx: q.x - x2, ky: q.y - y2, k: 260, h: hi }); break; }
    case 'cri': for (const f of friends()) f.haste = (4 + .6 * L) * (ok ? 1.5 : 1); r = 140; for (const m of mobsIn(g, h.x, h.y, 140)) { m.kx += (m.x - h.x) * 2.4; m.ky += (m.y - h.y) * 2.4; m.slow = Math.max(m.slow, 2); } break;
    case 'tir': { const m = near[0]; if (m) { const a = Math.atan2(m.y - h.y, m.x - h.x); x2 = m.x; y2 = m.y; if (h.leg) shoot(g, pi, hi, 'vache', a, 330, 3.2, (52 + 23 * L) * F * K, { pierce: 999, r: 36, crit: ok }); else shoot(g, pi, hi, 'fleche', a, 560, .75, (38 + 17 * L) * F * K, { pierce: 99, big: true, crit: ok }); } break; }
    case 'pluie': { const m = densest(g, h, 270, 80); if (m) { x2 = m.x; y2 = m.y; } r = 78 + 5 * L; zone(g, { k: 'pluie', x: x2, y: y2, r, dur: 2.6, every: .42, dmg: (9 + 4.5 * L) * F * K, p: pi, h: hi }); break; }
    case 'filet': { const m = densest(g, h, 240, 85); if (m) { x2 = m.x; y2 = m.y; } r = 84 + 5 * L; for (const q of mobsIn(g, x2, y2, r)) { hurtMob(g, q, (12 + 7 * L) * F * K, pi, { h: hi }); fige(g, q, (1.8 + .25 * L) * (ok ? 1.4 : 1)); } break; }
    case 'feu': { const m = densest(g, h, 270, 75); if (m) { x2 = m.x; y2 = m.y; const a = Math.atan2(m.y - h.y, m.x - h.x); shoot(g, pi, hi, 'boule', a, 330, Math.min(.95, dist(h, m) / 330 + .1), (36 + 16 * L) * F * K, { boom: 72 + 5 * L, big: true, crit: ok }); } break; }
    case 'gel': r = 125 + 8 * L; for (const m of mobsIn(g, h.x, h.y, r)) { hurtMob(g, m, (15 + 8 * L) * F * K, pi, { h: hi }); fige(g, m, (.9 + .15 * L) * (ok ? 1.4 : 1)); m.slow = Math.max(m.slow, 3.2); } break;
    case 'foudre': { const big = mobsIn(g, h.x, h.y, 300).sort((a, b) => b.hp - a.hp)[0]; if (big) { x2 = big.x; y2 = big.y; const pts = [h.x, h.y - 60, big.x, big.y]; let v = (58 + 26 * L) * F * K, c = big; const seen = new Set([big.id]); hurtMob(g, big, v, pi, { crit: true, h: hi }); for (let i = 0; i < 1 + L; i++) { const n = mobsIn(g, c.x, c.y, 130).filter((m) => !seen.has(m.id)).sort((a, b) => d2(a, c) - d2(b, c))[0]; if (!n) break; seen.add(n.id); v *= .7; pts.push(n.x, n.y); hurtMob(g, n, v, pi, { h: hi }); c = n; } g.ev.push({ e: 'zap', pts: pts.map(Math.round) }); } break; }
    case 'the': for (const f of friends()) healHero(g, f, (20 + 10 * L) * H + f.max * .05, false, h); r = 90; break;
    case 'benediction': for (const f of friends()) f.bless = (5 + .7 * L) * (ok ? 1.5 : 1); r = 90; break;
    case 'ebouillante': { const m = densest(g, h, 210, 70); if (m) { x2 = m.x; y2 = m.y; } r = 66 + 5 * L; zone(g, { k: 'ebouillante', x: x2, y: y2, r, dur: 3.6, every: .45, dmg: (7 + 4 * L) * F * K, p: pi, h: hi }); break; }
    case 'releve': if (h.leg) { gerard(g, pi, hi, h, L, K); r = 50; break; } { const n = 2 + Math.floor(L / 2), I = 1 + (h.m.invoc ?? 0); for (let i = 0; i < n; i++) { const mine = g.minions.filter((q) => q.p === pi && !q.hero && !q.k), a = (i / n) * 6.283; if (mine.length >= 2 + L) g.minions.splice(g.minions.indexOf(mine[0]), 1); const mx = (46 + 24 * L) * K * I * (1 + age(g) / 400); g.minions.push({ id: g.next++, p: pi, h: hi, x: h.x + Math.cos(a) * 32, y: h.y + 12 + Math.sin(a) * 16, hp: mx, max: mx, ttl: 13 + L, atk: .4, dmg: (10 + 6 * L) * F * K * I, face: 1, swing: 0 }); } r = 50; break; }
    case 'malediction': { const m = densest(g, h, 230, 120); if (m) { x2 = m.x; y2 = m.y; } r = 120 + 8 * L; for (const q of mobsIn(g, x2, y2, r)) { q.vuln = (5 + .6 * L) * (ok ? 1.5 : 1); hurtMob(g, q, (8 + 5 * L) * F * K, pi, { h: hi }); } break; }
    case 'drain': { const pts: number[] = []; let tot = 0; for (const m of mobsIn(g, h.x, h.y, 200).sort((a, b) => d2(a, h) - d2(b, h)).slice(0, 3)) { tot += hurtMob(g, m, (24 + 12 * L) * F * K, pi, { h: hi }); pts.push(Math.round(m.x), Math.round(m.y)); } x2 = pts[0] ?? h.x; y2 = pts[1] ?? h.y; for (const f of friends()) healHero(g, f, tot * .22 * (1 + h.m.soin), false, h); break; }
  }
  g.ev.push({ e: 's', id: s.id, x: Math.round(x0), y: Math.round(y0), x2: Math.round(x2), y2: Math.round(y2), ok: ok ? 1 : 0, r: Math.round(r), p: pi });
}
export function shoot(g: Game, pi: number, hi: number, k: ShotKind, a: number, v: number, ttl: number, dmg: number, o: Partial<Shot> = {}): void {
  const h = g.players[pi].heroes[hi];
  g.shots.push({ id: g.next++, k, x: h.x + Math.cos(a) * 16, y: h.y + Math.sin(a) * 10 - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl, r: 7, dmg, p: pi, h: hi, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: false, ...o });
}

// ---------- monstres
/** Ceux-là, on s'y met tous : leur vie compte les héros, et ils comptent pour toute l'équipe */
const COLLECTIF: MobId[] = ['pilone', 'ombre'];
/** Ceux-là attendent des équipes déjà prêtes : avant cette minute-là, ils n'en tiennent pas compte */
const MINUTE: Partial<Record<MobId, number>> = { lichen: 8, garou: 6, barriere: 7, auteur: 10, eteignoir: 9, papy: 10 };
/** Points de vie d'un monstre qui arriverait maintenant. Les boss et les pylônes comptent les héros. */
export function vieDe(g: Game, k: MobId): number {
  const d = MOBS[k], min = age(g) / 60, team = g.players.reduce((a, p) => a + p.heroes.length, 0);
  return d.pv * viesA(Math.max(MINUTE[k] ?? 0, min)) * (REGIONS[regionDe(g.seed)].vie ?? 1) * suiteVie(g) * (aCran(g, 1) ? 1.15 : 1) * (d.boss || COLLECTIF.includes(k) ? .55 + .16 * team : 1);
}
export function addMob(g: Game, k: MobId, x: number, y: number, elite = false): Mob {
  const d = MOBS[k], min = age(g) / 60;
  const R = REGIONS[regionDe(g.seed)], hp = vieDe(g, k) * (elite ? 3.6 : 1), dmg = d.degats * coupsA(Math.max(MINUTE[k] ?? 0, min)) * (R.coups ?? 1) * suiteCoups(g) * (aCran(g, 6) ? 1.15 : 1) * (elite ? 1.45 : 1);
  const m: Mob = { id: g.next++, k, x: Math.max(30, Math.min(SIZE - 30, x)), y: Math.max(40, Math.min(SIZE - 20, y)), hp, max: hp, dmg, atk: between(g, .3, 1), born: g.treve ? g.treve + 1 : d.boss ? 1 : .55, stun: 0, slow: 0, vuln: 0, elite, face: 1, hit: 0, swing: 0, hop: rand(g) * 2, kx: 0, ky: 0, st: '', stT: d.boss ? 4 : d.coup ? between(g, .3, 1.5) : 0, ax: 0, ay: 0, n: 0 };
  g.mobs.push(m); return m;
}
const unlocked = (g: Game) => (Object.values(MOBS)).filter((d) => poidsDe(regionDe(g.seed), d.id) > 0 && d.depuis <= age(g) && (d.id !== 'timide' || timides(g)));
/** Faut-il l'annoncer ? Sur les cartes à histoire simple, seulement la première fois qu'on voit cette sorte. */
const nouveau = (g: Game, k: MobId): boolean => { if (!simple(g)) return true; if (g.vus?.includes(k)) return false; (g.vus ??= []).push(k); return true; };
/** Les costauds de la huitième minute : jamais en vague */
const RUDES: MobId[] = ['lion', 'dragonneau', 'pigeon'];
export function spawnPos(g: Game, p: { x: number; y: number }, a: number, r = between(g, 430, 540)) {
  const w = worldOf(g.seed); if (w.murs && !g.lieu) { const q = approche(bati(g, w).murs!, p, a, r); return { x: q.x + between(g, -62, 62), y: q.y + between(g, -56, 56) }; } // dans un labyrinthe : par une allée
  for (let i = 0; i < 6; i++) { const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * .95; if (x > 40 && y > 50 && x < SIZE - 40 && y < SIZE - 30) return { x, y }; a += 1.1; }
  return { x: SIZE / 2, y: SIZE / 2 };
}
/** Direction d'arrivée : surtout devant une équipe qui avance, et de plus en plus avec le temps. Sinon, de partout. */
function ahead(g: Game, p: Party, spread = 1): number {
  const go = Math.hypot(p.ix, p.iy) > .2, k = rand(g), a = rand(g);
  return go && k < Math.min(.88, .55 + age(g) / 1500) ? Math.atan2(p.dy, p.dx) + (a * 2 - 1) * spread : a * 6.283;
}
function director(g: Game): void {
  const T = age(g), min = T / 60, act = g.players.filter(alive), team = g.players.reduce((a, p) => a + p.heroes.length, 0) / g.players.length;
  if (!act.length) return; treveStep(g);
  const duel = maitreLa(g) || g.mj?.ph === 2, trop = g.mal === 'famille' ? 1.34 : 1, cap = fouleA(min, team) * trop * (duel ? .4 : 1) * fouleV(g) * fouleC(g) * fouleB(g) * fouleN(g) * fouleS(g) * (g.mj ? MJ_FOULE : 1), max = Math.min(132, cap * (1 + (act.length - 1) * .7));
  g.spawn -= DT;
  if (g.spawn <= 0 && g.mobs.length - (g.roi?.pil ?? 0) < max) {
    const p = pick(g, act), near = g.mobs.filter((m) => m.k !== 'pilone' && d2(m, p) < 760 * 760).length;
    g.spawn = Math.max(.13, .62 - min * .045) / Math.sqrt(act.length) / trop * (duel || g.mj ? 2 : 1);
    if (near < cap * 1.15) {
      const list = unlocked(g); const P = (d: (typeof list)[0]) => poidsDe(regionDe(g.seed), d.id) * poidsA(min, d.depuis); let r = rand(g) * list.reduce((a, d) => a + P(d), 0), k = list[0];
      for (const d of list) { r -= P(d); if (r <= 0) { k = d; break; } }
      const a = ahead(g, p), el = T > 80 && k.id !== 'poule' && k.id !== 'timide' && !k.solide && rand(g) < (.025 + min * .005) * (aCran(g, 2) ? 2 : 1), n = el ? 1 : k.groupe ?? 1;
      for (let i = 0; i < n; i++) { const q = spawnPos(g, p, a + i * .09); addMob(g, k.id, q.x, q.y, el); }
      if (RUDES.includes(k.id) && !g.vus?.includes(k.id)) { (g.vus ??= []).push(k.id); g.ev.push({ e: 't', t: ANNONCES[k.id]!, s: 'info' }); }
    }
  }
  // costauds : rares, et jamais trop à la fois
  // face au Maître du Donjon, ni costaud ni vague : les siens suffisent
  if (!duel && !g.mj) g.semi = (g.semi ?? 40) - DT;
  if (!g.mj && g.semi! <= 0) {
    const list = REGIONS[regionDe(g.seed)].semis.filter((k) => MOBS[k].depuis <= T), n = g.mobs.filter((m) => MOBS[m.k].semi).length;
    if (!list.length || n >= 1 + Math.floor(min / 4) + (act.length - 1) + (aCran(g, 7) ? 1 : 0)) g.semi = 5;
    else { const p = pick(g, act), k = pick(g, list), q = spawnPos(g, p, ahead(g, p)); addMob(g, k, q.x, q.y); if (nouveau(g, k)) g.ev.push({ e: 't', t: ANNONCES[k] ?? MOBS[k].nom, s: 'info' }); g.semi = Math.max(15, 48 - min * 2.6) * (aCran(g, 7) ? .75 : 1) / Math.sqrt(act.length); }
  }
  if (duel || g.mj) g.wave = Math.max(g.wave, g.t + 12);
  if (g.t >= g.wave) { // vague : une fois en cercle, une fois en mur devant l'équipe
    g.wave = g.t + 66; const list = unlocked(g).filter((d) => !d.coup && !d.solide && !RUDES.includes(d.id) && d.id !== 'timide'), k = pick(g, list).id, n = Math.min(30, Math.round((8 + min * 1.4) * trop)), wall = rand(g) < .5;
    for (const p of act) for (let i = 0; i < n; i++) { const q = wall ? spawnPos(g, p, Math.atan2(p.dy, p.dx) + (i / (n - 1) - .5) * 2.3, 440 + (i % 2) * 40) : spawnPos(g, p, i / n * 6.283, 400); addMob(g, k, q.x, q.y); }
    if (nouveau(g, k)) g.ev.push({ e: 't', t: ANNONCES[k] ?? 'Ils sont nombreux !', s: 'info' });
  }
  if (g.mj) tableStep(g); else maitreStep(g); if (!g.mj && !maitreLa(g)) { g.bossT -= DT; roiStep(g); villageStep(g); convoiStep(g); archStep(g); boisStep(g); sommetStep(g); if (g.lieu) return; } // les boss du château laissent la place au Maître
  if (simple(g)) { if (!g.mj) ombresStep(g); } else if (!g.mj && g.bossT <= 0) {
    const c = worldOf(g.seed).places[1], n = 1 + Math.floor(g.bossN / 3), BOSSES = REGIONS[regionDe(g.seed)].bosses;
    for (let i = 0; i < n; i++) { const k = BOSSES[(g.bossN + i) % 3]; addMob(g, k, c.x + i * 90, c.y + 60); g.ev.push({ e: 't', t: `${MOBS[k].nom} ${REGIONS[regionDe(g.seed)].sortie} !`, s: 'boss' }); }
    g.bossN++; g.bossT = chaque(g.mal, g.cran); disent(g, 'boss');
  }
  // semer les monstres ne sert à rien : ceux qui sortent de l'écran reviennent par-devant
  for (const m of g.mobs) {
    if (MOBS[m.k].boss || m.fixe || m.hp <= 0 || act.some((p) => Math.abs(m.x - p.x) < 730 && Math.abs(m.y - p.y) < 560)) continue;
    const p = pick(g, act), q = spawnPos(g, p, ahead(g, p)); if (m.st) calm(g, m); m.x = q.x; m.y = q.y; m.born = g.treve ? g.treve + 1 : .5; m.kx = m.ky = 0;
  }
}
/** Coup annoncé interrompu : la zone rouge disparaît */
export function calm(g: Game, m: Mob): void { if (m.st === 'arme' || m.st === 'roule') g.zones = g.zones.filter((z) => z.mob !== m.id || !(z.k === 'ligne' || z.k === 'alerte' || z.k === 'cone')); m.st = ''; m.stT = 1.6; }
/** Un boss s'occupe de toutes les équipes : il en change après chaque coup spécial */
export function nextFoe(g: Game, m: Mob): number {
  const up = g.players.map((_, i) => i).filter((i) => alive(g.players[i])), near = up.filter((i) => d2(g.players[i], m) < 950 * 950), l = near.length ? near : [...up].sort((a, b) => d2(g.players[a], m) - d2(g.players[b], m)).slice(0, 1);
  return l.find((i) => i > (m.tp ?? -1)) ?? l[0] ?? 0;
}
/** Ils avancent par bonds */
export const SAUTE: MobId[] = ['lapin', 'roilapin', 'livre', 'braisette', 'citrouille'];
/** Ils passent par-dessus les étagères */
const VOLE: MobId[] = ['avion', 'pigeon', 'corbeau', 'papillon', 'hibou', 'luciole'];
function moveMob(g: Game, m: Mob, w: World): void {
  const d = MOBS[m.k];
  if (m.born > 0) { m.born -= DT; return; }
  if ((m.air ?? 0) > 0) m.air! -= DT; m.hit -= DT; m.swing -= DT; m.vuln -= DT; m.slow -= DT; if ((m.nu ?? 0) > 0) m.nu! -= DT; if ((m.du ?? 0) > 0) m.du! -= DT;
  if (d.solide) m.kx = m.ky = m.slow = 0;
  if (m.dort) return; const f = Math.exp(-6 * DT); m.x += m.kx * DT; m.y += m.ky * DT; m.kx *= f; m.ky *= f;
  if (m.stun > 0) { m.stun -= DT; if (m.st && !d.boss) calm(g, m); if (!d.boss || !m.st) { bounds(m, w, d.r * .6, d.boss, VOLE.includes(m.k)); return; } }
  if (canard(g, m, w) || egare(g, m, w) || fuit(g, m, w)) return; if (m.vole) return voleur(g, m, w);
  const ia = IA[m.k]; if (ia && ia(g, m, w) !== false) return;
  // cible : le héros le plus proche ; le chevalier attire davantage, un héros qui se replie beaucoup moins
  if (d.boss && (m.tp === undefined || !g.players[m.tp] || !alive(g.players[m.tp]))) m.tp = nextFoe(g, m);
  let best: Hero | Minion | null = null, bp = -1, bd = 1e18;
  g.players.forEach((p, i) => { if (d.boss && i !== m.tp) return; for (const h of p.heroes) if (h.dead <= 0) { const q = d2(m, h) / (formeDe(h).attire * (h.repli ? .4 : 1) * ((h.feint ?? 0) > 0 ? 3 : 1) * ((h.vis ?? 0) > 0 ? 3 : 1) * envieR(m, h) * envieC(h)) ** 2; if (q < bd) { bd = q; best = h; bp = i; } } });
  for (const q of g.minions) { if (q.k === 'diablotin') continue; const s = q.k === 'sire' ? envieSire(q) : 1.7; if (!s) continue; const e = d2(m, q) / (d.boss ? .6 : q.k === 'baril' ? 14 : s); if (e < bd) { bd = e; best = q; bp = -1; } }
  const duel = adversaire(g, m) ?? grince(g, m); if (duel) { best = duel.h; bp = duel.p; }
  if (!best) return;
  const t = best as Hero | Minion, dx = t.x - m.x, dy = t.y - m.y, l = Math.hypot(dx, dy) || 1, haut = VOLE.includes(m.k), cache = !!w.murs && !d.boss && !haut && !vue(w.murs, m, t, 6); // une étagère entre les deux
  if (m.k === 'maitre' ? g.mj ? maitreJoue(g, m, l, d.portee + 8) : maitre(g, m, l) : m.k === 'lichen' ? roi(g, m, l) : GRANDS[m.k] ? grand(g, m, l) : d.boss ? boss(g, m, l) : d.coup && (!cache || m.st) && special(g, m, d, t, l)) { bounds(m, w, d.r * .6, d.boss, haut); return; }
  const reach = d.portee * (m.elite ? 1.2 : 1) + 8, far = d.shot || d.coup === 'laser';
  let v = d.vitesse * ALLURE * (m.vite ?? 1) * (m.slow > 0 ? .5 : 1) * (m.elite ? .9 : 1) * (1 + Math.min(.4, age(g) / 2400)) * (1 + .09 * (m.cafe ?? 0)) * (m.st === 'fier' ? 1.55 : 1) * (aCran(g, 3) ? 1.08 : 1) * ((g.mj?.zele ?? 0) > 0 && !d.boss ? 1.4 : 1);
  let ex = dx, ey = dy, el = l; if (w.walk) { const q = guide(w, m, t); if (q !== t) { ex = q.x - m.x; ey = q.y - m.y; el = Math.hypot(ex, ey) || 1; } } // donjon : passer par la grille, pas par le mur
  if (w.murs && !d.boss && !haut) { const q = chemin(w.murs, m, t); if (q !== t) { ex = q.x - m.x; ey = q.y - m.y; el = Math.hypot(ex, ey) || 1; } }
  if (SAUTE.includes(m.k)) { m.hop += DT * 2.3; v *= m.hop % 1 < .58 ? 1.55 : .12; } if (m.k === 'manchot') { m.hop += DT * .8; v *= m.hop % 1 < .5 ? 1.7 : .42; } // il glisse sur le ventre, puis il se relève
  if (d.boss && l > 380) v = Math.max(v, 150 * ALLURE);
  if (l > reach * (far ? .92 : .8) || (el !== l && w.walk) || cache) { m.x += ex / el * v * DT; m.y += ey / el * v * DT; } else if (far && l < 100) { m.x -= dx / l * v * .6 * DT; m.y -= dy / l * v * .6 * DT; }
  if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1;
  m.atk -= DT * (m.slow > 0 ? .7 : 1);
  if (m.atk <= 0 && l <= reach && d.coup !== 'laser' && !cache) {
    m.atk = d.cadence; m.swing = .22; m.ax = dx / l; m.ay = dy / l; const v2 = m.dmg * (d.coup ? .55 : 1) * (m.st === 'fier' ? 1.4 : 1);
    if (d.shot === 'flammeche') m.n = 3; else if (d.shot === 'aiguille') { const a = Math.atan2(dy, dx); for (const e of [-.24, 0, .24]) g.shots.push({ id: g.next++, k: 'aiguille', x: m.x, y: m.y - 24, vx: Math.cos(a + e) * 185 * ALLURE, vy: Math.sin(a + e) * 185 * ALLURE, ttl: 1.35, r: 6, dmg: m.dmg, p: -1, h: 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: m.elite, src: m.k }); } else if (d.shot) g.shots.push({ id: g.next++, k: d.shot, x: m.x, y: m.y - 18, vx: dx / l * 170 * ALLURE, vy: dy / l * 170 * ALLURE, ttl: 1.55, r: 8, dmg: m.dmg, p: -1, h: m.elite ? 1 : 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: m.elite, src: m.k });
    else if (bp >= 0) { hurtHero(g, bp, t as Hero, v2, m.k); const p = g.players[bp]; if (m.k === 'glacon') { if (!((p.gel ?? 0) > 0)) g.ev.push({ e: 'x', k: 'gele', x: Math.round(t.x), y: Math.round(t.y), p: bp }); p.gel = 1.3; } if (m.k === 'gobelin' && p.gold > 0) { const n = Math.min(p.gold, 2); p.gold -= n; g.ev.push({ e: 'x', k: 'vol', x: m.x, y: m.y, p: bp }); } }
    else (t as Minion).hp -= v2;
    if (d.boss || d.semi) strike(g, m, (h) => h !== t && dist(h, m) <= reach + 8, v2 * .7); // les gros frappent tous ceux qui sont autour
  }
  bounds(m, w, d.r * .6, d.boss, haut);
}
/** Blesse tous les héros touchés, de toutes les équipes */
export const strike = (g: Game, m: Mob, test: (h: Hero) => boolean, v: number) => g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead <= 0 && test(h)) hurtHero(g, i, h, v, m.k); }));
/** Vrai si le point est dans une bande qui part de (x, y) dans la direction (c, s) */
export const inLine = (h: { x: number; y: number }, x: number, y: number, c: number, s: number, len: number, w: number) => { const dx = h.x - x, dy = h.y - y, u = dx * c + dy * s; return u > -10 && u < len && Math.abs(dy * c - dx * s) < w; };
const DASH = 460 * ALLURE, ROLL = 540 * ALLURE;
/** Longueur, demi-largeur, temps d'annonce */
const COUPS = { charge: [250, 25, .9], laser: [350, 13, 1.35], choc: [86, 0, .95], crachat: [340, 48, 1.25], saut: [225, 46, .85], hallebarde: [205, .6, 1.15], fonce: [300, 20, .8], crochet: [300, 15, .95] } as const;
/** Rayon du choc à l'arrivée du pigeon */
const IMPACT = 66;
/** Coups annoncés des monstres : charge, rayon, coup au sol, crachat. Vrai : il est occupé, il ne marche pas. */
function special(g: Game, m: Mob, d: (typeof MOBS)[MobId], t: { x: number; y: number }, l: number): boolean {
  const k = d.coup!, big = k === 'hallebarde' ? 1 : d.semi ? 1.3 : m.elite ? 1.2 : 1, len = COUPS[k][0] * (k === 'laser' ? 1 : big), w = COUPS[k][1] * big; m.stT -= DT;
  if (m.st === 'arme') {
    m.x = m.ox!; m.y = m.oy!; if (m.stT > 0) return true;
    if (k === 'charge' || k === 'fonce') { m.st = 'roule'; m.stT = (k === 'fonce' ? Math.hypot(m.ox! - (m.ex ?? m.ox!), m.oy! - (m.ey ?? m.oy!)) : len) / DASH; m.n = 0; return true; }
    if (k === 'saut') { m.x = m.ax; m.y = m.ay; strike(g, m, (h) => dist(h, m) < w + 8, m.dmg); g.ev.push({ e: 'boom', k: 'choc', x: m.x, y: m.y, r: w }); m.st = ''; m.stT = 2.6; m.stun = .35; return true; }
    if (k === 'hallebarde') { const a = Math.atan2(m.ay, m.ax); strike(g, m, (h) => { let e = Math.atan2(h.y - m.y, h.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(h, m) < len + 8 && Math.abs(e) < .62; }, m.dmg * 1.5); g.ev.push({ e: 'boom', k: 'choc', x: m.x + m.ax * len * .6, y: m.y + m.ay * len * .6, r: 74 }); m.swing = .25; m.st = ''; m.stT = 2.4; return true; }
    if (k === 'crochet') { crochet(g, m, len, w); m.swing = .25; m.st = ''; m.stT = 4.2; m.atk = Math.min(m.atk, .5); return true; }
    if (k === 'laser') { strike(g, m, (h) => inLine(h, m.x, m.y, m.ax, m.ay, len, w + 11), m.dmg); g.ev.push({ e: 'rayon', x: Math.round(m.x), y: Math.round(m.y), x2: Math.round(m.x + m.ax * len), y2: Math.round(m.y + m.ay * len) }); }
    else { strike(g, m, (h) => dist(h, m) < len + 8, m.dmg); g.ev.push({ e: 'boom', k: m.k === 'yeti' ? 'givre' : 'choc', x: m.x, y: m.y, r: len }); if (m.k === 'yeti') zone(g, { k: 'givre', x: m.x, y: m.y, r: len * .82, dur: 3.6, every: .6, dmg: m.dmg * .16, foe: true, mob: m.id }); }
    m.st = ''; m.stT = d.cadence + 1.2; return true;
  }
  if (m.st === 'roule') {
    m.x += m.ax * DASH * DT; m.y += m.ay * DASH * DT;
    g.players.forEach((p, i) => p.heroes.forEach((h, j) => { const b = 1 << ((i * 6 + j) % 30); if (h.dead <= 0 && !(m.n & b) && dist(h, m) < w + 14) { m.n |= b; hurtHero(g, i, h, m.dmg, m.k); } }));
    if (m.stT <= 0 && k === 'fonce') { const R = IMPACT * big; strike(g, m, (h) => dist(h, m) < R + 8, m.dmg * 1.15); g.ev.push({ e: 'boom', k: 'choc', x: Math.round(m.x), y: Math.round(m.y), r: Math.round(R) }); m.st = ''; m.stT = 2.6; m.stun = .8; m.atk = Math.max(m.atk, .5); return true; } // il est arrivé, et ça se sait
    if (m.stT <= 0) { m.st = ''; m.stT = 2.8; m.stun = .7; m.atk = Math.max(m.atk, .5); } // il s'est cogné : il voit des étoiles
    return true;
  }
  if (m.stT > 0 || l > (k === 'charge' || k === 'fonce' || k === 'crochet' ? len * .92 : k === 'laser' ? len * .85 : k === 'choc' ? len * .9 : k === 'hallebarde' ? len * .8 : len)) return false;
  if (k === 'crachat') {
    m.stT = 3.6; m.swing = .22; m.ax = 0; m.ay = -1; const near = g.players.filter((p) => alive(p) && dist(p, m) < 480);
    for (const p of near) for (let i = 0; i < 2; i++) { const a = rand(g) * 6.283, q = i * between(g, 50, 110); zone(g, { k: 'alerte', x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q, r: w, dur: COUPS.crachat[2] + i * .2, dmg: m.dmg, foe: true, mob: m.id, w: 1 }); }
    return false;
  }
  if (k === 'saut') { m.st = 'arme'; m.stT = COUPS.saut[2]; m.ax = t.x; m.ay = t.y; m.ox = m.x; m.oy = m.y; m.kx = m.ky = 0; m.face = t.x > m.x ? 1 : -1; zone(g, { k: 'alerte', x: t.x, y: t.y, r: w, dur: m.stT, foe: true, mob: m.id }); return true; }
  m.st = 'arme'; m.stT = COUPS[k][2]; m.ax = (t.x - m.x) / l; m.ay = (t.y - m.y) / l; m.ox = m.x; m.oy = m.y; m.kx = m.ky = 0; m.face = m.ax > 0 ? 1 : -1; g.ev.push({ e: 'x', k: m.k === 'plume' ? 'pique' : k === 'fonce' ? 'roucoule' : k === 'charge' ? m.k === 'jardinier' ? 'chaud' : 'meuh' : k === 'laser' ? 'charge' : k === 'hallebarde' ? 'hallebarde' : k === 'crochet' ? 'chaine' : m.k === 'yeti' ? 'brr' : 'leve', x: Math.round(m.x), y: Math.round(m.y), p: -1 });
  if (m.k === 'epouvantard') vante(g, m.id, true);
  if (k === 'fonce') { const R = IMPACT * big, q = Math.min(len, l + 26); m.ex = m.x + m.ax * q; m.ey = m.y + m.ay * q; zone(g, { k: 'ligne', x: m.x, y: m.y, r: q, w, a: Math.atan2(m.ay, m.ax), dur: m.stT, foe: true, mob: m.id }); zone(g, { k: 'alerte', x: m.ex, y: m.ey, r: R, dur: m.stT + q / DASH, foe: true, mob: m.id }); return true; } // le trajet, et le choc au bout
  zone(g, k === 'choc' ? { k: 'alerte', x: m.x, y: m.y, r: len, dur: m.stT, foe: true, mob: m.id } : k === 'hallebarde' ? { k: 'cone', x: m.x, y: m.y, r: len, w, a: Math.atan2(m.ay, m.ax), dur: m.stT, foe: true, mob: m.id } : { k: 'ligne', x: m.x, y: m.y, r: len, w, a: Math.atan2(m.ay, m.ax), dur: m.stT, foe: true, mob: m.id });
  return true;
}
/** Coups spéciaux des boss, annoncés par une zone rouge. Vrai : il est occupé, il ne marche pas. */
function boss(g: Game, m: Mob, l: number): boolean {
  const hitAll = (test: (h: Hero) => boolean, v: number) => strike(g, m, test, v), done = () => { m.tp = nextFoe(g, m); };
  m.stT -= DT;
  if (m.st === 'roule') {
    m.x += m.ax * ROLL * DT; m.y += m.ay * ROLL * DT;
    g.players.forEach((p, i) => p.heroes.forEach((h, j) => { const id = i * 6 + j; if (h.dead <= 0 && dist(h, m) < 58 && !(m.n & (1 << (id % 30)))) { m.n |= 1 << (id % 30); hurtHero(g, i, h, m.dmg * 1.5, m.k); } }));
    if (m.stT <= 0) { m.st = ''; m.stT = 3.6; zone(g, { k: 'bave', x: m.x, y: m.y, r: 78, dur: 7, every: .6, dmg: m.dmg * .32, foe: true, mob: m.id }); done(); }
    return true;
  }
  if (m.st === 'arme') {
    if (m.stT > 0) return true; if (m.k !== 'roiescargot') done();
    if (m.k === 'roiescargot') { m.st = 'roule'; m.stT = .78 / ALLURE; m.n = 0; }
    else if (m.k === 'roilapin') { m.x = m.ax; m.y = m.ay; hitAll((h) => dist(h, m) < 92, m.dmg * 1.4); g.ev.push({ e: 'boom', k: 'choc', x: m.x, y: m.y, r: 92 }); m.st = ''; m.stT = 2.6; }
    else { const a = Math.atan2(m.ay, m.ax); hitAll((h) => { const q = dist(h, m); let e = Math.atan2(h.y - m.y, h.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return q < 250 && Math.abs(e) < .5; }, m.dmg * 1.35); const froid = m.k === 'enrhume'; g.ev.push({ e: 'boom', k: froid ? 'rhume' : 'souffle', x: m.x + m.ax * 120, y: m.y + m.ay * 120, r: 110 }); if (froid) g.ev.push({ e: 'x', k: 'atchoum', x: Math.round(m.x), y: Math.round(m.y), p: -1 }); for (let i = 1; i < 4; i++) zone(g, { k: froid ? 'givre' : 'flammes', x: m.x + m.ax * 68 * i, y: m.y + m.ay * 68 * i, r: 30 + i * 10, dur: 3.4, every: .5, dmg: m.dmg * .28, foe: true, mob: m.id }); m.st = ''; m.stT = 3; }
    return true;
  }
  if (m.stT <= 0 && l < 420) {
    // il vise un héros au hasard dans l'équipe visée, et gêne les autres équipes en même temps
    const mine = g.players[m.tp ?? 0] ?? g.players[0], t = pick(g, mine.heroes.filter((h) => h.dead <= 0)), lt = Math.max(1, dist(t, m)), ux = (t.x - m.x) / lt, uy = (t.y - m.y) / lt; m.n++;
    for (const p of g.players) if (p !== mine && alive(p) && dist(p, m) < 780) { const h = pick(g, p.heroes.filter((x) => x.dead <= 0)); zone(g, { k: 'alerte', x: h.x, y: h.y, r: 64, dur: 1.45, dmg: m.dmg * .9, foe: true, mob: m.id, w: 1 }); }
    m.st = 'arme'; m.stT = 1.15; m.face = ux > 0 ? 1 : -1;
    if (m.k === 'roiescargot') { m.ax = ux; m.ay = uy; zone(g, { k: 'ligne', x: m.x, y: m.y, r: 440, w: 56, a: Math.atan2(uy, ux), dur: 1.15, foe: true, mob: m.id }); }
    else if (m.k === 'roilapin') {
      if (m.n % 3 === 0) { m.st = ''; m.stT = 3; for (let i = 0; i < 4; i++) addMob(g, 'lapin', m.x + Math.cos(i * 1.57) * 60, m.y + Math.sin(i * 1.57) * 50); g.ev.push({ e: 't', t: 'Sa Majesté appelle sa famille. Elle est grande.', s: 'info' }); return false; }
      m.ax = t.x; m.ay = t.y; zone(g, { k: 'alerte', x: t.x, y: t.y, r: 92, dur: 1.15, foe: true, mob: m.id });
    } else if (m.n % 2) { m.ax = ux; m.ay = uy; zone(g, { k: 'cone', x: m.x, y: m.y, r: 250, w: .5, a: Math.atan2(uy, ux), dur: 1.15, foe: true, mob: m.id }); }
    else { m.st = ''; m.stT = 3.4; for (const p of g.players) for (let i = 0; i < 4; i++) { const a = rand(g) * 6.283, q = i ? between(g, 40, 170) : 0; if (dist(p, m) < 600) zone(g, { k: 'alerte', x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q, r: 58, dur: 1.5 + i * .15, dmg: m.dmg * 1.1, foe: true, mob: m.id, w: 1 }); } return false; }
    return true;
  }
  return false;
}
/** Rochers rangés par case : personne ne regarde les 300 de la carte à chaque pas. Même ordre que la liste, donc même résultat, sur le serveur comme sur l'appareil. */
const CASE = 128, AUTOUR = 160, rangement = new WeakMap<Rock[], Map<number, Rock[]>>();
function proches(l: Rock[], x: number, y: number): Rock[] {
  if (l.length < 16) return l; let m = rangement.get(l); if (!m) rangement.set(l, m = new Map()); const i = Math.floor(x / CASE), j = Math.floor(y / CASE), k = i * 4096 + j; let c = m.get(k);
  if (!c) { const a = i * CASE - AUTOUR, b = j * CASE - AUTOUR, t = CASE + 2 * AUTOUR; c = l.filter((q) => q.x >= a && q.x <= a + t && q.y >= b && q.y <= b + t); m.set(k, c); } return c;
}
/** `ghost` : rien ne l'arrête, sauf les bords. `haut` : il passe par-dessus les étagères. */
export function bounds(o: { x: number; y: number }, w: World, r: number, ghost = false, haut = false): void {
  if (!ghost) for (const k of proches(w.rocks, o.x, o.y)) { const dx = o.x - k.x, dy = o.y - k.y; if (dx > 60 || dx < -60 || dy > 60 || dy < -60) continue; const l = Math.hypot(dx, dy * 1.5), R = k.r + r; if (l < R && l > .01) { o.x += dx / l * (R - l); o.y += dy * 1.5 / l * (R - l) * .7; } }
  if (w.murs && !ghost && !haut) pousse(o, w.murs, r);
  if (w.walk) { // donjon : rester dans une pièce ouverte, sinon revenir au bord le plus proche
    const m = r + 5; let bx = o.x, by = o.y, bd = 1e18; for (const q of w.walk) { const x = Math.max(q.x + m, Math.min(q.x + q.w - m, o.x)), y = Math.max(q.y + m + 12, Math.min(q.y + q.h - m, o.y)), e = (x - o.x) ** 2 + (y - o.y) ** 2; if (e < bd) { bd = e; bx = x; by = y; if (!e) break; } } o.x = bx; o.y = by; return;
  }
  const c = w.places[1], dx = o.x - c.x, dy = (o.y - c.y + 18) * 1.4, l = Math.hypot(dx, dy); if (!ghost && l < 74 && l > .01) { o.x += dx / l * (74 - l); o.y += dy / l * (74 - l) * .7; }
  if (w.ring) { const ex = o.x - w.ring.x, ey = o.y - w.ring.y, q = Math.hypot(ex, ey), R = w.ring.r - r - 6; if (q > R) { o.x = w.ring.x + ex / q * R; o.y = w.ring.y + ey / q * R; } }
  o.x = Math.max(24, Math.min(SIZE - 24, o.x)); o.y = Math.max(44, Math.min(SIZE - 14, o.y));
}

// ---------- équipes
/** Rangs : les bagarreurs devant, côte à côte, puis les tireurs, puis les soigneurs. Assez d'écart pour voir chacun. */
const ROW: Record<string, number> = { tank: 58, melee: 48, tireur: -14, soutien: -66 }, GAP = 66, APART = 56, front = (r: string) => r === 'melee' ? 'tank' : r;
/** Le seul héros encore debout, s'il n'en reste qu'un : le joueur le dirige directement */
export const dernier = (p: Party): Hero | null => { let h: Hero | null = null; for (const q of p.heroes) if (q.dead <= 0) { if (h) return null; h = q; } return h; };
function moveParty(g: Game, pi: number, w: World): void {
  const p = g.players[pi], v = speedOf(p); if ((p.elan ?? 0) > 0) p.elan! -= DT; if ((p.gel ?? 0) > 0) p.gel! -= DT; if ((p.selle ?? 0) > 0) p.selle! -= DT; if ((p.eau ?? 0) > 0) p.eau! -= DT; if ((p.serre ?? 0) > 0) p.serre! -= DT; if ((p.ras ?? 0) > 0) p.ras! -= DT; if ((p.rasR ?? 0) > 0) p.rasR! -= DT;
  if (!alive(p)) { if (g.bat === undefined) errance(g, p, DT); } // équipe à terre : elle se relèvera près de ce que son joueur regarde
  else {
    const seul = dernier(p); let ix = seul && (seul.toile ?? 0) > 0 ? 0 : p.ix, iy = seul && (seul.toile ?? 0) > 0 ? 0 : p.iy;
    if (seul) { const k = Math.min(1, 9 * DT); p.x += (seul.x - p.x) * k; p.y += (seul.y - p.y) * k; } // l'équipe, c'est lui : elle le rejoint, même après une charge
    if (!p.on && g.bat === undefined) { const o = g.players.filter((q) => q !== p && q.on && alive(q)).sort((a, b) => d2(a, p) - d2(b, p))[0]; if (o) { const l = dist(o, p), c = w.fal && !g.lieu ? boussole(w.fal, p, o) : o, e = dist(c, p) || 1; ix = l > 130 ? (c.x - p.x) / e : 0; iy = l > 130 ? (c.y - p.y) / e : 0; } }
    const q = glisse(g, p, w, ix * v, iy * v); p.x += q.x * DT; p.y += q.y * DT;
    const l = Math.hypot(ix, iy); if (l > .15) { p.dx += (ix / l - p.dx) * .15; p.dy += (iy / l - p.dy) * .15; }
    bounds(p, w, 10);
  }
  // direction de la menace : le chevalier se place devant elle
  let tx = 0, ty = 0;
  for (const m of g.mobs) { const q = dist(m, p); if (q < 250 && m.born <= 0) { const k = (MOBS[m.k].boss ? 4 : 1) / Math.max(30, q); tx += (m.x - p.x) / q * k; ty += (m.y - p.y) / q * k; } }
  const tl = Math.hypot(tx, ty); if (tl > .002) { tx /= tl; ty /= tl; } else { const e = Math.hypot(p.dx, p.dy) || 1; tx = p.dx / e; ty = p.dy / e; }
  p.tx += (tx - p.tx) * .07; p.ty += (ty - p.ty) * .07;
  const nl = Math.hypot(p.tx, p.ty) || 1, ux = p.tx / nl, uy = p.ty / nl, rows: Record<string, number[]> = {};
  p.heroes.forEach((h, i) => { if (h.dead <= 0) (rows[front(formeDe(h).role)] ??= []).push(i); });
  p.heroes.forEach((h, hi) => {
    if (h.dead > 0) { h.dead -= DT; if (g.bat !== undefined) reposB(g, p, h); if (h.dead <= 0) { h.dead = .1; retour(g, p, h, w); g.ev.push({ e: 'x', k: 'retour', x: h.x, y: h.y, p: pi }); dit(g, 'retour', pi, hi); } return; }
    if ((h.inv ?? 0) > 0) { h.inv! -= DT; h.toile = 0; if (h.inv! <= 0) delete h.inv; }
    heroStep(g, pi, hi, h, p, ux, uy, rows, v, w);
  });
  for (let i = 0; i < p.heroes.length; i++) for (let j = i + 1; j < p.heroes.length; j++) { const a = p.heroes[i], b = p.heroes[j]; if (a.dead > 0 || b.dead > 0 || surScene(a) || surScene(b) || a.gal || b.gal || a.ac || b.ac || enBond(a) || enBond(b) || enTour(a) || enTour(b)) continue; const dx = b.x - a.x, dy = (b.y - a.y) * .8, l = Math.hypot(dx, dy) || 1, E = (a.ras ?? 0) > 0 && (b.ras ?? 0) > 0 ? SERRES : (p.serre ?? 0) > 0 || (a.ras ?? 0) > 0 || (b.ras ?? 0) > 0 ? 30 : APART; if (l < E) { const k = (E - l) * .16; if (!((a.toile ?? 0) > 0)) { a.x -= dx / l * k; a.y -= dy / l * k; } if (!((b.toile ?? 0) > 0)) { b.x += dx / l * k; b.y += dy / l * k; } } }
}
/** Vitesse d'un tir de héros */
const vite = (k: ShotKind) => k === 'fleche' || k === 'rayonvert' || k === 'flecheperdue' ? 430 : 300;
function heroStep(g: Game, pi: number, hi: number, h: Hero, p: Party, ux: number, uy: number, rows: Record<string, number[]>, v: number, w: World): void {
  if (estOurs(h)) { h.ours! -= DT; if (!estOurs(h)) { refresh(p); g.ev.push({ e: 'x', k: 'humain', x: Math.round(h.x), y: Math.round(h.y), p: pi }); } }
  const d = formeDe(h), seul = dernier(p) === h, close = !seul && (d.role === 'tank' || d.role === 'melee' || auContact(h)), reach = d.portee * (1 + h.m.portee);
  h.hit -= DT; h.swing -= DT; h.dash -= DT; h.haste -= DT; h.bless -= DT; if (h.shT > 0) { h.shT -= DT; if (h.shT <= 0) h.sh = 0; }
  if (etatsDuo(g, pi, h, p)) { bounds(h, w, 6); return; } // il est en scène, avec son partenaire
  if (etats(g, pi, hi, h, p)) { bounds(h, w, 6); return; } // il fait le mort, avec application
  if (etatsC(g, pi, hi, h, p, w) || etatsR(g, pi, hi, h, p, w) || etatsB(g, pi, hi, h, p, w)) return; // tout entier à son geste
  if ((h.fum ?? 0) > 0) h.fum! -= DT; if ((h.armT ?? 0) > 0) h.armT! -= DT; if ((h.hotT ?? 0) > 0) { h.hotT! -= DT; h.hotN = (h.hotN ?? 0) - DT; if (h.hotN <= 0) { h.hotN = 1; healHero(g, h, h.hot ?? 0, false, h.hotP && g.players[h.hotP[0]]?.heroes[h.hotP[1]]); } }
  if ((h.toile ?? 0) > 0) { h.toile! -= DT; h.tgt = 0; return; } // pris dans un fil : il attend
  // trop blessé, un bagarreur se replie derrière les autres le temps de souffler
  h.repli = close && !estOurs(h) && h.id !== 'ecchymose' && h.hp < h.max * (h.repli ? .6 : .32) && p.heroes.some((o) => o !== h && o.dead <= 0 && o.hp > o.max * .35);
  healHero(g, h, (.45 + h.m.regen + (h.repli ? h.max * .035 : 0)) * DT, true);
  const R = (h.ras ?? 0) > 0 && !seul; if ((h.ras ?? 0) > 0) h.ras! -= DT;
  if (h.id === 'cavalier' && !seul && !R) galope(g, pi, hi, h, p, w); else { delete h.gal;
  const S = ((p.serre ?? 0) > 0 || R) && !seul, row = rows[front(d.role)] ?? [hi], li = (row.indexOf(hi) - (row.length - 1) / 2) * (S ? 34 : GAP), f = seul ? 0 : (h.repli ? -70 : ROW[d.role]) * (S ? .36 : 1);
  let gx = p.x + ux * f - uy * li, gy = p.y + uy * f + ux * li * 1.2, sp = v * 1.02 + Math.min(220, Math.hypot(gx - h.x, gy - h.y) * 3.4); if (R) { const q = place(p, h); gx = q.x; gy = q.y; sp = v + HATE; } // « Rassemblement ! »
  // cible : la plus proche à portée ; les bagarreurs s'éloignent un peu de l'équipe, puis reviennent
  const leash = S ? 34 : d.role === 'tank' ? 105 : 150; let t: Mob | null = null, bd = 1e9, bk = 1e9;
  for (const m of g.mobs) { if (m.hp <= 0 || m.born > 0 || m.noir || MOBS[m.k].invincible || assis(m)) continue; const q = dist(m, h) - MOBS[m.k].r; if (close ? dist(m, p) - MOBS[m.k].r > leash : q > reach) continue; const k = q + boude(h, m, pi) + (m.b ? prefereB(p, m) : 0); if (k < bk && (!close || !w.murs || vue(w.murs, p, m, 6))) { bk = k; bd = q; t = m; } }
  if (h.duel) { const m = g.mobs.find((q) => q.id === h.duel && q.hp > 0); if (m && dist(m, p) - MOBS[m.k].r < leash * 1.7) { t = m; bd = dist(m, h) - MOBS[m.k].r; } } // un duel, c'est à deux
  h.tgt = t?.id ?? 0;
  if (t && close && !h.repli && !S) {
    // il frappe à bout de bras et garde ses distances : hors de portée du monstre quand c'est possible
    const o = MOBS[t.k], c = bd + o.r, bras = (o.shot || o.coup === 'laser' ? 30 : o.portee * (t.elite ? 1.2 : 1) + 8) + 14, ici = Math.min(reach + o.r - 8, Math.max(bras, reach * .7 + o.r));
    if (c > ici + 5) { const k = (c - ici) / c; gx = h.x + (t.x - h.x) * k; gy = h.y + (t.y - h.y) * k; sp = v + 95; }
    else if (c < ici - 5) { const e = Math.max(1, c), q = Math.hypot(gx - h.x, gy - h.y) || 1; gx = h.x + (h.x - t.x) / e * 30 + (gx - h.x) / q * 14; gy = h.y + (h.y - t.y) / e * 30 + (gy - h.y) / q * 14; sp = (d.role === 'tank' ? 70 : 125) * ALLURE; }
    else { gx = h.x; gy = h.y; }
  }
  const perdu = !!w.murs && !vue(w.murs, h, p, 0); if (perdu) { gx = p.x; gy = p.y; sp = v + 120; } // séparé de l'équipe : il passe par-dessus l'étagère
  if (h.dash <= 0) { const dx = gx - h.x, dy = gy - h.y, l = Math.hypot(dx, dy); if (l > 2) { const s = Math.min(l, sp * DT); h.x += dx / l * s; h.y += dy / l * s; if (!t && Math.abs(dx) > 3) h.face = dx > 0 ? 1 : -1; } }
  bounds(h, w, 6, false, perdu);
  if (dist(h, p) > (w.walk ? 260 : w.murs ? 330 : 420)) { h.x = p.x; h.y = p.y; }
  if (t) h.face = t.x > h.x ? 1 : -1;
  h.atk -= DT * (1 + h.m.cadence) * hateB(h) * (h.haste > 0 ? 1.4 : 1) * ((h.masq ?? 0) > 0 ? 2.1 : 1);
  if (t && h.atk <= 0 && bd <= reach && d.id !== 'roi') {
    h.atk = d.cadence; h.swing = .2; if (d.id === 'maillard') t = viseB(g, h, t, reach); const a = Math.atan2(t.y - h.y, t.x - h.x); h.sx = Math.cos(a); h.sy = Math.sin(a);
    const crit = rand(g) < .05 + h.m.crit, dmg = d.force * forceOurs(h) * elanR(h) * elanC(h) * (1 + h.m.force) * (h.bless > 0 ? 1.25 : 1) * between(g, .88, 1.12) * (crit ? 2 : 1), cold = h.pa.hache ?? 0;
    if (d.id === 'ombeline') doublure(g, pi, hi, h, t, dmg); noteTir(g, h, dmg);
    if (d.id === 'automate') laser(g, pi, hi, h, t, dmg, crit);
    else if (d.shot) { const U = !!h.ult, sorte = d.id === 'porteur' ? objet(p, h) : d.shot, perce = tireC(g, h, p, dmg), n = 1 + (h.pa.fleches ?? 0) + (U && d.id === 'archere' ? 2 : 0) + (h.leg && d.id === 'porteur' ? 1 : 0), gros = U && d.shot === 'bombe' && (h.ultN = (h.ultN ?? 0) + 1) % 3 === 0; if (gros) shoot(g, pi, hi, 'bombe', a, 300, Math.min(reach, dist(t, h)) / 300 + .05, dmg * 2.2, { crit, boom: 96 * (1 + .1 * (h.pa.calibre ?? 0)), big: true }); else for (let i = 0; i < n; i++) shoot(g, pi, hi, sorte, a + (i - (n - 1) / 2) * .16, vite(d.shot), reach / vite(d.shot) + .15, dmg * (i ? .62 : 1), { crit, boom: d.shot === 'flamme' ? 34 : d.shot === 'bombe' ? 38 * (1 + .1 * (h.pa.calibre ?? 0)) : 0, pierce: d.shot === 'note' || d.shot === 'faucille' ? 1 : U && d.id === 'archere' ? 2 : perce, reb: (h.pa.rebond ?? 0) + rebB(h) }); }
    else { const O = estOurs(h) || d.id === 'canin', fouet = d.id === 'aventurier', arc = estOurs(h) ? 1.35 : d.id === 'berserk' ? h.ult ? 3.2 : 1.1 : fouet ? h.leg ? 3.2 : .42 : d.id === 'barbare' ? 1 : .75; let fait = 0; g.ev.push({ e: 'x', k: O || d.id === 'mouton' ? 'griffe' : fouet ? h.leg ? 'lanieres' : 'laniere' : d.id === 'vampire' ? 'morsure' : d.id === 'ecchymose' ? 'epeenoire' : d.id === 'berserk' || d.id === 'barbare' ? 'hache' : d.id === 'tatane' ? 'coupdepied' : d.id === 'paysan' ? 'fourche' : d.id === 'armoire' ? 'portiere' : d.id === 'chatpitre' ? 'griffe' : d.id === 'ogre' || d.id === 'pierre' ? 'poingrond' : d.id === 'elfe' ? 'doublelune' : 'epee', x: Math.round(h.x + h.sx * reach * .6), y: Math.round(h.y + h.sy * reach * .6 - 12), p: Math.round(a * 100) }); for (const m of mobsIn(g, h.x, h.y, reach)) { let e = Math.atan2(m.y - h.y, m.x - h.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); if (m === t || Math.abs(e) < arc) { fait += hurtMob(g, m, m === t || estOurs(h) || fouet ? dmg : dmg * .6, pi, { crit, kx: h.sx, ky: h.sy, k: estOurs(h) ? 150 : 105, h: hi }); if (!MOBS[m.k].invincible) g.ev.push({ e: 'x', k: 'impact', x: Math.round(m.x - h.sx * MOBS[m.k].r * .5), y: Math.round(m.y - h.sy * MOBS[m.k].r * .5 - 12), p: Math.round(a * 100) }); if (cold) m.slow = Math.max(m.slow, 1 + cold * .3); } } if (h.ult && d.id === 'berserk') healHero(g, h, Math.min(h.max * .04, fait * .06), true); if (h.ult && d.id === 'duelliste') transperce(g, pi, hi, h, dmg); touche(g, h, fait); toucheC(h, fait); apresCoupB(g, pi, hi, h, t, dmg, a, reach); }
  }
  }
  pouls(g, pi, hi, h, p);
  // passifs qui agissent tout seuls
  const V = tireur(h), O = foyer(g, h, w); // de loin, tout part sur la cible
  h.aura -= DT;
  if (h.aura <= 0) {
    h.aura = .5; const F = 1 + h.m.force * .5 + age(g) / 900;
    if (V) for (const id of [...AU_SOL, ...ORBES]) { const l = h.pa[id]; if (!l) continue; for (const m of mobsIn(g, O.x, O.y, SOUS)) { hurtMob(g, m, pique(id, l) * F, pi, { quiet: true, h: hi, ...(id === 'tempo' ? { kx: m.x - h.x, ky: m.y - h.y, k: 40 + 6 * l } : {}) }); if (LENTS.includes(id)) m.slow = Math.max(m.slow, .8); } }
    else for (const id of AU_SOL) { const l = h.pa[id]; if (l) for (const m of mobsIn(g, h.x, h.y, 58 + 5 * l)) { hurtMob(g, m, (LENTS.includes(id) ? 2 : 3) * (1 + l * .75) * F, pi, { quiet: true, h: hi, ...(id === 'tempo' || id === 'semelles' || id === 'cones' || id === 'cales' ? { kx: m.x - h.x, ky: m.y - h.y, k: 70 + 12 * l } : {}) }); if (id === 'brume' || id === 'clous' || id === 'tapis' || id === 'sable' || id === 'traine') m.slow = Math.max(m.slow, .8); } }
    const vap = (h.pa.vapeur ?? 0) + (h.pa.fumet ?? 0) + (h.pa.petitnuage ?? 0) + (h.pa.tapisbain ?? 0), lum = h.pa.lumiere ?? 0;
    if (vap || lum) { // l'aura soigne aussi les héros des autres joueurs, s'ils sont assez près
      const l: [number, number][] = []; g.players.forEach((q, i) => q.heroes.forEach((o, j) => { if (o.dead > 0 || d2(o, h) > PORTEE_AURA * PORTEE_AURA) return; if (o !== h && o.hp < o.max * .97) l.push([i, j]); healHero(g, o, ((lum ? .4 + .35 * lum : 0) + (vap ? .6 + .5 * vap : 0)) * (1 + h.m.soin), true, h); })); aura(g, pi, hi, l);
    }
  }
  h.orb -= DT;
  if (h.orb <= 0 && !V) {
    h.orb = .22; const F = 1 + h.m.force * .5 + age(g) / 900;
    for (const id of ORBES) { const l = h.pa[id]; if (!l) continue; const n = orbCount(id, l); for (let i = 0; i < n; i++) { const o = orbPos(h, id, i, n, g.t); for (const m of mobsIn(g, o.x, o.y, 12)) hurtMob(g, m, (id === 'gobelin' ? 7 : id === 'ecus' ? 2.5 : 4) * (1 + l * .4) * F, pi, { quiet: true, h: hi, kx: m.x - h.x, ky: m.y - h.y, k: id === 'ecus' ? 120 : ['cranes', 'boulons', 'notes', 'casseroles', 'engrenages', 'livres', 'balles', 'soucoupes', 'cousins', 'reliques', 'sabliers', 'pieces', ...TOURNANTS].includes(id) ? 80 : 30 }); } }
  }
  h.sk.forEach((s) => {
    if (s.cd > 0) { s.cd -= DT; return; }
    if (s.ring <= 0 || g.bat !== undefined) { const b = SKILLS[s.id].besoin, reachS = SKILLS[s.id].reach, go = b === 'mort' ? mortsDe(g, p).length > 0 : b === 'blesse' ? g.players.some((q) => q.heroes.some((x) => x.dead <= 0 && x.hp < x.max * .82 && (q === p || d2(x, h) < PORTEE_AIDE * PORTEE_AIDE))) : mobsIn(g, h.x, h.y, reachS * .9).some((m) => !m.noir); if (!go) { if (g.bat !== undefined) { s.ring = 0; delete s.pret; } return; } }
    if (g.bat !== undefined) { cercleB(s); return; } // au château, rien ne part tout seul : l'attaque attend la barre d'espace
    s.ring += DT; if (s.ring >= RING) cast(g, pi, hi, s, false);
  });
}
/** Ce qui tourne autour d'un héros et cogne. Les flèches élastiques tournent aussi, mais pour faire joli. */
export const ORBES = ['gobelin', 'cranes', 'theieres', 'ecus', 'flammeches', 'couverts', 'boulons', 'abeilles', 'notes', 'puces', 'casseroles', 'engrenages', 'livres', 'gants', 'balles', 'roussettes', 'soucoupes', 'cousins', 'reliques', 'hachettes', 'sabliers', 'pieces', 'petitssoleils', 'etoilesdumatin', 'mouches', 'poussins', 'portraits', 'runes', 'oreillers', 'bricabrac', 'cintres', 'chapelet', 'yeuxronds', 'taches', 'horloges', 'feuillesnuit', 'cailloux', 'bonbons', 'scarabees', 'cartes', 'pantins', 'souris', 'fioles', 'canards'] as const;
/** Ceux de la 1.18 */
const TOURNANTS: string[] = ['petitssoleils', 'etoilesdumatin', 'mouches', 'poussins', 'portraits', 'runes', 'oreillers', 'bricabrac', 'cintres', 'chapelet', 'yeuxronds', 'taches', 'horloges', 'feuillesnuit', 'cailloux', 'bonbons', 'scarabees', 'cartes', 'pantins', 'souris', 'fioles', 'canards'];
const LOIN = ['cranes', 'flammeches', 'couverts', 'boulons', 'abeilles', 'notes', 'puces', 'casseroles', 'engrenages', 'livres', 'gants', 'balles', 'roussettes', 'soucoupes', 'cousins', 'reliques', 'hachettes', 'sabliers', 'pieces', ...TOURNANTS];
export const orbCount = (id: string, l: number) => id === 'gobelin' ? (l >= 4 ? 2 : 1) : id === 'rebond' ? Math.min(3, l) : LOIN.includes(id) ? 2 + Math.floor(l / 2) : 1 + Math.ceil(l / 2);
export function orbPos(h: { x: number; y: number }, id: string, i: number, n: number, t: number, serre = false): { x: number; y: number; front: boolean } {
  const a = t * (id === 'gobelin' ? 2.3 : 1.9) + i / n * 6.283, r = serre ? RONDE : id === 'gobelin' ? 52 : LOIN.includes(id) ? 70 : 46;
  return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r * (LOIN.includes(id) ? .62 : .5), front: Math.sin(a) >= 0 };
}

// ---------- un pas de jeu
const lourd = (m: Mob) => !!MOBS[m.k].boss || !MOBS[m.k].vitesse || !!m.dort;
export function step(g: Game): void {
  if (g.over || g.tuto?.gel) return;
  g.t += DT;
  if (g.tuto) g.wave = g.t + 60; else if (estDonjon(g.lieu)) donjonStep(g); else if (g.lieu) areneStep(g); else if (g.bat === undefined) { director(g); evenements(g); if (!g.mj) portes(g); tombes(g); }
  meteo(g); lumiere(g); const w = placeOf(g);
  partage(g); for (let i = 0; i < g.players.length; i++) moveParty(g, i, w); murailles(g); if (g.bat === undefined && !g.tuto) { duosStep(g); marcheStep(g); }
  if (g.bat !== undefined) { murs(g); shots(g, w); zones(g); minions(g, w); pickups(g); g.mobs = g.mobs.filter((m) => m.hp > 0); return; } // les sbires et les tours avancent dans bataille.ts
  for (const m of g.mobs) if (m.hp > 0) moveMob(g, m, w);
  if (g.over) return; murs(g); if (!g.tuto && g.bat === undefined) reposStep(g);
  // les monstres ne se marchent pas dessus
  const ms = g.mobs; for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) { const a = ms[i], b = ms[j], dx = b.x - a.x, dy = b.y - a.y; if (dx > 60 || dx < -60 || dy > 60 || dy < -60) continue; const R = (MOBS[a.k].r + MOBS[b.k].r) * .92, l = Math.hypot(dx, dy) || 1; if (l < R) { const k = (R - l) * .25, wa = lourd(a) ? 0 : lourd(b) ? 2 : 1, wb = 2 - wa; a.x -= dx / l * k * wa; a.y -= dy / l * k * wa; b.x += dx / l * k * wb; b.y += dy / l * k * wb; } }
  bavarde(g); chrono(g); if (!g.tuto) acces(g); shots(g, w); zones(g); minions(g, w); trepas(g); ouvertures(g); if (!g.lieu && !g.tuto) places(g, w); pickups(g); if (g.tuto) tutoStep(g);
  g.mobs = g.mobs.filter((m) => m.hp > 0);
}
function shots(g: Game, w: World): void {
  const lents = g.zones.filter((z) => z.k === 'contretemps');
  for (const s of g.shots) {
    if (s.vise !== undefined) vise(g, s); const pas = DT * (lents.length ? lenteur(lents, s) : 1); s.x += s.vx * pas; s.y += s.vy * pas; s.ttl -= pas; if (w.walk && !w.walk.some((q) => s.x > q.x - 8 && s.x < q.x + q.w + 8 && s.y > q.y - 24 && s.y < q.y + q.h + 8)) { if (s.p >= 0 && s.big && s.boom) boom(g, s); s.ttl = 0; continue; } // les murs arrêtent tout
    if (s.p < 0 && arrete(g, s)) continue;
    if (s.p < 0) { g.players.forEach((p, i) => { for (const h of p.heroes) if (s.ttl > 0 && h.dead <= 0 && (h.x - s.x) ** 2 + (h.y - 16 - s.y) ** 2 < (s.r + 13) ** 2) { if (s.k === 'fil') { if (h.dash <= 0) { h.toile = 3; g.ev.push({ e: 'x', k: 'toile', x: h.x, y: h.y, p: i }); } } else hurtHero(g, i, h, s.dmg, s.src ?? 'squelette'); s.ttl = 0; } }); continue; }
    if (s.big && s.boom) { if (s.ttl <= 0) boom(g, s); continue; }
    for (const m of g.mobs) {
      if (s.ttl <= 0) break; if (m.hp <= 0 || m.born > 0 || s.hits.includes(m.id)) continue;
      const R = MOBS[m.k].r + s.r + (s.big ? 8 : 0); if ((m.x - s.x) ** 2 + (m.y - 12 - s.y) ** 2 > R * R) continue;
      if (s.boom) { boom(g, s); s.ttl = 0; break; }
      hurtMob(g, m, s.dmg, s.p, { crit: s.crit, kx: s.vx, ky: s.vy, k: 22, h: s.h }); s.hits.push(m.id);
      if (s.pierce-- > 0) continue;
      const n = (s.reb ?? 0) > 0 ? g.mobs.filter((q) => q.hp > 0 && q.born <= 0 && !q.dort && !MOBS[q.k].invincible && !s.hits.includes(q.id) && d2(q, m) < 175 * 175).sort((a, b) => d2(a, m) - d2(b, m))[0] : undefined;
      if (!n) { s.ttl = 0; continue; } // flèche élastique : elle repart vers le voisin
      const v = Math.hypot(s.vx, s.vy), a = Math.atan2(n.y - 12 - s.y, n.x - s.x); s.reb!--; s.pierce = 0; s.dmg *= .8; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.ttl = Math.max(s.ttl, .5); break;
    }
  }
  g.shots = g.shots.filter((s) => s.ttl > 0);
}
/** Explosion alliée */
export function eclat(g: Game, x: number, y: number, r: number, dmg: number, p: number, h: number, k: number): void { for (const m of mobsIn(g, x, y, r)) hurtMob(g, m, dmg, p, { kx: m.x - x, ky: m.y - y, k, h }); g.ev.push({ e: 'boom', k: 'feu', x: Math.round(x), y: Math.round(y), r: Math.round(r) }); }
function boom(g: Game, s: Shot): void {
  for (const m of mobsIn(g, s.x, s.y + 12, s.boom)) hurtMob(g, m, s.dmg, s.p, { crit: s.crit, kx: m.x - s.x, ky: m.y - s.y, k: s.big ? 170 : 30, h: s.h });
  g.ev.push({ e: 'boom', k: 'feu', x: Math.round(s.x), y: Math.round(s.y + 12), r: s.boom });
}
function zones(g: Game): void {
  for (const z of g.zones) {
    z.t += DT; if (zoneDuo(g, z) || zoneUltime(g, z) || zoneTroupe(g, z) || zoneRenfort(g, z) || zoneCour(g, z) || zoneOmbre(g, z) || zoneBande(g, z) || zoneTrone(g, z) || zoneSommet(g, z)) continue;
    if (z.k === 'rage') { const h = g.players[z.p]?.heroes[z.h]; if (!h || h.dead > 0) { z.t = z.dur; continue; } z.x = h.x; z.y = h.y; }
    if (z.k === 'sainte' && z.a) { const h = g.players[z.p]?.heroes[z.h]; if (h && h.dead <= 0) { z.x = h.x; z.y = h.y; } } // le vœu encadré : la lumière la suit
    if (z.k === 'ligne' || z.k === 'cone' || z.k === 'fil' || z.k === 'barriere' || z.k === 'confiture') continue;
    if (z.k === 'alerte') { if (z.w && z.t >= z.dur) { g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead <= 0 && dist(h, z) < z.r + 6) hurtHero(g, i, h, z.dmg, 'zone'); })); g.ev.push({ e: 'boom', k: 'feu', x: z.x, y: z.y, r: z.r }); if (z.suite) zone(g, { k: 'flammes', x: z.x, y: z.y, r: z.r * .92, dur: z.suite, every: .5, dmg: z.dmg * .3, foe: true, mob: z.mob }); } continue; }
    if (z.k === 'mine') { if (z.t < .5) continue; if (z.t >= z.dur - DT || g.mobs.some((m) => m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible && dist(m, z) < 22 + MOBS[m.k].r)) { eclat(g, z.x, z.y, z.r, z.dmg, z.p, z.h, 150); z.t = z.dur; } continue; }
    if (z.k === 'portail') for (const m of mobsIn(g, z.x, z.y, z.r)) { const d = MOBS[m.k]; if (d.boss || d.solide || !d.vitesse || m.dort || m.st === 'arme') continue; const l = dist(m, z) || 1, v = Math.min(Math.max(0, l - 16), 175 * (d.semi ? .4 : m.elite ? .6 : 1) * DT); m.x += (z.x - m.x) / l * v; m.y += (z.y - m.y) / l * v; }
    z.next -= DT; if (z.next > 0) continue; z.next = z.every;
    if (z.k === 'fumee') { for (const m of mobsIn(g, z.x, z.y, z.r)) m.slow = Math.max(m.slow, .6); continue; }
    if (z.k === 'sainte') for (const q of g.players) for (const o of q.heroes) if (o.dead <= 0 && dist(o, z) < z.r + 8) healHero(g, o, z.w, false, g.players[z.p]?.heroes[z.h]);
    if (z.k === 'givre') for (const p of g.players) if (alive(p) && dist(p, z) < z.r) p.gel = Math.max(p.gel ?? 0, z.every + .1); if (z.foe) { const src = g.mobs.find((m) => m.id === z.mob)?.k ?? 'zone'; g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead <= 0 && dist(h, z) < z.r) hurtHero(g, i, h, z.dmg, src); })); }
    else for (const m of mobsIn(g, z.x, z.y, z.r)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - z.x, ky: m.y - z.y, k: z.k === 'rage' ? 60 : 0 }); if (z.k === 'ebouillante') m.slow = Math.max(m.slow, .7); }
  }
  g.zones = g.zones.filter((z) => z.t < z.dur);
}
function minions(g: Game, w: World): void {
  for (const q of g.minions) {
    q.ttl -= DT; q.atk -= DT; q.swing -= DT; if (q.k === 'sire' || q.k === 'paysan') { vassal(g, q, w); continue; } if (q.k && q.k !== 'pantin') { sbire(g, q, w, bounds); continue; } const p = g.players[q.p]; let t: Mob | null = null, b = 230 * 230;
    for (const m of g.mobs) if (m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible && !assis(m)) { const e = d2(m, q); if (e < b && d2(m, p) < 300 * 300) { b = e; t = m; } }
    // un héros libéré garde ses habitudes : le tireur reste à distance
    const H = q.hero ? HEROES[q.hero] : null, tir = H?.shot, to = w.murs ? chemin(w.murs, q, t ?? p) : t ?? p, l = dist(to, q) || 1, R = t ? MOBS[t.k].r + (tir ? H!.portee * .8 : 20) : 70;
    if (l > R) { q.x += (to.x - q.x) / l * 125 * ALLURE * DT; q.y += (to.y - q.y) / l * 125 * ALLURE * DT; }
    if (w.walk || w.ring || w.murs) bounds(q, w, 8); if (dist(q, p) > (w.walk ? 300 : w.murs ? 420 : 700)) { q.x = p.x + 20; q.y = p.y + 14; }
    if (Math.abs(to.x - q.x) > 3) q.face = to.x > q.x ? 1 : -1;
    if (H) { q.hp = Math.min(q.max, q.hp + q.max * .006 * DT); q.x = Math.max(30, Math.min(SIZE - 30, q.x)); }
    if (t && to === t && tir && l <= R + 20 && q.atk <= 0) { q.atk = H!.cadence; q.swing = .2; const a = Math.atan2(t.y - q.y, t.x - q.x), v = tir === 'fleche' ? 430 : 300; g.shots.push({ id: g.next++, k: tir, x: q.x + Math.cos(a) * 16, y: q.y + Math.sin(a) * 10 - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: H!.portee * 1.15 / v, r: 7, dmg: q.dmg, p: q.p, h: -1, pierce: tir === 'fleche' ? 1 : 0, boom: tir === 'flamme' ? 44 : 0, hits: [], crit: false, slow: 0, big: false }); }
    else if (t && to === t && !tir && l <= R + 6 && q.atk <= 0) { q.atk = H?.cadence ?? .85; q.swing = .2; if (q.geant) { q.atk = 1.05; for (const m of mobsIn(g, t.x, t.y, 58)) hurtMob(g, m, q.dmg, q.p, { kx: m.x - q.x, ky: m.y - q.y, k: 150, h: q.h }); g.ev.push({ e: 'x', k: 'paf', x: Math.round(t.x), y: Math.round(t.y), p: q.p }); } else hurtMob(g, t, q.dmg, q.p, { kx: t.x - q.x, ky: t.y - q.y, k: 50, h: q.h }); }
  }
  const reste = (q: Minion) => q.ttl > 0 && q.hp > 0; for (const q of [...g.minions]) if (q.k && !reste(q)) adieu(g, q);
  g.minions = g.minions.filter(reste);
}
function places(g: Game, w: World): void {
  for (const c of w.places) {
    if (c.k === 'camp' || c.k === 'chateau' || c.k === 'feu') continue;
    const u = g.used[c.id]; if (u === -1) continue; if (u && u > g.t) continue;
    const p = g.players.find((q) => alive(q) && d2(q, c) < (c.k === 'mimique' ? 95 : c.k === 'coffre' ? 52 : 74) ** 2); if (!p) continue;
    const pi = g.players.indexOf(p);
    if (c.k === 'coffre') { g.used[c.id] = -1; ouvreCoffre(g, c.x, c.y, pi); }
    else if (c.k === 'mimique') { g.used[c.id] = -1; const m = addMob(g, 'coffre', c.x, c.y); m.born = .25; g.ev.push({ e: 't', t: 'Le coffre a des jambes !', s: 'info', to: p.id }); }
    else if (c.k === 'source') { if (!g.players.some((q) => d2(q, c) < 200 * 200 && q.heroes.some((h) => h.dead > 0 || h.hp < h.max * .85))) continue; g.used[c.id] = g.t + 80; for (const q of g.players) if (d2(q, c) < 220 * 220) for (const h of q.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max); } g.ev.push({ e: 'x', k: 'source', x: c.x, y: c.y, p: pi }); g.ev.push({ e: 't', t: 'Source de tisane : toute l’équipe est soignée', s: 'bien', to: p.id }); }
    else { g.used[c.id] = g.t + 95; const force = rand(g) < .5; for (const q of g.players) if (d2(q, c) < 220 * 220) for (const h of q.heroes) { if (force) h.bless = 22; else h.haste = 22; } g.ev.push({ e: 'x', k: 'autel', x: c.x, y: c.y, p: pi }); g.ev.push({ e: 't', t: force ? 'Autel : dégâts +25 % pendant 22 s' : 'Autel : attaque 40 % plus vite pendant 22 s', s: 'bien', to: p.id }); }
  }
}
const gagneOr = (g: Game, q: Party, v: number): void => { const or = Math.max(1, paie(g, v * (1 + teamMod(q, 'or')))); q.gold += or; compte(g, q, 'or', or); tresor(g, q, or); };
function pickups(g: Game): void {
  for (const k of g.picks) {
    if (k.sol) { if ((k.sol -= DT) > 0) continue; delete k.sol; }
    if (k.to < 0) { for (let i = 0; i < g.players.length; i++) { const p = g.players[i]; if (alive(p) && d2(p, k) < ((k.k === 'dinde' ? 62 : 88) * (1 + teamMod(p, 'aimant'))) ** 2) { k.to = i; break; } } continue; }
    const p = g.players[k.to], l = dist(p, k) || 1, s = Math.min(l, 400 * DT); k.x += (p.x - k.x) / l * s; k.y += (p.y - k.y) / l * s;
    if (l > 18) continue;
    k.v = -k.v; if (k.k === 'dinde') { for (const q of g.players) compte(g, q, 'dinde'); festin(g, k.to); } g.ev.push({ e: 'x', k: k.k, x: k.x, y: k.y, p: k.to });
    // à plusieurs, tout le monde profite de tout : pas de course au butin
    for (const q of g.players) if (k.k === 'xp') gainXp(g, q, -k.v / (1 + (g.players.length - 1) * .4) * (g.players.length > 1 ? XP_GROUPE : 1)); // plus de monstres à plusieurs, et chacun reçoit tout
       else if (k.k === 'or') gagneOr(g, q, -k.v); else if (q === p) for (const h of q.heroes) healHero(g, h, h.max * .35);
  }
  g.picks = g.picks.filter((k) => k.v > 0);
}

export interface Bilan { d: number; s: number; p: number; /** Monstres vaincus par ce héros */ k?: number }
export interface Result { /** « Bataille de château » : ne compte pas dans le record de survie */ bat?: 1; /** Il a rejoint la partie en cours : à quelle seconde. `t` ne compte que son temps à lui. */ t0?: number; id: string; name: string; t: number; lvl: number; gold: number; kills: number; bosses: number; chests: number; pity: number; fresh: HeroId[]; items: Item[]; team: HeroId[]; best: HeroId | null; cause: string; killer: string; hero: HeroId | null; mal?: MalId; /** Bilan de chaque héros, dans l'ordre de l'équipe : dégâts, soins, attaques parfaites */ bilan?: Bilan[]; /** Contrats après la partie */ contrats?: EtatContrat[]; /** Héros en tenue épique */ epi?: HeroId[]; /** Cran joué, et combien de fois le Maître a été battu */ cran?: number; maitre?: number; /** Compteurs à garder, régions ouvertes pendant la partie, joueurs trop pressés */ faits?: Faits; zones?: RegionId[]; presse?: string[]; /** Monstres vaincus, pour le bestiaire */ betes?: Partial<Record<BeteId, number>>; /** Tombes d'amis vengées */ venges?: number[]; vengeNoms?: string[]; /** Où l'équipe est tombée : la tombe que verront les amis */ ou?: [number, number]; /** « Contre le Maître » : qui le jouait, qui a gagné, héros tombés, cartes jouées, et son or */ mj?: { nom: string; /** Sa tenue : elle dit aussi « il » ou « elle » */ tenue?: string; gagne?: 'heros' | 'maitre'; chutes: number; n: number; or: number } }
export const results = (g: Game): Result[] => g.players.map((p) => ({ id: p.id, name: p.name, t: Math.max(0, Math.round(g.t) - (p.t0 ?? 0)), ...(p.t0 ? { t0: p.t0 } : {}), lvl: p.lvl, gold: p.gold, kills: p.kills, bosses: p.bosses, chests: p.chests, pity: p.pity, fresh: p.fresh, items: p.items, team: p.heroes.map((h) => h.id), best: [...p.heroes].sort((a, b) => b.kills - a.kills)[0]?.id ?? null, cause: g.over?.cause ?? '', killer: g.over?.killer ?? 'abandon', hero: g.over?.hero ?? null, bilan: p.heroes.map((h) => ({ d: Math.round(h.deg ?? 0), s: Math.round(h.soi ?? 0), p: h.parf ?? 0, k: h.kills })), ...(g.mal ? { mal: g.mal } : {}), ...(g.cran ? { cran: g.cran } : {}), ...(g.maitre?.n ? { maitre: g.maitre.n } : {}), ...(p.be ? { betes: p.be } : {}), ...(g.venges?.length ? { venges: g.venges, vengeNoms: (g.tombes ?? []).filter((q) => q.st === 3).map((q) => q.nom) } : {}), ...(g.mj ? { mj: { nom: g.mj.name, tenue: g.mj.tenue, gagne: g.mj.gagne, chutes: g.mj.chutes, n: g.mj.n, or: orMaitre(g) } } : g.over && g.over.killer !== 'abandon' ? { ou: lieuChute(g, p) } : {}), ...(p.fa && Object.keys(p.fa).length ? { faits: p.fa } : {}), ...(p.zn?.length ? { zones: p.zn } : {}), ...(g.presse ? { presse: g.presse } : {}), ...(p.ct?.length ? { contrats: p.ct } : {}), ...(p.heroes.some((h) => h.epi) ? { epi: p.heroes.filter((h) => h.epi).map((h) => h.id) } : {}) }));

