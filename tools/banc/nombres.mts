// Les petits calculs partagés du banc.
export const med = (l: number[]): number => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0, moy = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
/** Fourchette à 95 % d'une part mesurée sur n parties (Wilson) : la vraie valeur est dedans 19 fois sur 20 */
export const marge = (k: number, n: number): [number, number] => { if (!n) return [0, 1]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, e = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - e), Math.min(1, c + e)]; };
/** Deux parts mesurées séparément sont-elles vraiment différentes ? Au-delà de 2, sans doute ; au-delà de 3, presque sûr. Positif : la première est la plus grande. */
export const duel = (k1: number, n1: number, k2: number, n2: number): number => { if (!n1 || !n2) return 0; const p = (k1 + k2) / (n1 + n2), v = p * (1 - p) * (1 / n1 + 1 / n2); return v ? (k1 / n1 - k2 / n2) / Math.sqrt(v) : 0; };
export const sigma = (x: number): number => 1 / (1 + Math.exp(-x)), cote = (p: number): number => { const q = Math.max(.02, Math.min(.98, p)); return Math.log(q / (1 - q)); };
