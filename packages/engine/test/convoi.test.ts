import { describe, expect, it } from 'vitest';
import { ABRI_C, ARENE_C, CHOIX, DT, FOND, MOBS, PORTE_S, REGIONS, SALADE, SEUL_C, SIZE, addMob, chaines, essaiConvoi, fouleC, graineDe, hurtMob, klaxonne, longueur, newGame, ouvertes, poidsDe, regionDe, snapshot, step, surRoute, tarif, trajet, voieDe, worldOf, type Arene, type Game, type HeroId, type MobId, type PlayerSetup, AGONIE, ETALE, RAMASSE } from '../src/index.ts';
/** Un boss tombe, son butin se montre, et seulement après on le gagne */
const BUTIN = AGONIE + ETALE + RAMASSE + .15;

const V = (n: number) => graineDe('convoi', n);
const setup = (id: string, heroes: HeroId[] = ['chevalier']): PlayerSetup => ({ id, name: id, owned: [...heroes], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const soigne = (g: Game) => { for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } };
const calme = (g: Game) => { g.spawn = g.wave = g.semi = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; if (g.porte) g.porte.next = 1e9; };
const run = (g: Game, s: number, f = () => {}) => { for (let i = 0; i < s / DT; i++) { f(); soigne(g); step(g); } };
const va = (g: Game, x: number, y: number, i = 0) => { const p = g.players[i], dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; for (const h of p.heroes) { h.x += dx; h.y += dy; } };
const partie = (n = 3, ...l: PlayerSetup[]) => { const g = newGame(V(n), l.length ? l : [setup('a')]); calme(g); run(g, .1); return g; };
const de = (g: Game, k: string) => (g.choses ?? []).filter((c) => c.k === k), dits = (g: Game, k: string) => g.ev.filter((e) => e.e === 't' && e.k === k), fxs = (g: Game, k: string) => g.ev.filter((e) => e.e === 'x' && e.k === k);
/** Loin de tout : ni salade ramassée ni soin */
const loin = (g: Game) => va(g, g.conv!.x, g.conv!.y > SIZE / 2 ? 300 : SIZE - 300);

describe('Le Grand Déménagement : la carte', () => {
  it('la graine porte la région, et les autres cartes ne changent pas', () => { expect(regionDe(V(12))).toBe('convoi'); expect(V(12)).toBeLessThan(2 ** 53); expect(worldOf(5).route).toBeUndefined(); expect(worldOf(graineDe('village', 5)).village).toBe(true); expect(worldOf(V(5)).glace).toBeUndefined(); });
  it('une route d’un bord à l’autre, trois carrefours, et rien dessus', () => {
    for (let s = 1; s < 30; s++) {
      const w = worldOf(V(s * 991)), R = w.route!, bouts: [number[], number[]][] = []; expect(R.t).toHaveLength(4); expect(R.b).toHaveLength(3); expect(w.places[1].k).toBe('chateau');
      // une seule vérification par carte : la pire distance trouvée (un `expect` par point prendrait des minutes)
      let trou = 0, roc = 1e9, lieu = 1e9, haut = 1e9; for (const p of [...R.t, ...R.b.flat()]) for (let i = 0; i < p.length; i += 2) { const x = p[i], y = p[i + 1]; haut = Math.min(haut, y - 300, SIZE - 300 - y); if (i) trou = Math.max(trou, Math.hypot(x - p[i - 2], y - p[i - 1])); for (const r of w.rocks) roc = Math.min(roc, Math.hypot(x - r.x, y - r.y)); for (const c of w.places.slice(2)) lieu = Math.min(lieu, Math.hypot(x - c.x, y - c.y)); }
      expect(haut).toBeGreaterThan(0); expect(trou).toBeLessThan(75); expect(roc).toBeGreaterThan(80); expect(lieu).toBeGreaterThan(120);
      for (let i = 0; i < 3; i++) for (const b of R.b[i]) bouts.push([R.t[i].slice(-2), b.slice(0, 2)], [b.slice(-2), R.t[i + 1].slice(0, 2)]); for (const [a, b] of bouts) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(6);
      for (const [a, b] of R.b) { expect(longueur(a)).toBeGreaterThan(longueur(b)); expect(Math.hypot(surRoute(a, longueur(a) / 2).y - surRoute(b, longueur(b) / 2).y)).toBeGreaterThan(500); }
      const f = R.t[3].slice(-2); expect(w.rocks.every((r) => Math.hypot(r.x - f[0], r.y - f[1]) > ARENE_C)).toBe(true); expect(w.places[1].x - f[0]).toBeGreaterThan(ARENE_C + 60); expect(w.places.filter((p) => p.k === 'source').length).toBeGreaterThan(2); expect(w.rocks.filter((r) => r.k === 'arbre').length).toBeGreaterThan(90);
    }
  });
  it('on part au début de la route, à côté d’elle', () => { const g = partie(4, setup('a'), setup('b')); for (const p of g.players) expect(Math.hypot(p.x - g.conv!.x, p.y - g.conv!.y)).toBeLessThan(330); expect(g.players[0].x).toBeLessThan(900); expect(newGame(5, [setup('a')]).players[0].x).toBe(SIZE / 2); });
  it('ses monstres, et eux seuls ; s’ouvre avec trois victoires sur le Roi Escargot', () => { for (const k of ['carton', 'limace', 'douanier'] as MobId[]) { expect(poidsDe('convoi', k)).toBeGreaterThan(0); expect(poidsDe('plaine', k)).toBe(0); } expect(poidsDe('convoi', 'percepteur')).toBe(0); for (const k of [...REGIONS.convoi.bosses, ...REGIONS.convoi.semis]) expect(MOBS[k].boss || MOBS[k].semi).toBe(true); expect(ouvertes(9999, { roiescargot: 2 })).not.toContain('convoi'); expect(ouvertes(0, { roiescargot: 3 })).toContain('convoi'); });
});

describe('Le Grand Déménagement : l’escorte', () => {
  it('elle avance le ventre plein, puis s’arrête', () => { const g = partie(4), v = g.conv!, x = v.x; loin(g); run(g, 5); expect(v.x).toBeGreaterThan(x + 40); v.faim = 0; const y = v.x; g.ev = []; run(g, 3, () => loin(g)); expect(v.x).toBe(y); expect(fxs(g, 'creux')).toHaveLength(1); expect(de(g, 'coquille')[0].st).toBe(0); });
  it('on ramasse en passant, trois au plus, et on donne en passant', () => {
    const g = partie(5), v = g.conv!; v.faim = 0; for (let i = 0; i < 5; i++) { const c = de(g, 'salade')[0]; if (c) va(g, c.x, c.y); run(g, .1); v.sal = 0; run(g, .1); } expect(v.port[0]).toBe(PORTE_S); const f = v.faim; va(g, v.x + 60, v.y + 40); run(g, .05); expect(v.port[0]).toBeLessThan(PORTE_S); expect(v.faim).toBeGreaterThan(f + SALADE - 3);
    run(g, 1); expect(v.faim).toBeLessThanOrEqual(60); expect(snapshot(g, 'a', []).conv!.n).toEqual([v.port[0]]);
  });
  it('près d’elle, on se soigne ; au fond de sa coquille, elle ne soigne plus', () => { const g = partie(6), v = g.conv!, h = g.players[0].heroes[0], essai = () => { h.hp = h.max * .3; const a = h.hp; for (let i = 0; i < 60; i++) { va(g, v.x + 60, v.y + 60); g.players[0].calme = 0; step(g); } return h.hp - a; }; const pres = essai(); v.ph = 'coquille'; v.t = 99; const cache = essai(); expect(pres).toBeGreaterThan(cache + h.max * .015); expect(ABRI_C).toBeGreaterThan(150); });
  it('un percepteur l’accroche ; le battre casse la chaîne', () => {
    const g = partie(7), v = g.conv!; loin(g); v.faim = 50; const m = addMob(g, 'percepteur', v.x + 260, v.y + 80); m.fixe = true; run(g, 4, () => { v.per = 99; loin(g); }); expect(m.st).toBe('chaine'); expect(chaines(g)).toHaveLength(1); expect(snapshot(g, 'a', []).conv!.c).toBe(1); const x = v.x, pv = v.pv; run(g, 3, () => { v.per = 99; loin(g); }); expect(v.x).toBe(x); expect(v.pv).toBeLessThan(pv - .03);
    g.ev = []; hurtMob(g, m, 1e6, 0); expect(fxs(g, 'chainecasse')).toHaveLength(1); run(g, 1, () => { v.per = 99; loin(g); }); expect(v.x).toBeGreaterThan(x);
  });
  it('à zéro, elle se cache trente secondes, et tout le monde arrive', () => { const g = partie(8), v = g.conv!; loin(g); const m = addMob(g, 'percepteur', v.x + 100, v.y); m.fixe = true; v.pv = .004; run(g, 1.2, () => { v.per = 99; }); expect(v.ph).toBe('coquille'); expect(v.fonds).toBe(1); expect(fouleC(g)).toBeGreaterThan(1); expect(g.mobs.some((q) => q.k === 'percepteur')).toBe(false); expect(g.mobs.filter((q) => q.k === 'carton').length).toBeGreaterThan(7); expect(dits(g, 'coquille')).toHaveLength(1); run(g, FOND); expect(v.ph).toBe('route'); expect(v.pv).toBeGreaterThan(.55); });
  it('au carrefour, un panneau décide ; sans personne, elle prend la route tranquille', () => {
    const g = partie(9), v = g.conv!; essaiConvoi(g, 'carrefour'); run(g, .6); expect(v.ph).toBe('choix'); expect(v.sec).toBe(1); expect(de(g, 'panneau').map((c) => c.st)).toEqual([0, 1]); const [a, b] = de(g, 'panneau'); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(150);
    va(g, b.x, b.y); run(g, 1.6); expect(v.br).toBe(1); expect(v.ph).toBe('route'); expect(de(g, 'malle')).toHaveLength(2); expect(de(g, 'panneau')).toHaveLength(0);
    const h = partie(9), w = h.conv!; essaiConvoi(h, 'carrefour'); run(h, CHOIX + 1, () => loin(h)); expect(w.br).toBe(0); expect(w.ph).toBe('route'); expect(de(h, 'malle')).toHaveLength(0); expect(fouleC(h)).toBeLessThan(1);
  });
  it('la route des coffres : deux embuscades, deux malles', () => {
    const g = partie(9), v = g.conv!, w = worldOf(g.seed), p = g.players[0]; essaiConvoi(g, 'carrefour'); run(g, .6); const b = de(g, 'panneau')[1]; va(g, b.x, b.y); run(g, 1.6); g.ev = []; const c0 = p.chests, L = longueur(w.route!.b[0][1]);
    for (let i = 0; i < 4000 && v.sec === 1; i++) { v.faim = 40; for (const m of g.mobs) if (m.born <= 0) hurtMob(g, m, 1e6, 0); soigne(g); step(g); } expect(v.sec).toBe(2); expect(L).toBeGreaterThan(700); expect(dits(g, 'embuscade')).toHaveLength(2); expect(p.chests).toBe(c0 + 2);
  });
  it('un aller complet : trois carrefours, puis le péage', () => { const g = partie(11), v = g.conv!; let vu = 0; for (let i = 0; i < 30 * 700 && !g.lieu; i++) { v.faim = 40; v.per = 99; if (v.ph === 'choix' && v.t > 1) { vu++; v.t = .1; } if (i % 30 === 0) g.ev = []; soigne(g); step(g); } expect(vu).toBe(3); expect((g.lieu as Arene).demon).toBe('barriere'); expect(trajet(g, v)).toBe(1); expect(v.x).toBeLessThan(3500); });
});

describe('Le Grand Déménagement : le péage', () => {
  const peage = (n = 12, ...l: PlayerSetup[]) => { const g = partie(n, ...l); essaiConvoi(g, 'peage'); run(g, 3.2, () => calme(g)); return { g, v: g.conv!, L: g.lieu as Arene, m: g.mobs.find((q) => q.k === 'barriere')! }; };
  it('elle arrive, et Dame Coquille regarde, dans l’arène', () => { const { g, v, L, m } = peage(); expect(L.r).toBe(ARENE_C); expect(m).toBeTruthy(); expect(Math.hypot(v.x - L.x, v.y - L.y)).toBeLessThan(L.r); expect(snapshot(g, 'a', []).conv!.p).toBe(3); });
  it('les barrières coupent l’arène en voies, une seule reste libre, à une barrière au plus', () => {
    const { g, v, L, m } = peage(); v.bt = 0; m.stT = 99; v.aide = 99; run(g, .1); expect(g.zones.filter((z) => z.k === 'barriere')).toHaveLength(2); run(g, 1.8); expect(v.vo!.vise).toBe(true); expect(g.zones.filter((z) => z.k === 'ligne')).toHaveLength(2); const p = g.players[0]; expect(Math.abs(voieDe(L, v.vo!, p) - v.vo!.sur)).toBeLessThanOrEqual(1);
    g.ev = []; const h = p.heroes[0], o = -L.r + 2 * L.r * ((v.vo!.sur + 1) % 3 + .5) / 3, vert = v.vo!.v; for (let i = 0; i < 66; i++) { va(g, L.x + (vert ? o : 60), L.y + (vert ? 60 : o)); h.hp = h.max; h.dead = 0; step(g); if (h.hp < h.max * .9) break; } expect(fxs(g, 'charrette')).toHaveLength(2);
  });
  it('une barrière franchie coûte de l’or, ou un peu de vie', () => {
    const { g, v, L, m } = peage(), p = g.players[0], h = p.heroes[0]; v.bt = 0; m.stT = 99; v.aide = 99; p.gold = 100; run(g, 1.1); const V2 = v.vo!, pas = 2 * L.r / 3, ou = (o: number) => va(g, L.x + (V2.v ? o : 0), L.y + (V2.v ? 0 : o)); ou(-pas / 2 + 60); step(g); g.ev = []; ou(-pas / 2 - 60); step(g); expect(p.gold).toBe(100 - tarif(g)); expect(fxs(g, 'peage')).toHaveLength(1);
    p.gold = 0; h.hp = h.max; ou(-pas / 2 + 60); step(g); expect(fxs(g, 'impaye')).toHaveLength(1); expect(h.hp).toBeLessThan(h.max); expect(h.hp).toBeGreaterThan(h.max * .7);
  });
  it('le klaxon lève tout ; mieux escortée, elle klaxonne plus souvent', () => { const { g, v, m } = peage(); v.bt = 0; m.stT = 99; v.aide = 99; run(g, 1); v.aide = 0; m.st = ''; g.ev = []; step(g); expect(m.st).toBe('chute'); expect(g.zones.some((z) => z.k === 'barriere')).toBe(false); expect(fxs(g, 'klaxon')).toHaveLength(1); run(g, 1); expect(m.vuln).toBeGreaterThan(0); expect(klaxonne(0)).toBeLessThan(klaxonne(3)); });
  it('battue : objets, niveaux, et la taverne reste ouverte', () => {
    const { g, v, m } = peage(13, setup('a'), setup('b')), l0 = g.players.map((p) => p.lvl); run(g, 1.2, () => { m.stT = 9; }); hurtMob(g, m, 1e7, 0); expect(v.ph).toBe('fete'); for (const p of g.players) { expect(p.items.map((x) => x.r)).toEqual(expect.arrayContaining([1, 2])); expect(p.bosses).toBe(1); } run(g, BUTIN, () => calme(g)); for (const [i, p] of g.players.entries()) expect(p.lvl).toBeGreaterThanOrEqual(l0[i] + 2);
    run(g, 1, () => calme(g)); expect(g.lieu).toBeNull(); const x = v.x; run(g, 5, () => calme(g)); expect(v.x).toBe(x); expect(de(g, 'coquille')).toHaveLength(1); const h = g.players[0].heroes[0]; h.hp = h.max * .4; const a = h.hp; for (let i = 0; i < 60; i++) { va(g, v.x + 60, v.y + 60); step(g); } expect(h.hp).toBeGreaterThan(a + h.max * .015);
  });
  it('à seize minutes, elle vient toute seule, là où est Dame Coquille', () => { const g = partie(14); loin(g); g.t = SEUL_C; run(g, .1); const L = g.lieu as Arene; expect(L.demon).toBe('barriere'); expect(L.x - L.r).toBeGreaterThan(20); expect(dits(g, 'peage')).toHaveLength(1); });
  it('la partie se garde et se reprend au milieu de l’escorte', () => { const g = partie(15); run(g, 6); const h = JSON.parse(JSON.stringify(g)) as Game; for (let i = 0; i < 300; i++) { step(g); step(h); } expect(h.conv).toEqual(g.conv); expect(h.players[0].x).toBe(g.players[0].x); });
});
