// Les salles des donjons : à chacune sa règle, et le boss reprend celle de la deuxième.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, COMMUNES, DONJONS, DONJON_IDS, DT, PEINE, SIFFLE, SALLES, SIGNATURE, auFil, butSalle, cache, entre, hurtMob, newGame, newPorte, placesDalles, planDonjon, repartit, setInput, snapshot, step, surIlot, tireRegles, vieBoss, type Donjon, type DonjonId, type Game, type HeroId, type Mob, type RegleK } from '../src/index';

const partie = (n = 1, graine = 5): Game => {
  const g = newGame(graine, Array.from({ length: n }, (_, i) => ({ id: `j${i}`, name: `j${i}`, owned: BASE_HEROES, pity: 0, heroes: (n > 1 ? ['chevalier', 'mage'] : ['chevalier', 'archere', 'mage']).map((id) => ({ id: id as HeroId, up: { pv: 5, force: 5, cadence: 5 }, items: [] })) })));
  g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = newPorte(1e9); return g;
};
const L = (g: Game) => g.lieu as Donjon, R = (g: Game) => L(g).regle!;
const pose = (g: Game, i: number, x: number, y: number) => { const p = g.players[i]; p.x = x; p.y = y; p.trail = undefined as never; p.heroes.forEach((h) => { h.x = x; h.y = y; }); };
const fort = (g: Game, v = 1e6) => { for (const p of g.players) for (const h of p.heroes) { h.max = v; h.hp = v; h.sh = 0; } };
const pas = (g: Game, s: number, fin: () => boolean = () => false, avant: () => void = () => {}): string[] => { const o: string[] = []; for (let i = 0; i < s / DT && !g.over && !fin(); i++) { avant(); step(g); for (const e of g.ev) if (e.e === 'x') o.push(e.k); g.ev.length = 0; for (const p of g.players) { p.cards = null; p.pend = 0; } } return o; };
/** Va dans une salle dont la règle est k, sans monstres. Rend le rectangle de la salle. */
const salle = (k: RegleK, n = 1): { g: Game; r: { x: number; y: number; w: number; h: number } } => {
  const d = DONJON_IDS.find((q) => SIGNATURE[q] === k) ?? 'biblio';
  for (let s = 1; s < 200; s++) { const g = partie(n, s); entre(g, d); const P = planDonjon(L(g).graine, d), i = P.regles.indexOf(k, 1); if (i < 0) continue; for (let q = 1; q < i; q++) { for (const m of g.mobs) m.hp = 0; R(g).ph = 2; pas(g, .1); } expect(L(g).salle).toBe(i); expect(R(g).k).toBe(k); const r = P.rects[i * 2]; g.players.forEach((_, j) => pose(g, j, r.x + r.w / 2 + j * 20, r.y + r.h * .8)); fort(g); return { g, r }; }
  throw new Error(`pas de salle ${k}`);
};
const seuls = (g: Game, garde: (m: Mob) => boolean = () => false) => { g.mobs = g.mobs.filter(garde); if (L(g).regle) R(g).v = 0; };
const boss = (d: DonjonId, n = 1): { g: Game; b: Mob; r: { x: number; y: number; w: number; h: number } } => {
  const g = partie(n); entre(g, d); fort(g); for (let q = 0; q < 3; q++) { for (const m of g.mobs) m.hp = 0; R(g).ph = 2; pas(g, .1); } const r = planDonjon(L(g).graine, d).rects[8]; g.players.forEach((_, i) => pose(g, i, r.x + r.w / 2 + i * 20, r.y + r.h * .7)); pas(g, .2); fort(g); const b = g.mobs.find((m) => m.k === DONJONS[d].boss)!; expect(R(g).boss).toBe(true); return { g, b, r };
};

