import { describe, expect, it } from 'vitest';
import { CRANS, DT, JETS, MAITRE_A, MAITRE_RETOUR, MAX_CRAN, MOBS, abandon, addMob, age, arene, arriveeMaitre, gainCran, healHero, hurtHero, hurtMob, maitre, newGame, objetsCran, paie, reroll, results, snapshot, step, type Game, type HeroId, type Mob, AGONIE, ETALE, RAMASSE } from '../src';
/** Un boss tombe, son butin se montre, et seulement après on le gagne */
const BUTIN = AGONIE + ETALE + RAMASSE + .15;
const setup = (id = 'a', heroes: HeroId[] = ['chevalier', 'archere', 'pretre']) => ({ id, name: id, owned: heroes, pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 5, force: 5, cadence: 5 }, items: [] })) });
const jeu = (cran = 0, n = 1, seed = 33): Game => { const g = newGame(seed, Array.from({ length: n }, (_, i) => setup('abcdef'[i])), 0, null, cran); g.evt = { k: '', next: 1e9 } as never; g.porte = { next: 1e9 } as never; return g; };
/** Rien que lui : pas de foule, pas d'autres boss, et une équipe qui ne tombe pas */
const seul = (g: Game) => { g.spawn = g.wave = g.semi = 1e9; g.bossT = Math.max(g.bossT, 500); for (const p of g.players) { p.cards = null; p.pend = 0; for (const h of p.heroes) { h.dead = 0; h.hp = h.max; } } };
const avance = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s / DT && !g.over; i++) { seul(g); f?.(); step(g); } };
const venir = (g: Game): Mob => { g.t = arriveeMaitre(g) - 16; const vus: string[] = []; for (let i = 0; i < 30 / DT && !g.mobs.some((m) => m.k === 'maitre'); i++) { seul(g); g.mobs = g.mobs.filter((m) => MOBS[m.k].boss); g.ev = []; step(g); for (const e of g.ev) if (e.e === 't' && e.k) vus.push(e.k); } expect(vus).toEqual(['paravent', 'maitre']); return g.mobs.find((m) => m.k === 'maitre')!; };

