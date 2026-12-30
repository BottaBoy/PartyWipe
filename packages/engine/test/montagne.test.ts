import { describe, expect, it } from 'vitest';
import { ABRI, BASE_HEROES, DT, GEL, GRANDS, TUE, ventDe, MOBS, REGIONS, abrite, addMob, choose, contrat, entre, estDonjon, feux, graineDe, hurtMob, newGame, paie, planDonjon, poidsDe, regionDe, setInput, snapshot, speedOf, step, surGlace, tempete, tireDonjon, worldOf, type Donjon, type Game, type MobId, type PlayerSetup } from '../src';
const setup = (id: string): PlayerSetup => ({ id, name: id, heroes: (['chevalier', 'archere'] as const).map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })), owned: BASE_HEROES, pity: 0 });
const M = (n: number) => graineDe('montagne', n);
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s / DT && !g.over; i++) { f?.(); for (const p of g.players) if (p.cards) choose(g, p.id, 0); step(g); } };
const calme = (g: Game) => { g.mobs = []; g.shots = []; g.spawn = g.semi = g.wave = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = { next: 1e9, t: 0, id: 0, d: '', garde: 0, last: '', pres: 0 }; };

describe('régions', () => {
  it('la région tient dans la graine, et les anciennes graines restent en plaine', () => {
    expect(regionDe(2 ** 31 - 1)).toBe('plaine'); expect(regionDe(M(12))).toBe('montagne'); expect(M(12)).toBeLessThan(2 ** 32); expect(graineDe('plaine', M(12))).toBe(12);
  });
  it('la carte de montagne a des feux, des lacs gelés, et rien de planté dedans', () => {
    for (let s = 1; s < 25; s++) {
      const w = worldOf(M(s * 991)); expect(w.places.filter((p) => p.k === 'feu').length).toBeGreaterThanOrEqual(13); expect(w.places[1].k).toBe('chateau'); expect(w.blobs.length).toBeGreaterThan(6); expect(w.rocks.length).toBeGreaterThan(150);
      for (const r of w.rocks) expect(surGlace(w, r.x, r.y)).toBe(false); for (const f of feux(w)) expect(surGlace(w, f.x, f.y)).toBe(false);
      // d'où qu'on soit, un feu n'est jamais bien loin
      let loin = 0; for (let i = 0; i < 80; i++) { const p = { x: 300 + (i * 797) % 3600, y: 300 + (i * 1213) % 3600 }; loin = Math.max(loin, Math.min(...feux(w).map((f) => Math.hypot(f.x - p.x, f.y - p.y)))); } expect(loin).toBeLessThan(1150);
    }
    expect(worldOf(5).glace).toBeUndefined(); expect(worldOf(5).places.some((p) => p.k === 'feu')).toBe(false);
  });
  it('chaque région a ses monstres et ses boss', () => {
    expect(poidsDe('plaine', 'bonhomme')).toBe(0); expect(poidsDe('montagne', 'escargot')).toBe(0); expect(poidsDe('montagne', 'bonhomme')).toBeGreaterThan(0); for (const r of ['plaine', 'montagne'] as const) for (const k of [...REGIONS[r].bosses, ...REGIONS[r].semis]) expect(MOBS[k].boss || MOBS[k].semi).toBe(true);
    const vus = new Set<string>(), g = newGame(M(3), [setup('a')]); run(g, 200, () => { for (const h of g.players[0].heroes) h.hp = h.max; for (const m of g.mobs) vus.add(m.k); });
    for (const k of ['bonhomme', 'manchot', 'loup']) expect(vus.has(k)).toBe(true); for (const k of ['escargot', 'gelee', 'lapin', 'poule']) expect(vus.has(k)).toBe(false);
  });
  it('l’or vaut un cinquième de plus, même les petites pièces', () => { const g = newGame(M(3), [setup('a')]); let t = 0; for (let i = 0; i < 4000; i++) t += paie(g, 1); expect(t / 4000).toBeGreaterThan(1.15); expect(t / 4000).toBeLessThan(1.25); expect(paie(newGame(3, [setup('a')]), 7)).toBe(7); });
  it('les contrats de chasse disent où chercher', () => { expect(contrat('bonhomme')!.texte).toContain('en montagne'); expect(contrat('gelee')!.texte).toContain('dans la plaine'); });
  it('la mine s’ouvre surtout en montagne, jamais en plaine', () => { const g = newGame(M(3), [setup('a')]), p = newGame(3, [setup('a')]); let n = 0; for (let i = 0; i < 300; i++) { if (tireDonjon(g, '') === 'mine') n++; expect(tireDonjon(p, '')).not.toBe('mine'); } expect(n).toBeGreaterThan(220); expect(n).toBeLessThan(295); });
});

