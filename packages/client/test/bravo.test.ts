import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HERO_IDS, MAX_CRAN, ORDRE, type Result } from '@pw/engine';
import { finies, phraseReste, reste } from '../src/ui/reste';
import en from '../src/i18n/en.json';
import { pose } from '../src/i18n/tr';
const r = (betes: Record<string, number>) => ({ betes }) as unknown as Result;
describe('ce qu’il reste après « Bravo ! »', () => {
  it('une carte est finie quand son grand boss est au bestiaire, avant ou pendant cette partie', () => {
    expect([...finies(undefined, r({}))]).toEqual(['sommet']); expect([...finies({ lichen: [2, 0], poule: [90, 0] }, r({ papy: 1, garou: 1 }))].sort()).toEqual(['sommet', 'trone', 'village']);
    expect(finies({ maitre: [1, 0], enrhume: [1, 0], lichen: [1, 0], garou: [1, 0], barriere: [1, 0], auteur: [1, 0], eteignoir: [1, 0] }, r({})).size).toBe(ORDRE.length);
  });
  it('on compte ce qui manque, sans jamais descendre sous zéro', () => { expect(reste(9, 2, new Set(['sommet', 'plaine']))).toEqual({ heros: HERO_IDS.length - 9, cartes: ORDRE.length - 2, crans: MAX_CRAN - 2 }); expect(reste(999, 999, new Set(ORDRE))).toEqual({ heros: 0, cartes: 0, crans: 0 }); });
  it('la phrase s’accorde, et ne parle que de ce qui manque', () => {
    expect(phraseReste({ heros: 14, cartes: 3, crans: 6 })).toBe('Il te reste 14 héros à trouver, 3 cartes à finir et 6 crans à ouvrir.'); expect(phraseReste({ heros: 0, cartes: 1, crans: 1 })).toBe('Il te reste une carte à finir et un cran à ouvrir.'); expect(phraseReste({ heros: 1, cartes: 0, crans: 0 })).toBe('Il te reste 1 héros à trouver.'); expect(phraseReste({ heros: 0, cartes: 0, crans: 0 })).toMatch(/^Il ne te reste rien/);
  });
  describe('en anglais', () => { beforeAll(() => pose(en as Record<string, string>)); afterAll(() => pose(null)); it('chaque morceau est traduit', () => { expect(phraseReste({ heros: 14, cartes: 3, crans: 6 }, 'en')).toBe('You still have 14 heroes to find, 3 maps to finish and 6 tiers to open.'); }); });
});