describe('le Maître du Donjon', () => {
  it('prévient, puis arrive à 12 minutes, à 10 au dernier cran', () => {
    for (const [c, t] of [[0, 720], [9, 720], [10, 600]]) { const g = jeu(c), m = venir(g); expect(age(g)).toBeGreaterThanOrEqual(t); expect(age(g)).toBeLessThan(t + 2); expect(g.players.some((p) => Math.hypot(p.x - m.x, p.y - m.y) < 480)).toBe(true); }
    expect(MAITRE_A).toBe(720);
  });
  it('les boss du château attendent qu’il soit parti', () => { const g = jeu(); venir(g); g.bossT = 3; for (let i = 0; i < 150; i++) { const b = g.bossT; seul(g); g.bossT = b; step(g); } expect(g.bossT).toBe(3); });
  it('lance un dé, attaque, et trébuche sur un 1', () => {
    const g = jeu(), m = venir(g), vus = new Set<number>(); let chutes = 0, dés = 0, premier = 0; const dits: string[] = [];
    avance(g, 400, () => { m.hp = m.max; g.mobs = g.mobs.filter((q) => q === m); g.players[0].x = m.x + 90; g.players[0].y = m.y; for (const e of g.ev) { if (e.e === 'x' && e.k === 'de') { dés++; premier ||= e.p; vus.add(e.p); } if (e.e === 'x' && e.k === 'trebuche') chutes++; if (e.e === 'dit' && e.m === m.id) dits.push(e.t); } g.ev = []; });
    expect(dés).toBeGreaterThan(60); expect(premier).not.toBe(1); expect(chutes).toBeGreaterThan(dés / 9); expect(vus.has(1) && vus.has(20)).toBe(true); expect([...vus].every((n) => n >= 1 && n <= 20)).toBe(true); expect(dits.length).toBeGreaterThan(50);
  });
  it('chaque jet de 2 à 20 a son attaque, et chacune fait quelque chose', () => {
    for (let n = 2; n <= 20; n++) expect(JETS.some((j) => n >= j.de)).toBe(true);
    for (const n of [2, 7, 10, 15, 18, 20]) { const g = jeu(), m = venir(g); seul(g); g.zones = []; const nb = g.mobs.length; Object.assign(m, { x: g.players[0].x + 120, y: g.players[0].y, st: 'de', stT: 0, de: n, tp: 0, born: 0 }); maitre(g, m, 120); expect(g.zones.length + g.mobs.length - nb, `jet ${n}`).toBeGreaterThan(0); expect(g.ev.some((e) => e.e === 'dit')).toBe(true); }
  });
  it('derrière son paravent il encaisse moins ; par terre il encaisse plus', () => {
    const g = jeu(), m = venir(g); m.born = 0; const a = hurtMob(g, m, 100, 0, { fin: true }); Object.assign(m, { st: 'chute', stT: 4 }); m.vuln = 1; const b = hurtMob(g, m, 100, 0, { fin: true }); expect(b).toBeGreaterThan(a * 1.9); expect(snapshot(g, 'a', []).m.find((q) => q[1] === 'maitre')![5] & 65536).toBeTruthy();
  });
  it('battu, il ne compte pas le jet : récompenses, suite plus dure, et il revient', () => {
    const g = jeu(2, 2), m = venir(g); m.born = 0; const n0 = g.players.map((p) => p.lvl), dur = addMob(g, 'gelee', 100, 100).max; g.mobs.pop(); g.ev = []; hurtMob(g, m, 1e9, 0, { h: 0 });
    expect(g.ev.some((e) => e.e === 't' && e.k === 'battu' && /Cran 3 ouvert/.test(e.t))).toBe(true); expect(g.over).toBeNull(); g.players.forEach((p) => { expect(p.items.length).toBeGreaterThan(0); expect(p.bosses).toBe(1); });
    expect(addMob(g, 'gelee', 100, 100).max).toBeCloseTo(dur * 1.24, 3); expect(g.maitre!.t).toBeCloseTo(age(g) + MAITRE_RETOUR, 1); expect(snapshot(g, 'a', []).ma).toBeUndefined();
    avance(g, BUTIN); g.players.forEach((p, i) => expect(p.lvl).toBeGreaterThanOrEqual(n0[i] + 2)); g.t += MAITRE_RETOUR - 20; const v: string[] = []; avance(g, 30, () => { for (const e of g.ev) if (e.e === 't' && e.k) v.push(e.k); g.ev = []; }); expect(v).toContain('maitre'); abandon(g); expect(results(g).every((r) => r.maitre === 1 && r.cran === 2)).toBe(true);
  });
  it('il suit le chrono affiché : au retour d’un long donjon, le paravent prévient d’abord', () => {
    const g = jeu(); g.hors = 200; g.t = 700; g.maitre = { t: MAITRE_A, n: 0, vu: false, id: 0 }; expect(snapshot(g, 'a', []).ma).toBe(20); g.t = 760; const vus: string[] = []; avance(g, 5, () => { for (const e of g.ev) if (e.e === 't' && e.k) vus.push(e.k); g.ev = []; }); expect(vus).toEqual(['paravent']); avance(g, 11, () => { for (const e of g.ev) if (e.e === 't' && e.k) vus.push(e.k); g.ev = []; for (const p of g.players) for (const h of p.heroes) h.hp = h.max; }); expect(vus).toContain('maitre');
  });
  it('tant qu’il est là, les autres monstres se font rares, sans vague ni costaud', () => {
    const foule = (il: boolean) => { const g = jeu(); g.t = 721; if (il) venir(g); g.mobs = g.mobs.filter((m) => m.k === 'maitre'); g.wave = g.t + 1; g.semi = 1; g.spawn = 0; g.bossT = 99; let n = 0; for (let i = 0; i < 9 / DT; i++) { const M = g.mobs.find((m) => m.k === 'maitre'); if (M) Object.assign(M, { st: '', stT: 9, hp: M.max }); if (!il) g.maitre = { t: 1e9, n: 0, vu: false, id: 0 }; for (const p of g.players) for (const h of p.heroes) h.hp = h.max; step(g); n = Math.max(n, g.mobs.length); } return { n, semi: g.mobs.some((m) => MOBS[m.k].semi) }; };
    const avec = foule(true), sans = foule(false); expect(avec.n).toBeLessThan(sans.n * .6); expect(avec.semi).toBe(false);
  });
  it('une arène ne le fait pas arriver, et une vieille partie sans lui continue', () => { const g = jeu(); g.t = 700; arene(g, { x: 2000, y: 2000 }, 'golem'); avance(g, 60, () => { for (const m of g.mobs) m.hp = m.max; }); expect(g.maitre?.vu ?? false).toBe(false); const h = jeu(); delete h.maitre; step(h); expect(h.maitre!.n).toBe(0); });
});

