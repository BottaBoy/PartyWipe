import { describe, expect, it } from 'vitest';
import { ENCRE_NUIT, entre, ouvre, ALLUME, ARENE_B, AUBE, DOUBLURE, DT, EBLOUI, F, HEROES, INDICES, LUEUR, MOBS, PORTEE_VUE, REGIONS, R_LANTERNE, SEUL_B, SIZE, TORCHE, TORCHE_MAX, TORCHE_T, VUE_LUNE, VUE_OMBRE, abattu, addMob, bonusVue, bounds, dist, essaiBois, eteignoirBattu, graineDe, hurtMob, lumiere, merite, mobsIn, newGame, ouvertes, placeOf, poidsDe, prend, prixDe, regionDe, snapshot, step, worldOf, zone, type Arene, type Game, type HeroId, type MobId, type PlayerSetup, AGONIE, ETALE, RAMASSE } from '../src/index.ts';
/** Un boss tombe, son butin se montre, et seulement après on le gagne */
const BUTIN = AGONIE + ETALE + RAMASSE + .15;

const V = (n: number) => graineDe('bois', n), M = SIZE / 2;
const setup = (id: string, heroes: HeroId[] = ['archere']): PlayerSetup => ({ id, name: id, owned: [...heroes], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const soigne = (g: Game) => { for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } };
const calme = (g: Game) => { g.spawn = g.wave = g.semi = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; };
const run = (g: Game, s: number, f = () => {}) => { for (let i = 0; i < s / DT; i++) { f(); soigne(g); step(g); } };
const va = (g: Game, x: number, y: number, i = 0) => { const p = g.players[i], dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; for (const h of p.heroes) { h.x += dx; h.y += dy; } };
const partie = (n = 3, ...l: PlayerSetup[]) => { const g = newGame(V(n), l.length ? l : [setup('a')]); calme(g); run(g, .1); calme(g); return g; };
const de = (g: Game, k: string) => (g.choses ?? []).filter((c) => c.k === k), dits = (g: Game, k: string) => g.ev.filter((e) => e.e === 't' && (e.k ?? '').startsWith(k)), fxs = (g: Game, k: string) => g.ev.filter((e) => e.e === 'x' && e.k === k);
/** Un monstre qui ne bouge pas et ne meurt pas */
const cible = (g: Game, x: number, y: number, k: MobId = 'troll') => { const m = addMob(g, k, x, y); m.born = 0; m.hp = m.max = 1e6; m.dmg = 0; m.stun = 1e6; return m; };

describe('Le Bois Éteint : la carte', () => {
  it('la graine porte la région, et les autres cartes ne changent pas', () => { expect(regionDe(V(12))).toBe('bois'); expect(worldOf(5).lant).toBeUndefined(); expect(regionDe(graineDe('archives', 5))).toBe('archives'); expect(worldOf(graineDe('village', 5)).village).toBe(true); });
  it('quatre lanternes de quatre côtés, un chemin vers chacune, et une clairière sans obstacle pour l’arène', () => {
    for (let s = 1; s < 40; s++) {
      const w = worldOf(V(s * 97)), L = w.lant!; expect(L).toHaveLength(4); expect(w.paths).toHaveLength(4); for (let i = 0; i < 4; i++) { expect(dist(L[i], { x: M, y: M })).toBeGreaterThan(1000); expect(L[i].x).toBeGreaterThan(300); expect(L[i].y).toBeGreaterThan(300); expect(L[i].x).toBeLessThan(SIZE - 300); expect(dist(L[i], L[(i + 1) % 4])).toBeGreaterThan(900); const p = w.paths[i]; expect(Math.hypot(p[p.length - 2] - L[i].x, p[p.length - 1] - L[i].y)).toBeLessThan(40); }
      expect(Math.min(...w.rocks.map((r) => dist(r, { x: M, y: M }) - r.r))).toBeGreaterThan(ARENE_B); expect(Math.min(...w.rocks.flatMap((r) => L.map((l) => dist(r, l))))).toBeGreaterThan(140); expect(w.rocks.filter((r) => r.k === 'arbre').length).toBeGreaterThan(200); expect(w.places[0].k).toBe('camp'); expect(w.places[1].k).toBe('chateau');
    }
  });
  it('la même carte sur l’appareil et sur le serveur', () => { expect(JSON.stringify(worldOf(V(44)))).toBe(JSON.stringify(structuredClone(worldOf(V(44))))); });
  it('ses monstres, et eux seuls ; un but et trois étapes', () => { for (const k of ['papillon', 'penombre', 'hibou', 'luciole'] as MobId[]) { expect(poidsDe('bois', k)).toBeGreaterThan(0); expect(poidsDe('plaine', k)).toBe(0); } for (const k of [...REGIONS.bois.bosses, ...REGIONS.bois.semis]) expect(MOBS[k].boss || MOBS[k].semi).toBe(true); expect(REGIONS.bois.but).toContain('lanternes'); expect(REGIONS.bois.etapes).toHaveLength(3); });
  it('s’ouvre quand l’Ombre du village a été chassée, pour toutes les équipes présentes', () => {
    expect(ouvertes(9999, {})).not.toContain('bois'); expect(ouvertes(0, { ombre: 1 })).toContain('bois'); const g = newGame(graineDe('village', 3), [{ ...setup('a'), zones: ['plaine', 'village'], faits: {} }, { ...setup('b'), zones: ['plaine', 'village'], faits: {} }]);
    abattu(g, 'ombre', 0); for (const p of g.players) { expect(p.fa?.ombre).toBe(1); expect(p.zo).toContain('bois'); } expect(dits(g, 'zone:bois')).toHaveLength(2);
  });
});

describe('Le Bois Éteint : ce qu’on voit', () => {
  it('chaque héros a son propre rond de lumière', () => { const g = partie(4, setup('a', ['archere', 'mage']), setup('b', ['pretre'])); run(g, 1); const s = snapshot(g, 'a', []).bois!; expect(s.v.map((l) => l.length)).toEqual([2, 1]); for (const l of s.v) for (const r of l) expect(r).toBeCloseTo(LUEUR, -1); expect(snapshot(partieAilleurs(), 'a', []).bois).toBeUndefined(); });
  it('on ne vise pas un monstre dans le noir, même à portée ; à la lumière, si', () => {
    const g = partie(5, setup('a', ['archere'])), h = g.players[0].heroes[0], p = g.players[0]; g.players[0].torche = 0; const m = cible(g, p.x + LUEUR + 62, p.y); expect(HEROES.archere.portee).toBeGreaterThan(LUEUR + 62 - MOBS.troll.r); const x = p.x, y = p.y; g.choses = de(g, 'lanterne');
    run(g, 2, () => { va(g, x, y); g.bois!.sem = [99]; }); expect(m.noir).toBe(true); expect(m.hp).toBe(m.max); expect(h.tgt).toBe(0); expect(h.sk.every((s) => s.ring <= 0)).toBe(true); p.torche = 20; run(g, 2, () => { va(g, x, y); g.bois!.sem = [99]; }); expect(m.noir).toBe(false); expect(m.hp).toBeLessThan(m.max);
  });
  it('la lumière d’un allié suffit pour viser', () => { const g = partie(6, setup('a', ['archere']), setup('b', ['chevalier'])), p = g.players[0], m = cible(g, p.x + 215, p.y), x = p.x, y = p.y; g.choses = de(g, 'lanterne'); va(g, x, y + 900, 1); run(g, .5, () => { va(g, x, y); g.bois!.sem = [99, 99]; }); expect(m.noir).toBe(true); va(g, x + 330, y, 1); run(g, .3, () => { va(g, x, y); g.bois!.sem = [99, 99]; }); expect(m.noir).toBe(false); });
  it('une explosion touche aussi ce qu’on ne voit pas', () => { const g = partie(7), p = g.players[0], m = cible(g, p.x + 260, p.y); lumiere(g); expect(m.noir).toBe(true); expect(mobsIn(g, m.x, m.y, 30)).toContain(m); zone(g, { k: 'pluie', x: m.x, y: m.y, r: 80, dur: 1, every: .3, dmg: 10, p: 0, h: 0 }); run(g, .8); expect(m.hp).toBeLessThan(m.max); });
  it('Ombeline agrandit beaucoup, Claire Delune un peu, les deux s’ajoutent, deux fois la même ne compte qu’une fois', () => {
    const v = (...l: HeroId[][]) => { const g = partie(8, ...l.map((h, i) => setup('abcdef'[i], h))); run(g, 2, () => { for (let i = 0; i < l.length; i++) va(g, M, M + i * 20, i); }); return snapshot(g, 'a', []).bois!.v[0][0]; }, seul = v(['archere']);
    expect(seul).toBe(LUEUR); expect(v(['archere', 'ombeline'])).toBe(LUEUR + VUE_OMBRE); expect(v(['archere', 'lune'])).toBe(LUEUR + VUE_LUNE); expect(v(['archere', 'ombeline', 'lune'])).toBe(LUEUR + VUE_OMBRE + VUE_LUNE); expect(v(['archere'], ['ombeline'], ['lune'])).toBe(LUEUR + VUE_OMBRE + VUE_LUNE); expect(v(['archere', 'ombeline'], ['ombeline'], ['ombeline', 'lune'], ['lune'])).toBe(LUEUR + VUE_OMBRE + VUE_LUNE); expect(VUE_OMBRE).toBeGreaterThan(VUE_LUNE * 2);
  });
  it('trop loin d’elle, ou si elle est tombée, plus rien', () => { const g = partie(9, setup('a'), setup('b', ['ombeline'])), a = g.players[0], b = g.players[1]; va(g, a.x, a.y + 100, 1); expect(bonusVue(g, a)).toBe(VUE_OMBRE); va(g, a.x, a.y + PORTEE_VUE + 60, 1); expect(bonusVue(g, a)).toBe(0); va(g, a.x, a.y + 100, 1); b.heroes[0].dead = 9; expect(bonusVue(g, a)).toBe(0); });
  it('sur les autres cartes, le bonus agrandit le noir des malédictions, et rien d’autre', () => { const g = newGame(4, [setup('a', ['archere', 'ombeline'])], 0, 'nuit'); step(g); const s = snapshot(g, 'a', []); expect(s.bois).toBeUndefined(); expect(s.vb).toBeCloseTo(1 + VUE_OMBRE / LUEUR, 1); const h = newGame(4, [setup('a')]); step(h); expect(snapshot(h, 'a', []).vb).toBeUndefined(); expect(h.mobs.every((m) => !m.noir)).toBe(true); });
});
const partieAilleurs = () => { const g = newGame(7, [setup('a')]); step(g); return g; };

describe('Le Bois Éteint : torches et lanternes', () => {
  it('il y a toujours une torche pas loin, hors du rond de lumière', () => { for (let n = 1; n < 12; n++) { const g = partie(n * 13); run(g, 4, () => calme(g)); const p = g.players[0], l = de(g, 'torche'); expect(l.length).toBeGreaterThan(0); expect(l.length).toBeLessThan(3); expect(Math.min(...l.map((c) => dist(c, p)))).toBeGreaterThan(LUEUR); expect(Math.min(...l.map((c) => dist(c, p)))).toBeLessThan(620); for (const c of l) { const q = { x: c.x, y: c.y }; bounds(q, placeOf(g), 10); expect(dist(q, c)).toBeLessThan(6); } } });
  it('une torche agrandit la vue de toute l’équipe, puis s’éteint ; deux torches durent plus longtemps', () => {
    const g = partie(10, setup('a', ['archere', 'mage'])), p = g.players[0]; run(g, 3, () => calme(g)); const c = de(g, 'torche')[0]; va(g, c.x, c.y); run(g, .1); expect(p.torche).toBeGreaterThan(TORCHE_T - 1); expect(de(g, 'torche')).not.toContain(c); expect(fxs(g, 'torche')).toHaveLength(1); run(g, 2, () => { g.choses = de(g, 'lanterne'); }); for (const r of snapshot(g, 'a', []).bois!.v[0]) expect(r).toBeCloseTo(LUEUR + TORCHE, -1);
    const t = p.torche!; prend(g, p, TORCHE_T); expect(p.torche).toBeCloseTo(t + TORCHE_T, 3); for (let i = 0; i < 9; i++) prend(g, p, TORCHE_T); expect(p.torche).toBe(TORCHE_MAX); p.torche = .5; run(g, 2.5, () => { g.choses = de(g, 'lanterne'); g.bois!.sem = [99]; }); expect(p.torche).toBe(0); expect(fxs(g, 'torchefin')).toHaveLength(1); expect(snapshot(g, 'a', []).bois!.v[0][0]).toBeCloseTo(LUEUR, -1);
  });
  it('une luciole battue laisse un peu de lumière', () => { const g = partie(11), p = g.players[0], m = addMob(g, 'luciole', p.x + 60, p.y); m.born = 0; lumiere(g); expect(m.noir).toBe(false); hurtMob(g, m, 1e5, 0); expect(p.torche).toBeGreaterThan(5); });
  it('sans torche, la lanterne ne s’allume pas, et le jeu le dit ; avec, en trois secondes, et la torche reste dedans', () => {
    const g = partie(12), B = g.bois!, c = de(g, 'lanterne')[0], p = g.players[0], la = () => { va(g, c.x + 40, c.y + 40); g.mobs = []; B.sem = [99]; g.choses = de(g, 'lanterne'); }; run(g, 5, la); expect(c.st).toBe(3); expect(c.pr).toBe(0); expect(g.ev.filter((e) => e.e === 't' && e.t.includes('Il faut une torche allumée')).length).toBe(1); p.torche = 20; run(g, ALLUME / 2, la); expect(c.st).toBe(1); expect(c.pr).toBeGreaterThan(.3); run(g, ALLUME, la); expect(c.st).toBe(2); expect(B.n).toBe(1); expect(dits(g, 'lanterne:1')).toHaveLength(1); expect(p.torche).toBe(0);
    p.torche = 0; const m = cible(g, c.x + R_LANTERNE - 30, c.y); lumiere(g); expect(m.noir).toBe(false); // elle éclaire pour de bon
  });
  it('allumer attire les papillons ; la quatrième fait venir l’Éteignoir', () => { const g = partie(13), B = g.bois!; for (let i = 1; i <= 4; i++) { const c = de(g, 'lanterne').find((q) => q.st !== 2)!; va(g, c.x + 40, c.y + 40); g.mobs = []; essaiBois(g, 'lanterne'); expect(B.n).toBe(i); expect(g.mobs.filter((m) => m.k === 'papillon').length).toBeGreaterThan(5); } expect(B.ph).toBe('vient'); expect(dits(g, 'lanternes')).toHaveLength(1); expect(snapshot(g, 'a', []).bois!.s).toBeGreaterThan(50); run(g, 5, () => calme(g)); expect(B.ph).toBe('vient'); expect(g.mobs.some((m) => m.k === 'papillon')).toBe(true); B.t = .1; run(g, .3, () => calme(g)); expect(B.ph).toBe('duel'); expect((g.lieu as Arene).demon).toBe('eteignoir'); });
  it('à deux équipes, seule la torche la plus pleine reste dans la lanterne ; tard dans la partie, il descend tout de suite', () => { const g = partie(15, setup('a'), setup('b')), c = de(g, 'lanterne')[0]; va(g, c.x + 40, c.y + 40); g.players[1].x = c.x - 40; g.players[1].y = c.y + 40; g.players[0].torche = 9; g.players[1].torche = 20; essaiBois(g, 'lanterne'); expect(g.players[0].torche).toBe(9); expect(g.players[1].torche).toBe(0); g.t = 600; for (let i = 0; i < 3; i++) essaiBois(g, 'lanterne'); expect(g.bois!.t).toBe(8); });
  it('si personne n’allume rien, il vient tout seul', () => { const g = partie(14); g.t = SEUL_B - 1; run(g, 1.5, () => calme(g)); expect(g.bois!.ph).toBe('duel'); expect(g.bois!.seul).toBe(true); });
});

describe('Le Bois Éteint : l’Éteignoir', () => {
  const duel = (n = 20, ...l: PlayerSetup[]) => { const g = partie(n, ...l); essaiBois(g, 'eteignoir'); run(g, 3.2, () => calme(g)); const m = g.mobs.find((q) => q.k === 'eteignoir')!; m.hp = m.max = 1e6; return { g, m, L: g.lieu as Arene }; };
  const bg = (g: Game) => de(g, 'bougie');
  it('il arrive, et commence par tout éteindre : bougies et torches', () => { const { g, m } = duel(); expect(m).toBeTruthy(); expect(bg(g)).toHaveLength(3); g.players[0].torche = 40; let n = 0; for (; n < 400 && bg(g).some((c) => c.st === 2); n++) { soigne(g); step(g); } expect(bg(g).every((c) => c.st !== 2)).toBe(true); expect(g.players[0].torche).toBe(0); expect(fxs(g, 'versailles').length).toBeGreaterThan(0); expect(fxs(g, 'soufflee')).toHaveLength(3); });
  it('les trois bougies rallumées l’éblouissent : il ne fait rien, prend plus cher, puis éteint tout', () => {
    const { g, m } = duel(21); m.stT = 99; for (const c of bg(g)) c.st = 0; for (const c of bg(g)) { m.stT = 99; run(g, 1.3, () => { va(g, c.x + 30, c.y); m.x = M; m.y = M; m.stun = 1; }); expect(c.st).toBe(2); } expect(m.st).toBe('chute'); expect(snapshot(g, 'a', []).m.find((q) => q[1] === 'eteignoir')![5] & F.chute).toBeTruthy(); expect(fxs(g, 'ebloui')).toHaveLength(1);
    const a = m.hp; hurtMob(g, m, 100, 0); const vuln = a - m.hp; expect(vuln).toBeGreaterThan(100); m.stun = 0; run(g, EBLOUI + .2, () => { m.x = M; m.y = M; }); expect(m.st).not.toBe('chute'); run(g, 3); expect(bg(g).filter((c) => c.st === 2).length).toBeLessThan(3);
  });
  it('il a six coups, et ceux qui frappent au sol s’annoncent', () => { const { g, m, L } = duel(22), vus = new Set<number>(), sans = new Set<number>(); let haut = 0, st = ''; for (let i = 0; i < 30 * 30; i++) { soigne(g); va(g, L.x + 60, L.y - 60); step(g); haut = Math.max(haut, m.n); const neuf = m.st !== st; st = m.st; if (m.st === 'arme' && neuf) { vus.add(m.n % 6); if (!g.zones.some((z) => z.foe && z.mob === m.id)) sans.add(m.n % 6); } } expect(haut).toBeGreaterThan(6); expect([...vus].sort()).toEqual([0, 1, 3, 4]); expect([...sans]).toEqual([4]); expect(g.ev.some((e) => e.e === 'dit')).toBe(true); });
  it('battu : deux niveaux, un objet épique et un rare pour chaque équipe, la lune revient et les lanternes brûlent', () => {
    const { g, m } = duel(23, setup('a'), setup('b')), lv = g.players.map((p) => p.lvl); m.hp = 1; hurtMob(g, m, 1e5, 0); g.players.forEach((p) => expect(p.items.map((x) => x.r).sort()).toEqual([1, 2])); expect(dits(g, 'lune')).toHaveLength(1); expect(g.bois!.ph).toBe('fete'); run(g, BUTIN, () => calme(g)); g.players.forEach((p, i) => expect(p.lvl).toBeGreaterThanOrEqual(lv[i] + 2)); run(g, 6 - BUTIN, () => calme(g)); expect(g.lieu).toBeNull(); expect(bg(g)).toHaveLength(0); expect(de(g, 'lanterne').every((c) => c.st === 2)).toBe(true); g.players[0].torche = 0; run(g, 2, () => { g.choses = de(g, 'lanterne'); g.bois!.sem = [99, 99]; }); expect(snapshot(g, 'a', []).bois!.v[0][0]).toBeCloseTo(LUEUR + AUBE, -1); void eteignoirBattu;
  });
});

describe('Ombeline Portée', () => {
  it('se mérite en chassant l’Ombre, et l’indice ne dit pas comment', () => { expect(merite('ombeline', { ombre: 4 })).toBe(false); expect(merite('ombeline', { ombre: 5 })).toBe(true); expect(INDICES.ombeline).toBeTruthy(); expect(INDICES.ombeline).not.toMatch(/Méfiance|cinq|5/); expect(prixDe('ombeline')).toBe(500); });
  it('un coup sur trois, son ombre frappe aussi', () => { const g = newGame(9, [setup('a', ['ombeline'])]); calme(g); const p = g.players[0], m = cible(g, p.x + 120, p.y); run(g, 8, () => calme(g)); const h = p.heroes[0]; for (const s of h.sk) s.cd = 99; const n = fxs(g, 'doublure').length; expect(n).toBeGreaterThan(1); expect(n).toBeLessThan(8 / HEROES.ombeline.cadence / DOUBLURE + 2); expect(m.hp).toBeLessThan(m.max); h.leg = true; g.ev = []; run(g, 8, () => calme(g)); expect(fxs(g, 'doublure').length).toBeGreaterThan(n); });
  it('Extinction des feux : les ennemis tâtonnent et ne frappent plus', () => { const g = newGame(10, [setup('a', ['ombeline'])]); calme(g); const p = g.players[0], h = p.heroes[0], m = addMob(g, 'goule', p.x + 40, p.y); m.born = 0; m.hp = m.max = 1e6; h.sk[0].id = 'extinction'; h.sk[0].cd = 0; h.sk[0].ring = 0; run(g, 2.2, () => calme(g)); expect(m.perdu).toBeGreaterThan(0); expect(snapshot(g, 'a', []).m[0][5] & F.perdu).toBeTruthy(); g.ev = []; const t = m.perdu!; h.sk[0].cd = 99; const hp = h.hp; for (let i = 0; i < (t - .1) / DT; i++) { m.x = Math.min(m.x, p.x + 60); step(g); } expect(h.hp).toBeGreaterThanOrEqual(hp); });
  it('Ombre portée cloue une ligne, Ombres chinoises traversent', () => {
    const g = newGame(11, [setup('a', ['ombeline'])]); calme(g); const p = g.players[0], h = p.heroes[0], l = [90, 160, 230].map((d) => cible(g, p.x + d, p.y, 'gobelin')); for (const m of l) m.stun = 0; h.sk[0].id = 'ombreportee'; h.sk[0].cd = 0; h.pa = {}; h.atk = 99; run(g, 1.75, () => { calme(g); h.atk = 99; }); expect(l.filter((m) => m.hp < m.max).length).toBe(3); expect(l.some((m) => m.stun > 0)).toBe(true);
    const a = l.map((m) => m.hp); h.sk[0].id = 'chinoises'; h.sk[0].cd = 0; h.sk[0].ring = 0; run(g, 3, () => { calme(g); h.atk = 99; }); expect(l.filter((m, i) => m.hp < a[i]).length).toBeGreaterThan(0);
  });
});
describe('Le noir, ses limites', () => {
  it('dans un donjon, l’éclairage de secours : on voit tout, et la torche attend dehors', () => {
    const g = partie(4); g.players[0].torche = 20; ouvre(g, 'biblio', false); entre(g, 'biblio'); expect(g.mobs.length).toBeGreaterThan(0); run(g, 1); expect(g.mobs.some((m) => m.noir)).toBe(false); expect(g.players[0].torche).toBe(20); expect(snapshot(g, 'a', []).bois).toBeUndefined();
  });
  it('la « Nuit noire » mange un bout de ce qu’il reste', () => { const g = partie(5); g.mal = 'nuit'; run(g, 3); expect(g.players[0].heroes[0].vu!).toBeCloseTo(LUEUR - ENCRE_NUIT, 0); });
});
