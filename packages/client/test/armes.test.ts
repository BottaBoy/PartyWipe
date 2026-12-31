import { describe, expect, it } from 'vitest';
import { HERO_IDS } from '@pw/engine';
import { SANS_BRUIT, sonsArmes } from '../src/game/armes';

describe('chaque arme a son bruit', () => {
  const trace = (k: string): string => { const l: unknown[] = [], s = sonsArmes((n) => l.push(n), (...a) => l.push(a), (n) => n); s[k]?.(); return JSON.stringify(l); };
  it('tous les héros qui frappent en ont un, et jamais le même', () => { const vus = new Set<string>(); for (const id of HERO_IDS.filter((h) => !SANS_BRUIT.includes(h))) { const t = trace(id); expect(t, id).not.toBe('[]'); expect(vus.has(t), id).toBe(false); vus.add(t); } expect(trace('ours')).not.toBe('[]'); });
  it('courts et discrets : on les entend toute la partie', () => { for (const id of HERO_IDS) sonsArmes((n) => { expect((n.at ?? 0) + n.d, id).toBeLessThanOrEqual(.36); expect(n.v, id).toBeLessThanOrEqual(.33); }, (_f, d, v, _q, at = 0) => { expect(at + d, id).toBeLessThanOrEqual(.36); expect(v, id).toBeLessThanOrEqual(.7); }, (n) => n)[id]?.(); });
});
