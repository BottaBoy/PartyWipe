// Petits outils de texte, sans page : testés à part.
/** Coupe un texte en lignes équilibrées : la dernière n'est jamais un mot tout seul */
export function lignes(texte: string, large: number, mesure: (t: string) => number): string[] {
  const mots = texte.split(' '), coupe = (max: number) => { const out: string[] = []; let l = ''; for (const m of mots) { const t = l ? `${l} ${m}` : m; if (l && mesure(t) > max) { out.push(l); l = m; } else l = t; } if (l) out.push(l); return out; }, n = coupe(large).length; if (n < 2) return coupe(large);
  let bas = large * .4, haut = large; for (let i = 0; i < 12; i++) { const m = (bas + haut) / 2; if (coupe(m).length > n) bas = m; else haut = m; } return coupe(haut);
}
/** « Paul », « Paul et Anna », « Paul, Anna et Léo » */
export const liste = (l: string[]): string => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`;
