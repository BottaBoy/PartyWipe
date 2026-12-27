import { beforeAll, describe, expect, it, vi } from 'vitest';
import { appareil, Cadence } from '../src/game/cadence';
import { lignes, liste } from '../src/ui/mots';
describe('carte de défaite', () => {
  const m = (t: string) => t.length;
  it('coupe en lignes équilibrées, sans jamais dépasser ni laisser un mot seul', () => { expect(lignes('Mortimer dort.', 40, m)).toEqual(['Mortimer dort.']); const t = 'Sire Cabosse a voulu négocier avec un dragon enrhumé, qui a éternué', l = lignes(t, 60, m); expect(l).toHaveLength(2); expect(l.join(' ')).toBe(t); expect(Math.abs(l[0].length - l[1].length)).toBeLessThan(12); for (const n of [18, 25, 33]) for (const x of lignes(t, n, m)) expect(x.length).toBeLessThanOrEqual(n); });
  it('noms des joueurs', () => { expect(liste(['Paul'])).toBe('Paul'); expect(liste(['Paul', 'Anna'])).toBe('Paul et Anna'); expect(liste(['Paul', 'Anna', 'Léo'])).toBe('Paul, Anna et Léo'); });
});
describe('fluidité', () => {
  beforeAll(() => { vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', () => undefined); });
  it('compte les images par seconde et le temps saccadé, sans le chargement ni l’onglet caché', () => {
    const c = new Cadence(); let t = 1000; for (; t < 4000; t += 200) c.compte(t); for (let i = 0; i < 1000; i++) c.compte(t += 16); expect(c.bilan()).toBeNull(); c.compte(t += 60000); for (let i = 0; i < 100; i++) c.compte(t += 50);
    const b = c.bilan()!; expect(b.duree).toBe(21); expect(b.ips).toBeCloseTo(1100 / 21, 0); expect(b.lent).toBeCloseTo(5 / 21, 1);
  });
  it('reconnaît la famille de l’appareil', () => { expect(appareil('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 5)).toBe('iPhone'); expect(appareil('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5)).toBe('iPad'); expect(appareil('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0)).toBe('Mac'); expect(appareil('Mozilla/5.0 (Linux; Android 15)', 5)).toBe('Android'); expect(appareil('Mozilla/5.0 (Windows NT 10.0)', 0)).toBe('Windows'); expect(appareil('', 0)).toBe('Autre'); });
});
