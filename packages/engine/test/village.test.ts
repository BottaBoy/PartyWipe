import { describe, expect, it } from 'vitest';
import { ARENE_V, COURT, DT, GENS, JOUR, MOBS, NUIT, PORTE, REGIONS, SEUL, SIZE, addMob, essaiVillage, fouleV, graineDe, hurtMob, lance, maisons, newGame, ouvertes, poidsDe, regionDe, restent, saitTout, snapshot, step, tousLes, worldOf, type Arene, type Game, type HeroId, type MobId, type PlayerSetup } from '../src/index.ts';

const V = (n: number) => graineDe('village', n), C = SIZE / 2;
const setup = (id: string, heroes: HeroId[] = ['chevalier']): PlayerSetup => ({ id, name: id, owned: [...heroes], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const soigne = (g: Game) => { for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } };
const calme = (g: Game) => { g.spawn = g.wave = g.semi = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; if (g.porte) g.porte.next = 1e9; };
const run = (g: Game, s: number, f = () => {}) => { for (let i = 0; i < s / DT; i++) { f(); soigne(g); step(g); } };
const va = (g: Game, x: number, y: number, i = 0) => { const p = g.players[i], dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; for (const h of p.heroes) { h.x += dx; h.y += dy; } };
const partie = (n = 3, ...l: PlayerSetup[]) => { const g = newGame(V(n), l.length ? l : [setup('a')]); calme(g); run(g, .1); return g; };
const de = (g: Game, k: string) => (g.choses ?? []).filter((c) => c.k === k), dits = (g: Game, k: string) => g.ev.filter((e) => e.e === 't' && e.k === k);

describe('Sainte-Méfiance : la carte', () => {
  it('la graine porte la région, et les autres cartes ne changent pas', () => { expect(regionDe(V(12))).toBe('village'); expect(V(12)).toBeLessThan(2 ** 53); expect(worldOf(5).village).toBeUndefined(); expect(worldOf(graineDe('trone', 5)).trone).toBe(true); expect(worldOf(V(5)).glace).toBeUndefined(); });
  it('huit maisons autour de la cloche, une par personne, et la place est libre', () => {
    for (let s = 1; s < 30; s++) {
      const w = worldOf(V(s * 991)), l = maisons(w); expect(l.map((r) => r.v).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(w.places[1].k).toBe('chateau');
      for (const r of l) { expect(Math.hypot(r.x - C, r.y - C) - r.r).toBeGreaterThan(ARENE_V); for (const q of l) if (q !== r) expect(Math.hypot(q.x - r.x, q.y - r.y)).toBeGreaterThan(240); for (const p of w.paths.slice(9)) for (let i = 0; i < p.length; i += 2) expect(Math.hypot(p[i] - r.x, p[i + 1] - r.y)).toBeGreaterThan(80); }
      expect(w.rocks.filter((r) => r.k !== 'maison').every((r) => Math.hypot(r.x - C, r.y - C) > 700)).toBe(true); expect(w.places.slice(1).every((p) => Math.hypot(p.x - C, p.y - C) > 700)).toBe(true);
      expect(w.places.filter((p) => p.k === 'source').length).toBe(4); expect(w.rocks.filter((r) => r.k === 'arbre').length).toBeGreaterThan(120); expect(w.blobs.length).toBeGreaterThan(9);
    }
  });
  it('ses monstres, et eux seuls', () => { for (const k of ['citrouille', 'corbeau', 'cane'] as MobId[]) { expect(poidsDe('village', k)).toBeGreaterThan(0); expect(poidsDe('plaine', k)).toBe(0); } expect(poidsDe('village', 'goule')).toBe(0); for (const k of [...REGIONS.village.bosses, ...REGIONS.village.semis]) expect(MOBS[k].boss || MOBS[k].semi).toBe(true); });
  it('s’ouvre avec les trois boss de la plaine', () => { expect(ouvertes(9999, { roiescargot: 4, roilapin: 1 })).not.toContain('village'); expect(ouvertes(0, { roiescargot: 1, roilapin: 1, dragon: 1 })).toContain('village'); });
});

describe('Sainte-Méfiance : l’enquête', () => {
  it('un coupable au hasard, huit combinaisons de traits', () => { const s = new Set<number>(); for (let n = 1; n < 80; n++) s.add(partie(n).vil!.loup); expect(s.size).toBe(8); expect(GENS).toHaveLength(8); });
  it('le jour : trois traces, une seule est vraie ; la lire apprend un trait du coupable', () => {
    const g = partie(4), v = g.vil!; expect(v.ph).toBe('jour'); expect(de(g, 'gens')).toHaveLength(8); expect(de(g, 'trace')).toHaveLength(3); expect(fouleV(g)).toBeLessThan(1);
    const [f, b] = [de(g, 'trace').find((c) => c.id !== v.vrai)!, de(g, 'trace').find((c) => c.id === v.vrai)!]; g.ev = []; run(g, 1.5, () => va(g, f.x, f.y)); expect(v.su).toEqual([-1, -1, -1]); expect(g.ev.some((e) => e.e === 't' && e.t.startsWith('Fausse piste'))).toBe(true); expect(de(g, 'trace')).toHaveLength(2);
    run(g, 1.5, () => va(g, b.x, b.y)); const t = v.su.findIndex((x) => x >= 0); expect(t).toBeGreaterThanOrEqual(0); expect(v.su[t]).toBe(v.loup >> t & 1); expect(dits(g, `indice:${t}:${v.su[t]}`)).toHaveLength(1);
    run(g, .5, () => va(g, C + 300, C)); expect(de(g, 'trace')).toHaveLength(0); expect(v.su.filter((x) => x >= 0)).toHaveLength(1);
  });
  it('la vraie trace lue, la nuit vient plus tôt : on n’attend jamais pour rien', () => {
    const g = partie(4), v = g.vil!, b = de(g, 'trace').find((c) => c.id === v.vrai)!; g.ev = []; run(g, 1.5, () => va(g, b.x, b.y)); expect(de(g, 'trace')).toHaveLength(0); expect(v.t).toBeLessThanOrEqual(COURT); expect(v.t).toBeGreaterThan(COURT - 2); expect(g.ev.some((e) => e.e === 't' && e.t.startsWith('Plus de vraie trace'))).toBe(true);
    v.t = 9; v.vrai = 7e6; g.choses!.push({ id: 7e6, k: 'trace', x: C + 400, y: C, st: 0, pr: 0 }); run(g, 1.5, () => va(g, C + 400, C)); expect(v.t).toBeLessThan(9); // le soir tombait déjà : il ne recule pas
  });
  it('quand on sait tout, le jour garde sa durée : on choisit quand sonner', () => { const g = partie(4), v = g.vil!, b = de(g, 'trace').find((c) => c.id === v.vrai)!; v.su = [v.loup & 1, v.loup >> 1 & 1, -1]; run(g, 1.5, () => va(g, b.x, b.y)); expect(saitTout(v)).toBe(true); expect(v.t).toBeGreaterThan(COURT + 40); });
  it('trois indices désignent une seule personne, et les traces s’arrêtent', () => { const g = partie(5), v = g.vil!; for (let i = 0; i < 3; i++) essaiVillage(g, 'indice'); expect(saitTout(v)).toBe(true); expect(GENS.map((_, i) => i).filter((i) => v.su.every((x, t) => (i >> t & 1) === x))).toEqual([v.loup]); expect(de(g, 'trace')).toHaveLength(0); });
  it('la nuit : l’Ombre s’en prend à un innocent ; chassée, elle laisse un indice', () => {
    const g = partie(6), v = g.vil!; v.t = .05; run(g, .2); expect(v.ph).toBe('nuit'); expect(fouleV(g)).toBeGreaterThan(1); const m = g.mobs.find((q) => q.k === 'ombre')!, c = de(g, 'maison')[0]; expect(Number(c.nom)).not.toBe(v.loup); expect(g.mobs.filter((q) => q.k === 'louveteau').length).toBeGreaterThan(5); expect(de(g, 'trace')).toHaveLength(0);
    run(g, 3, () => va(g, m.x + 500, m.y)); expect(c.pr).toBeLessThan(1); g.players[0].be = {}; m.born = 0; hurtMob(g, m, 1e9, 0); expect(v.su.filter((x) => x >= 0)).toHaveLength(1); expect(de(g, 'maison')).toHaveLength(0); expect(restent(v)).toHaveLength(8); run(g, 1); expect(restent(v)).toHaveLength(8);
    v.t = .05; g.ev = []; run(g, .2); expect(v.ph).toBe('jour'); expect(v.t).toBeGreaterThan(JOUR - 1); expect(g.mobs.some((q) => q.k === 'louveteau')).toBe(false); expect(de(g, 'trace')).toHaveLength(3); expect(dits(g, 'aube')).toHaveLength(1);
  });
  it('sans défense, la porte cède et le villageois part chez sa sœur', () => {
    const g = partie(7), v = g.vil!; v.t = .05; run(g, .2); const i = Number(de(g, 'maison')[0].nom); run(g, PORTE + 3, () => va(g, 300, 300)); expect(restent(v)).not.toContain(i); expect(restent(v)).toHaveLength(7); expect(de(g, 'maison')[0].st).toBe(2); expect(de(g, 'gens')).toHaveLength(7); expect(g.mobs.some((q) => q.k === 'ombre')).toBe(false); expect(v.su).toEqual([-1, -1, -1]); run(g, NUIT - PORTE + 1); expect(de(g, 'maison')).toHaveLength(1);
  });
  it('la fin d’un événement, une arène ou un donjon ne dérangent pas le village', () => {
    const g = partie(8), v = g.vil!; v.t = .05; run(g, .2); const m = g.mobs.find((q) => q.k === 'ombre')!, { x, y } = m; lance(g, 'poule'); g.evt!.t = .05; run(g, .3, () => va(g, x + 600, y)); expect(m.fixe).toBe(true); expect(de(g, 'gens')).toHaveLength(8); expect(de(g, 'cloche')).toHaveLength(1); expect([m.x, m.y]).toEqual([x, y]);
  });
});

/** Va se placer à côté de quelqu'un, deux secondes */
const accuse = (g: Game, i: number) => { run(g, 1.3); const c = de(g, 'gens').find((q) => Number(q.nom) === i)!; run(g, 2.3, () => va(g, c.x, c.y + 40)); };
const sonne = (g: Game) => { run(g, .2, () => va(g, C, C + 300)); run(g, 2.2, () => va(g, C, C + 40)); };
describe('Sainte-Méfiance : le procès', () => {
  it('la cloche ne sonne qu’après s’en être éloigné, et pas la nuit', () => {
    const g = partie(9), v = g.vil!; run(g, 4, () => va(g, C, C)); expect(g.lieu).toBeFalsy(); sonne(g); expect((g.lieu as Arene).demon).toBe('garou'); expect(snapshot(g, 'a', []).evt![0]).toBe('Procès'); expect(de(g, 'gens').every((c) => Math.hypot(c.x - C, c.y - C) < ARENE_V - 60)).toBe(true);
    const h = partie(9); h.vil!.t = .05; run(h, .2); run(h, 1, () => va(h, C, C + 300)); run(h, 4, () => va(h, C, C)); expect(h.lieu).toBeFalsy(); void v;
  });
  it('personne n’accuse : tout le monde rentre', () => { const g = partie(10); sonne(g); run(g, 42, () => va(g, C, C)); expect(g.lieu).toBeFalsy(); expect(de(g, 'gens')).toHaveLength(8); expect(g.vil!.fautes).toBe(0); });
  it('à tort : tomates, un villageois en moins, et un loup-garou plus fort', () => {
    const g = partie(11), v = g.vil!, faux = restent(v).find((i) => i !== v.loup)!; sonne(g); g.ev = []; accuse(g, faux); expect(v.fautes).toBe(1); expect(dits(g, 'tort')).toHaveLength(1); let t = 0; run(g, 3, () => { t = Math.max(t, g.shots.filter((s) => s.k === 'tomate').length); }); expect(t).toBeGreaterThan(1); run(g, 1.5); expect(g.lieu).toBeFalsy(); expect(restent(v)).not.toContain(faux);
    const vie = (k: Game) => { sonne(k); accuse(k, k.vil!.loup); run(k, 2.5); return k.mobs.find((m) => m.k === 'garou')!.max; }, n = partie(11); n.vil!.loup = v.loup; n.t = g.t - (g.hors ?? 0); expect(vie(g) / vie(n)).toBeCloseTo(1.18, 1);
  });
  it('à raison : il se transforme, court après les bâtons, et le village paie', () => {
    const g = partie(12), v = g.vil!, p = g.players[0]; sonne(g); accuse(g, v.loup); expect(de(g, 'gens')).toHaveLength(8); run(g, 2.5); const m = g.mobs.find((q) => q.k === 'garou')!; expect(m).toBeTruthy(); expect(de(g, 'gens')).toHaveLength(7); let ch = false, mord = false; run(g, 26, () => { if (m.st === 'cherche') ch = true; if (m.st === 'chute' && m.vuln > 0) mord = true; if (m.st === 'cherche' || m.st === 'chute') expect(de(g, 'baton')).toHaveLength(1); });
    expect(ch).toBe(true); expect(mord).toBe(true); const n = p.items.length, lv = p.lvl; m.born = 0; hurtMob(g, m, 1e9, 0); expect(p.items.length).toBe(n + 2); expect(v.ph).toBe('fete'); run(g, 4); expect(p.lvl).toBeGreaterThanOrEqual(lv + 2); expect(g.lieu).toBeFalsy(); expect(p.be!.garou).toBe(1); run(g, 200); expect(v.ph).toBe('fete'); expect(g.mobs.some((q) => q.k === 'garou' || q.k === 'ombre')).toBe(false); expect(de(g, 'gens')).toHaveLength(7);
  });
  it('plus il reste de monde, plus les bâtons volent', () => { expect(tousLes(7)).toBeLessThan(tousLes(2)); expect(tousLes(0)).toBeGreaterThan(1e6); });
  it('à quinze minutes, il se montre tout seul', () => { const g = partie(13); g.t = SEUL - .1; run(g, .3, () => va(g, C + 600, C + 600)); expect((g.lieu as Arene).demon).toBe('garou'); run(g, 2.2); expect(g.mobs.some((m) => m.k === 'garou')).toBe(true); expect(Math.hypot(g.players[0].x - C, g.players[0].y - C)).toBeLessThan(ARENE_V); });
  it('à deux : tout le monde est appelé, chacun reçoit son butin', () => { const g = partie(14, setup('a'), setup('b', ['mage'])); va(g, C + 900, C, 1); sonne(g); expect(g.players.every((p) => Math.hypot(p.x - C, p.y - C) < 200)).toBe(true); accuse(g, g.vil!.loup); run(g, 3); const m = g.mobs.find((q) => q.k === 'garou')!; m.born = 0; g.ev.length = 0; hurtMob(g, m, 1e9, 1); const g0 = g.ev; run(g, 1.5); expect(g0).toBe(g.ev); expect(g.players.map((p) => g.ev.filter((e) => e.e === 'coffre' && e.to === p.id && e.quoi === 'butin').length)).toEqual([2, 2]); });
});
describe('Sainte-Méfiance : l’affichage', () => {
  it('l’instantané dit l’heure, ce qu’on sait et combien ils sont', () => { const g = partie(15); essaiVillage(g, 'indice'); const s = snapshot(g, 'a', []); expect(s.vil!.slice(0, 2)).toEqual([0, expect.any(Number)]); expect(s.vil!.slice(2, 5).filter((x) => x >= 0)).toHaveLength(1); expect(s.vil![5]).toBe(8); expect(snapshot(newGame(4, [setup('a')]), 'a', []).vil).toBeUndefined(); expect(JSON.parse(JSON.stringify(g.vil))).toEqual(g.vil); });
  it('la partie enregistrée reprend au même endroit', () => { const g = partie(16); g.vil!.t = .05; run(g, 1); const h = JSON.parse(JSON.stringify(g)) as Game; run(g, 5); run(h, 5); expect(h.vil).toEqual(g.vil); expect(h.mobs.length).toBe(g.mobs.length); void addMob; });
});
