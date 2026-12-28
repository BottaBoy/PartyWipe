// « Contre le Maître » : un joueur tient l'encrier et pose les ennuis, les autres essaient d'y survivre. À huit minutes, il sort de derrière son paravent.
import { ALLURE, MOBS, type MobId } from './data';
import { coupsA } from './courbe';
import { DT, addMob, dist, end, healHero, strike, tue, zone, type Game, type Mob } from './game';
import { resteOmbres, simple } from './ombres';
import { age, annonce, chose, coin, find, fx, pluie, up } from './events';
import { boules, couloir, embrase, maitre, pluieDes } from './maitre';
import { SIZE } from './map';
import { REGIONS, poidsDe, regionDe, type RegionId } from './regions';
import { disent } from './repliques';
import { between, pick, rand } from './rng';
import { feminine, tenueSure } from './tenue';

/** L'aventure, puis le duel. Le paravent apparaît un peu avant. */
export const MJ_DUREE = 480, MJ_PARAVENT = 14;
/** Là où l'on peut jouer ce mode : pas de scénario qui tourne tout seul */
export const MJ_REGIONS: RegionId[] = ['plaine', 'montagne'];
/** Monstres qui viennent tout seuls, par rapport à une partie normale */
export const MJ_FOULE = .5;
/** Il a passé huit minutes assis : il est un peu moins solide que celui des longues parties */
export const MJ_VIE = .7;
export type CarteId = 'bande' | 'meute' | 'costaud' | 'boss' | 'piege' | 'confiture' | 'couloir' | 'nuit' | 'zele' | 'de';
export interface CarteM { nom: string; cout: number; /** Secondes avant de la rejouer */ rec: number; /** Elle s'ouvre après ce temps de partie, en secondes */ ouvre?: number; /** Se pose sur la carte, au moins à cette distance des héros */ pose?: number; effet: string; blague: string }
export const CARTES: Record<CarteId, CarteM> = {
  bande: { nom: 'Bande', cout: 12, rec: 1.5, pose: 240, effet: 'Un groupe de monstres, là où tu veux.', blague: 'Ils étaient déjà là. Si, si.' },
  meute: { nom: 'Meute', cout: 20, rec: 9, pose: 280, effet: 'Quelques monstres très rapides, et fragiles.', blague: 'On leur a dit qu’il restait du gâteau.' },
  costaud: { nom: 'Costaud', cout: 34, rec: 12, pose: 270, effet: 'Un gros. Un seul suffit, en général.', blague: 'Il demande où est le buffet.' },
  boss: { nom: 'Boss', cout: 80, rec: 95, pose: 330, effet: 'Un boss du château. Un seul à la fois.', blague: 'Il a son propre fauteuil derrière le paravent.' },
  piege: { nom: 'Piège', cout: 9, rec: .9, pose: 0, effet: 'Un cercle rouge, puis ça tombe.', blague: 'Page 12. Personne ne lit la page 12.' },
  confiture: { nom: 'Confiture', cout: 14, rec: 7, pose: 0, ouvre: 120, effet: 'Une grande flaque collante. Les héros y marchent deux fois moins vite.', blague: 'Mûre sauvage. Très sauvage.' },
  couloir: { nom: 'Couloir', cout: 24, rec: 10, pose: 0, ouvre: 240, effet: 'Deux couloirs en croix. Ceux qui restent dedans prennent cher.', blague: 'Vous êtes dans un couloir. Il est piégé.' },
  nuit: { nom: 'Bougie soufflée', cout: 20, rec: 40, effet: 'Les héros ne voient plus loin, 12 secondes.', blague: 'Pour l’ambiance.' },
  zele: { nom: 'Potion de zèle', cout: 16, rec: 28, effet: 'Tous les monstres vont plus vite, 8 secondes.', blague: 'Goût groseille. Et heures supplémentaires.' },
  de: { nom: 'Le dé', cout: 0, rec: 42, effet: 'Gratuit. Plus il fait haut, plus ça fait mal. Un 1 aide les héros.', blague: 'Il n’est pas pipé. Il est vexé.' },
};
export const CARTE_IDS = Object.keys(CARTES) as CarteId[];
export const ENCRE_MAX = 100;
/** Celui qui tient l'encrier. x, y : ce qu'il regarde. ix, iy : son joystick pendant le duel. */
export interface Mj {
  id: string; name: string; on: boolean; encre: number; rec: Record<CarteId, number>; suite: { bande: MobId; meute: MobId; costaud: MobId; boss: MobId }; x: number; y: number; ix: number; iy: number;
  /** 0 : l'aventure, 1 : le paravent est là, 2 : le duel */ ph: 0 | 1 | 2; /** Le Maître sur la carte */ m: number; /** Il a demandé le dé */ jet?: boolean; /** Secondes de nuit et de zèle */ nuit: number; zele: number; /** Couloirs du dé, prêts à partir */ arme?: number; /** Ceux de la carte « Couloir » */ croix?: number; /** Sa tenue et celle du paravent */ tenue: string; /** Dernier dé lancé */ de?: number;
  /** Cartes jouées, héros tombés, coffres déjà donnés par ses boss */ n: number; chutes: number; prix: number; gagne?: 'heros' | 'maitre'; /** Prochaine idée, quand le jeu joue à sa place */ idee: number;
}
/** Prix des vainqueurs, pour chaque équipe */
export const PRIME_HEROS = 60;
/** L'or du Maître : il n'a pas de monstres à fouiller, il touche sa part de ce que les équipes ont ramassé. Plus s'il gagne. */
export const orMaitre = (g: Game): number => { const M = g.mj!; return Math.round(g.players.reduce((a, p) => a + p.gold, 0) / Math.max(1, g.players.length) * (M.gagne === 'maitre' ? 1.1 : .75)); };

