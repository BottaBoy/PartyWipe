import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { essaiSommet, graineDe, newGame, snapshot, step, type RegionId } from '@pw/engine';
import { pilote } from '../../../tools/pilote.mts';
import { releve } from '../../../tools/textes.mts';
import de from '../src/i18n/de.json';
import en from '../src/i18n/en.json';
import { cesures, mots } from '../src/i18n/cesures';
import { manque, pose, tr, typo } from '../src/i18n/tr';
const D = en as Record<string, string>, DE = de as Record<string, string>, DEUX = [['en', D], ['de', DE]] as const, trous = (s: string) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort();
describe.each(DEUX)('les traductions (%s)', (l, D) => {
  beforeAll(() => pose(D, l)); afterAll(() => pose(null));
  it('chaque texte du code a sa traduction (npm run textes -- liste f)', () => { expect(releve().filter((x) => D[x.t] === undefined).map((x) => `${x.f}  ${x.t}`)).toEqual([]); }, 30000);
  it('les trous sont les mêmes, à une marque de pluriel près', () => { const faux = Object.entries(D).filter(([a, b]) => trous(b).some((t) => !trous(a).includes(t)) || trous(a).length - trous(b).length > 3); expect(faux).toEqual([]); });
  it.each(['plaine', 'montagne', 'trone', 'village', 'convoi', 'archives', 'bois', 'sommet'] as RegionId[])('une partie dans la région %s : tout ce qui s’annonce est traduit', (r) => {
    const g = newGame(graineDe(r, 41), ['a', 'b'].map((id) => ({ id, name: id === 'a' ? 'Zxa' : 'Zxb', owned: ['chevalier', 'archere', 'mage'], pity: 0, heroes: (['chevalier', 'archere', 'mage'] as const).map((h) => ({ id: h, up: { pv: 20, force: 20, cadence: 20 }, items: [] })) }))), joue = [pilote(g, 'a', .8), pilote(g, 'b', .8)]; manque.clear();
    for (let i = 0; i < 30 * 240 && !g.over; i++) { for (const p of g.players) for (const h of p.heroes) { h.dead = 0; h.hp = h.max; } for (const j of joue) j(); step(g); if (r === 'sommet' && !(i % 900) && i) for (const p of g.players) p.fa = { lichen: 1, garou: 1, barriere: 1, auteur: 1, eteignoir: 1, maitre: 1 }; if (r === 'sommet') { const q = i / 30; if (q === 40 || q === 60 || q === 70 || q === 90) essaiSommet(g, 'palier'); else if (q === 100) essaiSommet(g, 'papy'); else if (q > 110 && !(q % 13)) essaiSommet(g, q % 2 ? 'dentier' : 'ancien'); else if (q === 140 || q === 170) essaiSommet(g, 'phase'); else if (q === 220) essaiSommet(g, 'bravo'); } if (i % 30) continue; const s = snapshot(g, 'a', g.ev); for (const e of g.ev) if (e.e === 't' || e.e === 'dit') tr(e.t); if (s.evt) tr(s.evt[0]); if (s.porte) tr(s.porte[0]); g.ev = []; }
    expect([...manque]).toEqual([]);
  }, 60000);
});
it('le dé du Maître tombe sur un : la blague et sa suite sont traduites', () => { for (const [l, D] of DEUX) { pose(D, l); manque.clear(); for (const t of ['Un ? La table a bougé.', 'Un. On va dire que c’était pour rire.', 'Un. Le dé est rond, ou quoi ?']) expect(tr(`${t} Les héros se soignent.`)).not.toContain('soignent'); expect([...manque]).toEqual([]); } pose(null); });
describe('le jeu en anglais', () => {
  beforeAll(() => pose(D)); afterAll(() => pose(null));
  it('un texte, un modèle, plusieurs phrases, une majuscule en plus', () => {
    expect(tr('Taverne')).toBe('Tavern'); expect(tr('Escargot de combat')).toBe('Battle snail'); expect(tr('escargot de combat')).toBe('battle snail'); expect(tr('Niveau 12')).toBe('Level 12'); expect(tr(' Niveau 12 ')).toBe(' Level 12 ');
    expect(tr('La taverne de Paul')).toBe('The tavern of Paul'); expect(tr('La taverne d’Anna')).toBe('The tavern of Anna');
  });
  it('des phrases collées par le code, sans mélanger les langues', () => {
    expect(tr('Chevalier. Pare tout, surtout avec la tête.')).toBe('Knight. Blocks it all, mostly with his head.'); expect(tr('3 ennemis vaincus, 1 boss. Le plus motivé : Fléchette.')).toBe('3 enemies defeated, 1 boss. Most eager: Arrowyn.'); expect(tr('« Ouaf. Pardon. « Latravi. » »')).toBe('“Woof. Pardon me. ‘Latravi.’”');
    expect(tr('Cause du décès : Mortimer a traversé devant une poule.')).toBe('Cause of death: the hen crossed the road. Mortimer was the road.'); expect(tr('Dent de dragon (rare), 1 dans le sac')).toBe('Dragon tooth (rare), 1 in the bag');
    const n = manque.size; expect(tr('Une phrase de rien du tout, inconnue du dictionnaire.')).toContain('inconnue'); expect(manque.size).toBe(n + 1); expect(tr('FFCBD')).toBe('FFCBD');
  });
  it('les chiffres s’écrivent à l’anglaise, sans abîmer ceux qui le sont déjà', () => { expect(typo('12 345 / 2 500')).toBe('12,345 / 2,500'); expect(typo('+10 %')).toBe('+10%'); expect(typo('1,5 s')).toBe('1.5 s'); expect(tr('3\u202f235')).toBe('3,235'); expect(tr('Dame Barrière veut 4 000 pièces, et un justificatif de domicile. Dame Coquille EST son domicile.')).toContain('4,000'); });
  it('en français, rien ne change', () => { pose(null); expect(tr('Taverne')).toBe('Taverne'); pose(D); });
});
describe('le jeu en allemand', () => {
  beforeAll(() => pose(DE, 'de')); afterAll(() => pose(null));
  it('un nom garde sa majuscule au milieu d’une phrase, un article la perd', () => {
    expect(tr('Escargot de combat')).toBe('Kampfschnecke'); expect(tr('escargot de combat')).toBe('Kampfschnecke'); expect(tr('Lapin armé')).toBe('Bewaffnetes Kaninchen'); expect(tr('lapin armé')).toBe('bewaffnetes Kaninchen'); expect(tr('le Roi Escargot')).toBe('der Schneckenkönig'); expect(tr('Niveau 12')).toBe('Level 12');
  });
  it('guillemets, pourcentages et milliers à l’allemande', () => { expect(typo('« Ouaf »')).toBe('„Ouaf“'); expect(typo('+10 %')).toBe('+10\u00a0%'); expect(typo('12 345 / 2 500')).toBe('12.345 / 2.500'); expect(typo('1,5 s')).toBe('1,5 s'); expect(tr('La taverne de Paul')).toBe('Die Taverne von Paul'); expect(tr('3 ennemis vaincus, 2 boss.')).toContain('2 Bosse'); });
});
describe('les coupures allemandes', () => {
  it('ne changent aucune lettre, et ne se glissent que dans les mots prévus', () => { const s = 'Siebenmeilensocke, Bogenschützin und Papierflieger'; expect(cesures(s).replace(/\u00AD/g, '')).toBe(s); expect(cesures(s).split('\u00AD').length).toBeGreaterThan(6); expect(cesures('Runde starten')).toBe('Runde starten'); });
  it('chaque mot de la liste sert encore', () => { const l = Object.values(DE).join(' '); expect(mots().filter((m) => !l.includes(m))).toEqual([]); });
});
