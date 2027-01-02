// Les trois marchés : à chaque niveau, une carte sûre, une carte « plus tard » et une carte « cupide », toujours à la même place.
// Sûre : ce qu'elle dit, tout de suite. Plus tard : deux niveaux d'un coup, mais dans 90 secondes. Cupide : deux niveaux tout de suite, et un prix.
// Le prix tombe sur celui qui choisit, jamais sur les autres. Pas de marché dans la première leçon, ni dans la Bataille de château.
import { MAX_PASSIVE_LVL, MAX_SKILL_LVL, MOBS, type HeroId } from './data';
import { age } from './events';
import { DT, addMob, alive, applique, spawnPos, type Card, type Game, type Hero, type Party } from './game';
import { aCran, maitreLa } from './maitre';
import { simple } from './ombres';
import { REGIONS, regionDe } from './regions';
import { pick, rand } from './rng';
import { tient } from './roles';

/** Ce que coûte une carte cupide. « costauds » : trois gros monstres arrivent sur lui ; « vise » : les monstres s'en prennent à ce héros ; « or » : la moitié de son or ; « boss » : il sort plus tôt ; « soin » et « vie » : jusqu'à la fin, le héros en a moins. */
export type PrixId = 'costauds' | 'vise' | 'or' | 'boss' | 'soin' | 'vie';
/** Les deux derniers durent jusqu'à la fin : ils reviennent moins souvent */
export const PRIX: Record<PrixId, { poids: number; v: number }> = {
  costauds: { poids: 1, v: 3 }, vise: { poids: 1, v: 60 }, or: { poids: 1, v: .5 }, boss: { poids: 1, v: 30 }, soin: { poids: .35, v: .25 }, vie: { poids: .35, v: .1 },
};
export const PRIX_IDS = Object.keys(PRIX) as PrixId[];
/** Secondes avant qu'une carte « plus tard » arrive ; niveaux gagnés d'un coup ; premiers choix de la partie, sans marché ; l'or minimum pour en demander la moitié */
export const DELAI = 90, DEUX = 2, SANS_MARCHE = 2, OR_MINI = 60;
/** Secondes avant l'arrivée des costauds : le temps de se retourner */
const PREVENU = 4;
/** Une relance gratuite par niveau. Ensuite on paie, et chaque relance payée dans la partie double le prix de la suivante. */
export const RELANCE = 15;
export const prixRelance = (n: number): number => RELANCE * 2 ** Math.min(n, 20);
/** Ce que coûterait la prochaine relance payée ; indéfini : ici, on ne peut pas en acheter */
export const coutRelance = (g: Game, p: Party): number | undefined => g.bat !== undefined || g.tuto || aCran(g, 8) ? undefined : prixRelance(p.nrl ?? 0);

