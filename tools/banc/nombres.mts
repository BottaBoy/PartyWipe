// Les petits calculs partagés du banc.
export const med = (l: number[]): number => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0, moy = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
/** Fourchette à 95 % d'une part mesurée sur n parties (Wilson) : la vraie valeur est dedans 19 fois sur 20 */
export const marge = (k: number, n: number): [number, number] => { if (!n) return [0, 1]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, e = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - e), Math.min(1, c + e)]; };
