import { describe, expect, it } from 'vitest';
import { BASE_HEROES, CLES, DT, MALUS, TENIR, addMob, graineDe, healHero, hurtMob, newGame, ouvertes, presseTexte, results, snapshot, step, type Game, type PlayerSetup, type RegionId } from '../src/index';
const setup = (id: string, zones?: RegionId[]): PlayerSetup => ({ id, name: id === 'a' ? 'Odilon' : 'Gisele', owned: BASE_HEROES, pity: 0, heroes: [{ id: 'chevalier', up: { pv: 0, force: 0, cadence: 0 }, items: [] }], ...(zones ? { zones, faits: {} } : {}) });
const M = graineDe('montagne', 7), tenir = (g: Game, s: number, f = () => {}) => { for (let i = 0; i < s / DT; i++) { for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } f(); step(g); } };
describe('zones à ouvrir', () => {
  it('la plaine est ouverte à tous, la montagne après 10 minutes tenues', () => { expect(ouvertes(0)).toEqual(['plaine']); expect(ouvertes(TENIR - 1)).not.toContain('montagne'); expect(ouvertes(TENIR)).toContain('montagne'); expect(CLES.montagne!.texte).toContain('10 minutes'); });
  it('tenir 10 minutes ouvre la montagne pendant la partie, une seule fois, et le résultat le dit', () => {
    const g = newGame(5, [setup('a', ['plaine'])]); g.t = TENIR - 1; const vus: string[] = []; for (let i = 0; i < 90; i++) { g.players[0].heroes[0].hp = 230; step(g); for (const e of g.ev) if (e.e === 't' && e.k?.startsWith('zone:')) { vus.push(e.k); expect(e.to).toBe('a'); } g.ev = []; }
    expect(vus).toEqual(['zone:montagne']); expect(results(g)[0].zones).toEqual(['montagne']);
  });
  it('sans information sur les zones, personne n’est pressé : les vieilles parties continuent', () => { const g = newGame(M, [setup('a')]); expect(g.presse).toBeUndefined(); tenir(g, 1); expect(results(g)[0].zones).toBeUndefined(); });
});
describe('équipe pressée', () => {
  const vite = () => newGame(M, [setup('a', ['plaine', 'montagne']), setup('b', ['plaine'])]), normal = () => newGame(M, [setup('a', ['plaine', 'montagne']), setup('b', ['plaine', 'montagne'])]);
  it('vie, dégâts et soins baissent de 20 % pour tout le monde', () => {
    const g = vite(), n = normal(); expect(g.presse).toEqual(['Gisele']); expect(n.presse).toBeUndefined();
    for (const i of [0, 1]) expect(g.players[i].heroes[0].max).toBe(Math.round(n.players[i].heroes[0].max * (1 - MALUS)));
    const coup = (q: Game) => { const m = addMob(q, 'troll', 2000, 2000); m.born = 0; return hurtMob(q, m, 100, 0); }; expect(coup(g) / coup(n)).toBeCloseTo(1 - MALUS, 1);
    const soin = (q: Game) => { const h = q.players[0].heroes[0]; h.hp = 10; healHero(q, h, 50); return h.hp - 10; }; expect(soin(g) / soin(n)).toBeCloseTo(1 - MALUS);
  });
  it('l’affichage et le résultat donnent les noms, et le texte s’accorde', () => {
    const g = vite(); expect(snapshot(g, 'a', []).pr).toEqual(['Gisele']); expect(results(g)[1].presse).toEqual(['Gisele']);
    expect(presseTexte(['Gisele'])).toBe('Sieur Gisele n’a pas encore débloqué cette zone. Vous êtes bien pressés.'); expect(presseTexte(['Ana', 'Bo', 'Cy'])).toBe('Sieur Ana, Sieur Bo et Sieur Cy n’ont pas encore débloqué cette zone. Vous êtes bien pressés.');
  });
  it('un monstre à retenir compte pour toutes les équipes', () => { const g = vite(), m = addMob(g, 'balourd', 2000, 2000); m.born = 0; hurtMob(g, m, 1e9, 0); expect(results(g).map((r) => r.faits)).toEqual([{ balourd: 1 }, { balourd: 1 }]); });
});
