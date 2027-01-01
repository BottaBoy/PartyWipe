// Les attaques en duo : la charge à coups de parfaits, le secret, et ce que fait chacun des vingt-cinq.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, CHARGE, DUOS, DUO_IDS, FAITS, HEROES, INDICES, MOBS, RING, SKILLS, addMob, age, cast, chargeDe, cleDuo, duosDe, effetDuo, essaie, hurtHero, newGame, refresh, results, setInput, snapshot, step, tap, tombeHero, type DuoId, type Ev, type Game, type HeroId, type MobId, type PlayerSetup, type SkillId } from '../src';
const setup = (id: string, heroes: HeroId[], faits = {}): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, zones: ['plaine'], faits, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const calme = (g: Game) => { g.spawn = 9; g.wave = g.t + 99; g.semi = 99; g.bossT = 200; if (g.evt) g.evt.next = g.t + 99; if (g.porte) g.porte.next = g.t + 99; if (g.maitre) g.maitre.t = g.t + 999; };
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { calme(g); f?.(); step(g); } };
/** Une équipe qui n'attaque pas toute seule : ses deux héros ont l'attaque de leur duo, rechargée dans très longtemps */
const scene = (d: DuoId, mobs: [MobId, number, number][] = [], vie = 1e6, equipes?: [HeroId[], HeroId[]]) => {
  const D = DUOS[d], g = newGame(7, equipes ? equipes.map((l, i) => setup('ab'[i], l)) : [setup('a', [D.a[0], D.b[0]])]); g.mobs = []; g.picks = []; g.minions = [];
  for (const p of g.players) for (const h of p.heroes) { h.m.esquive = -9; h.sk = []; for (const [id, s] of [D.a, D.b]) if (h.id === id) h.sk.push({ id: s, lvl: 1, cd: 999, max: 9, ring: 0 }); }
  const p = g.players[0]; for (const [k, x, y] of mobs) { const m = addMob(g, k, p.x + x, p.y + y); m.born = 0; m.hp = m.max = vie; m.dmg = .001; }
  return { g, p, muet: () => { for (const q of g.players) for (const h of q.heroes) { h.atk = 9; h.pa = {}; } } };
};
const FOULE: [MobId, number, number][] = Array.from({ length: 12 }, (_, i) => ['gobelin', Math.cos(i * 2.4) * (50 + i * 11), Math.sin(i * 2.4) * (45 + i * 9)]);
const parfait = (g: Game, pi: number, hi: number) => { const s = g.players[pi].heroes[hi].sk[0]; cast(g, pi, hi, s, true); s.cd = 999; };
const duos = (l: Ev[]) => l.filter((e) => e.e === 'duo') as Extract<Ev, { e: 'duo' }>[];

describe('la liste', () => {
  it('vingt-cinq duos, chacun entre deux héros différents, avec une attaque qu’ils ont vraiment', () => {
    expect(DUO_IDS).toHaveLength(25); for (const id of DUO_IDS) { const d = DUOS[id]; expect(d.id).toBe(id); expect(d.a[0]).not.toBe(d.b[0]); for (const [h, s] of [d.a, d.b]) { expect(HEROES[h].skills).toContain(s); expect(SKILLS[s].hero).toBe(h); } }
    expect(new Set(DUO_IDS.map((d) => DUOS[d].nom)).size).toBe(25);
  });
  it('rien ne trahit un duo dans ce qu’on lit à la taverne', () => { const lu = JSON.stringify([HEROES, SKILLS, INDICES]); for (const id of DUO_IDS) if (id !== 'taverne' && id !== 'soleil') expect(lu).not.toContain(DUOS[id].nom); }); // la quatrième taverne est dans l’histoire de Pyrus, et « Un, deux, trois, soleil » est déjà l’attaque de Colin
  it('chaque découverte a sa place dans les compteurs gardés, avec une clé assez courte', () => { for (const id of DUO_IDS) { expect(FAITS).toContain(cleDuo(id)); expect(cleDuo(id).length).toBeLessThanOrEqual(20); } });
});

