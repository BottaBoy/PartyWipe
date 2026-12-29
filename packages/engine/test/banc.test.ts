// Le banc d'essai doit voir les pannes : on en provoque exprès, une par règle, et chacune doit être signalée.
import { describe, expect, it } from 'vitest';
import { HEROES, HERO_IDS, MOBS, addMob, cast, entre, newGame, step, type Game } from '../src/index';
import { casse, controle, guetteur, photos, phrase, reprise, type Fautes } from '../../../tools/banc/regles.mts';
import { joue, type Fiche } from '../../../tools/banc/partie.mts';
const partie = (): Game => { const g = newGame(4242, [{ id: 'a', name: 'a', owned: [], pity: 0, heroes: [{ id: 'chevalier', up: { pv: 5, force: 5, cadence: 5 }, items: [] }, { id: 'archere', up: { pv: 5, force: 5, cadence: 5 }, items: [] }] }]); for (let i = 0; i < 60; i++) step(g); g.ev.length = 0; return g; };
const PANNES: [string, (g: Game) => void][] = [
  ['nombre cassé dans la partie', (g) => { g.players[0].heroes[0].sh = NaN; }], ['vie au-dessus du maximum', (g) => { g.players[0].heroes[0].hp *= 3; }], ['héros debout sans vie', (g) => { g.players[0].heroes[1].hp = 0; }], ['or négatif', (g) => { g.players[0].gold = -4; }],
  ['menu de niveau sans carte', (g) => { g.players[0].cards = []; }], ['équipe hors de la carte', (g) => { g.players[0].x = -900; }], ['héros perdu loin de son équipe', (g) => { g.players[0].heroes[0].x += 1800; }], ['attaque au-delà du niveau maximum', (g) => { g.players[0].heroes[0].sk[0].lvl = 9; }],
  ['attaque en double', (g) => { const h = g.players[0].heroes[0]; h.sk.push({ ...h.sk[0] }); }], ['bonus au-delà du niveau maximum', (g) => { g.players[0].heroes[0].pa.vitesse = 12; }], ['trop de mobs', (g) => { for (let i = 0; i < 500; i++) addMob(g, 'gelee', 900, 900); }],
  ['monstre mort resté sur la carte', (g) => { addMob(g, 'gelee', 900, 900).hp = 0; }], ['deux monstres avec le même numéro', (g) => { addMob(g, 'gelee', 900, 900).id = addMob(g, 'gelee', 950, 900).id; }], ['monstre parti au loin', (g) => { addMob(g, 'gelee', 900, 900).x = 99_999; }],
];
describe('le banc d’essai voit les pannes', () => {
  it('une partie saine ne signale rien', () => { const F: Fautes = new Map(), g = partie(); controle(g, F); photos(g, F, { photo: 0 }); reprise(g, F); expect([...F.keys()]).toEqual([]); });
  it.each(PANNES)('%s', (regle, abime) => { const F: Fautes = new Map(), g = partie(); abime(g); controle(g, F); expect([...F.keys()]).toContain(regle); });
  it('un nombre cassé envoyé à l’écran', () => { const F: Fautes = new Map(), g = partie(); g.players[0].heroes[0].x = NaN; photos(g, F, { photo: 0 }); expect([...F.keys()]).toContain('nombre cassé envoyé à l’écran'); expect(casse({ a: [1, { b: Infinity }] })).toBe('a.1.b = Infinity'); });
  it('une partie qui se reprend mal', () => { const F: Fautes = new Map(), g = partie(); (g.players[0] as unknown as { d: Date }).d = new Date(0); g.players[0].heroes[0].haste = Infinity; reprise(g, F); expect([...F.keys()]).toEqual(['partie reprise différente de l’originale']); });
  it('un texte à trous', () => { const F: Fautes = new Map(), g = partie(); for (const t of ['Bravo undefined !', '{1} pièces', '']) phrase(g, F, t); expect(F.get('texte mal formé')?.n).toBe(3); phrase(g, new Map(), 'Le Roi Escargot est tombé !'); });
  it('un boss qui ne perd plus de vie', () => { const F: Fautes = new Map(), g = partie(), f = guetteur(g, F), p = g.players[0], m = addMob(g, 'roiescargot', p.x + 40, p.y); expect(MOBS[m.k].boss).toBe(true); for (let i = 0; i < 80; i++) f(); expect([...F.keys()]).toContain('boss qui ne perd plus de vie'); });
  it('un donjon où plus rien n’avance', () => { const F: Fautes = new Map(), g = partie(); entre(g, 'mine'); step(g); const f = guetteur(g, F); for (let i = 0; i < 95; i++) f(); expect([...F.keys()]).toContain('donjon figé'); });
  it('une équipe murée', () => { const F: Fautes = new Map(), g = partie(), p = g.players[0]; const f = guetteur(g, F); g.lieu = { k: 'arene', x: p.x, y: p.y, r: 1, t: 0, ph: 0, mob: 0, demon: '' }; p.ix = 1; for (let i = 0; i < 12; i++) f(); expect([...F.keys()]).toContain('équipe coincée dans le décor'); });
  it('la même fiche rejoue exactement la même partie', () => { const f: Fiche = { suite: 'essai', nom: 'deux fois', carte: 'plaine', graine: 12, equipes: [['chevalier', 'mage', 'pretre']], or: 3, objets: 0, adresse: .6, jusqua: 60 }, net = (b: ReturnType<typeof joue>) => ({ ...b, ms: 0, pire: 0 }); expect(net(joue(f))).toEqual(net(joue(f))); });
});
describe('trouvé par le banc', () => {
  it('aucune attaque n’emporte un héros vers un monstre à l’autre bout de la carte', () => {
    const partis: string[] = []; for (const id of HERO_IDS) for (const sk of HEROES[id].skills) {
      const g = newGame(11, [{ id: 'a', name: 'a', owned: [], pity: 0, heroes: [{ id, up: { pv: 0, force: 0, cadence: 0 }, items: [] }] }]), p = g.players[0], h = p.heroes[0]; g.mobs = []; h.sk = []; addMob(g, 'golem', p.x + 1500, p.y).born = 0;
      cast(g, 0, 0, { id: sk, lvl: 5, cd: 0, max: 1, ring: 1 }, true); let loin = 0; for (let i = 0; i < 45; i++) { loin = Math.max(loin, Math.hypot(h.x - p.x, h.y - p.y)); step(g); } if (loin > 750) partis.push(`${id}, ${sk} : ${Math.round(loin)} px`);
    } expect(partis).toEqual([]);
  });
});