describe('le tirage des règles', () => {
  it('la deuxième salle apprend la règle du donjon, les deux autres en tirent deux différentes', () => {
    const vues = new Set<RegleK>(); for (const d of DONJON_IDS) for (let s = 1; s < 60; s++) { const l = tireRegles(s * 7919, d); expect(l[2]).toBe(SIGNATURE[d]); expect(l[1]).not.toBe(l[3]); for (const k of [l[1], l[3]]) { expect(COMMUNES).toContain(k); vues.add(k); } expect(tireRegles(s * 7919, d)).toEqual(l); } expect(vues.size).toBe(COMMUNES.length);
  });
  it('chaque règle a son nom et sa phrase, et celle d’un boss dit ce qu’il prépare', () => { for (const [k, s] of Object.entries(SALLES)) { expect(s.nom.length).toBeGreaterThan(3); expect(s.dit.length).toBeGreaterThan(20); expect(!!s.boss).toBe(Object.values(SIGNATURE).includes(k as RegleK)); } });
  it('ni la salle ni son boss ne disent leur règle : aux joueurs de la comprendre', () => {
    const rien = (g: Game, s: number) => { const o: string[] = []; for (let i = 0; i < s / DT; i++) { fort(g); step(g); for (const e of g.ev) if (e.e === 't' || e.e === 'm') o.push(JSON.stringify(e)); g.ev.length = 0; for (const p of g.players) { p.cards = null; p.pend = 0; } } return o.filter((q) => /salle:|defi:|fil|casque|règle/.test(q)); };
    for (const k of ['cachette', 'fils', 'aiguillages', 'lave', 'totems', 'cle', 'dalles'] as RegleK[]) { const { g } = salle(k); expect(rien(g, 6), k).toEqual([]); } for (const d of DONJON_IDS) expect(rien(boss(d).g, 6), d).toEqual([]);
  });
  it('vider la salle ne suffit plus : la grille attend que la règle soit remplie', () => { const { g } = salle('dalles'); pas(g, .2); seuls(g); const n = L(g).salle; pas(g, 3); expect(L(g).salle).toBe(n); expect(R(g).ph).toBe(1); });
  it('ce que voit l’écran suit la règle, et rien n’est envoyé dehors', () => { const { g } = salle('lave'); pas(g, .2); const s = snapshot(g, 'j0', []).re!; expect(s.k).toBe('lave'); expect(s.but).toBe(3); expect(s.o.length).toBe(R(g).o.length); g.lieu = null; expect(snapshot(g, 'j0', []).re).toBeUndefined(); });
});

describe('Chut !', () => {
  const abri = (g: Game) => { const o = R(g).o.find((q) => q.st)!, d = Math.hypot(o.x - R(g).sx, o.y - R(g).sy); return { o, x: o.x + (o.x - R(g).sx) / d * 70, y: o.y + (o.y - R(g).sy) / d * 70 }; };
  it('derrière une étagère, on ne reçoit rien, et l’étagère s’écroule', () => {
    const { g } = salle('cachette'); pas(g, .2); seuls(g); pas(g, 8, () => R(g).st === 1); expect(R(g).st).toBe(1); const a = abri(g); expect(cache(a, a.o, R(g).sx, R(g).sy)).toBe(true); pas(g, 5, () => R(g).st === 2, () => pose(g, 0, a.x, a.y)); expect(g.players[0].heroes.every((h) => h.hp === h.max)).toBe(true); expect(a.o.st).toBe(0);
  });
  it('à découvert, la volée coûte un tiers de la vie', () => {
    const { g, r } = salle('cachette'); pas(g, .2); seuls(g); pas(g, 8, () => R(g).st === 1); pas(g, 5, () => R(g).st === 2, () => pose(g, 0, r.x + r.w / 2, r.y + 40)); const h = g.players[0].heroes[0]; expect(1 - h.hp / h.max).toBeGreaterThan(.1); expect(1 - h.hp / h.max).toBeLessThanOrEqual(PEINE.volee + .01);
  });
  it('trois volées, et la grille s’ouvre', () => { const { g } = salle('cachette'); const n = L(g).salle; pas(g, .2); seuls(g); pas(g, 40, () => L(g).salle > n, () => fort(g)); expect(L(g).salle).toBe(n + 1); });
  it('le bibliothécaire réclame le silence, et la réserve rapporte des étagères', () => {
    const { g, b } = boss('biblio'); let n = 0, min = 9; pas(g, 90, () => n > 4, () => { fort(g); b.hp = b.max = 1e9; if (R(g).st === 1 && R(g).t === R(g).d) n++; min = Math.min(min, R(g).o.filter((o) => o.st).length); }); expect(n).toBeGreaterThan(2); expect(min).toBeGreaterThan(0);
  });
});