describe('la charge', () => {
  it('trois parfaits, dont au moins un de chacun', () => {
    const { g } = scene('flambee', FOULE); expect(duosDe(g, 0)).toEqual([]); parfait(g, 0, 0); expect(duosDe(g, 0).map((d) => d.slice(1))).toEqual([['', 1, 0]]); parfait(g, 0, 0); parfait(g, 0, 0); parfait(g, 0, 0); expect(chargeDe(g.duos![0])).toBe(2);
    parfait(g, 0, 1); expect(chargeDe(g.duos![0])).toBe(CHARGE);
  });
  it('un coup ordinaire ne charge rien', () => { const { g } = scene('flambee', FOULE); const s = g.players[0].heroes[0].sk[0]; cast(g, 0, 0, s, false); expect(g.duos ?? []).toEqual([]); });
  it('il faut les deux bonnes attaques', () => { const { g, p } = scene('flambee', FOULE); p.heroes[1].sk[0].id = 'givre' as SkillId; parfait(g, 0, 0); expect(g.duos ?? []).toEqual([]); });
  it('un seul duo par héros à la fois, et la case s’en va une fois lancé', () => {
    const { g, muet } = scene('flambee', FOULE); parfait(g, 0, 0); parfait(g, 0, 1); parfait(g, 0, 1); muet(); run(g, .2, muet); expect(g.duos![0].ring).toBeGreaterThan(0); g.ev = []; tap(g, 'a', -1, g.duos![0].id, .8); expect(duos(g.ev)).toHaveLength(1); expect(duos(g.ev)[0]).toMatchObject({ d: 'flambee', neuf: 1, ok: 1, to: 'a' }); expect(duosDe(g, 0)).toEqual([]);
    parfait(g, 0, 0); expect(duosDe(g, 0)).toEqual([]); run(g, 3, muet); parfait(g, 0, 0); expect(duosDe(g, 0).map((d) => d.slice(1))).toEqual([['flambee', 1, 0]]);
  });
  it('personne n’appuie : il part tout seul à la fin du cercle, sans le bonus du parfait', () => { const { g, muet } = scene('flambee', FOULE); parfait(g, 0, 0); parfait(g, 0, 1); parfait(g, 0, 1); g.ev = []; const l: Ev[] = []; run(g, RING + .3, () => { muet(); l.push(...g.ev); g.ev = []; }); l.push(...g.ev); expect(duos(l)).toHaveLength(1); expect(duos(l)[0].ok).toBe(0); });
  it('il attend du monde : pas de départ pour un gobelin perdu, ni pendant qu’un des deux est à terre', () => {
    const { g, p, muet } = scene('flambee', [['gobelin', 60, 0]]); parfait(g, 0, 0); parfait(g, 0, 1); parfait(g, 0, 1); run(g, 3, muet); expect(chargeDe(g.duos![0])).toBe(CHARGE); expect(g.duos![0].ring).toBe(0);
    for (const [k, x, y] of FOULE) { const m = addMob(g, k, p.x + x, p.y + y); m.born = 0; m.hp = m.max = 1e6; m.dmg = .001; } p.heroes[1].dead = 2; run(g, 1, muet); expect(g.duos![0].ring).toBe(0); run(g, 1.5, muet); expect(g.duos![0].ring).toBeGreaterThan(0);
  });
  it('deux joueurs : chacun voit la case, et le premier qui appuie lance pour les deux', () => {
    const { g, muet } = scene('flambee', FOULE, 1e6, [['archere', 'pretre'], ['mage']]); parfait(g, 0, 0); parfait(g, 1, 0); parfait(g, 1, 0); expect(duosDe(g, 0)).toHaveLength(1); expect(duosDe(g, 1)).toHaveLength(1); run(g, .5, muet); g.ev = []; tap(g, 'b', -1, g.duos![0].id, .8);
    expect(duos(g.ev).map((e) => e.to).sort()).toEqual(['a', 'b']); expect(snapshot(g, 'a', g.ev).ev.filter((e) => e.e === 'duo')).toHaveLength(1); g.ev = []; tap(g, 'a', -1, g.duos![0].id, .8); expect(duos(g.ev)).toHaveLength(0);
  });
  it('deux joueurs trop loin l’un de l’autre : il attend', () => { const { g, muet } = scene('flambee', FOULE, 1e6, [['archere', 'pretre'], ['mage']]); parfait(g, 0, 0); parfait(g, 1, 0); parfait(g, 1, 0); const q = g.players[1]; run(g, 2, () => { muet(); q.x = g.players[0].x + 700; for (const h of q.heroes) { h.x = q.x; h.y = q.y; } }); expect(g.duos![0].ring).toBe(0); });
  it('le partenaire est d’abord cherché dans l’équipe, et n’est pris qu’une fois', () => { const { g } = scene('flambee', FOULE, 1e6, [['archere', 'mage'], ['archere', 'pretre']]); parfait(g, 0, 1); expect(g.duos![0]).toMatchObject({ a: [0, 0], b: [0, 1] }); parfait(g, 1, 0); expect(g.duos).toHaveLength(1); });
  it('la partie gardée et relue reprend où elle en était', () => { const { g, muet } = scene('poney', FOULE); parfait(g, 0, 0); parfait(g, 0, 1); parfait(g, 0, 1); run(g, 2.4, muet); expect(g.zones.some((z) => z.k === 'd_poney')).toBe(true); const c = JSON.parse(JSON.stringify(g)) as Game; for (const x of [g, c]) { x.ev = []; run(x, 3); x.ev = []; } expect(JSON.stringify(c)).toBe(JSON.stringify(g)); });
  it('ni dans la leçon, ni au château', () => { const { g } = scene('flambee', FOULE); g.tuto = {} as never; parfait(g, 0, 0); expect(g.duos ?? []).toEqual([]); });
});