const enBande = (g: Game): MobId[] => Object.values(MOBS).filter((d) => !d.solide && !d.semi && !d.boss && poidsDe(regionDe(g.seed), d.id) > 0 && d.depuis <= age(g) + 30).map((d) => d.id);
const gros = (g: Game): MobId[] => { const l = REGIONS[regionDe(g.seed)].semis, ok = l.filter((k) => MOBS[k].depuis <= age(g) + 60); return ok.length ? ok : l.slice(0, 1); };
/** Les plus rapides du coin */
const vifs = (g: Game): MobId[] => enBande(g).filter((k) => MOBS[k].pv < 60).sort((a, b) => MOBS[b].vitesse - MOBS[a].vitesse).slice(0, 2);
export const MEUTE_VITE = 1.75;
const enMeute = (g: Game): number => 4 + Math.min(3, g.players.length - 1) + (g.t > 240 ? 2 : 0);
/** Une autre sorte que la dernière, s'il y en a une */
const autre = (g: Game, l: MobId[], sauf?: MobId): MobId => pick(g, l.length > 1 ? l.filter((k) => k !== sauf) : l);
/** Combien ils sont : beaucoup de petits, ou quelques durs */
export const nombre = (g: Game, k: MobId): number => { const d = MOBS[k]; return Math.max(3, Math.min(9, Math.round(560 / (d.pv + 5 * d.degats)))) + Math.min(3, g.players.length - 1); };
/** Au début, certaines cartes attendent leur heure */
const DEPART: Partial<Record<CarteId, number>> = { meute: 45, costaud: 20, boss: 100, nuit: 25, zele: 15, de: 30 };
export function ouvreTable(g: Game, id: string, name: string, tenue?: unknown): Mj {
  const p = g.players[0]; g.mj = { id, name, on: true, encre: 30, rec: Object.fromEntries(CARTE_IDS.map((k) => [k, CARTES[k].ouvre ?? DEPART[k] ?? 0])) as Record<CarteId, number>, tenue: tenueSure(tenue), suite: { bande: 'escargot', meute: 'lapin', costaud: 'noir', boss: 'dragon' }, x: p.x, y: p.y, ix: 0, iy: 0, ph: 0, m: 0, nuit: 0, zele: 0, n: 0, chutes: 0, prix: 0, idee: 6 };
  g.mj.suite = { bande: pick(g, enBande(g)), meute: pick(g, vifs(g)), costaud: pick(g, gros(g)), boss: simple(g) ? 'petiteombre' : pick(g, REGIONS[regionDe(g.seed)].bosses) }; return g.mj;
}
/** Le temps presse la plume : l'encre coule deux fois et demie plus vite à la fin qu'au début */
export const pressee = (t: number): number => { const x = Math.min(1, t / MJ_DUREE); return 1 + .6 * x + .9 * x * x; };
/** Seul contre une seule équipe, il a une plume de plus. Dégâts et taille des pièges, en multiple de ce qu'ils étaient. */
export const SEUL_MJ = 1.2, PIEGE_D = 1.5, PIEGE_R = 1.1;
/** Encre par seconde : plus il y a de héros en face, plus la partie avance, plus elle coule. Pendant le duel, il a les mains prises. */
export const encreA = (g: Game): number => { const n = g.players.reduce((a, p) => a + p.heroes.length, 0); const t = g.players.length; return (.2 + .29 * n + .42 * (t - 1) + .2 * Math.max(0, t - 2)) * pressee(g.t) * (t === 1 ? SEUL_MJ : 1) * (g.mj?.ph === 2 ? .24 : 1); };
/** Pourquoi cette carte ne part pas ; vide, elle part */
export function refus(g: Game, k: CarteId): string {
  const M = g.mj!, c = CARTES[k]; if (g.over || !c) return 'non'; if (k === 'boss' && (M.ph || (simple(g) ? resteOmbres(g) > 0 : g.mobs.some((m) => m.hp > 0 && MOBS[m.k].boss)))) return 'Un seul boss à la fois.'; if (k === 'de' && M.ph === 2) return 'non';
  if (M.rec[k] > 0) return g.t < (c.ouvre ?? 0) ? 'Pas encore ouverte.' : 'Pas encore prête.'; if (M.encre < c.cout) return 'Plus assez d’encre.'; if ((k === 'bande' || k === 'meute' || k === 'costaud') && g.mobs.length > 118) return 'La table est pleine de monstres.'; return '';
}
/** Trop près des héros, on recule : personne n'apparaît sur leurs pieds */
export function recule(g: Game, x: number, y: number, r: number): { x: number; y: number } {
  const borne = (v: number) => Math.max(70, Math.min(SIZE - 70, v)); x = borne(x); y = borne(y); if (!r) return { x, y };
  for (let i = 0; i < 9; i++) { let pire: { x: number; y: number } | null = null, d = r; for (const p of g.players) for (const h of p.heroes) if (h.dead <= 0) { const q = dist(h, { x, y }); if (q < d) { d = q; pire = h; } } if (!pire) break; const a = d > 1 ? Math.atan2(y - pire.y, x - pire.x) + i * .35 : rand(g) * 6.283; x = borne(pire.x + Math.cos(a) * (r + 6)); y = borne(pire.y + Math.sin(a) * (r + 6)); }
  return { x, y };
}
/** Sa main : ce qui frappe au nom du Maître quand il n'est pas sur la carte */
const main = (g: Game, x: number, y: number, k = 24): Mob => ({ id: -7, k: 'maitre', x, y, hp: 1, max: 1, dmg: k * coupsA(age(g) / 60) } as Mob);
/** Dans la confiture, on marche à cette vitesse */
const COLLE = .45;
const VUS = ['Un ? La table a bougé.', 'Un. On va dire que c’était pour rire.', 'Un. Le dé est rond, ou quoi ?'];
/** Joue une carte. Vrai : elle est partie. */
export function joueCarte(g: Game, k: CarteId, x = 0, y = 0): boolean {
  const M = g.mj; if (!M || !CARTES[k] || !Number.isFinite(x) || !Number.isFinite(y) || refus(g, k)) return false; const c = CARTES[k], act = up(g); if (!act.length) return false; M.encre -= c.cout; M.rec[k] = c.rec; M.n++;
  const q = c.pose === undefined ? { x: 0, y: 0 } : recule(g, x, y, c.pose);
  if (k === 'bande') { const e = M.suite.bande, n = nombre(g, e), R = 26 + n * 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283, m = addMob(g, e, q.x + Math.cos(a) * R, q.y + Math.sin(a) * R * .8, i === 0 && g.t > 150 && rand(g) < .22); m.born = .8; } fx(g, 'releve', q.x, q.y); M.suite.bande = autre(g, enBande(g), e); }
  else if (k === 'meute') { const e = M.suite.meute, n = enMeute(g); for (let i = 0; i < n; i++) { const a = i / n * 6.283, m = addMob(g, e, q.x + Math.cos(a) * 46, q.y + Math.sin(a) * 36); m.vite = MEUTE_VITE; m.hp = m.max = Math.max(1, Math.round(m.max * .6)); m.born = .7; } fx(g, 'releve', q.x, q.y); M.suite.meute = autre(g, vifs(g), e); }
  else if (k === 'costaud') { const e = M.suite.costaud, m = addMob(g, e, q.x, q.y); m.born = 1; fx(g, 'releve', q.x, q.y); M.suite.costaud = autre(g, gros(g), e); }
  else if (k === 'boss' && simple(g)) { const n = 9 + 3 * (g.players.length - 1); for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = 40 + (i % 2) * 34; addMob(g, 'petiteombre', q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * .8).born = .8; } fx(g, 'paravent', q.x, q.y); g.ev.push({ e: 't', t: 'Une bande de petites ombres sort de derrière le paravent !', s: 'boss' }); disent(g, 'boss'); } // ici, pas de boss du château
  else if (k === 'boss') { const e = M.suite.boss; addMob(g, e, q.x, q.y); fx(g, 'paravent', q.x, q.y); g.ev.push({ e: 't', t: `${MOBS[e].nom} ${REGIONS[regionDe(g.seed)].sortie} !`, s: 'boss' }); disent(g, 'boss'); M.suite.boss = autre(g, REGIONS[regionDe(g.seed)].bosses, e); }
  else if (k === 'piege') { zone(g, { k: 'alerte', x: q.x, y: q.y, r: Math.round(92 * PIEGE_R), dur: 1.35, dmg: main(g, 0, 0).dmg * 1.15 * PIEGE_D, foe: true, mob: -7, w: 1 }); fx(g, 'dechute', q.x, q.y, 135); }
  else if (k === 'confiture') { zone(g, { k: 'confiture', x: q.x, y: q.y, r: Math.round(150 * PIEGE_R), dur: 9, foe: true, mob: -7 }); fx(g, 'pose', q.x, q.y); }
  else if (k === 'couloir') { M.croix = 1.5; for (const a of [0, Math.PI / 2]) zone(g, { k: 'ligne', x: q.x - Math.cos(a) * 380, y: q.y - Math.sin(a) * 380, r: 760, w: Math.round(42 * PIEGE_R), a, dur: 1.5, foe: true, mob: -8 }); }
  else if (k === 'nuit') { M.nuit = 12; annonce(g, 'mj:nuit', feminine(M.tenue) ? 'On n’y voit plus rien. La Maîtresse du Donjon dit que c’est pour l’ambiance.' : 'On n’y voit plus rien. Le Maître dit que c’est pour l’ambiance.'); }
  else if (k === 'zele') { M.zele = 8; annonce(g, 'mj:zele', 'Les monstres ont bu quelque chose. Ils courent.'); }
  else lanceDe(g);
  return true;
}
/** Ce que donne une face, en clair : pendant l'aventure, puis pendant le duel. `bon` : c'est bon pour les héros. */
export function effetDe(n: number, duel: boolean): { nom: string; effet: string; bon?: true } {
  if (n <= 1) return duel ? { nom: 'Tu trébuches', effet: 'Tu es à terre quatre secondes, et tu prends plus de dégâts.', bon: true } : { nom: 'Raté', effet: 'Les héros se soignent, et ramassent des pièces.', bon: true };
  if (n >= 20) return { nom: 'Réussite critique', effet: 'Des couloirs piégés et une boule de feu sur chaque équipe.' };
  if (!duel) return n < 8 ? { nom: 'Pluie de dés', effet: 'Cinq dés tombent autour de chaque équipe.' } : n < 14 ? { nom: 'Rencontre au hasard', effet: 'Un groupe de monstres arrive près de chaque équipe.' } : { nom: 'Boule de feu', effet: 'Un grand cercle de feu tombe sur chaque équipe.' };
  return n >= 17 ? { nom: 'Boule de feu', effet: 'Un grand cercle de feu tombe sur chaque équipe.' } : n >= 13 ? { nom: 'Coup de règlement', effet: 'Le gros livre s’abat devant toi.' } : n >= 9 ? { nom: 'Couloirs piégés', effet: 'Cinq traits de feu passent sur les héros.' } : n >= 6 ? { nom: 'Rencontre au hasard', effet: 'Des monstres sortent tout autour de toi.' } : { nom: 'Pluie de dés', effet: 'Cinq dés tombent autour de chaque équipe.' };
}
/** Le grand dé, au-dessus de la carte : il décide pour lui */
function lanceDe(g: Game): void {
  const M = g.mj!, n = 1 + Math.floor(rand(g) * 20), p = pick(g, up(g)); fx(g, 'de', p.x, p.y - 150, n); M.de = n; const dit = (t: string) => annonce(g, `mj:de:${n}`, t);
  if (n === 1) { for (const q of g.players) for (const h of q.heroes) if (h.dead <= 0) healHero(g, h, h.max * .3); pluie(g, p.x, p.y, 10, 3, 2, 90); dit(`${pick(g, VUS)} Les héros se soignent.`); return; }
  if (n < 8) { pluieDes(g, main(g, p.x, p.y, 21), 5, 57, 1.35, 1); dit('Il pleut des dés. Petits, mais pointus.'); return; }
  if (n < 14) { const e = pick(g, enBande(g)); for (const q of up(g)) { const c = recule(g, q.x + between(g, -330, 330), q.y + between(g, -260, 260), 240), nb = nombre(g, e); for (let i = 0; i < nb; i++) addMob(g, e, c.x + Math.cos(i / nb * 6.283) * 60, c.y + Math.sin(i / nb * 6.283) * 46).born = .8; fx(g, 'releve', c.x, c.y); } dit('Une rencontre, tout à fait au hasard.'); return; }
  if (n < 20) { boules(g, main(g, p.x, p.y, 21), 140); dit('Boule de feu. Classique.'); return; }
  couloir(g, main(g, p.x, p.y)); boules(g, main(g, p.x, p.y, 21), 92); M.arme = 1.4; dit('Vingt ! Réussite critique. Pour lui.');
}
/** Un pas du mode : l'encre, les recharges, l'heure du duel */
export function tableStep(g: Game): void {
  const M = g.mj!; M.encre = Math.min(ENCRE_MAX, M.encre + encreA(g) * DT); for (const k of CARTE_IDS) M.rec[k] = Math.max(0, M.rec[k] - DT); M.nuit = Math.max(0, M.nuit - DT); M.zele = Math.max(0, M.zele - DT);
  if (M.arme !== undefined && (M.arme -= DT) <= 0) { M.arme = undefined; embrase(g, main(g, 0, 0)); g.zones = g.zones.filter((z) => z.mob !== -7 || z.k !== 'ligne'); }
  if (M.croix !== undefined && (M.croix -= DT) <= 0) { M.croix = undefined; embrase(g, { ...main(g, 0, 0, 27 * PIEGE_D), id: -8 } as Mob); g.zones = g.zones.filter((z) => z.mob !== -8); }
  const colle = g.zones.filter((z) => z.k === 'confiture' && z.t > .5); for (const p of g.players) if (colle.some((z) => dist(p, z) < z.r)) p.lent = COLLE; else if (p.lent === COLLE) delete p.lent;
  if (!M.on) joueMaitre(g);
  if (M.ph === 0 && g.t >= MJ_DUREE - MJ_PARAVENT && up(g).length) { const q = coin(g, pick(g, up(g)), 250, 310, 90); M.ph = 1; chose(g, 'paravent', q.x, q.y); fx(g, 'paravent', q.x, q.y); annonce(g, 'paravent', `Le paravent violet s’ouvre. ${M.name} range ses crayons et se lève.`); }
  if (M.ph === 1 && g.t >= MJ_DUREE && up(g).length) {
    const v = find(g, 'paravent'); g.choses = (g.choses ?? []).filter((c) => c.k !== 'paravent'); const c = v && up(g).some((p) => dist(p, v) < 620) ? v : coin(g, pick(g, up(g)), 250, 310, 70), m = addMob(g, 'maitre', c.x, c.y); m.hp = m.max = Math.round(m.max * (MJ_VIE + .1 * Math.max(0, Math.min(3, g.players.length - 2)) - (g.players.reduce((n, p) => n + p.heroes.length, 0) < 4 ? .15 : 0))); m.stT = 2.4; m.born = 1.1; M.ph = 2; M.m = m.id; M.x = c.x; M.y = c.y; M.jet = undefined;
    fx(g, 'paravent', c.x, c.y); annonce(g, 'maitre', feminine(M.tenue) ? `${M.name} joue en personne. Battez-la, et la partie est gagnée !` : `${M.name} joue en personne. Battez-le, et la partie est gagnée !`); disent(g, 'boss');
  }
}
/** Pendant le duel : le joueur le fait marcher et lance le dé. Sinon il se débrouille tout seul. */
export function maitreJoue(g: Game, m: Mob, l: number, frappe: number): boolean {
  const M = g.mj!; if (!M.on) return maitre(g, m, l); const libre = !m.st, veut = libre && (!!M.jet || m.stT < -5); if (maitre(g, m, l, veut)) { M.jet = undefined; M.x = m.x; M.y = m.y; return true; } if (m.stT <= 0 && l > 460) M.jet = undefined;
  const v = MOBS.maitre.vitesse * ALLURE * 1.45 * (m.slow > 0 ? .6 : 1); m.x += M.ix * v * DT; m.y += M.iy * v * DT; if (Math.abs(M.ix) > .1) m.face = M.ix > 0 ? 1 : -1; M.x = m.x; M.y = m.y;
  m.atk -= DT; if (m.atk <= 0 && l <= frappe) { m.atk = MOBS.maitre.cadence; m.swing = .22; m.ax = m.face; m.ay = 0; strike(g, m, (h) => dist(h, m) <= frappe + 8, m.dmg * .85); } return true;
}
/** Il est battu : c'est gagné pour les héros */
export function tableGagnee(g: Game, m: Mob): void {
  const M = g.mj!; M.gagne = 'heros'; g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0); for (const q of [...g.mobs]) if (q.hp > 0 && !q.fixe && !MOBS[q.k].boss) tue(g, q); for (const p of g.players) { p.gold += PRIME_HEROS; p.bosses++; } fx(g, 'gagne', m.x, m.y); disent(g, 'victoire'); end(g, 'victoire', null);
}
/** Le jeu tient l'encrier, quand le Maître est parti chercher à boire. Il sert aussi aux essais d'équilibrage. */
export function joueMaitre(g: Game): void {
  const M = g.mj!, act = up(g); M.idee -= DT; if (M.idee > 0 || !act.length || M.ph === 1) return; M.idee = between(g, .7, 1.7); const p = pick(g, act), a = rand(g) < .6 ? Math.atan2(p.dy, p.dx) + between(g, -.9, .9) : rand(g) * 6.283, r = between(g, 270, 400), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * .9; M.x = p.x; M.y = p.y;
  if (joueCarte(g, 'de')) return; const garde = M.ph === 0 && M.rec.boss < 14 && !g.mobs.some((m) => MOBS[m.k].boss); if (!garde || M.encre >= CARTES.boss.cout) { if (joueCarte(g, 'boss', x, y)) return; } if (garde && rand(g) < .7) return;
  const t = rand(g); if (t < .2) { joueCarte(g, 'costaud', x, y); return; } if (t < .4) { const d = between(g, 0, 70); const l = (['piege', 'confiture', 'couloir'] as const).filter((k) => !refus(g, k)); joueCarte(g, l.length ? pick(g, l) : 'piege', p.x + p.dx * d, p.y + p.dy * d); return; } if (t < .52 && joueCarte(g, 'meute', x, y)) return; if (t < .59) { joueCarte(g, 'zele'); return; } if (t < .64) { joueCarte(g, 'nuit'); return; } joueCarte(g, 'bande', x, y);
}