describe('tempêtes', () => {
  it('jamais en plaine ; en montagne elle s’annonce, souffle, puis passe', () => {
    const p = newGame(3, [setup('a')]); run(p, 5); expect(p.meteo).toBeUndefined(); expect(tempete(p)).toBe(false);
    const g = newGame(M(3), [setup('a')]); calme(g); const ph: number[] = []; let avant = 0; run(g, 125, () => { const k = g.meteo?.ph ?? 0; if (ph[ph.length - 1] !== k) ph.push(k); if (k === 1) avant += DT; }); expect(ph.slice(0, 4)).toEqual([0, 1, 2, 0]); expect(avant).toBeGreaterThan(5);
  });
  it('dehors : le vent pousse, ralentit, gèle, puis finit par tuer. Près d’un feu : rien', () => {
    const g = newGame(M(3), [setup('a')]), w = worldOf(g.seed), p = g.players[0]; calme(g); step(g); const v0 = speedOf(p);
    const loin = (() => { for (let x = 400; x < 3900; x += 60) for (let y = 400; y < 3900; y += 60) if (feux(w).every((f) => Math.hypot(f.x - x, f.y - y) > ABRI + 330) && !surGlace(w, x, y, 260) && w.rocks.every((r) => Math.hypot(r.x - x, r.y - y) > 60)) return { x, y }; throw new Error('pas de place'); })();
    Object.assign(p, loin); for (const h of p.heroes) Object.assign(h, loin); tempete(g, .1); run(g, 1); expect(g.meteo!.ph).toBe(2); expect(p.vent).toBe(true); expect(speedOf(p)).toBeLessThan(v0 * .9); expect(Math.hypot(p.x - loin.x, p.y - loin.y)).toBeGreaterThan(15);
    const v1 = speedOf(p), pousse = ventDe(p); g.meteo!.t = 60; run(g, GEL + TUE - 2, () => { Object.assign(p, loin); }); expect(p.froid).toBe(1); for (const h of p.heroes) { expect(h.dead).toBe(0); expect(h.hp / h.max).toBeGreaterThan(.1); expect(h.hp / h.max).toBeLessThan(.95); } expect(g.over).toBeNull();
    expect(speedOf(p)).toBeLessThan(v1); expect(ventDe(p)).toBeGreaterThan(pousse); // plus on reste dehors, plus elle est forte
    const s = snapshot(g, 'a', []); expect(s.met![0]).toBe(2); expect(s.met![4]).toBe(100); expect(s.me.ve).toBeDefined();
    const f = feux(w).find((q) => q.k === 'feu')!; Object.assign(p, { x: f.x + 40, y: f.y + 40 }); for (const h of p.heroes) Object.assign(h, { x: p.x, y: p.y }); g.meteo!.t = 60; run(g, 5); expect(abrite(w, p)).toBe(true); expect(p.vent).toBeUndefined(); expect(p.froid).toBe(0); expect(speedOf(p)).toBeCloseTo(v0); expect(snapshot(g, 'a', []).met![3]).toBe(1);
  });
  it('rester dehors jusqu’au bout tue toute l’équipe, et le froid est nommé', () => {
    const g = newGame(M(3), [setup('a')]), w = worldOf(g.seed), p = g.players[0]; calme(g); const l = (() => { for (let x = 400; x < 3900; x += 60) for (let y = 400; y < 3900; y += 60) if (feux(w).every((f) => Math.hypot(f.x - x, f.y - y) > ABRI + 330)) return { x, y }; throw new Error('pas de place'); })();
    tempete(g, .1); let t = 0; const tient = () => { Object.assign(p, l); if (g.meteo?.ph === 2) g.meteo.t = 60; }; while (!g.over && t < 60) { run(g, .5, tient); t += .5; } expect(g.over?.killer).toBe('froid'); expect(t).toBeGreaterThan(GEL + TUE); expect(t).toBeLessThan(40);
  });
  it('sous terre, le temps qu’il fait attend', () => { const g = newGame(M(3), [setup('a')]); calme(g); tempete(g, .1); run(g, 1); const t = g.meteo!.t; entre(g, 'mine'); run(g, 3); expect(g.meteo!.t).toBe(t); expect(g.players[0].vent).toBeUndefined(); expect(snapshot(g, 'a', []).met).toBeUndefined(); });
  it('sur un lac gelé, on glisse encore après s’être arrêté', () => {
    const g = newGame(M(3), [setup('a')]), w = worldOf(g.seed), p = g.players[0], b = [...w.blobs].sort((a, c) => c.r - a.r)[0]; calme(g); g.meteo = { ph: 0, t: 1e9, d: 1, a: 0, n: 0 }; Object.assign(p, { x: b.x - 60, y: b.y }); for (const h of p.heroes) Object.assign(h, { x: p.x, y: p.y });
    setInput(g, 'a', 1, 0); run(g, .8); expect(surGlace(w, p.x, p.y)).toBe(true); expect(snapshot(g, 'a', []).me.gl![0]).toBeGreaterThan(40); const x = p.x; setInput(g, 'a', 0, 0); run(g, 1); expect(p.x - x).toBeGreaterThan(20);
  });
  it('une partie de montagne s’enregistre et reprend à l’identique', () => { const a = newGame(M(8), [setup('a')]); run(a, 90); const b = JSON.parse(JSON.stringify(a)) as Game; run(a, 30); run(b, 30); a.ev = b.ev = []; expect(JSON.stringify(b)).toBe(JSON.stringify(a)); });
});