describe('le secret', () => {
  it('« ? » tant qu’on ne l’a pas vu, et on s’en souvient d’une partie à l’autre', () => {
    const { g, p, muet } = scene('eclipse', FOULE); parfait(g, 0, 0); parfait(g, 0, 1); parfait(g, 0, 1); expect(snapshot(g, 'a', []).me.du![0][1]).toBe(''); expect(JSON.stringify(snapshot(g, 'a', []))).not.toContain('eclipse'); run(g, RING + .3, muet); expect(p.fa![cleDuo('eclipse')]).toBe(1); expect(results(g)[0].faits![cleDuo('eclipse')]).toBe(1);
    const k = newGame(7, [setup('a', ['soleil', 'lune'], { [cleDuo('eclipse')]: 1 })]); k.players[0].heroes.forEach((h, i) => { h.sk = [{ id: (['midi', 'croissant'] as const)[i], lvl: 1, cd: 0, max: 9, ring: 1 }]; }); cast(k, 0, 0, k.players[0].heroes[0].sk[0], true); expect(duosDe(k, 0)[0][1]).toBe('eclipse');
  });
});

describe('ce que fait chacun', () => {
  const mesure: string[] = [];
  const joue = (d: DuoId, mobs: [MobId, number, number][], vie: number, s = DUOS[d].dur + .6) => { const { g, p, muet } = scene(d, mobs, vie); muet(); const avant = [...g.mobs]; g.ev = []; effetDuo(g, d, [0, 0], [0, 1], false); const ev: Ev[] = []; run(g, s, () => { muet(); for (const m of g.mobs) m.b = undefined; ev.push(...g.ev); g.ev = []; }); return { g, p, avant, ev }; };
  const SANS_DEGATS: DuoId[] = ['moutons', 'heuressup'];
  it('les petits y passent presque tous, même à la vingtième minute', () => {
    for (const d of DUO_IDS) { if (SANS_DEGATS.includes(d) || DUOS[d].veut === 'gros') continue; const { avant } = joue(d, FOULE, 400), perdu = avant.reduce((a, m) => a + Math.min(1, (400 - Math.max(0, m.hp)) / 400), 0) / avant.length; expect([d, Math.round(perdu * 100)]).toEqual([d, expect.any(Number)]); expect(perdu, `${d} ${perdu}`).toBeGreaterThan(d === 'chut' || d === 'urgences' || d === 'soleil' ? .1 : .3); }
  });
  it('un boss sent passer les duos faits pour lui, et s’en remet', () => {
    for (const d of DUO_IDS) { if (SANS_DEGATS.includes(d)) continue; const { avant } = joue(d, [['roiescargot', 120, 10]], 1e6), k = 1 - avant[0].hp / 1e6; if (DUOS[d].veut === 'gros') { expect(k, `${d} ${k}`).toBeGreaterThan(.09); expect(k, `${d} ${k}`).toBeLessThan(.17); } else expect(k, `${d} ${k}`).toBeLessThan(.085); }
  });
  it('rien de cassé, même sans personne en face, ni à deux pas du bord, ni quand un des deux tombe', () => {
    for (const d of DUO_IDS) for (const cas of [0, 1, 2]) { const { g, p, muet } = scene(d, cas === 1 ? [] : FOULE, 300); if (cas === 2) { p.x = 40; p.y = 60; for (const h of p.heroes) { h.x = 40; h.y = 60; } } effetDuo(g, d, [0, 0], [0, 1], true); run(g, .7, muet); if (cas === 0) tombeHero(g, 0, p.heroes[1], 'troll'); run(g, DUOS[d].dur + 1, () => { muet(); const s = JSON.stringify(snapshot(g, 'a', g.ev)); expect(s, d).not.toMatch(/NaN|null,null/); g.ev = []; }); expect(g.zones.some((z) => z.k.startsWith('d_')), d).toBe(false); for (const h of p.heroes) { expect(h.scene, d).toBeUndefined(); expect(Number.isFinite(h.x + h.y + h.hp)).toBe(true); } }
  });
  it('un héros en scène est intouchable, et revient près de son équipe', () => { const { g, p, muet } = scene('pasencore', FOULE); effetDuo(g, 'pasencore', [0, 0], [0, 1], false); run(g, 1, muet); const h = p.heroes[0], v = h.hp; h.dash = 0; hurtHero(g, 0, h, 50, 'troll'); expect(h.hp).toBe(v); expect(snapshot(g, 'a', []).pl[0].sc).toEqual([0, 1]); run(g, 6, muet); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(160); expect(snapshot(g, 'a', []).pl[0].sc).toBeUndefined(); });
  it('tous les deux en scène, l’équipe continue d’avancer', () => { const { g, p, muet } = scene('chienchat', FOULE); effetDuo(g, 'chienchat', [0, 0], [0, 1], false); const x = p.x; run(g, 2, () => { muet(); setInput(g, 'a', 1, 0); }); expect(Math.abs(p.x - x)).toBeGreaterThan(100); });
  it('ceux qui bloquent tiennent tout l’écran, un boss bien moins longtemps', () => { for (const d of ['chut', 'cloches', 'moutons', 'soleil'] as DuoId[]) { const { g, muet } = scene(d, [...FOULE, ['roiescargot', 150, 0]]); effetDuo(g, d, [0, 0], [0, 1], false); let n = 0; run(g, DUOS[d].dur, () => { muet(); n = Math.max(n, g.mobs.filter((m) => m.stun > 0).length); }); expect(n, d).toBeGreaterThanOrEqual(11); } });
  it('les canards sont des canards, puis ils partent avec l’eau', () => { const { g, muet } = scene('canards', FOULE, 60); effetDuo(g, 'canards', [0, 0], [0, 1], false); run(g, 2, muet); expect(g.mobs.filter((m) => (m.cn ?? 0) > 0).length).toBeGreaterThanOrEqual(11); run(g, 3.5, muet); expect(g.mobs).toHaveLength(0); });
  it('le buffet, le navet, le thé et les urgences soignent ; les urgences relèvent aussi', () => {
    for (const d of ['buffet', 'navet', 'the', 'urgences'] as DuoId[]) { const { g, p, muet } = scene(d, FOULE, 40); for (const h of p.heroes) h.hp = h.max * .3; effetDuo(g, d, [0, 0], [0, 1], false); run(g, DUOS[d].dur, muet); expect(p.heroes.reduce((a, h) => a + h.hp / h.max, 0) / 2, d).toBeGreaterThan(.5); }
    const g = newGame(7, [setup('a', ['momie', 'vampire', 'mage'])]); g.mobs = []; const o = g.players[0].heroes[2]; o.dead = 20; o.hp = 0; effetDuo(g, 'urgences', [0, 0], [0, 1], false); run(g, 3.4); expect(o.dead).toBeLessThanOrEqual(0); expect(o.hp).toBeGreaterThan(o.max * .4);
  });
  it('en heures supplémentaires, les vaincus changent de camp', () => { const { g, p } = scene('heuressup', FOULE, 1); effetDuo(g, 'heuressup', [0, 0], [0, 1], false); run(g, 4, () => { for (const h of p.heroes) h.hp = h.max; }); expect(g.minions.filter((m) => m.p === 0).length).toBeGreaterThanOrEqual(5); expect(g.minions.length).toBeLessThanOrEqual(16); });
  it('les impôts rentrent, mais pas à l’infini', () => { const { g, muet } = scene('impots', FOULE, 30); const or = g.players[0].gold; effetDuo(g, 'impots', [0, 0], [0, 1], false); run(g, 5, muet); const n = g.players[0].gold - or + g.picks.filter((q) => q.k === 'or').reduce((a, q) => a + q.v, 0); expect(n).toBeGreaterThanOrEqual(8); expect(n).toBeLessThan(60); });
});

describe('les essais de l’admin', () => {
  it('remplir les duos de l’équipe, ou en jouer un tout de suite sans rien découvrir', () => { const g = newGame(7, [setup('a', ['archere', 'mage'])]); expect(essaie(g, 'a', 'duos')).toBe(true); expect(duosDe(g, 0)).toHaveLength(1); for (const d of DUO_IDS) expect(essaie(g, 'a', `duo:${d}`)).toBe(true); expect(essaie(g, 'a', 'duo:nimporte')).toBe(false); expect(essaie(g, 'a', 'duo')).toBe(false); run(g, 2); expect(Object.keys(g.players[0].fa ?? {}).filter((k) => k.startsWith('d_'))).toEqual([]); });
});
void age; void refresh; void MOBS;
