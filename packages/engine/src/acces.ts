// Ce qui s'ouvre en jouant : les régions, ce que le jeu retient d'une partie à l'autre, et le prix à payer quand on est pressé.
import { d2, type Game, type Party } from './game';
import { SIZE } from './map';
import { DUO_IDS, cleDuo } from './duoliste';
import { HEROES, MOBS, SECRETS, type HeroId, type MobId } from './data';
import { dit } from './repliques';
import { REGION_IDS, regionDe, type RegionId } from './regions';

/** Compteurs gardés d'une partie à l'autre : les monstres dont on se souvient, et ce qu'il faut pour les héros secrets */
export const SUIVIS: MobId[] = ['balourd', 'lichen', 'roiescargot', 'roilapin', 'dragon', 'moine', 'ombre', 'garou', 'barriere', 'auteur', 'eteignoir', 'maitre', 'papy'];
/** Les grands boss des cartes. Trois différents, et la montagne du Dragon s'ouvre ; chacun de ceux qu'on a battus y donne un coup de main. */
export const GARDIENS: MobId[] = ['lichen', 'garou', 'barriere', 'auteur', 'eteignoir'], GARDIENS_N = 3;
export const gardiens = (f: Faits = {}): number => GARDIENS.filter((k) => (f[k] ?? 0) >= 1).length;
export const FAITS: string[] = [...new Set([...SUIVIS, ...SECRETS.flatMap((h) => HEROES[h].faut!.map(([k]) => k)), ...DUO_IDS.map(cleDuo)])];
export type Faits = Record<string, number>;
/** Un indice par héros qui ne se trouve pas dans les coffres. Jamais la réponse. */
export const INDICES: Partial<Record<HeroId, string>> = {
  demoniste: 'Il travaille pour un démon qui attire les mouches. Un très mauvais patron.', cuisiniere: 'Quelqu’un tient un barbecue sous un volcan. Elle attend qu’il ferme.', automate: 'Il attend au fond d’une mine, derrière un très gros maladroit.', bibliothecaire: 'Elle range des livres sous terre. Un moine boit son café juste à côté. Bruyamment.', mime: '(il mime une toile. Puis une très grosse mamie.)',
  vampire: 'Son cabinet ouvre quand les tavernes ferment.', touriste: 'Là-haut, quelqu’un adore les dessins dans les champs.', mouton: 'Dans la meute, il y en a un qui bêle.', aventurier: 'Il visite tous les vieux couloirs. Il a perdu un chapeau dans chacun.', barbare: 'Il prend des cours chez un garde violet.', ecchymose: 'Ses collègues tombent. Lui prend des notes.', faucheuse: 'Elle aime les équipes qui se relèvent. Surtout quand elles retombent.', prince: 'Une mère n’oublie pas qui a ramené son petit.',
  soleil: 'Après la neige, le beau temps. Après beaucoup de neige, elle.', lune: 'Elle ne sort que si on éteint vraiment tout.', cavalier: 'Il cherche quelqu’un pour faire le tour du propriétaire. Au galop.', paysan: 'Il compte les escargots dans ses salades. Il n’en peut plus.', roi: 'Il ne reçoit que ceux qui ont corrigé plus prétentieux que lui. Plusieurs fois.', arcaniste: 'Il a prêté ses dés à un grand roux. Il aimerait les revoir.', fee: 'Elle admire les gens qui ne font rien. Vraiment rien.', porteur: 'Il passe derrière vous et fouille les coffres. Un jour, il n’a plus rien trouvé.', armoire: 'Son cousin mord quand on l’ouvre. Lui, il range.', tatane: 'Frère Tisane a un frère. Il en parle seulement quand il est débordé.', ombeline: 'Elle gratte aux portes. Plus on la chasse, plus elle revient.',
  ogre: 'Quelqu’un finit les restes de Tallina. Encore faut-il qu’il en reste.', anna: 'Elle passe un jour sur deux. Hier, surtout. Revenez demain, elle y était.', elfe: 'Les pigeons le réveillent. Il leur en veut depuis dix mille ans.', pierre: 'Les gargouilles sont ses cousines. Il ne les supporte pas.', pirate: 'Il flaire l’or de loin. Surtout quand tout est dans la même poche.', momie: 'Des tombes bougent. Quelqu’un, dedans, cherche la sortie.', voyante: 'Elle aime ceux qui tombent toujours au bon moment. Toute la soirée, si possible.', marionnette: 'Elle ne supporte pas les cages. Ça coupe les fils.', chatpitre: 'Un chien qui parle latin l’agace. Il attend de voir combien de temps ça dure.', gouteur: 'Quelqu’un croque dans vos dindes avant vous. Suivez la trace de dents.', sirene: 'Il demande aux manchots le chemin de la mer. Ils sont en retard, aucun ne répond.', maillard: 'Fléchette a un cousin. Il vise encore plus mal. Elle en est ravie, et elle le montre.',
};
/** Ce qu'il faut pour ce héros est fait ? */
export const merite = (h: HeroId, f: Faits = {}): boolean => !!HEROES[h].faut?.every(([k, n]) => (f[k] ?? 0) >= n);
/** Tard la nuit, à l'heure de Paris : de 23 h à 1 h. Temps à jouer pendant ces heures-là, en secondes. */
export const TARD = 180, tard = (min: number): boolean => { const m = ((min % 1440) + 1440) % 1440; return m >= 1380 || m < 60; };
/** Minutes depuis minuit à Paris. Le moteur ne lit pas l'heure : c'est l'appelant qui la donne au départ. */
export const minuteParis = (d: Date): number => { const [h, m] = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).filter((x) => x.type === 'hour' || x.type === 'minute').map((x) => Number(x.value)); return h * 60 + m; };
/** Tours à faire dans le même sens, sans s'éloigner, pour dessiner un beau rond ; chutes de ses propres héros à atteindre dans une partie, moins quand on en mène un ou deux */
export const TOURS = 6, CHUTES = 15, chutesDe = (n: number): number => Math.min(CHUTES, 5 * n);
/** Pour les héros de la 1.18, dans une seule partie : lions vaincus, coffres ouverts, vie rendue par Frère Tisane, secondes dans la nuit noire, secondes sans bouger, et temps pour toucher les quatre bords de la carte */
export const LIONS = 10, PILLAGE = 12, TISANES = 5000, NUIT_NOIRE = 480, IMMOBILE = 45, TOUR = 240;
/** Pour ceux de la 1.28, dans une seule partie : dindes ramassées par l'équipe de Tallina, or ramassé, attaques parfaites, et temps tenu avec Sieur Canin */
export const RESTES = 5, MAGOT = 1500, PARFAITES = 100, NICHE = 480;
/** Temps à tenir, en secondes, pour que la montagne s'ouvre */
export const TENIR = 600;
/** Vie, dégâts et soins en moins, pour tout le monde, quand un joueur n'a pas ouvert la région */
export const MALUS = .2;
export interface Cle { texte: string; blague: string; ok: (record: number, f: Faits) => boolean }
/** Ce qu'il faut avoir fait pour partir dans une région */
export const CLES: Partial<Record<RegionId, Cle>> = {
  sommet: { texte: 'Bats trois de ces cinq boss pour l’ouvrir : Arthrose, Jean-Loup Garou, Dame Barrière, l’Auteur, l’Éteignoir. En plusieurs parties, si tu veux.', blague: 'On y monte à la fin. C’est écrit à la fin.', ok: (_r, f) => gardiens(f) >= GARDIENS_N },
  montagne: { texte: 'Tiens 10 minutes dans une partie pour l’ouvrir.', blague: 'Le guide de montagne ne prend que les gens qui reviennent.', ok: (r) => r >= TENIR },
  trone: { texte: 'Bats le Balourd, au fond de la Mine de Rien, pour l’ouvrir.', blague: 'La clé du trône est dans sa poche. Il l’a oublié.', ok: (_r, f) => (f.balourd ?? 0) >= 1 },
  archives: { texte: 'Bats Dom Robusta, au fond de la Bibliothèque interdite, pour l’ouvrir.', blague: 'Il a la clé des Archives. Il remue son café avec.', ok: (_r, f) => (f.moine ?? 0) >= 1 },
  bois: { texte: 'Chasse l’Ombre une fois, la nuit, à Sainte-Méfiance, pour l’ouvrir.', blague: 'Elle connaît le chemin. Elle vient de là.', ok: (_r, f) => (f.ombre ?? 0) >= 1 },
  convoi: { texte: 'Bats le Roi Escargot trois fois pour l’ouvrir. En plusieurs parties, si tu veux.', blague: 'Sa tante a entendu parler de vous. Trois fois.', ok: (_r, f) => (f.roiescargot ?? 0) >= 3 },
  village: { texte: 'Bats le Roi Escargot, Sa Majesté Lapin et le Dragon pour l’ouvrir. En plusieurs parties, si tu veux.', blague: 'Le village n’ouvre qu’aux gens recommandés. Par trois boss, au moins.', ok: (_r, f) => (['roiescargot', 'roilapin', 'dragon'] as const).every((k) => (f[k] ?? 0) >= 1) },
};
export const ouvertes = (record: number, f: Faits = {}): RegionId[] => REGION_IDS.filter((k) => CLES[k]?.ok(record, f) ?? true);

