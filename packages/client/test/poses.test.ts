import { describe, expect, it } from 'vitest';
import { HERO_IDS, HEROES, MOBS, type MobId } from '@pw/engine';
import * as A from '../src/art/art';
import { BOSS_P, HEROS_P, ample, boite, pieces, prend } from '../src/art/poses';

const POSES = ['marche', 'coup'] as const, formes = (id: string): string[] => [...pieces(id)].map((p) => p.s.replace(/<\/?g[^>]*>/g, '')).join('').split(/(?=<)/).sort();
describe('le pas et la frappe', () => {
  it('chaque héros a son geste, et rien de son dessin ne se perd en route', () => {
    for (const id of HERO_IDS) { expect(HEROS_P[id], id).toBeDefined(); for (const v of [[], HEROES[id].visibles as string[], ['ult']]) { const b = A.heroBody(id, v); for (const p of POSES) { const q = prend(b, p, HEROS_P[id]); expect(q, id).not.toBe(b); expect(formes(q).length, `${id} ${v} ${p}`).toBe(formes(b).length); } } }
  });
  it('chaque boss et chaque petit boss aussi', () => {
    for (const id of (Object.keys(MOBS) as MobId[]).filter((m) => MOBS[m].boss || MOBS[m].semi)) { expect(BOSS_P[id], id).toBeDefined(); const b = A.mobBody(id); for (const p of POSES) expect(formes(prend(b, p, BOSS_P[id])).length, `${id} ${p}`).toBe(formes(b).length); }
  });
  it('l’arme levée ou tendue tient dans le cadre', () => {
    const dedans = (q: string, c: [number, number, number, number], k: number, nom: string) => { const b = boite(q), [x, y, w, h] = ample(c, k), dep = Math.max(x - b[0], y - b[1], b[2] - x - w, b[3] - y - h); expect(dep, `${nom} : ${b.map(Math.round)} dans ${[x, y, x + w, y + h]}`).toBeLessThanOrEqual(0); };
    for (const id of HERO_IDS) for (const v of [[], HEROES[id].visibles as string[], ['ult']]) for (const p of POSES) dedans(prend(A.heroBody(id, v), p, HEROS_P[id]), v[0] === 'ult' ? [-124, -182, 250, 202] : A.large(id) ? A.cadreHero(id) : [-92, -142, 184, 158], 1, `${id} ${v} ${p}`);
    for (const id of Object.keys(BOSS_P) as MobId[]) for (const p of POSES) dedans(prend(A.mobBody(id), p, BOSS_P[id]), A.CADRE[id] ?? [-84, -136, 178, 152], 1.4, `${id} ${p}`);
  });
});
