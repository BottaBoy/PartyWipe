// Tombes des amis, bestiaire du moine, taverne à rebâtir.
import { describe, expect, it } from 'vitest';
import { ETAGES_MAX, FICHES, HERO_IDS, MOBS, OR_SCEAU, PAGES, SANS_FICHE, SIZE, TRAVAUX, abandon, addMob, arene, coin, deNom, duMoine, epitaphe, estBete, etat, graineDe, hurtMob, newGame, orTombe, parQui, results, sceaux, sceauxDe, snapshot, step, travail, tue, worldOf, type BeteId, type Game, type HeroId, type MobId, type PlayerSetup, type Tombe } from '../src';
const eq = (id: string, ...h: HeroId[]): PlayerSetup => ({ id, name: id, owned: [...h], pity: 0, heroes: h.map((k) => ({ id: k, up: { pv: 5, force: 5, cadence: 5 }, items: [] })) });
const paul = (o: Partial<Tombe> = {}): Tombe => ({ id: 7, nom: 'Paul', t: 70, x: 2300, y: 2300, par: 'poule', team: ['chevalier', 'archere'], ...o });
const partie = (l: Tombe[], ...p: PlayerSetup[]): Game => newGame(graineDe('plaine', 42), p.length ? p : [eq('1', 'chevalier', 'mage')], 0, null, 0, l);
/** Avance en gardant l'équipe en vie et la carte vide, sauf les fantômes */
const avance = (g: Game, s: number, but?: () => boolean) => { for (let i = 0; i < s * 30 && !but?.(); i++) { g.bossT = 99; g.evt = { next: 99, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.mobs = g.mobs.filter((m) => m.k === 'fantome'); for (const p of g.players) { p.cards = null; p.pend = 0; for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } } step(g); } };
const va = (g: Game, x: number, y: number, i = 0) => { const p = g.players[i]; p.x = x; p.y = y; p.heroes.forEach((h) => { h.x = x; h.y = y; }); };