/** « Sieur Gisèle n'a pas encore débloqué cette zone. Vous êtes bien pressés. » */
export const presseTexte = (noms: string[]): string => {
  const l = noms.map((n) => `Sieur ${n}`), qui = l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0];
  return `${qui} n’${l.length > 1 ? 'ont' : 'a'} pas encore débloqué cette zone. Vous êtes bien pressés.`;
};
export const presseEffet = `Vie, dégâts et soins de tout le monde : −${MALUS * 100} %.`;

/** Au départ : qui n'a pas ouvert cette région ? */
export function presses(g: Game, setups: { name: string; zones?: RegionId[]; guide?: boolean }[]): void {
  const r = regionDe(g.seed), l = setups.filter((p) => p.zones && !p.guide && !p.zones.includes(r)).map((p) => p.name); if (!l.length) return;
  g.presse = l; for (const p of g.players) p.malus = 1 - MALUS;
}
function ouvre(g: Game, p: Party): void {
  for (const h of SECRETS) if (!p.owned.includes(h) && merite(h, p.fa)) { p.owned.push(h); p.fresh.push(h); g.ev.push({ e: 'coffre', to: p.id, quoi: 'neuf', hero: h, or: 0 }); dit(g, 'coffre', g.players.indexOf(p)); }
  if (!p.zo) return; for (const k of ouvertes(Math.floor(g.t) - (p.t0 ?? 0), p.fa)) if (!p.zo.includes(k)) { p.zo.push(k); (p.zn ??= []).push(k); g.ev.push({ e: 't', t: 'Tu peux y partir dès la prochaine partie.', s: 'evt', k: `zone:${k}`, to: p.id }); }
}
/** Un fait à retenir vient d'arriver. Il compte pour le joueur `pi` seul, ou pour toutes les équipes présentes quand elles l'ont fait ensemble. */
export function retient(g: Game, k: string, n = 1, pi?: number): void { if (FAITS.includes(k)) for (const p of pi === undefined ? g.players : [g.players[pi]]) { (p.fa ??= {})[k] = (p.fa[k] ?? 0) + n; ouvre(g, p); } }
/** Un fait qui ne compte qu'une fois par partie et par joueur */
function unefois(g: Game, k: string, p: Party): void { const l = (p.dej ??= []); if (l.includes(k)) return; l.push(k); retient(g, k, 1, g.players.indexOf(p)); }
/** Boss, gardien de donjon et Ombre du village : on les bat ensemble, ils comptent pour tous. Le reste compte pour celui qui a porté le dernier coup. */
const ENSEMBLE = (k: MobId): boolean => !!MOBS[k].boss || k === 'gardien' || k === 'ombre';
/** Un ennemi est tombé sous les coups du joueur `pi` (−1 : personne en particulier) */
export function abattu(g: Game, k: MobId, pi: number): void {
  if (ENSEMBLE(k)) return retient(g, k); const p = g.players[pi]; if (!p) return;
  retient(g, k, 1, pi); if (k === 'lion' && (p.lions = (p.lions ?? 0) + 1) >= LIONS) unefois(g, 'lions', p);
}
/** Il ne bouge plus, alors que des ennemis sont là. Ou il fait le tour de la carte, d'un bord à l'autre. */
function manies(g: Game, p: Party): void {
  const debout = p.on && p.heroes.some((h) => h.dead <= 0); p.imm = debout && Math.hypot(p.ix, p.iy) < .1 ? (p.imm ?? 0) + 1 / 30 : 0;
  if (p.imm >= IMMOBILE && g.mobs.some((m) => m.hp > 0 && m.born <= 0 && d2(m, p) < 420 * 420)) unefois(g, 'immobile', p);
  if (g.lieu || !debout) return; const M = 95, b = [p.x < M, p.x > SIZE - M, p.y < M + 20, p.y > SIZE - M]; if (!b.some(Boolean)) return;
  const l = (p.bords ??= [-1, -1, -1, -1]); b.forEach((v, i) => { if (v) l[i] = g.t; }); if (l.every((t) => t >= 0 && g.t - t < TOUR)) unefois(g, 'quatrebords', p);
}
/** Il tourne en rond dans l'herbe, toujours dans le même sens. Vu de très haut, c'est un dessin. */
function ronde(g: Game, p: Party): void {
  if (g.lieu || regionDe(g.seed) !== 'plaine' || p.owned.includes('touriste')) return; const r = p.ron, l = Math.hypot(p.ix, p.iy);
  if (l < .3) { if (r && (r.t += 1 / 30) > 2) delete p.ron; return; } const a = Math.atan2(p.iy, p.ix);
  if (!r || Math.hypot(p.x - r.x, p.y - r.y) > 440) { p.ron = { a, s: 0, v: 0, t: 0, x: p.x, y: p.y }; return; }
  r.t = 0; const d = Math.atan2(Math.sin(a - r.a), Math.cos(a - r.a)); r.a = a; if (!d) return; if (d * r.s < 0) { r.v -= Math.abs(d); if (r.v < -1.2) { delete p.ron; return; } } else r.v = Math.min(0, r.v + Math.abs(d));
  r.s += d; if (Math.abs(r.s) >= TOURS * 6.283) { delete p.ron; retient(g, 'cercle', 1, g.players.indexOf(p)); }
}
/** À chaque pas : les ronds dans l'herbe. Une fois par seconde : le temps tenu, l'heure qu'il est, et les héros tombés. */
export function acces(g: Game): void {
  for (const p of g.players) { ronde(g, p); manies(g, p); } if (Math.floor(g.t) === Math.floor(g.t - 1 / 30)) return;
  if (g.mn !== undefined && tard(g.mn + g.t / 60)) { g.nuit = (g.nuit ?? 0) + 1; if (g.nuit === TARD) retient(g, 'nuit'); }
  for (const p of g.players) { if ((p.nch ?? 0) >= chutesDe(p.heroes.length)) unefois(g, 'carnet', p); if (g.mal === 'nuit' && g.t - (p.t0 ?? 0) >= NUIT_NOIRE) unefois(g, 'nuitnoire', p); if (p.chests >= PILLAGE) unefois(g, 'pillage', p); if (p.heroes.some((h) => h.id === 'pretre' && (h.soi ?? 0) >= TISANES)) unefois(g, 'tisanes', p); if (p.gold >= MAGOT) unefois(g, 'magot', p); if (p.heroes.reduce((a, h) => a + (h.parf ?? 0), 0) >= PARFAITES) unefois(g, 'parfaites', p); if (g.t - (p.t0 ?? 0) >= NICHE && p.heroes.some((h) => h.id === 'canin')) unefois(g, 'chienetchat', p); ouvre(g, p); }
}
/** Une dinde ramassée : quelqu'un la goûte avant, et quelqu'un d'autre finit les restes de Tallina */
export function festin(g: Game, pi: number): void { const p = g.players[pi]; retient(g, 'dinde', 1, pi); if (p.heroes.some((h) => h.id === 'cuisiniere') && (p.dindes = (p.dindes ?? 0) + 1) >= RESTES) unefois(g, 'dindes', p); }