describe('les crans de difficulté', () => {
  it('dix crans, tous nommés, et des gains qui montent', () => { expect(MAX_CRAN).toBe(10); expect(new Set(CRANS.map((c) => c.nom)).size).toBe(10); for (const c of CRANS) for (const k of ['nom', 'regle', 'blague'] as const) expect(c[k].length).toBeGreaterThan(5); for (let c = 1; c <= 10; c++) expect(objetsCran(c)).toBeGreaterThanOrEqual(objetsCran(c - 1)); expect(gainCran(0)).toBe(''); expect(gainCran(3)).toBe('Or +36 %, et 1 objet de plus à partir de 4 minutes'); });
  it('chaque règle s’applique à partir de son cran', () => {
    const v = (c: number) => addMob(jeu(c), 'gelee', 9, 9); expect(v(1).max / v(0).max).toBeCloseTo(1.15); expect(v(6).dmg / v(5).dmg).toBeCloseTo(1.15); expect(v(5).dmg).toBeCloseTo(v(0).dmg);
    expect(jeu(3).bossT).toBe(210); expect(jeu(4).bossT).toBe(180); expect(newGame(3, [setup()], 0, 'horaires', 4).bossT).toBe(110);
    const mort = (c: number) => { const g = jeu(c), h = g.players[0].heroes[1]; for (let i = 0; i < 40 && h.dead <= 0; i++) hurtHero(g, 0, h, 1e6, 'gelee'); return h.dead; }; expect(mort(5) / mort(4)).toBeCloseTo(1.3);
    const soin = (c: number) => { const g = jeu(c), h = g.players[0].heroes[0]; h.hp = 1; healHero(g, h, 50); return h.hp - 1; }; expect(soin(9) / soin(8)).toBeCloseTo(.8);
    const relance = (c: number) => { const g = jeu(c), p = g.players[0]; p.pend = 1; p.cards = [{ h: null, k: 'p', id: 'bottes', lvl: 1 }]; reroll(g, 'a'); return p.reroll; }; expect(relance(7)).toBe(1); expect(relance(8)).toBe(0); expect(snapshot(jeu(8), 'a', []).me.re).toBe(-1);
    const or = (c: number) => { const g = jeu(c); let n = 0; for (let i = 0; i < 400; i++) n += paie(g, 10); return n; }; expect(or(5) / or(0)).toBeCloseTo(1.6, 1);
  });
  it('objets en plus à la fin, seulement après 4 minutes', () => { const n = (c: number, t: number) => { const g = jeu(c); g.t = t; abandon(g); return g.players[0].items.length; }; expect(n(8, 300) - n(0, 300)).toBe(3); expect(n(8, 200) - n(0, 200)).toBe(0); });
});