describe('Le sol est de la lave', () => {
  it('sur une dalle allumée on ne risque rien, ailleurs on brûle', () => {
    for (const sauf of [true, false]) { const { g, r } = salle('lave'); pas(g, .2); seuls(g); pas(g, 9, () => R(g).st === 1); const o = R(g).o.filter((q) => q.st), c = sauf ? o[0] : { x: r.x + 14, y: r.y + r.h - 14 }; expect(surIlot(c, R(g).o)).toBe(sauf); pas(g, 7, () => R(g).st === 0, () => pose(g, 0, c.x, c.y)); const h = g.players[0].heroes[0]; if (sauf) expect(h.hp).toBe(h.max); else { expect(1 - h.hp / h.max).toBeGreaterThan(.15); expect(1 - h.hp / h.max).toBeLessThan(.5); } }
  });
  it('les dalles rétrécissent, et il y en a toujours une à portée', () => {
    const { g } = salle('lave'); pas(g, .2); seuls(g); const t: number[] = [], loin: number[] = []; let av = 0; pas(g, 40, () => R(g).ph === 2, () => { fort(g); if (R(g).st === 1 && av === 0) { const o = R(g).o.filter((q) => q.st); t.push(o[0].st); loin.push(Math.min(...o.map((q) => Math.hypot(q.x - g.players[0].x, q.y - g.players[0].y)))); } av = R(g).st; }); expect(t.length).toBe(3); expect(t[2]).toBeLessThan(t[0]); for (const l of loin) expect(l).toBeLessThan(340);
  });
  it('en tout, il y a de la place pour chaque équipe ; sur une seule dalle, jamais pour toutes', () => {
    for (let n = 1; n <= 8; n++) for (const d of [2, 3, 4]) for (const libres of [1, 2]) { if (n > 5 && d < 4 || n > 1 && d < 3) continue; const l = placesDalles(n, d, libres); expect(l.length).toBe(d); expect(l.reduce((a, b) => a + b, 0), `${n} équipes, ${d} dalles`).toBeGreaterThanOrEqual(n); for (const q of l) { expect(q).toBeGreaterThan(0); if (n > 1) expect(q).toBeLessThan(n); } }
  });
  it('à chaque vague, de deux à huit équipes, chacune a une place à sa portée', () => {
    for (const n of [2, 3, 4, 6, 8]) { const { g } = salle('lave', n); pas(g, .2); seuls(g); let av = 0, vagues = 0; pas(g, 45, () => R(g).ph === 2, () => { fort(g); const l = R(g).o.filter((o) => o.st); if (R(g).st === 1 && av === 0) { vagues++; const va = repartit(g.players, l); expect(va.size).toBe(n); for (const o of l) { expect([...va.values()].filter((q) => q === o).length).toBeLessThanOrEqual(o.pl!); expect(o.pl).toBeLessThan(n); for (const q of l) if (q !== o) expect(Math.hypot(q.x - o.x, q.y - o.y)).toBeGreaterThan(q.st + o.st); } for (const p of g.players) expect(Math.hypot(va.get(p.id)!.x - p.x, va.get(p.id)!.y - p.y)).toBeLessThan(122 * (R(g).t - .6)); } av = R(g).st; }); expect(vagues, `${n} équipes`).toBe(3); }
  });
  it('dalle pleine : la première équipe est à l’abri, celle de trop brûle, et la place se libère quand on descend', () => {
    const { g } = salle('lave', 2); pas(g, .2); seuls(g); pas(g, 9, () => R(g).st === 1); const l = R(g).o.filter((q) => q.st), o = l[0]; expect(o.pl).toBe(1); pose(g, 1, l[1].x + 150, l[1].y + 150); pas(g, .2, () => false, () => pose(g, 0, o.x, o.y)); expect(o.qui).toEqual(['j0']);
    pas(g, 9, () => R(g).st === 0, () => { pose(g, 0, o.x, o.y); pose(g, 1, o.x + 8, o.y); }); const [a, b] = g.players.map((p) => p.heroes[0]); expect(a.hp).toBe(a.max); expect(b.hp).toBeLessThan(b.max);
    fort(g); pas(g, 9, () => R(g).st === 1); const q = R(g).o.find((e) => e.st && e.pl === 1)!; pas(g, .2, () => false, () => { pose(g, 0, q.x, q.y); pose(g, 1, q.x, q.y); }); expect(q.qui).toEqual(['j0']); pas(g, .2, () => false, () => { pose(g, 0, q.x + 200, q.y); pose(g, 1, q.x, q.y); }); expect(q.qui).toEqual(['j1']);
  });
  it('des robots qui suivent la règle trouvent chacun leur dalle', () => {
    for (const n of [2, 4, 6]) { const { g } = salle('lave', n); pas(g, .2); seuls(g); const regle = R(g); let min = 1; pas(g, 45, () => regle.ph === 2, () => { for (let i = 0; i < n; i++) { const p = g.players[i], b = butSalle(g, i), d = b ? Math.hypot(b.x - p.x, b.y - p.y) || 1 : 1, va = b && d > 12; setInput(g, p.id, va ? (b.x - p.x) / d : 0, va ? (b.y - p.y) / d : 0); for (const h of p.heroes) min = Math.min(min, h.hp / h.max); } }); expect(regle.n).toBe(3); expect(min, `${n} équipes`).toBeGreaterThan(.9); }
  });
  it('l’écran reçoit les places de chaque dalle et qui les occupe', () => { const { g } = salle('lave', 3); pas(g, .2); seuls(g); pas(g, 9, () => R(g).st === 1); const o = R(g).o.find((q) => q.st)!; pas(g, .2, () => false, () => pose(g, 2, o.x, o.y)); const v = snapshot(g, 'j0', []).re!.o.find((q) => q[0] === o.id)!; expect(v[5]).toBe(o.pl); expect(v[6]).toEqual([2]); });
  it('Braséro renverse ses braises pendant le combat', () => { const { g } = boss('volcan'); expect(pas(g, 60, () => R(g).st === 2, () => fort(g))).toContain('chauffe'); expect(R(g).st).toBe(2); });
  it('après la lave, Braséro laisse trois secondes pour descendre des dalles, même blessé', () => {
    for (const vie of [1, .3]) { const { g, b } = boss('volcan'); let fin = -1, n = 0; const reprises: number[] = []; for (let i = 0; i < 90 / DT && n < 2; i++) { fort(g); b.max = 1e6; b.hp = 1e6 * vie; const st = R(g).st, ids = new Set(g.zones.map((z) => z.id)); step(g); g.ev.length = 0; for (const p of g.players) { p.cards = null; p.pend = 0; } if (st === 2 && R(g).st === 0) { fin = g.t; n++; } if (fin < 0) continue; if (b.st || g.zones.some((z) => z.foe && !ids.has(z.id))) { reprises.push(g.t - fin); fin = -1; } }
      expect(n, `vie ${vie}`).toBe(2); expect(reprises.length).toBeGreaterThan(0); for (const r of reprises) expect(r).toBeGreaterThanOrEqual(2.95); expect(reprises[0]).toBeLessThan(5); }
  });
});