describe('monstres de la montagne', () => {
  const seul = (k: MobId, d = 60) => { const g = newGame(M(3), [setup('a')]); calme(g); g.meteo = { ph: 0, t: 1e9, d: 1, a: 0, n: 0 }; const p = g.players[0], m = addMob(g, k, p.x + d, p.y); m.born = 0; return { g, p, m }; };
  it('le bonhomme battu garde la tête, qui roule encore', () => { const { g, m } = seul('bonhomme', 300); hurtMob(g, m, 1e4, 0, { h: 0 }); step(g); const l = g.mobs.map((q) => q.k); expect(l).toEqual(['tete']); hurtMob(g, g.mobs[0], 1, 0); g.mobs[0].born = 0; hurtMob(g, g.mobs[0], 1e4, 0); step(g); expect(g.mobs.length).toBe(0); });
  it('le glaçon ralentit, le sapin tire trois aiguilles', () => {
    const a = seul('glacon', 40); a.m.hp = a.m.max = 1e5; let v = 0; const v0 = speedOf(a.p); run(a.g, 4, () => { for (const h of a.p.heroes) h.hp = h.max; if (speedOf(a.p) < v0) v++; }); expect(v).toBeGreaterThan(20);
    const b = seul('sapin', 150); b.m.hp = b.m.max = 1e5; let n = 0; run(b.g, 4, () => { n = Math.max(n, b.g.shots.filter((s) => s.k === 'aiguille').length); }); expect(n).toBeGreaterThanOrEqual(3);
  });
  it.each(['mammouth', 'enrhume', 'balourd'] as MobId[])('%s fait tous ses coups, chacun annoncé', (k) => {
    const { g, p, m } = seul(k, 180); m.hp = m.max = 1e6; const z = new Set<string>(); let touche = 0; run(g, 60, () => { for (const h of p.heroes) { if (h.hp < h.max) touche++; h.hp = h.max; } for (const q of g.zones) if (q.foe) z.add(q.k); }); expect(touche).toBeGreaterThan(0); expect(z.has('alerte')).toBe(true); if (k !== 'balourd') { expect(z.has('cone')).toBe(true); expect(z.has('givre')).toBe(true); } else { expect(z.has('ligne')).toBe(true); expect(z.has('flammes')).toBe(true); } if (k !== 'enrhume') expect(GRANDS[k]!.length).toBeGreaterThan(2);
  });
  it('le Balourd trébuche : assommé et plus fragile', () => { const { g, p, m } = seul('balourd', 180); m.hp = m.max = 1e6; let vu = 0; run(g, 40, () => { for (const h of p.heroes) h.hp = h.max; if (m.stun > 1.5 && m.vuln > 1.5) vu++; }); expect(vu).toBeGreaterThan(10); });
  it('le mammouth battu donne la récompense d’un boss du château', () => { const { g, p, m } = seul('mammouth', 180); hurtMob(g, m, 1e7, 0); step(g); expect(p.bosses).toBe(1); expect(p.items.length).toBeGreaterThan(0); });
});

describe('la mine', () => {
  it('le grisou s’allume quand on marche dedans, puis se recharge', () => {
    const g = newGame(M(3), [setup('a')]); entre(g, 'mine'); const L = g.lieu as Donjon; expect(estDonjon(L)).toBe(true); const P = planDonjon(L.graine, 'mine'), i = P.pieges.findIndex((q) => q.k === 'grisou' && q.salle === 1), q = P.pieges[i], p = g.players[0]; expect(i).toBeGreaterThanOrEqual(0); g.mobs = [];
    addMob(g, 'nain', P.rects[2].x + 60, P.rects[2].y + 60).fixe = true; const nain = g.mobs[0]; nain.dort = true; run(g, 2); expect(L.pieges[i].st).toBe(0);
    Object.assign(p, { x: q.x, y: q.y }); for (const h of p.heroes) Object.assign(h, { x: q.x, y: q.y }); const st: number[] = []; let mal = 0; run(g, 9, () => { p.x = q.x; p.y = q.y; if (st[st.length - 1] !== L.pieges[i].st) st.push(L.pieges[i].st); for (const h of p.heroes) { if (h.hp < h.max) mal++; h.hp = h.max; } nain.dort = true; }); expect(st.slice(0, 4)).toEqual([0, 1, 2, 3]); expect(mal).toBeGreaterThan(0);
  });
});
