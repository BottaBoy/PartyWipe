// Banc de mesure : chaque attaque est lancée dans le vrai moteur, sur des cibles qui ne bougent pas et ne ripostent pas.
// Rien n'est recopié des formules : si une attaque change, le tableau change tout seul.
import { DT, HEROES, MAX_PASSIVE_LVL, MAX_SKILL_LVL, ORBES, SKILLS, addMob, cast, forceOurs, graineDe, newGame, step, worldOf, type Game, type Hero, type HeroId, type Mob, type PassiveId, type SkillId } from '../../packages/engine/src/index.ts';

const CIBLE = 1e7, ALLIES: HeroId[] = ['chevalier', 'archere', 'pretre'];
/** Une clairière : loin des rochers, des sources et des autels, pour que rien ne gêne la mesure */
const GRAINE = graineDe('plaine', 4242);
const clairiere = (() => { const w = worldOf(GRAINE); let b = { x: 2100, y: 2100 }, bs = -1; for (let x = 900; x <= 3300; x += 60) for (let y = 900; y <= 3300; y += 60) { const s = Math.min(...w.rocks.map((r) => Math.hypot(r.x - x, r.y - y) - r.r), ...w.places.map((p) => Math.hypot(p.x - x, p.y - y) - 120)); if (s > bs) { bs = s; b = { x, y }; } } return b; })();

