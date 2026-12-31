// Ce qu'on doit reconnaître les yeux fermés : chaque sort de soin a son bruit, et le coup parfait a le sien, le même pour tous. Les autres attaques gardent les bruits d'`audio.ts` : choix de l'auteur du jeu.
import type { SkillId } from '@pw/engine';
import type { Boite } from './timbres';
const POELE = [1, 1.51, 2.53];
export const sonsSoins = ({ t, h, b, x, hz, R, fois }: Boite) => {
  const goutte = (f: number, v: number, at: number) => t(f, f * 2.1, .09, v, 'sine', at), bulle = (at: number, v = .15) => t(R(320, 700), R(900, 1500), .07, v, 'sine', at);
  return {
    the: () => { b(2350, .25, .12, 0, [1, 1.6]); fois(8, (i) => t(380 + i * 55, 520 + i * 60, .07, .15, 'sine', .08 + i * .05)); [62, 69, 74].forEach((k) => t(hz(k), 0, .8, .09, 'sine', .45)); },
    terresainte: () => { t(73, 73, 1.1, .2, 'sine', 0, { a: .1 }); [62, 69, 74, 81].forEach((k, i) => t(hz(k), 0, 1.1 - i * .1, .11, 'sine', i * .09, { a: .05 })); h(5000, 9000, .8, .1, 2, .2, .2); },
    seve: () => { [420, 520, 640, 780].forEach((f, i) => goutte(f, .22, i * .14)); [69, 74].forEach((k, i) => t(hz(k), 0, .7, .1, 'sine', .3 + i * .16, { vib: [5, 5], a: .06 })); h(3000, 4500, .5, .08, 1.5, 0, .2); },
    marmite: () => { t(170, 150, .3, .3, 'triangle'); b(340, .5, .12, 0, POELE); fois(8, (i) => bulle(.12 + i * .07 + R(0, .02), .16)); },
    transfusion: () => { [0, .16, .5, .66].forEach((a, i) => t(i % 2 ? 72 : 88, 45, .14, i % 2 ? .4 : .6, 'sine', a)); [560, 680, 820].forEach((f, i) => goutte(f, .18, .3 + i * .17)); },
    facecachee: () => { t(1760, 440, .4, .12, 'sine'); t(1320, 330, .4, .08, 'sine', .06); [88, 93].forEach((k, i) => b(hz(k), .8, .1, .62 + i * .14, [1, 4])); },
    baguette: () => { [0, .07, .16].forEach((a) => h(1500 + a * 3000, 0, .05, .8, 1.5, a)); [86, 90, 93].forEach((k, i) => b(hz(k), .5, .1, .28 + i * .07, [1, 3])); },
    debout: () => { fois(9, (i) => b(i % 2 ? 1760 : 2093, .08, .15, i * .045, [1, 2.4])); [62, 69, 74, 81, 86].forEach((k, i) => t(hz(k), 0, .25 + i * .1, .14, 'triangle', .45 + i * .06)); },
    sieste: () => { x(230, 330, .35, .22, 'o', 'a'); x(330, 130, .6, .22, 'a', 'u', .34); [74, 69].forEach((k, i) => b(hz(k), .8, .1, .95 + i * .2, [1, 4])); },
    rembobinage: () => { fois(13, (i) => t(380 + i * 95 + (i % 3) * 140, 640 + i * 110, .05, .14, 'sawtooth', i * .038)); h(1200, 5600, .5, .35, 3, 0, .3); h(2500, 0, .05, .9, 4, .56); t(150, 0, .06, .3, 'square', .56); },
    bandages: () => { [0, .15, .3].forEach((a, i) => h(1300 + i * 300, 3400 + i * 300, .13, .5, 1.5, a, .04)); [69, 74].forEach((k) => t(hz(k), 0, .5, .11, 'sine', .46)); },
    mousse: () => { t(120, 260, .2, .34, 'sine', 0, { a: .06 }); h(500, 900, .25, .4, 2, 0, .1); fois(5, (i) => t(500 + i * 90, 760 + i * 110, .06, .16, 'sine', .22 + i * .07)); t(hz(69), 0, .6, .09, 'sine', .5, { a: .1, vib: [5, 4] }); },
    bouchee: () => { [0, .13, .26].forEach((a) => { h(1700, 0, .06, .7, 1.6, a); h(900, 0, .04, .5, 2, a + .03); }); x(165, 250, .42, .34, 'u', 'u', .42); },
    chant: () => { for (const [k, a, d] of [[81, 0, .35], [83, .32, .3], [78, .6, .75]]) { x(hz(k), hz(k), d, .22, 'a', 'o', a, { vib: [6, 11] }); t(hz(k), 0, d, .1, 'sine', a, { vib: [6, 11], a: .06 }); } },
  } satisfies Partial<Record<SkillId, () => void>>;
};
export type SoinId = keyof ReturnType<typeof sonsSoins>;
/** Mesuré : ce qu'il faut pour que tous s'entendent aussi fort */
export const FORCE_SOIN: Record<SoinId, number> = { the: 1.26, terresainte: .91, seve: 1.17, marmite: 1.79, transfusion: 1.62, facecachee: .92, baguette: .85, debout: .94, sieste: 1.14, rembobinage: 1, bandages: 1.08, mousse: 1.72, bouchee: 1.23, chant: .34 };
export const estSoin = (id: string): id is SoinId => Object.hasOwn(FORCE_SOIN, id);
/** La gamme que gravit une série de coups parfaits. Le dixième de suite a sa récompense, et on repart du bas. */
export const MONTEE = [0, 2, 5, 7, 9, 12, 14, 17, 19];
export const sonParfait = ({ t, h, hz, fois }: Boite, s: number): void => {
  if (s >= MONTEE.length) { // dix de suite
    t(200, 45, .22, .6, 'sine'); h(500, 9000, .5, .3, 1, 0, .3); [62, 69, 74, 81, 86, 93].forEach((n, i) => { t(hz(n), 0, .5, .13, 'square', .05 + i * .05); t(hz(n + 12), 0, .45, .08, 'sine', .05 + i * .05); }); [74, 81, 86].forEach((n) => t(hz(n), 0, 1.1, .1, 'triangle', .4)); fois(10, (i) => t(hz(93 + [0, 5, 7, 12][i % 4]), 0, .1, .05, 'sine', .45 + i * .055)); return;
  }
  const a = hz(81 + MONTEE[s]), c = hz(88 + MONTEE[s]); t(a, 0, .06, .15, 'square'); t(a * 2, 0, .06, .07, 'sine'); t(c, 0, .34, .15, 'square', .055, { a: .002 }); t(c * 2, 0, .42, .09, 'sine', .055, { a: .002 }); h(8200, 9500, .22, .14, 3, .05); t(150, 60, .07, .3, 'sine');
};
/** Une série s'arrête sur un coup raté, ou après ce temps sans coup parfait, en millisecondes */
export const SERIE_MS = 12000;
