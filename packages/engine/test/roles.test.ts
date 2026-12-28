import { describe, expect, it } from 'vitest';
import { BADGES, BADGE_IDS, HERO_IDS, HEROES, MAX_CRAN, POSTE_IDS, duPoste, manquent, metal, niveau, postes } from '../src';
describe('les rôles', () => {
  it('chaque héros en a un ou deux, différents, et chaque rôle a de quoi faire', () => { for (const h of HERO_IDS) { const p = postes(h); expect(p.length, h).toBeGreaterThan(0); expect(p.length, h).toBeLessThan(3); expect(new Set(p).size).toBe(p.length); } for (const p of POSTE_IDS) expect(duPoste(p).length, p).toBeGreaterThan(7); expect(HERO_IDS.filter((h) => postes(h).length > 1).length).toBeGreaterThan(12); });
  it('ils suivent ce que le héros fait : un tank reste un tank, un tireur frappe', () => { for (const h of HERO_IDS) { const r = HEROES[h].role, p = postes(h); if (r === 'tank') expect(p[0], h).toBe('tank'); if (r === 'tireur' || r === 'melee') expect(p[0], h).toBe('dps'); } });
  it('ce qui manque à une équipe, avec les hybrides', () => { expect(manquent(['chevalier'])).toEqual(['dps', 'soutien', 'soin']); expect(manquent(['paladine', 'necro'])).toEqual([]); });
});
describe('les badges', () => {
  it('un titre et un mot par niveau, et des paliers qui montent', () => { for (const k of BADGE_IDS) { const b = BADGES[k]; expect(b.titres).toHaveLength(b.but.length); expect(b.mots).toHaveLength(b.but.length); expect([...b.but].sort((x, y) => x - y)).toEqual(b.but); for (let n = 1; n <= b.but.length; n++) { expect(metal(k, n)).toBeGreaterThanOrEqual(0); expect(metal(k, n)).toBeLessThan(5); } } });
  it('1, 5, 20, 50 et 100 parties', () => { expect([0, 1, 4, 5, 19, 20, 50, 99, 100, 900].map((n) => niveau('multi', n))).toEqual([0, 1, 1, 2, 2, 3, 4, 4, 5, 5]); expect(niveau('cran', MAX_CRAN)).toBe(MAX_CRAN); expect(niveau('dragon', 3)).toBe(1); });
});
