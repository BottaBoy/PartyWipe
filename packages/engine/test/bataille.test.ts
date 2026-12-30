import { describe, expect, it } from 'vitest';
import { ATTENTE, DUEL, F, FOYER, HEROES, MOBS, MORSURE, PATIENCE, PREMIERE, RAPPEL, RING, SALVE, TROT, abattuB, auFoyer, batSnap, enRoute, hurtHero, hurtMob, liaisonB, newBataille, ouverte, pasBataille, placeTour, rappelle, speedOf, surVoie, tap, viseHeros, visageB, worldOf, type Bataille, type Ev, type HeroId, type PlayerSetup } from '../src/index';
const eq = (id: string, l: HeroId[] = ['chevalier', 'archere', 'pretre'], up = 0): PlayerSetup => ({ id, name: id, owned: l, pity: 0, heroes: l.map((h) => ({ id: h, up: { pv: up, force: up, cadence: up }, items: [] })) });
const neuve = (n = 1): Bataille => newBataille([Array.from({ length: n }, (_, i) => eq(`a${i}`)), Array.from({ length: n }, (_, i) => eq(`z${i}`))], 5);
const CH = DUEL.chateaux, RT = DUEL.routes, sur = (c: number, v: number, s: number) => surVoie(DUEL, c, v, s);
const avance = (b: Bataille, s: number, chaque?: () => void): void => { for (let i = 0; i < s * 30 && !b.fin; i++) { chaque?.(); pasBataille(b); for (const g of b.g) g.ev = []; } };
/** Loin de tout, pour ne pas gêner */
const range = (b: Bataille, c: number, x: number, y: number, i = 0): void => { const p = b.g[c].players[i]; p.x = x; p.y = y; p.heroes.forEach((h, j) => { h.x = x + j * 30; h.y = y; }); };

