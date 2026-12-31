// Le bruit de chaque arme : on reconnaît qui frappe sans regarder. Courts et discrets : on les entend toute la partie.
export interface Note { f: number; to?: number; d: number; v: number; w?: OscillatorType; at?: number }
/** `tone` : une note, `hiss` : un souffle (hauteur, durée, force, finesse, départ, arrivée) */
export function sonsArmes(tone: (n: Note) => void, hiss: (f: number, d: number, v: number, q?: number, at?: number, to?: number) => void, hz: (n: number) => number): Record<string, () => void> {
  const LUTH = [62, 65, 67, 69, 72, 74];
  return {
    chevalier: () => { hiss(2900, .1, .2, 2, 0, 1100); tone({ f: 1950, to: 1820, d: .16, v: .045, w: 'square' }); },
    archere: () => { tone({ f: 430, to: 170, d: .08, v: .17 }); hiss(2400, .1, .14, 3, .02, 5600); },
    mage: () => { hiss(360, .24, .3, .9, 0, 1900); tone({ f: 170, to: 260, d: .18, v: .07, w: 'sawtooth' }); },
    berserk: () => { hiss(760, .14, .3, 1.2, 0, 230); tone({ f: 165, to: 72, d: .13, v: .2, w: 'square' }); },
    pretre: () => { tone({ f: 1480, to: 1860, d: .17, v: .05, w: 'sine' }); hiss(3300, .18, .14, 4, .02, 4400); },
    necro: () => { hiss(1500, .035, .3, 8); hiss(1900, .035, .28, 8, .055); hiss(1650, .035, .24, 8, .105); tone({ f: 175, to: 118, d: .16, v: .08, w: 'sawtooth' }); },
    voleuse: () => { hiss(4700, .05, .22, 3, 0, 2600); hiss(5200, .05, .18, 3, .07, 3000); },
    artificier: () => { hiss(5600, .17, .1, 3); tone({ f: 290, to: 120, d: .11, v: .18, w: 'sine' }); },
    paladine: () => { hiss(420, .07, .34, 2); tone({ f: 523, d: .24, v: .11 }); tone({ f: 1052, d: .3, v: .05, w: 'sine' }); },
    druide: () => { hiss(2300, .09, .17, 1.4, 0, 3900); hiss(2700, .1, .14, 1.4, .08, 1800); },
    barde: () => { const n = LUTH[Math.floor(Math.random() * LUTH.length)]; tone({ f: hz(n), d: .28, v: .16 }); tone({ f: hz(n + 12), d: .13, v: .03, w: 'square' }); },
    demoniste: () => { tone({ f: 310, to: 146, d: .22, v: .11, w: 'sawtooth' }); tone({ f: 328, to: 138, d: .22, v: .06, w: 'square' }); },
    canin: () => { tone({ f: 330, to: 480, d: .04, v: .13, w: 'square' }); tone({ f: 480, to: 230, d: .08, v: .15, w: 'square', at: .035 }); hiss(1000, .06, .14, 2, .02); },
    cuisiniere: () => { hiss(720, .05, .28, 3); tone({ f: 640, d: .28, v: .12 }); tone({ f: 1497, d: .2, v: .06, w: 'sine' }); },
    bibliothecaire: () => { hiss(1500, .1, .2, 1.2, 0, 3300); tone({ f: 175, to: 100, d: .08, v: .22, w: 'sine', at: .07 }); },
    duelliste: () => { hiss(5400, .07, .2, 5, 0, 3000); tone({ f: 2640, to: 2380, d: .18, v: .045, w: 'sine' }); },
    mime: () => { tone({ f: 880, to: 1260, d: .07, v: .06, w: 'sine' }); tone({ f: 1180, to: 930, d: .08, v: .05, w: 'sine', at: .07 }); }, // ses gants, sur la vitre
    vampire: () => { hiss(480, .17, .24, 4, 0, 1700); tone({ f: 240, to: 460, d: .15, v: .08, w: 'sine' }); },
    touriste: () => { tone({ f: 1500, to: 420, d: .16, v: .07, w: 'sine' }); tone({ f: 1540, to: 640, d: .16, v: .035, w: 'square' }); },
    mouton: () => { for (let i = 0; i < 3; i++) hiss(2500 + i * 500, .05, .18, 3, i * .035, 1300); tone({ f: 390, to: 330, d: .12, v: .06, w: 'sawtooth', at: .03 }); },
    aventurier: () => { hiss(800, .09, .12, 2, 0, 3900); hiss(4300, .045, .42, 1.1, .085); },
    barbare: () => { hiss(480, .18, .36, 1, 0, 150); tone({ f: 112, to: 52, d: .18, v: .28 }); },
    ecchymose: () => { hiss(1700, .15, .2, 2, 0, 380); tone({ f: 138, to: 92, d: .24, v: .13, w: 'sawtooth' }); },
    faucheuse: () => { hiss(1100, .23, .22, 5, 0, 3900); tone({ f: 740, to: 700, d: .2, v: .025, w: 'sawtooth', at: .05 }); },
    prince: () => { for (let i = 0; i < 4; i++) hiss(6600, .035, .2, 5, i * .045); tone({ f: 1250, d: .05, v: .035, w: 'square' }); },
    soleil: () => { tone({ f: 784, to: 1175, d: .17, v: .09 }); tone({ f: 1175, to: 1760, d: .17, v: .045, w: 'sine', at: .02 }); },
    lune: () => { tone({ f: hz(88), to: hz(83), d: .3, v: .07, w: 'sine' }); tone({ f: hz(95), to: hz(90), d: .22, v: .03, w: 'sine', at: .05 }); },
    cavalier: () => { tone({ f: 220, to: 150, d: .05, v: .2, w: 'square' }); tone({ f: 190, to: 135, d: .05, v: .17, w: 'square', at: .075 }); hiss(1500, .12, .16, 2, .02, 600); },
    paysan: () => { hiss(820, .06, .24, 2); tone({ f: 987, d: .18, v: .055 }); tone({ f: 1245, d: .18, v: .045 }); },
    arcaniste: () => { [1480, 1976, 2637].forEach((f, i) => tone({ f, d: .07, v: .045, w: 'square', at: i * .035 })); },
    fee: () => { tone({ f: 2093, d: .13, v: .05, w: 'sine' }); tone({ f: 2637, d: .16, v: .05, w: 'sine', at: .05 }); tone({ f: 3136, d: .18, v: .035, w: 'sine', at: .1 }); },
    porteur: () => { hiss(480, .11, .22, 1.5, 0, 1500); tone({ f: 205, to: 118, d: .08, v: .17, w: 'square', at: .05 }); },
    armoire: () => { tone({ f: 640, to: 470, d: .1, v: .035, w: 'sawtooth' }); hiss(420, .08, .42, 4, .08); tone({ f: 132, to: 88, d: .11, v: .26, w: 'square', at: .08 }); },
    tatane: () => { hiss(1750, .055, .44, 1.1); tone({ f: 240, to: 125, d: .07, v: .19 }); },
    ombeline: () => { tone({ f: 587, to: 932, d: .2, v: .07, w: 'sine' }); hiss(1500, .16, .11, 3, 0, 460); },
    beta: () => { hiss(2700, .045, .22, 1.6, 0, 1700); hiss(3500, .045, .2, 1.6, .055, 2200); hiss(2900, .05, .2, 1.6, .11, 1500); },
    ogre: () => { hiss(950, .05, .4, 3); hiss(680, .06, .4, 3, .065); tone({ f: 124, to: 76, d: .12, v: .2, w: 'sawtooth' }); },
    anna: () => { tone({ f: 1950, d: .035, v: .11, w: 'square' }); tone({ f: 1430, d: .035, v: .11, w: 'square', at: .085 }); },
    elfe: () => { hiss(3500, .08, .18, 3, 0, 1800); hiss(4300, .08, .18, 3, .065, 2200); tone({ f: 1320, to: 1560, d: .15, v: .03, w: 'sine' }); },
    pierre: () => { hiss(230, .14, .7, 1.2, 0, 80); tone({ f: 98, to: 46, d: .15, v: .32, w: 'square' }); },
    pirate: () => { hiss(1900, .13, .2, 1.8, 0, 5200); tone({ f: 1240, to: 1690, d: .11, v: .04, w: 'square' }); },
    momie: () => { hiss(900, .18, .2, 2, 0, 2700); hiss(640, .06, .22, 2, .16); },
    voyante: () => { hiss(3700, .05, .24, 2, 0, 6200); tone({ f: 1175, d: .22, v: .05, w: 'sine', at: .045 }); tone({ f: 1760, d: .16, v: .025, w: 'sine', at: .07 }); },
    marionnette: () => { tone({ f: 890, d: .045, v: .12, w: 'square' }); tone({ f: 667, d: .055, v: .11, w: 'square', at: .065 }); },
    chatpitre: () => { tone({ f: 600, to: 930, d: .08, v: .1 }); tone({ f: 930, to: 520, d: .13, v: .09, at: .075 }); hiss(3200, .05, .14, 3, .02, 1500); },
    gouteur: () => { tone({ f: 2090, d: .2, v: .07 }); tone({ f: 2930, d: .12, v: .03, w: 'sine' }); hiss(900, .035, .16, 3); },
    sirene: () => { tone({ f: 360, to: 940, d: .07, v: .14, w: 'sine' }); tone({ f: 520, to: 1280, d: .06, v: .11, w: 'sine', at: .075 }); },
    maillard: () => { hiss(2200, .08, .13, 3, 0, 4600); tone({ f: 260, to: 360, d: .07, v: .1, at: .05 }); tone({ f: 360, to: 215, d: .14, v: .09, at: .12 }); }, // raté, ça rebondit
    ours: () => { hiss(1100, .13, .34, 1.4, 0, 280); tone({ f: 128, to: 78, d: .15, v: .18, w: 'sawtooth' }); },
  };
}
/** Ceux qui n'ont pas de bruit à eux : le roi ne frappe pas, et le rayon de l'automate a déjà le sien */
export const SANS_BRUIT: readonly string[] = ['roi', 'automate'];
/** Mesuré : ce qu'il faut pour que tous s'entendent à peu près aussi fort */
export const FORCE: Readonly<Record<string, number>> = {
  faucheuse: 3, momie: 2.6, voleuse: 2.1, druide: 2, prince: 1.8, beta: 1.7, elfe: 1.7, mouton: 1.6, arcaniste: 1.4, duelliste: 1.5, pretre: 1.5, pirate: 1.5, necro: 1.5, mime: 1.3, fee: 1.3, voyante: 1.3, paysan: 1.3, chevalier: 1.3, mage: 1.2,
  pierre: .5, armoire: .6, berserk: .7, barbare: .75, bibliothecaire: .7, porteur: .75, cavalier: .75, artificier: .75, barde: .75, canin: .75, ours: .85, tatane: .85,
};
