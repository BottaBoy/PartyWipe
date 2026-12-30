// La suite « équilibre des héros » de la Bataille de château. Aucune vraie partie d'équilibrage n'est jouée ici : on invente des résultats dont on connaît la réponse, et le calcul doit la retrouver.
import { describe, expect, it } from 'vitest';
import { HERO_IDS, type HeroId } from '../src/index';
import { SUITE_B, alertesB, forces, places, tiragesB } from '../../../tools/banc/champions.mts';
import { A_PART, SUITES, fiches } from '../../../tools/banc/suites.mts';
import { joue, type Bilan, type Fiche } from '../../../tools/banc/partie.mts';
const hasard = (n: number) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Des résultats inventés : chaque héros a une force connue, chaque château aussi */
const invente = (l: Fiche[], force: Partial<Record<HeroId, number>>, chateau: number[] = [0, 0, 0], graine = 5): Bilan[] => {
  const r = hasard(graine); return l.map((fiche): Bilan => {
    const e = fiche.camps!.equipes.map((eq, c) => { const h = eq.flat(); return Math.exp(chateau[c] + h.reduce((a, id) => a + (force[id] ?? 0), 0) / h.length * 3); }), T = e.reduce((a, b) => a + b, 0); let x = r() * T, camp = 0; while (camp < e.length - 1 && (x -= e[camp]) > 0) camp++;
    return { fiche, fin: camp ? 'tombé' : 'gagné', camp, t: 840, tueur: '', niveau: 12, or: 0, heros: fiche.camps!.equipes.flatMap((eq, c) => eq.flat().map((id) => ({ id, c, deg: 100, soin: 0, vaincus: 4, chutes: 3, debout: .8 }))), fautes: [], textes: [], ms: 1, pire: 1, photo: 1 };
  });
};
describe('l’équilibre des héros à la Bataille de château', () => {
  it('il faut la nommer : elle ne part jamais avec les autres suites', () => { expect(A_PART).toContain(SUITE_B); expect(SUITES[SUITE_B]).toBeTruthy(); expect(fiches([], 'rapide').some((f) => f.suite === SUITE_B)).toBe(false); expect(fiches([SUITE_B], 'rapide')).toHaveLength(90); expect(fiches([SUITE_B], 'normal')).toHaveLength(390); });
  it('des équipes tirées au sort : personne en double, tout le monde joue autant', () => {
    const l = tiragesB(390), vus = new Map<HeroId, number>(); for (const f of l) { const h = f.camps!.equipes.flat(2); expect(new Set(h).size).toBe(h.length); expect(f.camps!.niv).toHaveLength(f.camps!.equipes.length); for (const id of h) vus.set(id, (vus.get(id) ?? 0) + 1); }
    expect(vus.size).toBe(HERO_IDS.length); const n = [...vus.values()]; expect(Math.max(...n) - Math.min(...n)).toBeLessThanOrEqual(2); expect(new Set(l.map((f) => f.nom))).toEqual(new Set(['1 contre 1', '2 contre 2', 'trois châteaux'])); expect(new Set(l.map((f) => f.graine)).size).toBe(l.length);
    // d'une série à l'autre, ce ne sont pas les mêmes équipes ; et chaque héros passe par chaque château
    expect(tiragesB(5, 1).map((f) => f.camps)).not.toEqual(l.slice(0, 5).map((f) => f.camps)); const ch = l.filter((f) => f.camps!.equipes[0].flat().includes('chevalier')).length; expect(ch).toBeGreaterThan(8);
  });
  it('un héros trop fort et un héros trop faible se retrouvent, et eux seuls', () => {
    const F = forces(invente(tiragesB(1560), { fee: 1, chevalier: -1 })), de = (id: HeroId) => F.find((f) => f.id === id)!; expect(F[0].id).toBe('fee'); expect(F.at(-1)!.id).toBe('chevalier'); expect(de('fee').points).toBeGreaterThan(.13); expect(de('fee').points).toBeLessThan(.32); expect(de('fee').z).toBeGreaterThan(3); expect(de('chevalier').z).toBeLessThan(-3); expect(F.filter((f) => Math.abs(f.z) >= 3).map((f) => f.id).sort()).toEqual(['chevalier', 'fee']);
  });
  it('sans déséquilibre, aucun héros n’est accusé', () => { for (const g of [1, 2, 3]) { const F = forces(invente(tiragesB(1560, g), {}, [0, 0, 0], g)); expect(F.filter((f) => Math.abs(f.z) >= 3.5)).toEqual([]); expect(F.reduce((a, f) => a + f.z * f.z, 0) / F.length).toBeLessThan(1.7); } });
  it('un château trop bien placé est dit, sans qu’aucun héros n’en profite', () => { const l = invente(tiragesB(1560), {}, [.7, 0, 0]), A = alertesB(l); expect(A.some((a) => /2 châteaux.*trop souvent/.test(a))).toBe(true); expect(A.some((a) => /3 châteaux.*trop souvent/.test(a))).toBe(true); expect(forces(l).filter((f) => Math.abs(f.z) >= 3.5)).toEqual([]); expect(places(l, (f) => f.nom)).toHaveLength(2 + 2 + 3); });
  it('le banc joue à deux et à trois châteaux', () => {
    const l = fiches(['bataille'], 'rapide'), trois = l.find((f) => f.camps!.equipes.length === 3)!; expect(new Set(l.map((f) => f.nom)).size).toBe(6);
    for (const f of [l[0], trois]) { const b = joue({ ...f, jusqua: 40 }); expect(b.pile).toBeUndefined(); expect(b.fautes.map((x) => x.regle)).toEqual(['bataille sans fin']); expect(b.camp).toBe(-1); expect(new Set(b.heros.map((h) => h.c)).size).toBe(f.camps!.equipes.length); }
  }, 20_000);
});
