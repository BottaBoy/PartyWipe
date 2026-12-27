import { describe, expect, it } from 'vitest';
import { BASE_HEROES, DT, EPIQUES, HERO_IDS, addMob, avance, codesPossibles, contrat, hurtHero, hurtMob, newGame, nouveau, openChest, results, snapshot, step, type EtatContrat, type Game, type HeroId, type MalId } from '../src';
const jeu = (contrats: EtatContrat[], team: HeroId[] = ['chevalier', 'archere'], mal: MalId | null = null, at = 0): Game => newGame(77, [{ id: 'a', name: 'A', owned: BASE_HEROES, pity: 0, contrats, heroes: team.map((id) => ({ id, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) }], at, mal);
const n = (g: Game, id: string) => g.players[0].ct!.find((c) => c.id === id)!.n, tue = (g: Game, k: Parameters<typeof addMob>[1], h = 0) => { const p = g.players[0], m = addMob(g, k, p.x + 60, p.y); m.born = 0; hurtMob(g, m, 1e9, 0, { h }); };

describe('contrats', () => {
  it('chaque contrat se lit : nom, but, blague, récompense ; un code inconnu est refusé', () => {
    for (const k of codesPossibles()) { const c = contrat(k)!; expect(c, k).toBeTruthy(); expect(c.but).toBeGreaterThan(0); expect(c.or).toBeGreaterThan(0); expect(c.texte.length * c.blague.length * c.nom.length).toBeGreaterThan(0); expect(c.taille === 2 ? c.hero !== undefined || c.objet === 2 : !c.hero).toBe(true); }
    for (const k of ['', 'nimporte', 'epique:', 'epique:reine', 'temps:999', 'boss:-3', 'toString']) expect(contrat(k), k).toBeNull();
    expect(new Set(HERO_IDS.map((h) => contrat(`epique:${h}`)!.nom)).size).toBe(HERO_IDS.length); for (const h of HERO_IDS) expect(EPIQUES[h][0].length).toBeGreaterThan(5);
  });
  it('le tavernier écrit selon le record, sans se répéter, et ne propose un héros épique que si on a le héros', () => {
    let i = 0; const de = () => (i = (i * 7 + 3) % 97) / 97;
    for (const record of [0, 200, 420, 800, 3000]) for (let k = 0; k < 60; k++) for (const t of [0, 1, 2] as const) { const code = nouveau(t, { heros: ['mage', 'archere'], epiques: ['archere'], record, sauf: ['menage', 'boss:2'] }, de), c = contrat(code)!; expect(c.taille).toBe(t); expect(code).not.toBe('menage'); expect(code.startsWith('boss')).toBe(false); if (t === 2) expect(code).toBe('epique:mage'); if (record < 400) expect(code).not.toBe('donjon'); }
    expect(contrat(nouveau(2, { heros: ['mage'], epiques: ['mage'], record: 600, sauf: [] }, de))!.objet).toBe(2);
  });
  it('les cumulés reprennent, ceux d’une seule partie repartent de zéro, les finis ne reviennent pas', () => {
    const g = jeu([{ id: 'menage', n: 298 }, { id: 'temps:8', n: 200 }, { id: 'epique:chevalier', n: 6 }]); expect(g.players[0].ct).toEqual([{ id: 'menage', n: 298 }, { id: 'temps:8', n: 0 }]);
    tue(g, 'gelee'); expect(n(g, 'menage')).toBe(299); g.ev.length = 0; tue(g, 'gelee'); tue(g, 'gelee'); expect(n(g, 'menage')).toBe(300); expect(g.ev.filter((e) => e.e === 't' && e.t.startsWith('Contrat rempli')).length).toBe(1); // annoncé une seule fois
    expect(snapshot(g, 'a', []).me.ct).toEqual([['menage', 300], ['temps:8', 0]]); expect(results(g)[0].contrats![0].n).toBe(300);
  });
  it('monstre précis, héros précis, costauds, coffres, héros demandé', () => {
    const g = jeu([{ id: 'lapin', n: 0 }, { id: 'gros:8', n: 0 }, { id: 'epique:archere', n: 0 }]); tue(g, 'gelee'); tue(g, 'lapin', 1); tue(g, 'troll', 1); expect([n(g, 'lapin'), n(g, 'gros:8'), n(g, 'epique:archere')]).toEqual([1, 1, 2]);
    const v = jeu([{ id: 'coffres', n: 0 }, { id: 'epique:voleuse', n: 0 }]); openChest(v); expect([n(v, 'coffres'), n(v, 'epique:voleuse')]).toEqual([1, 0]); const w = jeu([{ id: 'epique:voleuse', n: 0 }], ['voleuse']); openChest(w); expect(n(w, 'epique:voleuse')).toBe(1);
  });
  it('le temps : malédiction, deux héros, et personne à terre', () => {
    const suite = (g: Game, s: number) => { for (const h of g.players[0].heroes) h.max = h.hp = 1e6; for (let i = 0; i < s / DT; i++) { step(g); g.ev.length = 0; } }, L = [{ id: 'maudit:5', n: 0 }, { id: 'intact', n: 0 }, { id: 'duo', n: 0 }];
    const a = jeu(L); suite(a, 5.5); expect([n(a, 'maudit:5'), n(a, 'intact'), n(a, 'duo')]).toEqual([0, 5, 5]); hurtHero(a, 0, a.players[0].heroes[1], 1e9, 'lapin'); suite(a, 3); expect(n(a, 'intact')).toBe(5); expect(n(a, 'duo')).toBe(8);
    const b = jeu(L, ['chevalier', 'archere', 'mage'], 'nuit'); suite(b, 4.5); expect([n(b, 'maudit:5'), n(b, 'duo')]).toEqual([4, 0]);
    expect(jeu(L, ['mage'], null, 600).players[0].ct).toBeUndefined(); // un essai commencé en cours de route ne compte pas
  });
  it('l’avancement s’écrit en clair', () => { expect(avance(contrat('razzia:15')!, 1200)).toMatch(/^1.200 sur 1.500$/); expect(avance(contrat('temps:8')!, 200)).toBe('3:20 sur 8:00'); });
  it('un héros épique est un peu plus solide et plus fort, et se voit', () => {
    const f = (epi: boolean, tenue?: boolean) => { const g = newGame(5, [{ id: 'a', name: 'A', owned: BASE_HEROES, pity: 0, heroes: [{ id: 'mage', up: { pv: 0, force: 0, cadence: 0 }, items: [], epi, tenue }] }]); return { h: g.players[0].heroes[0], v: snapshot(g, 'a', []).pl[0].v[0] }; };
    const a = f(false), b = f(true), c = f(true, false); expect(b.h.max / a.h.max).toBeCloseTo(1.06, 1); expect(b.h.m.force - a.h.m.force).toBeCloseTo(.06); expect(c.h.max).toBe(b.h.max); expect([a.v, b.v, c.v]).toEqual(['', 'epi:1', '']);
  });
});