describe('Ne réveillez pas Mamie', () => {
  it('toucher un fil le casse, ralentit l’équipe et réveille toute la salle', () => {
    const { g } = salle('fils'); const p = g.players[0]; g.mobs = g.mobs.filter((m) => Math.hypot(m.x - p.x, m.y - p.y) > 230); pas(g, .1); expect(g.mobs.length).toBeGreaterThan(4); expect(g.mobs.every((m) => m.dort)).toBe(true); const f = R(g).f[0], n = g.mobs.length; pose(g, 0, (f[0] + f[2]) / 2, (f[1] + f[3]) / 2); const o = pas(g, .1); expect(o).toContain('filtouche'); expect(R(g).f.length).toBe(2); expect(g.mobs.some((m) => m.dort)).toBe(false); expect(g.mobs.length).toBeGreaterThan(n); expect(g.players[0].heroes[0].hp).toBeLessThan(g.players[0].heroes[0].max);
  });
  it('le passage existe toujours : on rejoint la pelote sans toucher un fil', () => {
    for (let s = 1; s < 30; s++) { const g = partie(1, s); entre(g, 'arachnides'); for (const m of g.mobs) m.hp = 0; R(g).ph = 2; pas(g, .1); const r = planDonjon(L(g).graine, 'arachnides').rects[4]; expect(R(g).f.length).toBe(3); for (const f of R(g).f) expect(r.w - Math.abs(f[2] - f[0])).toBeGreaterThan(110); }
  });
  it('un robot qui suit la règle coupe la pelote sans réveiller Mamie', () => {
    const { g } = salle('fils'); g.mobs = []; let al = 0; const p = g.players[0], n = L(g).salle; pas(g, 30, () => L(g).salle > n, () => { fort(g); const b = butSalle(g, 0); if (b) { const d = Math.hypot(b.x - p.x, b.y - p.y) || 1; setInput(g, 'j0', d < 12 ? 0 : (b.x - p.x) / d, d < 12 ? 0 : (b.y - p.y) / d); } al = Math.max(al, R(g).al); }); expect(L(g).salle).toBe(n + 1); expect(al).toBe(0);
  });
  it('Mamie tend ses fils en travers de l’arène, puis les retire', () => { const { g } = boss('arachnides'); pas(g, 60, () => R(g).st === 2, () => fort(g)); expect(R(g).f.length).toBeGreaterThan(1); expect(auFil({ x: R(g).f[0][0], y: R(g).f[0][1] }, R(g).f[0])).toBe(0); pas(g, 9, () => R(g).st === 0, () => fort(g)); expect(R(g).f.length).toBe(0); });
});