function banc(h: HeroId, points: [number, number][], solo = false): { g: Game; h: Hero; amis: Hero[]; mobs: Mob[]; pas: () => void } {
  const ids = solo ? [h] : [h, ...ALLIES.filter((a) => a !== h).slice(0, 2)], g = newGame(GRAINE, [{ id: 'a', name: 'a', owned: [], pity: 0, heroes: ids.map((id) => ({ id, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) }]);
  const p = g.players[0]; p.x = clairiere.x; p.y = clairiere.y; p.heroes.forEach((o, i) => { o.x = p.x - i * 40; o.y = p.y + i * 30; o.sk = []; o.b = { faim: 1e9, pul: 1e9 }; }); // les dons qui partent tout seuls attendent dehors
  const mobs = points.map(([x, y]) => { const m = addMob(g, 'gelee', p.x + x, p.y + y); m.hp = m.max = CIBLE; m.born = 0; if (h === 'ogre') m.fixe = true; return m; }); // trop gros pour être avalés
  const pas = () => { // rien n'arrive tout seul, la partie ne vieillit pas, et personne ne donne de coup de base
    g.spawn = g.wave = g.bossT = g.semi = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = { next: 1e9, t: 0, id: 0, d: '', garde: 0, last: '', pres: 0 }; g.maitre = { t: 1e9, n: 0, vu: false, id: 0 }; g.hors = g.t; g.picks = []; g.ev = [];
    mobs.forEach((m, i) => { m.x = p.x + points[i][0]; m.y = p.y + points[i][1]; m.kx = m.ky = 0; m.atk = 9; }); for (const o of p.heroes) o.atk = 9; step(g);
  };
  return { g, h: p.heroes[0], amis: p.heroes, mobs, pas };
}
const SEUL: [number, number][] = [[62, 0]], GROUPE: [number, number][] = [[78, 0], ...Array.from({ length: 7 }, (_, i): [number, number] => [78 + Math.cos(i * .8976) * 44, Math.sin(i * .8976) * 40])];

/** Ce qu'une attaque fait, à un niveau : dégâts, soins, durées en secondes */
export interface Mesure { un: number; huit: number; soin: number; bouclier: number; armure: number; armureT: number; rayon: number; renforts: number; renfortPv: number; t: Record<string, number>; /** Effets à part : seuil d'exécution, coups parés, expérience en plus… */ x: Record<string, number> }
const ETATS_MOB = ['stun', 'slow', 'vuln', 'peur', 'nu', 'du'] as const, ETATS_HEROS = ['bless', 'haste', 'fum', 'ours', 'masq', 'gn', 'rip', 'renv', 'feint', 'duelT', 'tiede'] as const;
const vivant = (g: Game, h: Hero): boolean => g.zones.some((z) => z.k !== 'double') || g.shots.length + g.minions.length > 0 || !!h.b?.bond || !!h.b?.suite || !!h.act || (h.feint ?? 0) > 0 || (h.gn ?? 0) > 0 || (h.hotT ?? 0) > 0;

export function mesure(id: SkillId, lvl: number, ok: boolean): Mesure {
  const heros = SKILLS[id].hero, out: Mesure = { un: 0, huit: 0, soin: 0, bouclier: 0, armure: 0, armureT: 0, rayon: 0, renforts: 0, renfortPv: 0, t: {}, x: {} }, lance = (b: ReturnType<typeof banc>) => cast(b.g, 0, 0, { id, lvl, cd: 0, max: 0, ring: 1 }, ok);
  for (const groupe of [false, true]) {
    const b = banc(heros, groupe ? GROUPE : SEUL); for (let i = 0; i < 12; i++) b.pas(); const t0: Record<string, number> = {}; b.g.minions = []; for (const o of b.amis) o.hp = o.max; for (const m of b.mobs) m.hp = m.max; if (id === 'bis') b.amis[1].sk = [{ id: 'the', lvl: 1, cd: 50, max: 50, ring: 0 }];
    b.g.ev = []; lance(b); const e = b.g.ev.find((x) => x.e === 's'); if (e && e.e === 's') out.rayon = e.r; if (!groupe) { out.renforts = b.g.minions.length; out.renfortPv = Math.round(b.g.minions[0]?.max ?? 0); if (b.g.minions.length) out.t.renfort = b.g.minions[0].ttl; for (const z of b.g.zones) { if (!['ult', 'mine', 'soucoupe', 'troupeau', 'rocher', 'hache', 'double', 'epeefinale', 'chouette', 'emballe', 'vague', 'plat', 'bouledecristal'].includes(z.k)) out.t.zone = Math.max(out.t.zone ?? 0, z.dur); if (z.k === 'lecture') out.x.lecture = z.w * 100; if (z.k === 'mur') out.x.largeur = z.w * 2; if (z.k === 'mine') out.x.mines = b.g.zones.length; if (z.k === 'hache') out.x.haches = b.g.zones.length; }
      if (b.h.rip) { out.x.pares = b.h.ripN ?? 0; out.x.rendus = b.h.ripD ?? 0; } if (b.h.masq) out.x.morsure = (b.h.masqF ?? 1) * 100 - 100; if (b.mobs[0].duL) out.x.amende = b.mobs[0].duL * 100; if (id === 'bis') out.x.avance = 50 - b.amis[1].sk[0].cd; if (b.h.prev) out.x.prevus = b.h.prev; if (b.h.oursL) out.x.griffes = (forceOurs(b.h) - 1) * 100; }
    for (let i = 0; i < 25 / DT; i++) {
      if (!groupe) { for (const o of b.amis) { out.bouclier = Math.max(out.bouclier, o.sh); if ((o.armT ?? 0) > 0) { out.armure = Math.max(out.armure, o.arm ?? 0); out.armureT = Math.max(out.armureT, o.armT ?? 0); } } for (const k of ETATS_HEROS) { const v = Math.max(...b.amis.map((o) => Number(o[k] ?? 0))); if (v > 0) out.t[k] = Math.max(out.t[k] ?? 0, v); } for (const k of ETATS_MOB) if (Number(b.mobs[0][k] ?? 0) > 0) t0[k] = (t0[k] ?? 0) + DT; }
      b.pas(); if (i > 20 && !vivant(b.g, b.h) && !ETATS_MOB.some((k) => Number(b.mobs[0][k] ?? 0) > 0)) break;
    }
    const v = b.mobs.reduce((a, m) => a + m.max - m.hp, 0); if (groupe) out.huit = v; else { out.un = v; for (const k in t0) if (t0[k] > .25) out.t[k] = t0[k]; }
  }
  // soins : des héros à 120 points de vie, presque à terre, pour ne rien perdre. Ce qu'ils regagnent tout seuls est retiré.
  const soigne = (avec: boolean): number => { const b = banc(heros, GROUPE); for (let i = 0; i < 12; i++) b.pas(); if (avec) { for (const o of b.amis) { o.max = 120; o.hp = 1; } b.g.ev = []; lance(b); } let s = avec ? b.amis.reduce((a, o) => a + o.hp - 1, 0) : 0; for (let i = 0; i < 9 / DT; i++) { for (const o of b.amis) { o.max = 120; o.hp = 1; } b.pas(); s += b.amis.reduce((a, o) => a + o.hp - 1, 0); } return s / b.amis.length; };
  if (heros !== 'demoniste') { const s = soigne(true) - soigne(false); if (s > 1.5) out.soin = s; }
  if (id === 'heure') out.x = { seuil: seuil(false, lvl, ok), seuilGros: seuil(true, lvl, ok) };
  if (id === 'platdujour') for (let i = 0; i < 24; i++) { const b = banc(heros, SEUL); b.g.rs = i * 7919 + 13; lance(b); for (const o of b.amis) { for (const k of ['bless', 'haste'] as const) if (o[k] > 0) out.t[k] = Math.max(out.t[k] ?? 0, o[k]); if ((o.armT ?? 0) > 0) { out.armure = Math.max(out.armure, o.arm ?? 0); out.armureT = Math.max(out.armureT, o.armT ?? 0); } } }
  if (id === 'tirage') for (const pts of [SEUL, GROUPE]) for (let i = 0; i < 24; i++) { const b = banc(heros, pts); b.g.rs = i * 7919 + 13; b.pas(); for (const m of b.mobs) m.hp = m.max; for (const o of b.amis) { o.max = 1000; o.hp = 1; } lance(b); const v = b.mobs.reduce((a, m) => a + m.max - m.hp, 0); if (pts === SEUL) out.un = Math.max(out.un, v); else out.huit = Math.max(out.huit, v); out.soin = Math.max(out.soin, b.h.hp - 1); if (b.h.haste > 0) out.t.haste = Math.max(out.t.haste ?? 0, b.h.haste); } // chaque carte à son tour
  return out;
}
/** Sous quelle part de sa vie un monstre est achevé, en % */
function seuil(elite: boolean, lvl: number, ok: boolean): number {
  const pts = Array.from({ length: 80 }, (_, i): [number, number] => [Math.cos(i * .7) * (40 + i), Math.sin(i * .7) * (40 + i)]), b = banc('faucheuse', pts, true); b.mobs.forEach((m, i) => { m.elite = elite; m.hp = m.max * (i + .5) / 100; }); cast(b.g, 0, 0, { id: 'heure', lvl, cd: 0, max: 0, ring: 1 }, ok); return b.mobs.filter((m) => m.hp <= 0).length;
}
export type Tableau = Record<SkillId, { normal: Mesure[]; parfait: Mesure[] }>;
/** `part` choisit les attaques à mesurer */
export function toutes(part: (id: SkillId, i: number) => boolean = () => true): Tableau {
  const l = (Object.keys(SKILLS) as SkillId[]).filter(part).map((id) => { const s = (ok: boolean) => Array.from({ length: MAX_SKILL_LVL }, (_, i) => mesure(id, i + 1, ok)); return [id, { normal: s(false), parfait: s(true) }] as const; }); return Object.fromEntries(l) as Tableau;
}
/** Dégâts par seconde d'un bonus qui agit tout seul, sur l'ennemi le mieux placé, aux niveaux 1 à 5 ; soins par seconde pour ceux qui soignent */
export function mesurePassif(id: PassiveId, h: HeroId): { deg: number[]; soin: number[] } {
  const deg: number[] = [], soin: number[] = [], D = 12;
  for (let l = 0; l <= MAX_PASSIVE_LVL; l++) {
    const b = banc(h, [[34, 0], [0, 46], [-60, 0], [0, -42]]); if (l) b.h.pa[id] = l; let s = 0; for (let i = 0; i < D / DT; i++) { for (const o of b.amis) { o.max = 1000; o.hp = 700; } b.pas(); s += b.h.hp - 700; }
    deg.push(Math.max(...b.mobs.map((m) => m.max - m.hp)) / D); soin.push(s / D);
  }
  return { deg: deg.slice(1), soin: soin.slice(1).map((v) => Math.max(0, v - soin[0])) };
}
export const agitSeul = (id: PassiveId): boolean => (ORBES as readonly string[]).includes(id) || ['ronces', 'braises', 'vapeur', 'brume', 'clous', 'lumiere', 'tempo', 'fumet', 'tapis', 'semelles', 'sable', 'cones', 'etincelles', 'petitnuage', 'cales', 'traine', 'tapisbain'].includes(id);
/** Coups de base : dégâts moyens par seconde, critiques compris, sans aucune amélioration */
export const dps = (h: HeroId): number => HEROES[h].force * 1.05 / HEROES[h].cadence;

// Lancé seul avec « i n » : mesure une attaque sur n, et l'écrit en JSON. Le tableau se remplit ainsi à plusieurs.
if (process.argv[1]?.endsWith('mesure.mts') && process.argv[3]) { const [i, n] = [Number(process.argv[2]), Number(process.argv[3])]; process.stdout.write(JSON.stringify(toutes((_, j) => j % n === i))); }