describe('tombes des amis', () => {
  it('sort de terre à la même minute, dégagée, avec son épitaphe', () => {
    const g = partie([paul()]); avance(g, 69); expect(g.tombes![0].st).toBe(0); let dit = ''; avance(g, 5, () => { dit ||= g.ev.flatMap((e) => e.e === 't' && e.k === 'stele:Paul' ? [e.t] : [])[0] ?? ''; g.ev = []; return g.tombes![0].st > 0; });
    const q = g.tombes![0]; dit ||= g.ev.flatMap((e) => e.e === 't' && e.k === 'stele:Paul' ? [e.t] : [])[0] ?? ''; expect(q.st).toBe(1); expect(dit).toContain('Ci-gît l’équipe de Paul, vaincue par une poule.');
    const w = worldOf(g.seed); for (const p of w.places) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(120); for (const r of w.rocks) expect(Math.hypot(r.x - q.x, r.y - q.y)).toBeGreaterThan(r.r); expect(Math.hypot(q.x - 2300, q.y - 2300)).toBeLessThan(700);
    expect(snapshot(g, '1', []).c.find((c) => c[1] === 'stele')?.[6]).toBe('Paul');
  });
  it('les fantômes ont la tête de son équipe, et rien ne sort tant qu’on reste loin', () => {
    const g = partie([paul()]); avance(g, 73); va(g, 600, 600); avance(g, 3); expect(g.mobs.length).toBe(0); const q = g.tombes![0]; va(g, q.x + 60, q.y); avance(g, 1);
    expect(q.st).toBe(2); expect(g.mobs.map((m) => m.fh).sort()).toEqual(['archere', 'chevalier']); const s = snapshot(g, '1', []).m.filter((m) => m[1] === 'fantome'); expect(s.map((m) => HERO_IDS[m[8]!]).sort()).toEqual(['archere', 'chevalier']);
  });
  it('vaincus : tout le monde est payé une fois, et le résultat le dit', () => {
    const g = partie([paul({ t: 200 }), paul({ id: 8, nom: 'Anna', t: 400 })], eq('1', 'chevalier', 'mage'), eq('2', 'archere')); g.t = 199; avance(g, 3); const q = g.tombes![0]; expect(q.st).toBe(1); va(g, q.x + 50, q.y); avance(g, 1); const or = g.players.map((p) => p.gold);
    for (const m of [...g.mobs]) { m.born = 0; hurtMob(g, m, 1e5, 0); } g.picks = []; avance(g, .2); expect(q.st).toBe(3); g.players.forEach((p, i) => expect(p.gold - or[i]).toBe(orTombe(200))); avance(g, 2); g.players.forEach((p, i) => expect(p.gold - or[i]).toBeLessThan(orTombe(200) * 1.6));
    expect(results(g).map((r) => r.venges)).toEqual([[7], [7]]); expect(g.tombes![1].st).toBe(0);
  });
  it('les fantômes frappent, mais ne suivent pas au bout du monde', () => {
    const g = partie([paul({ team: ['chevalier'] })]); avance(g, 73); const q = g.tombes![0]; va(g, q.x + 60, q.y); avance(g, 1); const m = g.mobs[0]; m.hp = m.max = 1e6; let touche = false; avance(g, 12, () => { touche ||= g.players[0].heroes.some((h) => h.hit > 0); return touche; }); expect(touche).toBe(true);
    const loin = q.x > SIZE / 2 ? q.x - 1200 : q.x + 1200; va(g, loin, q.y); avance(g, 14); expect(Math.hypot(m.x - q.x, m.y - q.y)).toBeLessThan(110);
  });
  it('une partie avec boss ou arène attend, puis la tombe vient', () => {
    const g = partie([paul()]); g.t = 80; const b = addMob(g, 'roiescargot', 300, 300); for (let i = 0; i < 10; i++) { g.players[0].heroes.forEach((h) => { h.hp = h.max; }); step(g); } expect(g.tombes![0].st).toBe(0); b.hp = 0; g.mobs = []; arene(g, coin(g, g.players[0], 60, 160, 150, 400), 'feufollet'); for (let i = 0; i < 30; i++) { g.players[0].heroes.forEach((h) => { h.hp = h.max; }); step(g); } expect(g.tombes![0].st).toBe(0);
  });
  it('perdre laisse une tombe, abandonner non', () => {
    const g = partie([]); g.t = 90; for (const h of g.players[0].heroes) { h.hp = 0; h.dead = 9; } let n = 0; while (!g.over && n++ < 300) { for (const h of g.players[0].heroes) if (h.dead <= 0) h.hp = 1; const m = addMob(g, 'belier', g.players[0].x, g.players[0].y); m.born = 0; m.dmg = 1e6; step(g); } expect(g.over).toBeTruthy(); expect(results(g)[0].ou).toEqual([Math.round(g.players[0].x), Math.round(g.players[0].y)]);
    const k = partie([]); abandon(k); expect(results(k)[0].ou).toBeUndefined();
  });
  it('chaque coupable a son nom dans l’épitaphe', () => { for (const k of [...Object.keys(MOBS), 'zone', 'piege']) expect(parQui(k), k).not.toBe('quelque chose'); expect(parQui('toString')).toBe('quelque chose'); expect(deNom('Anna')).toBe('d’Anna'); expect(deNom('Élio')).toBe('d’Élio'); expect(epitaphe({ nom: 'Bob', par: 'maitre' })).toBe('Ci-gît l’équipe de Bob, vaincue par le Maître du Donjon.'); });
});
describe('bestiaire du moine', () => {
  const tous = Object.keys(FICHES) as BeteId[];
  it('une fiche et une page pour chaque monstre qu’on peut vaincre', () => {
    for (const k of Object.keys(MOBS) as MobId[]) expect(estBete(k), k).toBe(!(SANS_FICHE as readonly string[]).includes(k)); for (const k of SANS_FICHE) expect(MOBS[k].invincible).toBe(true);
    const l = PAGES.flatMap((p) => p.l); expect(new Set(l).size).toBe(l.length); expect([...l].sort()).toEqual([...tous].sort()); for (const k of tous) for (const t of FICHES[k]) { expect(t.length).toBeGreaterThan(8); expect(t.length).toBeLessThan(125); expect(t).not.toContain('\''); }
  });
  it('trois sceaux, payés une seule fois', () => {
    for (const k of tous) { const [a, b, c] = sceauxDe(k); expect(a).toBe(1); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(b); expect(sceaux(k, 0)).toBe(0); expect(sceaux(k, c)).toBe(3); }
    const b = sceauxDe('poule')[1]; expect(duMoine('poule', b, 0)).toBe(OR_SCEAU[0] + OR_SCEAU[1]); expect(duMoine('poule', b, 1)).toBe(OR_SCEAU[1]); expect(duMoine('poule', b, 2)).toBe(0); expect(sceauxDe('dragon')).toEqual([1, 3, 10]);
  });
  it('compte ce qu’on frappe, partage les gros, ignore ce qui disparaît tout seul', () => {
    const g = partie([], eq('1', 'chevalier'), eq('2', 'archere')), f = (k: MobId, pi: number) => { const m = addMob(g, k, 500, 500); m.born = 0; hurtMob(g, m, 1e7, pi); }; f('poule', 0); f('poule', 0); f('troll', 1); f('dragon', 0); tue(g, addMob(g, 'lapin', 500, 500));
    const [a, b] = results(g); expect(a.betes).toEqual({ poule: 2, troll: 1, dragon: 1 }); expect(b.betes).toEqual({ troll: 1, dragon: 1 });
  });
});
describe('taverne à rebâtir', () => {
  it('douze travaux, puis des étages de plus en plus chers, sans fin', () => {
    expect(TRAVAUX.length).toBe(12); for (let n = 1; n < TRAVAUX.length + ETAGES_MAX; n++) expect(travail(n).or, String(n)).toBeGreaterThan(travail(n - 1).or); expect(travail(12).nom).toMatch(/^Étage 1 : /); expect(new Set(Array.from({ length: 24 }, (_, i) => travail(i).nom)).size).toBe(24);
    for (let n = 0; n < 40; n++) { expect(etat(n).length).toBeGreaterThan(5); expect(travail(n).blague.length).toBeGreaterThan(8); }
  });
});
