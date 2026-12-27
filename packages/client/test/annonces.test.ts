import { describe, expect, it } from 'vitest';
import { depasse, ecourte } from '../src/game/annonces';
describe('la file des grandes annonces', () => {
  it('un chapitre trouvé efface sa fiche, pas celle d’un autre', () => { expect(depasse('fiche:2', 'chapitre:2')).toBe(true); expect(depasse('fiche:2', 'rendu:2')).toBe(true); expect(depasse('fiche:1', 'chapitre:2')).toBe(false); expect(depasse('rendu:2', 'fiche:2')).toBe(false); });
  it('quand l’Auteur lit, le reste est du passé', () => { for (const k of ['fiche:0', 'chapitre:1', 'rendu:3', 'livre:horreur', 'complet']) expect(depasse(k, 'lecture')).toBe(true); expect(depasse('roman', 'lecture')).toBe(false); expect(depasse('complet', 'complet')).toBe(false); });
  it('les annonces des autres cartes restent toutes', () => { for (const [a, b] of [['porte:golem', 'garde:golem'], ['carrefour', 'peage'], ['autel', 'roi'], ['proces', 'garoubattu']]) expect(depasse(a, b)).toBe(false); });
  it('on lit plus vite quand une autre attend, sans jamais rallonger', () => { expect(ecourte(5200, false)).toBe(3400); expect(ecourte(6800, false)).toBe(4420); expect(ecourte(3000, false)).toBe(3000); expect(ecourte(5200, true)).toBe(1000); });
});
