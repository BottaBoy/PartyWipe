import { describe, expect, it } from 'vitest'; import fs from 'node:fs'; import path from 'node:path';
import { SKILLS, type SkillId } from '@pw/engine';
import { FORCE_SOIN, MONTEE, estSoin, sonParfait, sonsSoins, type SoinId } from '../src/game/soins';
import type { Boite } from '../src/game/timbres';
/** Une boîte à sons muette, qui note ce qu'on lui demande */
const muette = () => { const l: string[] = [], hz: number[] = [], K = { t: 0, fort: 1, haut: 1, ton: 0 }, note = (k: string) => (...a: unknown[]) => { l.push(`${k}:${JSON.stringify(a)}`); }; const b = { K, t: note('t'), h: note('h'), b: note('b'), p: note('p'), x: note('x'), m: note('m'), hz: (n: number) => { hz.push(n); return 440 * 2 ** ((n + K.ton - 69) / 12); }, R: (a: number, z: number) => (a + z) / 2, fois: (n: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) f(i); } } as unknown as Boite; return { b, l, hz }; };
const joue = (f: (b: Boite) => void): string => { const m = muette(); f(m.b); return m.l.join('|'); };
describe('les bruits des capacités', () => {
  const ids = Object.keys(sonsSoins(muette().b)) as SoinId[];
  it('chaque soin a son bruit à lui, et sa force', () => { expect(ids).toHaveLength(14); expect(ids.sort()).toEqual(Object.keys(FORCE_SOIN).sort()); for (const k of ids) { expect(SKILLS[k as SkillId], k).toBeTruthy(); expect(estSoin(k)).toBe(true); } const sons = ids.map((k) => joue((b) => sonsSoins(b)[k]())); expect(new Set(sons).size).toBe(14); for (const q of sons) expect(q).not.toMatch(/null|NaN/); });
  it('les autres attaques gardent leur bruit : choix de l’auteur du jeu', () => { const audio = fs.readFileSync(path.join(import.meta.dirname, '../src/game/audio.ts'), 'utf8'), l = new Set([.../(\w+): '\w+'/g[Symbol.matchAll](audio.slice(audio.indexOf('SKILL_SOUND')))].map((q) => q[1])); for (const k of Object.keys(SKILLS)) expect([k, l.has(k) !== estSoin(k)]).toEqual([k, true]); expect(estSoin('feu')).toBe(false); expect(estSoin('toString')).toBe(false); });
  it('les coups parfaits grimpent une gamme, puis la récompense', () => { const haut = (s: number) => { const m = muette(); sonParfait(m.b, s); return Math.max(...m.hz); }; for (let i = 1; i < MONTEE.length; i++) expect(haut(i)).toBeGreaterThan(haut(i - 1)); expect(joue((b) => sonParfait(b, MONTEE.length)).split('|').length).toBeGreaterThan(joue((b) => sonParfait(b, 0)).split('|').length * 2); });
});
