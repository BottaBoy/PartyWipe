// La 1.46.0 : on ne rentre pas au château pendant qu'on se fait taper, les sbires dépassent un château tombé, et les Maîtres se fâchent.
import { describe, expect, it } from 'vitest';
import { DUEL, ECLAT, ECLATS, MAITRE_B, MORSURE, MURS, RAPPEL, TRIPLE, VENUE, abattuB, batSnap, enFace, hurtHero, newBataille, pasBataille, rappelle, surVoie, type Bataille, type Ev, type HeroId, type PlayerSetup } from '../src/index';
const eq = (id: string, l: HeroId[] = ['chevalier', 'archere', 'pretre']): PlayerSetup => ({ id, name: id, owned: l, pity: 0, heroes: l.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const a2 = () => newBataille([[eq('a')], [eq('z')]], 5), a3 = () => newBataille([[eq('a')], [eq('m')], [eq('z')]], 5);
const avance = (b: Bataille, s: number, chaque?: () => void): Ev[] => { const l: Ev[] = []; for (let i = 0; i < s * 30 && !b.fin; i++) { chaque?.(); pasBataille(b); for (const g of b.g) { l.push(...g.ev); g.ev = []; } } return l; };
const range = (b: Bataille, c: number, x: number, y: number): void => { const p = b.g[c].players[0]; p.x = x; p.y = y; p.ix = p.iy = 0; p.heroes.forEach((h, j) => { h.x = x + (j - 1) * 30; h.y = y; }); };
const abats = (b: Bataille, c: number, par: number) => { for (const m of b.tr[c]) if (m.hp > 0) { m.hp = 0; abattuB(b.g[par], m, 0); } b.ch[c].hp = 0; abattuB(b.g[par], b.ch[c], 0); };
const mots = (l: Ev[]): string[] => l.flatMap((e) => e.e === 'x' ? [e.k] : []);

describe('rentrer au château', () => {
  const part = () => { const b = a2(); b.vague = 1e9; range(b, 1, DUEL.x, 60); range(b, 0, DUEL.x, DUEL.y); rappelle(b, 0, 'a'); const p = b.g[0].players[0]; for (const h of p.heroes) h.inv = 0; expect(p.rap).toBeTruthy(); return { b, g: b.g[0], p, h: p.heroes[0] }; };
  it('sans personne autour, on rentre', () => { const { b, p } = part(); expect(mots(avance(b, RAPPEL + .2))).toContain('rapla'); expect(p.rap).toBeUndefined(); });
  it('le moindre coup l’annule', () => { const { b, g, p, h } = part(); avance(b, 3); hurtHero(g, 0, h, 1, 'b_fantassin'); expect(mots(avance(b, .1))).toContain('rapnon'); expect(p.rap).toBeUndefined(); });
  it('même après un gros combat, quand les vieux coups s’oublient plus vite que les neufs n’arrivent', () => { const { b, g, p, h } = part(); h.per = 400; avance(b, 1); hurtHero(g, 0, h, 5, 'b_fantassin'); avance(b, .1); expect(p.rap).toBeUndefined(); });
  it('même arrêté par un bouclier', () => { const { b, g, p, h } = part(); h.sh = 500; h.shT = 9; avance(b, .2); const v = h.hp; hurtHero(g, 0, h, 20, 'b_fantassin'); expect(h.hp).toBe(v); avance(b, .1); expect(p.rap).toBeUndefined(); });
  it('un sbire qui passe suffit, et une tour aussi', () => {
    const { b, p } = part(); b.vague = 0; pasBataille(b); const m = b.sb[1][0]; b.sb[1] = [m]; b.sb[0] = []; b.vague = 1e9; m.born = 0; m.b!.s = 0; const P = b.g[0].players[0], q = surVoie(DUEL, 1, m.b!.v, 1500); m.b!.s = 1500; m.x = q.x; m.y = q.y; range(b, 0, q.x + 20, q.y); rappelle(b, 0, 'a'); if (!P.rap) rappelle(b, 0, 'a'); avance(b, 2); expect(p.rap).toBeUndefined();
    const c = a2(), t = c.tr[1].find((x) => !x.prot)!; c.vague = 1e9; range(c, 1, DUEL.x, 60); range(c, 0, t.x + 120, t.y); for (const h of c.g[0].players[0].heroes) h.inv = 0; rappelle(c, 0, 'a'); expect(c.g[0].players[0].rap).toBeTruthy(); avance(c, 3); expect(c.g[0].players[0].rap).toBeUndefined();
  });
});
describe('les murs et le boss', () => {
  it('les tours ont 30 % de vie en plus, pas les châteaux', () => { const b = a2(), M = MURS[0]; expect([2, 1, 0].map((n) => b.tr[0].find((m) => m.b!.n === n)!.max / M)).toEqual([2080, 2730, 3510]); expect(b.ch[0].max / M).toBeCloseTo(5000, 3); });
  it('le Gros Contrat s’installe à 4 min 20', () => { expect(VENUE.contrat).toEqual([260, 240]); });
});
describe('à trois, quand un château est tombé', () => {
  it('ceux qui y allaient continuent jusqu’au suivant, en passant devant les ruines', () => {
    const b = a3(), va = TRIPLE.routes.findIndex((r) => [r.a, r.b].includes(0) && [r.a, r.b].includes(1)), vz = TRIPLE.routes.findIndex((r) => [r.a, r.b].includes(1) && [r.a, r.b].includes(2)), Z = TRIPLE.chateaux[2], X = TRIPLE.chateaux[1]; b.vague = 0; pasBataille(b); b.vague = 1e9;
    b.sb[1] = []; b.sb[2] = []; b.sb[0] = b.sb[0].filter((m) => m.b!.v === va); const n = b.sb[0].length, L = TRIPLE.routes[va].l; expect(n).toBe(5); for (const m of b.sb[0]) { m.born = 0; m.b!.s = L - 600; const q = surVoie(TRIPLE, 0, va, L - 600); m.x = q.x + m.b!.n; m.y = q.y; }
    abats(b, 1, 0); expect(b.sb[0]).toHaveLength(n); for (const c of [0, 1, 2]) range(b, c, 2100, 60); const loin = Math.hypot(X.x - Z.x, X.y - Z.y); let ruines = 1e9; avance(b, 14, () => { for (const m of b.sb[0]) ruines = Math.min(ruines, Math.hypot(m.x - X.x, m.y - X.y)); });
    expect(b.sb[0].length).toBeGreaterThan(0); for (const m of b.sb[0]) { expect([m.b!.v, m.b!.de]).toEqual([vz, 1]); expect(Math.hypot(m.x - Z.x, m.y - Z.y)).toBeLessThan(loin - 250); } expect(ruines).toBeGreaterThan(70);
  });
  it('les vagues partent toujours sur les deux routes, et le costaud attend que la vraie route soit ouverte', () => {
    const b = a3(); abats(b, 1, 0); b.sb = [[], [], []]; b.vague = 0; pasBataille(b); for (const c of [0, 2]) { expect(new Set(b.sb[c].map((m) => enFace(TRIPLE, c, m.b!.v)))).toEqual(new Set([1, 2 - c])); expect(b.sb[c].some((m) => m.b!.r === 'costaud')).toBe(false); }
    const vz = TRIPLE.routes.findIndex((r) => [r.a, r.b].includes(1) && [r.a, r.b].includes(2)); for (const m of b.tr[2]) if (m.b!.v === vz) m.hp = 0; b.sb = [[], [], []]; b.vague = 0; pasBataille(b); expect(b.sb[0].filter((m) => m.b!.r === 'costaud').map((m) => enFace(TRIPLE, 0, m.b!.v))).toEqual([1]);
  });
  it('ils finissent par attaquer les tours du château qui reste, et la partie va au bout toute seule', () => {
    const b = a3(); abats(b, 1, 0); const vz = TRIPLE.routes.findIndex((r) => [r.a, r.b].includes(1) && [r.a, r.b].includes(2)), T = b.tr[2].find((m) => m.b!.v === vz && m.b!.n === 2)!, avant = T.hp; for (const c of [0, 1, 2]) range(b, c, 2100, 60); avance(b, 90, () => { b.sb[2] = []; range(b, 0, 2100, 60); }); expect(T.hp).toBeLessThan(avant);
  });
});
describe('les Maîtres', () => {
  /** L'équipe de `a` devant le château d'en face, sans personne d'autre */
  const siege = (b = a2()) => { b.vague = 1e9; const c = b.n - 1, X = b.n === 2 ? DUEL.chateaux[1] : TRIPLE.chateaux[c], G = b.g[0], p = G.players[0], y = X.y + (X.y > 2100 ? -200 : 200); range(b, c, 2100, 60); const tient = () => { range(b, 0, X.x, y); range(b, c, 2100, 60); for (const h of p.heroes) { h.inv = 0; h.hp = h.max; } }; tient(); return { b, X, G, p, c, tient }; };
  it('leur coup fait 75 % de dégâts en plus que celui d’une tour', () => { const { b, tient } = siege(); let d = 0, m = 0; avance(b, 2, () => { tient(); const s = b.tirs.find((t) => t.src === 'b_chateau' && t.h); if (s) { d = s.dmg; m = s.h![2].max; } }); expect(d).toBeGreaterThan(0); expect(d / m).toBeCloseTo(MORSURE * MAITRE_B, 5); expect(MAITRE_B).toBe(1.75); });
  it('toutes les huit secondes : une zone annoncée une seconde, puis des dégâts et on reste cloué', () => {
    const { b, tient, p } = siege(), A: number[] = [], Z: number[] = []; let vue = 0, cloue = false; for (let i = 0; i < 30 * 30; i++) { tient(); pasBataille(b); const ev = b.g.map((g) => g.ev); const s = batSnap(b, 0, 'a', ev); for (const e of ev.flat()) if (e.e === 'x') { if (e.k === 'ma-arme') A.push(b.t); if (e.k === ECLATS.cour) { Z.push(b.t); cloue ||= p.heroes.some((h) => (h.toile ?? 0) > .9); } } if (s.bat!.ec) { vue = Math.max(vue, s.bat!.ec[0][3]); expect(s.bat!.ec[0][0]).toBe(1); } for (const g of b.g) g.ev = []; }
    expect(A.length).toBeGreaterThanOrEqual(3); for (let i = 1; i < A.length; i++) expect(A[i] - A[i - 1]).toBeCloseTo(ECLAT.tous, 0); expect(Z[0] - A[0]).toBeCloseTo(ECLAT.avant, 1); expect(vue).toBeGreaterThan(.8); expect(cloue).toBe(true);
  });
  it('sortir de la zone à temps suffit', () => { const { b, X, p, tient } = siege(); for (let i = 0; i < 90 && !b.ch[1].b!.ec?.v; i++) { tient(); pasBataille(b); } expect(b.ch[1].b!.ec!.v).toBeGreaterThan(0); avance(b, 1.2, () => range(b, 0, X.x + 900, X.y + (X.y > 2100 ? -900 : 900))); expect(p.heroes.every((h) => !((h.toile ?? 0) > 0))).toBe(true); });
  it('la même force dans les trois châteaux : seul le spectacle change', () => { expect(new Set(Object.values(ECLATS)).size).toBe(3); expect(Object.keys(ECLATS).sort()).toEqual(TRIPLE.chateaux.map((q) => q.id).sort()); });
  it('un château vide ou tombé ne lance rien', () => { const b = a3(); b.vague = 1e9; for (const c of [0, 1, 2]) range(b, c, 2100, 60); expect(mots(avance(b, 9)).filter((k) => k.startsWith('ma-'))).toEqual([]); const t = a3(); abats(t, 2, 0); const s = siege(t); expect(mots(avance(t, 9, s.tient)).filter((k) => k.startsWith('ma-'))).toEqual([]); });
  it('une bataille reprise d’un fichier garde ses Maîtres', () => { const { b, tient } = siege(); avance(b, 1.5, tient); const c = JSON.parse(JSON.stringify(b)) as Bataille; expect(c.ch[1].b!.ec!.t).toBeCloseTo(b.ch[1].b!.ec!.t, 5); });
});