/** Les trois marchés sont-ils ouverts pour ce choix ? Une partie commencée avant eux compte ses niveaux. */
export const marches = (g: Game, p: Party): boolean => g.bat === undefined && !g.tuto && (p.nc ?? p.lvl - 1 - p.pend) >= SANS_MARCHE;
const meme = (a: Card, b: Card): boolean => a.h === b.h && a.id === b.id;
/** Déjà commandée : on ne la propose pas une deuxième fois */
export const commandee = (p: Party, c: Card): boolean => (p.att ?? []).some((q) => meme(q.c, c));
/** Attaques que ce héros connaît, et celles qui arrivent */
export const attaques = (p: Party, h: Hero): number => h.sk.length + (p.att ?? []).filter((q) => q.c.h === h.id && q.c.k === 's' && !h.sk.some((s) => s.id === q.c.id)).length;
/** La même carte, mais qui vaut deux niveaux ; rien si elle dépasse le maximum */
export const doublee = (c: Card): Card | null => c.lvl + DEUX - 1 > (c.k === 's' ? MAX_SKILL_LVL : MAX_PASSIVE_LVL) ? null : { ...c, lvl: c.lvl + DEUX - 1, n: DEUX };
/** Ce que cette carte peut coûter ici et maintenant */
export function prixPossibles(g: Game, p: Party, c: Card): PrixId[] {
  const h = p.heroes.find((x) => x.id === c.h), soigneur = p.heroes.some((x) => tient(x.id, 'soin')), out: PrixId[] = [];
  if (!g.lieu && semis(g).length && !maitreLa(g) && !g.mobs.some((m) => MOBS[m.k].boss)) out.push('costauds');
  if (h && p.heroes.length > 1 && !tient(h.id, 'tank') && !((h.vis ?? 0) > 0)) out.push('vise');
  if (p.gold >= OR_MINI) out.push('or');
  if (g.players.length === 1 && !simple(g) && !g.som && !g.mj && !g.lieu && !maitreLa(g) && g.bossT > PRIX.boss.v + 15 && REGIONS[regionDe(g.seed)].bosses.length) out.push('boss');
  if (h && soigneur && !h.mso) out.push('soin');
  if (h) out.push('vie');
  return out;
}
const semis = (g: Game) => REGIONS[regionDe(g.seed)].semis.filter((k) => MOBS[k].depuis <= age(g));
/** La carte cupide, avec son prix tiré au sort ; rien si aucun prix n'est possible */
export function cupide(g: Game, p: Party, c: Card): Card | null {
  const d = doublee(c), l = d ? prixPossibles(g, p, d) : []; if (!d || !l.length) return null;
  let r = rand(g) * l.reduce((a, k) => a + PRIX[k].poids, 0), px = l[0]; for (const k of l) { r -= PRIX[k].poids; if (r <= 0) { px = k; break; } }
  return { ...d, m: 'cupide', px };
}
/** Il a choisi la carte cupide : il paie */
export function encaissePrix(g: Game, p: Party, c: Card): void {
  const h = p.heroes.find((x) => x.id === c.h);
  if (c.px === 'costauds') p.cost = Math.max(p.cost ?? 0, 0) || PREVENU; else if (c.px === 'or') p.gold -= Math.round(p.gold * PRIX.or.v); else if (c.px === 'boss') g.bossT = Math.max(10, g.bossT - PRIX.boss.v);
  else if (h && c.px === 'vise') h.vis = PRIX.vise.v; else if (h && c.px === 'soin') h.mso = PRIX.soin.v; else if (h && c.px === 'vie') h.mpv = 1 - (1 - (h.mpv ?? 0)) * (1 - PRIX.vie.v);
}
/** Le temps passe : les commandes arrivent, les costauds aussi, et les monstres finissent par oublier le héros qu'ils visaient */
export function marcheStep(g: Game): void {
  for (const p of g.players) {
    for (const h of p.heroes) if (h.vis !== undefined && h.dead <= 0 && (h.vis -= DT) <= 0) delete h.vis;
    if (p.att?.length && g.t >= p.att[0].t) { const { c } = p.att.shift()!; if (!p.att.length) delete p.att; applique(g, p, c); g.ev.push({ e: 'gain', c, to: p.id }); }
    if (p.cost !== undefined && !g.lieu && !g.treve && alive(p) && (p.cost -= DT) <= 0) { // dans un donjon, ils attendent dehors
      delete p.cost; const l = semis(g), a = rand(g) * 6.283; if (!l.length) continue;
      for (let i = 0; i < PRIX.costauds.v; i++) { const q = spawnPos(g, p, a + (i - 1) * .7); addMob(g, pick(g, l), q.x, q.y); }
    }
  }
}
/** Secondes avant la prochaine commande de ce héros (`null` : de toute l'équipe) */
export const attente = (g: Game, p: Party, h: HeroId | null): number | undefined => { const q = (p.att ?? []).find((x) => x.c.h === h); return q ? Math.max(0, Math.ceil(q.t - g.t)) : undefined; };