describe('Les aiguillages', () => {
  it('tenir le levier envoie le wagon sur l’éboulis, deux fois quand on est seul', () => {
    const { g } = salle('aiguillages'); const n = L(g).salle; pas(g, .2); seuls(g); expect(R(g).but).toBe(2); pas(g, 60, () => L(g).salle > n, () => { fort(g); const o = R(g).o?.find((q) => q.k === 'levier' && q.st === 1); if (o) pose(g, 0, o.x, o.y); }); expect(L(g).salle).toBe(n + 1);
  });
  it('sans levier, le wagon passe tout droit', () => { const { g, r } = salle('aiguillages'); pas(g, .2); seuls(g); pas(g, 15, () => false, () => pose(g, 0, r.x + r.w / 2, r.y + r.h - 40)); expect(R(g).n).toBe(0); });
  it('le wagon écrase un tiers de la vie, une seule fois', () => {
    const { g, r } = salle('aiguillages'); pas(g, .2); seuls(g); pas(g, 9, () => R(g).w!.st === 2, () => pose(g, 0, r.x + r.w / 2, R(g).w!.y)); pas(g, 5, () => R(g).w!.st !== 2, () => pose(g, 0, r.x + r.w / 2, R(g).w!.y)); const h = g.players[0].heroes[0]; expect(1 - h.hp / h.max).toBeGreaterThan(.1); expect(1 - h.hp / h.max).toBeLessThanOrEqual(PEINE.wagon + .01);
  });
  it('le Balourd encaisse sous son casque, et un wagon le lui enlève', () => {
    const { g, b, r } = boss('mine'); expect(b.casq).toBe(true); const coup = () => { const v = b.hp; hurtMob(g, b, 1000, 0, { h: 0 }); return v - b.hp; }; b.hp = b.max = 1e7; b.vuln = 0; const avec = coup();
    pas(g, 40, () => !b.casq, () => { fort(g); b.hp = 1e7; const o = R(g).o.find((q) => q.k === 'levier' && q.st === 1); if (o) pose(g, 0, o.x, o.y); }); expect(b.casq).toBe(false); expect(b.stun).toBeGreaterThan(1); b.vuln = 0; expect(coup() / avec).toBeGreaterThan(2.5);
    pas(g, 20, () => !!b.casq, () => { fort(g); b.hp = 1e7; pose(g, 0, r.x + 60, r.y + r.h - 60); }); expect(b.casq).toBe(true); expect(R(g).o.filter((q) => q.k === 'levier' && q.st === 1).length).toBe(1);
  });
});

