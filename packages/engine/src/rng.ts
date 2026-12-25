// Tirage au sort reproductible : l'état est un simple nombre, gardé dans la partie.
export interface Seeded { rs: number }
export function rand(s: Seeded): number {
  s.rs = (s.rs + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rs ^ (s.rs >>> 15), 1 | s.rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: Seeded, a: readonly T[]): T => a[Math.floor(rand(s) * a.length)];
export const between = (s: Seeded, a: number, b: number) => a + rand(s) * (b - a);
export function shuffle<T>(s: Seeded, a: readonly T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