describe('le terrain à deux châteaux', () => {
  it('chaque camp voit la même chose : un demi-tour échange les deux châteaux', () => {
    const tour = (q: { x: number; y: number }) => ({ x: 2 * DUEL.x - q.x, y: 2 * DUEL.y - q.y }), memes = (a: { x: number; y: number }[], z: { x: number; y: number }[]) => { for (const q of a) expect(Math.min(...z.map((o) => Math.hypot(o.x - tour(q).x, o.y - tour(q).y)))).toBeLessThan(2.5); };
    memes([CH[0]], [CH[1]]); for (const s of [100, 900, 2000, 3000]) memes([0, 1].map((v) => sur(0, v, s)), [0, 1].map((v) => sur(1, v, s))); for (const r of [0, 1, 2]) memes([0, 1].map((v) => placeTour(DUEL, 0, v, r)), [0, 1].map((v) => placeTour(DUEL, 1, v, r))); memes([...DUEL.lieux], [...DUEL.lieux]);
    expect(RT[0].l).toBeCloseTo(RT[1].l, 3); expect(CH.map((q) => q.id)).toEqual(['ferme', 'cour']);
  });
  it('aucun rocher sur les routes, devant les châteaux ni sur les camps à signer', () => { const w = worldOf(DUEL.graine); expect(w.champ).toBe(true); expect(w.rocks.length).toBeGreaterThan(20); for (const r of w.rocks) { for (const v of RT) expect(Math.min(...v.p.map((q) => Math.hypot(q.x - r.x, q.y - r.y)))).toBeGreaterThan(100); for (const q of CH) expect(Math.hypot(q.x - r.x, q.y - r.y)).toBeGreaterThan(FOYER - 40); for (const q of DUEL.lieux) expect(Math.hypot(q.x - r.x, q.y - r.y)).toBeGreaterThan(200); } });
  it('un point de la route retrouve son chemin fait', () => { for (const c of [0, 1]) for (const s of [300, 1500, 2700]) expect(Math.abs(enRoute(DUEL, c, 1, sur(c, 1, s)).s - s)).toBeLessThan(35); });
});
describe('les vagues, les tours et le château', () => {
  it('les sbires partent des deux châteaux, sur les deux routes, à la même heure', () => { const b = neuve(); avance(b, PREMIERE + .1); expect(b.sb.map((l) => l.length)).toEqual([10, 10]); expect(b.sb[0].filter((m) => m.b!.v === 0)).toHaveLength(5); avance(b, SALVE); expect(b.sb[0].length).toBeGreaterThan(12); });
  it('les tours tombent dans l’ordre, et le château attend une route ouverte', () => {
    const b = neuve(), t = (v: number, n: number) => b.tr[1].find((m) => m.b!.v === v && m.b!.n === n)!; expect(t(0, 2).prot).toBe(false); expect(t(0, 1).prot).toBe(true); expect(b.ch[1].prot).toBe(true);
    for (const n of [2, 1, 0]) { expect(t(0, n).prot).toBe(false); t(0, n).hp = 0; abattuB(b.g[0], t(0, n), 0); } expect(ouverte(b, 1, 0)).toBe(true); expect(ouverte(b, 1, 1)).toBe(false); expect(b.ch[1].prot).toBe(false); expect(b.ch[0].prot).toBe(true); expect(b.score[0].t).toBe(3);
    b.ch[1].hp = 0; abattuB(b.g[0], b.ch[1], 0); expect(b.fin?.c).toBe(0);
  });
  it('une tour ne craint presque rien d’une équipe venue sans ses sbires', () => {
    const b = neuve(); pasBataille(b); const T = b.tr[1].find((m) => m.b!.v === 0 && m.b!.n === 2)!, coup = () => { const a = T.hp; hurtMob(b.g[0], T, 100, 0, { h: 0 }); return a - T.hp; }, seul = coup(); avance(b, PREMIERE + 1); for (const m of b.sb[0]) { m.x = T.x + 60; m.y = T.y; } const avec = coup(); expect(avec).toBeGreaterThan(seul * 2.5);
  });
  it('à vingt minutes les Maîtres se lèvent, et la partie finit même si personne ne joue', () => { const b = neuve(); b.t = PATIENCE - 1; avance(b, 2); expect(b.leve).toBe(true); expect(b.ch[0].prot).toBe(false); const v = b.ch[0].hp; avance(b, 5); expect(b.ch[0].hp).toBeLessThan(v); for (const m of b.ch) m.hp = m.max * .04; avance(b, 30); expect(b.fin).not.toBeNull(); });
});
describe('les héros', () => {
  it('un coup sur la cible blesse le vrai héros, dans l’autre camp, et le met à terre', () => {
    const b = neuve(); pasBataille(b); range(b, 0, 2100, 2100); range(b, 1, 2160, 2100); for (const p of [b.g[0].players[0], b.g[1].players[0]]) for (const h of p.heroes) h.inv = 0; pasBataille(b); const h = b.g[1].players[0].heroes[0], cible = b.cib[0].find((m) => m.b!.h![1] === 0)!, a = h.hp; hurtMob(b.g[0], cible, 60, 0, { h: 0 }); expect(h.hp).toBeLessThan(a); hurtMob(b.g[0], cible, 1e5, 0, { h: 0 }); expect(h.dead).toBeGreaterThan(0); expect(b.score[0].k).toBe(1);
  });
  it('un héros tombé attend au château, et repart avec son équipe et toute sa vie', () => {
    const b = neuve(), p = b.g[0].players[0], h = p.heroes[1]; range(b, 0, 2100, 2100); range(b, 1, 2100, 60); h.dead = .5; h.hp = 0; avance(b, 2); expect(h.dead).toBeGreaterThan(ATTENTE - 20); range(b, 0, CH[0].x + 210, CH[0].y); avance(b, .1); expect(h.dead).toBeLessThanOrEqual(0); expect(h.hp).toBe(h.max); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(200);
  });
  it('le retour prend cinq secondes, et bouger l’annule', () => {
    const b = neuve(), g = b.g[0], p = g.players[0]; range(b, 0, 2100, 2100); rappelle(b, 0, 'a0'); expect(p.rap).toBeTruthy(); avance(b, 2); p.ix = 1; avance(b, .2); expect(p.rap).toBeUndefined(); p.ix = 0; range(b, 0, 2100, 2100); rappelle(b, 0, 'a0'); avance(b, RAPPEL + .3); expect(auFoyer(g, p)).toBe(true);
  });
  it('loin de tous, l’équipe trotte ; un ennemi en vue ou un coup reçu l’arrête', () => {
    const b = neuve(), p = b.g[0].players[0], v = () => speedOf(p); range(b, 0, 2100, 2100); range(b, 1, 2100, 60); for (const h of b.g[1].players[0].heroes) h.inv = 0; p.iy = -1; avance(b, 1); const pas = v(); expect(p.trot ?? 0).toBe(0); avance(b, 2.5); expect(p.trot).toBe(1); expect(v()).toBeCloseTo(pas * (1 + TROT), 3);
    range(b, 1, p.x, p.y - 300); avance(b, .4); expect(p.trot).toBe(0); range(b, 1, 2100, 60); range(b, 0, 2100, 2100); avance(b, 3); expect(p.trot).toBe(1); p.heroes[0].inv = 0; hurtHero(b.g[0], 0, p.heroes[0], 5, 'lapin'); avance(b, .5); expect(p.trot).toBe(0);
    p.iy = 0; avance(b, 4); expect(p.trot).toBe(0);
  });
  it('les deux camps ont les mêmes sbires, seul le dessin change', () => {
    const b = neuve(); b.nv = 5; avance(b, PREMIERE + .1); const [u, z] = b.sb.map((l) => l.map((m) => [m.b!.r, m.max, m.dmg, MOBS[m.k].r])); expect(u).toHaveLength(12); expect(u).toEqual(z); expect(b.sb[0].map((m) => visageB(b, m))).not.toEqual(b.sb[1].map((m) => visageB(b, m)));
    const o = b.sb[0][0]; range(b, 0, o.x, o.y + 60); const s = batSnap(b, 0, 'a0', [[], []]); expect(s.m.some((m) => m[1] === 'lapin')).toBe(true); expect(s.m.some((m) => /^b_(fantassin|tireur|siege|costaud)/.test(String(m[1])))).toBe(false);
  });
  it('viser les héros se coupe et se remet', () => { const b = neuve(), p = b.g[0].players[0]; viseHeros(b, 0, 'a0'); expect(p.vise).toBe(true); viseHeros(b, 0, 'a0'); expect(p.vise).toBe(false); });
  it('les améliorations du compte ne comptent qu’au quart', () => { const pv = (up: number) => newBataille([[eq('a', ['chevalier'], up)], [eq('z')]], 1).g[0].players[0].heroes[0].max; expect(pv(0)).toBe(HEROES.chevalier.pv); const plus = pv(10) / pv(0) - 1; expect(plus).toBeGreaterThan(0); expect(plus).toBeLessThan(.2); });
});
describe('la tour en colère', () => {
  /** Une équipe de chaque camp sous la tour avancée du camp 1, sans sbires */
  const sous = () => { const b = neuve(); pasBataille(b); b.vague = 1e9; const T = b.tr[1].find((m) => m.b!.v === 0 && m.b!.n === 2)!; range(b, 0, T.x + 120, T.y); range(b, 1, T.x - 60, T.y + 60); for (const g of b.g) for (const h of g.players[0].heroes) { h.inv = 0; h.max = h.hp = 1e5; } return { b, T }; };
  const calme = (b: Bataille) => { for (const g of b.g) for (const h of g.players[0].heroes) { h.atk = 1e9; h.sk = []; h.pa = {}; } };
  it('elle vise les sbires d’abord, puis lâche tout pour l’équipe qui frappe un héros', () => {
    const { b, T } = sous(); calme(b); const s = b.sb[0]; b.vague = 0; pasBataille(b); b.vague = 1e9; for (const m of s) { m.born = 0; m.x = T.x + 40; m.y = T.y + 30; m.hp = m.max = 1e6; m.b!.s = enRoute(DUEL, 0, 0, T).s; } T.atk = 0; pasBataille(b); expect(T.b!.vis).toBeUndefined();
    const cible = b.cib[0].find((m) => m.b!.h![1] === 0)!; hurtMob(b.g[0], cible, 50, 0, { h: 1 }); expect(T.b!.col).toEqual([[0, 0]]); pasBataille(b); expect(T.b!.vis?.slice(0, 2)).toEqual([0, 0]);
    const avant = b.g[0].players[0].heroes.map((h) => h.hp); avance(b, 4); expect(b.g[0].players[0].heroes.some((h, i) => h.hp < avant[i])).toBe(true); expect(T.b!.col).toHaveLength(1);
    range(b, 0, T.x + 700, T.y); avance(b, .2); expect(T.b!.col).toBeUndefined(); expect(T.b!.vis).toBeUndefined();
  });
  it('un coup de tour enlève près d’un cinquième de la vie d’un héros : moitié plus qu’avant', () => { expect(MORSURE).toBeCloseTo(.125 * 1.5, 6); const { b } = sous(); calme(b); avance(b, 1.6); const h = b.g[0].players[0].heroes.filter((q) => q.hp < q.max); expect(h.length).toBeGreaterThan(0); expect(1 - h[0].hp / h[0].max).toBeGreaterThan(.1); });
  it('l’écran sait quel héros elle vise', () => { const { b } = sous(); calme(b); avance(b, 1.3); const s = batSnap(b, 0, 'a0', [[], []]); expect(s.bat!.a.length).toBeGreaterThan(0); expect(s.bat!.a[0][5]).toBe(1); });
});
describe('les attaques attendent la barre d’espace', () => {
  const pret = () => { const b = neuve(); pasBataille(b); b.vague = 1e9; range(b, 0, 2100, 2100); range(b, 1, 2150, 2100); for (const g of b.g) for (const h of g.players[0].heroes) { h.inv = 0; h.max = h.hp = 1e6; h.atk = 1e9; } const h = b.g[0].players[0].heroes[0], s = h.sk[0]; s.cd = 0; return { b, h, s }; };
  it('rien ne part tout seul, et le cercle revient de temps en temps', () => {
    const { b, s } = pret(); let tours = 0, avant = 0; avance(b, 12, () => { for (const [c, x] of [[0, 2100], [1, 2150]] as const) range(b, c, x, 2100); if (s.ring < avant) tours++; avant = s.ring; }); expect(s.cd).toBeLessThanOrEqual(0); expect(s.pret).toBeGreaterThan(11); expect(tours).toBeGreaterThanOrEqual(3); expect(tours).toBeLessThanOrEqual(5);
  });
  it('l’appui la lance ; au bon moment, le coup est parfait', () => {
    for (const [at, ok] of [[.8, 1], [.3, 0]] as const) { const { b, h, s } = pret(); for (let i = 0; i < 90 && s.ring < RING * at; i++) { for (const [c, x] of [[0, 2100], [1, 2150]] as const) range(b, c, x, 2100); pasBataille(b); } const n = h.parf ?? 0; tap(b.g[0], 'a0', 0, 0); expect(s.cd).toBeGreaterThan(0); expect(s.pret).toBeUndefined(); expect((h.parf ?? 0) - n).toBe(ok); }
  });
  it('un joueur ne peut pas annoncer un coup parfait qu’il n’a pas fait', () => { const { b, h, s } = pret(); for (let i = 0; i < 6; i++) { range(b, 0, 2100, 2100); range(b, 1, 2150, 2100); pasBataille(b); } const n = h.parf ?? 0; tap(b.g[0], 'a0', 0, 0, .8); expect(s.cd).toBeGreaterThan(0); expect(h.parf ?? 0).toBe(n); });
  it('l’écran dit laquelle est prête, même quand le cercle se repose', () => { const { b, s } = pret(); for (let i = 0; i < 70; i++) { range(b, 0, 2100, 2100); range(b, 1, 2150, 2100); pasBataille(b); } expect(s.ring).toBeGreaterThan(RING); const k = batSnap(b, 0, 'a0', [[], []]).me.h[0].sk[0]; expect(k.pr).toBe(1); expect(k.q).toBe(0); expect(k.n).toBe(1); });
});
describe('les nouvelles', () => {
  const bk = (b: Bataille, c: number) => b.g[c].ev.filter((e): e is Ev & { e: 'bk' } => e.e === 'bk');
  it('un héros vaincu : tout le monde l’apprend, avec le nom du vainqueur', () => {
    const b = neuve(); pasBataille(b); range(b, 0, 2100, 2100); range(b, 1, 2160, 2100); for (const g of b.g) for (const h of g.players[0].heroes) h.inv = 0; pasBataille(b); for (const g of b.g) g.ev = []; hurtMob(b.g[0], b.cib[0].find((m) => m.b!.h![1] === 0)!, 1e6, 0, { h: 1 });
    for (const c of [0, 1]) { const l = bk(b, c); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ k: 'mort', c: 1, h: 'chevalier', de: [0, 'archere', 'a0'] }); } const s = batSnap(b, 0, 'a0', b.g.map((g) => g.ev)); expect(s.ev.filter((e) => e.e === 'bk')).toHaveLength(1);
  });
  it('un joueur qui perd la liaison, puis qui revient', () => { const b = neuve(2); liaisonB(b, 'z1', false); liaisonB(b, 'z1', false); expect(bk(b, 0)).toHaveLength(1); expect(bk(b, 0)[0]).toMatchObject({ k: 'part', c: 1, n: 'z1' }); liaisonB(b, 'z1', true); expect(bk(b, 1).map((e) => e.k)).toEqual(['part', 'revient']); });
  it('toute l’équipe à terre : une nouvelle de plus', () => { const b = neuve(); pasBataille(b); for (const h of b.g[1].players[0].heroes) h.inv = 0; for (const g of b.g) g.ev = []; for (const h of b.g[1].players[0].heroes) hurtHero(b.g[1], 0, h, 1e6, 'lapin'); expect(bk(b, 0).map((e) => e.k)).toEqual(['mort', 'mort', 'mort', 'wipe']); });
});
describe('l’image', () => {
  it('l’écran reçoit mon camp d’abord, puis les équipes d’en face, marquées', () => {
    const b = neuve(2); avance(b, 12); const s = batSnap(b, 1, 'z1', [[], []]); expect(s.pl.map((p) => p.id)).toEqual(['z0', 'z1', 'a0', 'a1']); expect(s.pl.map((p) => p.en ?? 0)).toEqual([0, 0, 1, 1]); expect(s.pl.every((p) => p.lv === 1)).toBe(true); expect(s.bat!.t).toHaveLength(12); expect(s.bat!.c).toBe(1); expect(s.bat!.e.filter((e) => e[4])).toHaveLength(1); expect(s.bat!.s.length).toBe(20); expect(s.bat!.l).toHaveLength(DUEL.lieux.length);
    range(b, 1, ...(({ x, y }) => [x, y] as const)(b.sb[1][0]), 1); const z = batSnap(b, 1, 'z1', [[], []]); expect(z.m.some((m) => m[5] & F.ami)).toBe(true); expect(new Set(z.m.map((m) => m[0])).size).toBe(z.m.length); expect(z.m.some((m) => String(m[1]) === 'b_heros')).toBe(false);
  });
  it('les cibles cachées n’entrent pas dans la liste des monstres', () => { expect(Object.keys(MOBS).some((k) => k.startsWith('b_'))).toBe(false); });
});