describe('les règles communes', () => {
  it('une dalle seul, deux à deux ou trois joueurs, trois au-delà', () => { for (const [n, but] of [[1, 1], [2, 2], [3, 2], [4, 3], [6, 3]]) { const { g } = salle('dalles', n); expect(R(g).but).toBe(but); expect(R(g).o.length).toBe(but); } });
  it('rester sur la dalle l’enfonce ; en partir ne fait rien perdre', () => {
    const { g, r } = salle('dalles'); pas(g, .2); seuls(g); const o = R(g).o[0]; pas(g, 4, () => false, () => pose(g, 0, o.x, o.y)); const v = o.pr; expect(v).toBeGreaterThan(.4); pas(g, 3, () => false, () => pose(g, 0, r.x + 40, r.y + r.h - 40)); expect(o.pr).toBeCloseTo(v, 2); pas(g, 6, () => R(g).ph === 2, () => pose(g, 0, o.x, o.y)); expect(R(g).ph).toBe(2);
  });
  it('des renforts arrivent, mais pas sans fin', () => { const { g } = salle('dalles'); pas(g, .2); g.mobs = []; let n = 0; pas(g, 60, () => false, () => { fort(g); n += g.mobs.length; g.mobs = []; }); expect(n).toBeGreaterThan(6); expect(n).toBeLessThan(60); expect(R(g).v).toBe(0); });
  it('rien ne touche le chef tant que ses totems tiennent', () => {
    const { g } = salle('totems'); pas(g, .2); seuls(g, (m) => !!m.prot); const m = g.mobs[0]; expect(m).toBeTruthy(); const v = m.hp; hurtMob(g, m, 1e6, 0, { h: 0 }); expect(m.hp).toBe(v); pas(g, 20, () => R(g).ph === 2, () => { fort(g); const o = R(g).o.find((q) => !q.st); if (o) pose(g, 0, o.x, o.y); }); expect(m.prot).toBe(false); hurtMob(g, m, 1e6, 0, { h: 0 }); expect(m.hp).toBeLessThan(v);
  });
  it('le voleur qu’on laisse courir siffle des renforts, de plus en plus nombreux, mais jamais plus que la salle n’en supporte', () => {
    const { g } = salle('cle'); pas(g, .2); seuls(g, (m) => m.id === R(g).al); const m = g.mobs[0], n: number[] = []; let av = 1; const o = pas(g, SIFFLE.avant - .6, () => false, () => { fort(g); m.hp = m.max = 1e7; }); expect(o).not.toContain('appelle'); expect(g.mobs.length).toBe(1);
    const cris = pas(g, SIFFLE.puis * 3 + 1, () => false, () => { fort(g); m.hp = 1e7; if (g.mobs.length > 1) { n.push(g.mobs.length - 1); g.mobs = g.mobs.filter((q) => q === m); } av++; }).filter((k) => k === 'appelle').length; expect(cris).toBeGreaterThan(2); expect(n.length).toBe(cris); expect(n[n.length - 1]).toBeGreaterThan(n[0]);
    let max = 0; pas(g, 60, () => false, () => { fort(g); m.hp = 1e7; for (const q of g.mobs) q.hp = Math.max(q.hp, 1e6); max = Math.max(max, g.mobs.length); }); expect(max).toBeGreaterThan(R(g).vn * 2); expect(max).toBeLessThanOrEqual(R(g).vn * 5 + 2);
    m.hp = 1; hurtMob(g, m, 1e9, 0, { h: 0 }); m.hp = 0; expect(pas(g, 20, () => false, () => fort(g))).not.toContain('appelle');
  });
  it('le voleur s’enfuit, reste dans la salle, s’essouffle, et sa chute ouvre la grille', () => {
    const { g, r } = salle('cle'); const n = L(g).salle; pas(g, .2); seuls(g, (m) => m.id === R(g).al); const m = g.mobs[0]; expect(m.k).toBe('gobelin'); m.hp = m.max = 1e7; let souffle = 0, dehors = 0; pas(g, 20, () => false, () => { fort(g); m.hp = 1e7; const p = g.players[0], d = Math.hypot(m.x - p.x, m.y - p.y) || 1; setInput(g, 'j0', (m.x - p.x) / d, (m.y - p.y) / d); if (m.st === 'souffle') souffle++; if (m.x < r.x || m.x > r.x + r.w || m.y < r.y || m.y > r.y + r.h) dehors++; }); expect(souffle).toBeGreaterThan(20); expect(dehors).toBe(0); expect(L(g).salle).toBe(n); for (const q of g.mobs) q.hp = 0; pas(g, .5); expect(L(g).salle).toBe(n + 1);
  });
});

it('à quatre joueurs et plus, les boss de donjon sont plus solides', () => { for (const d of DONJON_IDS) { expect(vieBoss(d, 4)).toBeGreaterThan(vieBoss(d, 3)); expect(vieBoss(d, 1)).toBe(vieBoss(d, 3)); } });
it('une règle en cours reprend à l’identique après une sauvegarde', () => { for (const k of ['cachette', 'lave', 'aiguillages', 'cle'] as RegleK[]) { const { g } = salle(k); setInput(g, 'j0', .3, -1); pas(g, 4); const c = JSON.parse(JSON.stringify(g)) as Game; pas(g, 5); pas(c, 5); expect(JSON.stringify(c), k).toBe(JSON.stringify(g)); } });