import { describe, expect, it } from 'vitest';
import { EVTS } from '@pw/engine'; import { PLACE, allege, annonceMuette, muet, titreSeul, initiales, memeConsigne, rang, tempsAnnonce, tempsNote, trie, type But } from '../src/game/lisible';
const b = (k: string, s: string, m = 50, c = 'mis'): But => ({ k, x: 0, y: 0, t: k, c, s, m }), ami = (n: number, m = n): But => b(`p${n}`, '', m, 'ally'), noms = (l: But[], tel = true, la: (q: But) => boolean = () => false) => trie(l, tel, la).map((q) => (q.gros ? '*' : '') + q.k);
describe('les flèches du bord', () => {
  it('avec l’œuf, le nid en gros ; sinon le donjon ; un seul but en gros', () => {
    expect(noms([b('c1', 'nid'), b('c2', 'porte:biblio'), b('coffre', 'coffre')])[0]).toBe('*c1'); expect(noms([b('c1', 'oeuf'), b('c2', 'porte:biblio')])).toEqual(['*c2', 'c1']); for (const tel of [true, false]) expect(trie([b('c1', 'cage'), b('c2', 'porte:mine'), b('b1', 'boss', 9, 'foe')], tel, () => false).filter((q) => q.gros)).toHaveLength(1);
  });
  it('un donjon et une mission ne sont qu’un symbole, dès leur annonce ; le nid, lui, parle toujours', () => {
    for (const k of ['oeuf', 'cage', 'autel', 'poule', 'tombes', 'tresor', 'porte:mine']) expect(muet(b('c1', k)), k).toBe(true); for (const k of ['nid', 'coffre', 'source', 'boss', 'stele', 'torche']) expect(muet(b('c1', k)), k).toBe(false);
    for (const k of [...EVTS, 'porte:mine', 'garde:mine']) expect(annonceMuette(k), k).toBe(true); for (const k of ['stele:Alba', 'pilones', 'convoi', 'maitre', 'tempete:', 'mj:nuit']) expect(annonceMuette(k), k).toBe(false);
    for (const k of ['chapitre:0', 'chapitre:3', 'archives']) expect(muet(b('c1', k)), k).toBe(true); for (const k of ['archives', 'chapitre:2', 'rendu', 'lanterne:3', 'palier:1', 'indice:0']) expect(annonceMuette(k), k).toBe(true); // ce que le bandeau dessine déjà ne s'écrit pas
    for (const k of ['roman', 'lune', 'livree', 'roibattu', 'garoubattu']) expect(titreSeul(k) && !annonceMuette(k), k).toBe(true); expect(titreSeul('battu'), 'le nouveau cran, lui, se lit').toBe(false);
    for (const tel of [true, false]) { const l = trie([0, 1, 2, 3].map((i) => b(`l${i}`, `chapitre:${i}`, 200 + i * 40)), tel, () => false); expect(l, 'les quatre livres se voient tous').toHaveLength(4); expect(l.some((q) => q.gros)).toBe(false); }
    for (const tel of [true, false]) { const l = trie([b('feu', 'feu', 5, 'feu'), b('c1', 'nid'), b('c2', 'porte:mine')], tel, () => false); expect(l.filter((q) => q.gros).map((q) => q.k)).toEqual(['feu', 'c1']); }
  });
  it('ce qui tue passe avant tout', () => { expect(noms([b('c2', 'porte:mine'), b('b1', 'boss', 9, 'foe'), b('feu', 'feu', 5, 'feu')])[0]).toBe('*feu'); expect(rang(b('elle', 'dame', 5, 'foe'))).toBe(0); expect(rang(b('elle', 'dame'))).toBe(3); });
  it('au téléphone : une grosse, trois petites, trois amis, et la porte la plus proche seulement', () => {
    const l = [b('c1', 'porte:mine', 90), b('c2', 'porte:biblio', 40), b('c3', 'cage'), b('c4', 'pilones', 9, 'foe'), b('source', 'source', 9, 'tea'), b('coffre', 'coffre', 9, 'gold'), ...[5, 3, 1, 2, 4].map((n) => ami(n))]; expect(noms(l)).toEqual(['*c2', 'c3', 'c4', 'source', 'p1', 'p2', 'p3']); expect(PLACE.tel.petits).toBe(3);
    expect(noms(l, false)).toContain('c1'); expect(noms(l, false).filter((k) => k.startsWith('p'))).toHaveLength(5);
  });
  it('un but déjà à l’écran n’a pas de flèche, et n’en grossit pas une autre', () => { expect(noms([b('c1', 'nid'), b('c2', 'coffre')], true, (q) => q.k === 'c1')).toEqual(['c2']); });
  it('trois traces, dont une à l’écran : elle suffit au téléphone, l’ordinateur montre les deux autres', () => { const l = [b('c1', 'trace', 10), b('c2', 'trace', 60), b('c3', 'trace', 90)], la = (q: But) => q.k === 'c1'; expect(noms(l, true, la)).toEqual([]); expect(noms(l, false, la)).toEqual(['c2', 'c3']); });
  it('un coffre ou un ami ne sont jamais le but principal', () => { expect(noms([b('coffre', 'coffre')])).toEqual(['coffre']); expect(noms([ami(1)])).toEqual(['p1']); });
});
describe('les messages', () => {
  const a = { titre: 'Le chef protégé', texte: 'Rien ne le touche tant que ses totems tiennent debout. Reste deux secondes près de chacun.', ms: 5600 };
  it('restent le temps de lire, jamais plus que prévu', () => { expect(tempsAnnonce(a, true)).toBeLessThanOrEqual(4200); expect(tempsAnnonce(a, true)).toBeGreaterThan(3000); expect(tempsAnnonce({ titre: 'Le duel', texte: '', ms: 5000 }, true)).toBe(2000); expect(tempsAnnonce({ ...a, ms: 1500 }, true)).toBe(1500); expect(tempsNote('Mauvais livre', 0)).toBeLessThan(1500); expect(tempsNote('x'.repeat(200), 0)).toBe(2600); expect(tempsNote('Mauvais livre', 3)).toBe(1100); });
  it('la file s’allège des moins utiles, jamais des annonces', () => { const l = [{ c: 'info', t: 1 }, { c: 'bien', t: 2 }, { c: 'evt', t: 3, a: {} }, { c: 'info', t: 4 }, { c: 'neuf', t: 5 }]; expect(allege(l).map((q) => q.t)).toEqual([2, 3, 5]); });
  it('un chiffre qui change ne fait pas une nouvelle consigne', () => { expect(memeConsigne('Encore 3 dalles', 'Encore 2 dalles')).toBe(true); expect(memeConsigne('Encore 3 dalles', 'Prenez l’escalier')).toBe(false); });
  it('deux lettres pour un ami', () => { expect(initiales('Alba')).toBe('AL'); expect(initiales('Jean Loup')).toBe('JL'); expect(initiales('é')).toBe('É'); expect(initiales('  ')).toBe('?'); });
});
