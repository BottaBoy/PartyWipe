import { describe, expect, it } from 'vitest';
import { REGIONS, REGION_IDS, MILIEU, addMob, derriere, essaiBois, essaiSommet, essaiVillage, graineDe, newGame, snapshot, step, worldOf, type Game, type RegionId, type Snap } from '@pw/engine';
import { consigne, suspects } from '../src/game/consigne';
const partie = (r: RegionId) => newGame(graineDe(r, 7), [{ id: 'a', name: 'Zoé', owned: ['chevalier'], pity: 0, heroes: [{ id: 'chevalier', up: { pv: 20, force: 20, cadence: 20 }, items: [] }] }]);
const vue = (g: Game): Snap => snapshot(g, 'a', []), run = (g: Game, s: number) => { for (let i = 0; i < s * 30; i++) { for (const h of g.players[0].heroes) { h.dead = 0; h.hp = h.max; } step(g); g.ev = []; } }, dit = (g: Game) => consigne(vue(g), 0);
describe('ce qu’il faut faire maintenant', () => {
  it('chaque carte dit son but, en une phrase et trois étapes', () => { for (const k of REGION_IDS) { const r = REGIONS[k]; expect(r.but.length).toBeLessThan(100); expect(r.etapes).toHaveLength(3); for (const e of r.etapes) expect(e.length).toBeLessThan(110); } });
  it('rien à dire de plus à la plaine ni aux cimes', () => { for (const r of ['plaine', 'montagne'] as const) { const g = partie(r); run(g, 1); expect(dit(g)).toBe(''); } });
  it('au village : les traces, puis la nuit, l’Ombre, le matin, la cloche, le procès', () => {
    const g = partie('village'); run(g, 1); expect(dit(g)).toMatch(/^Trois traces/); g.choses = g.choses!.filter((c) => c.k !== 'trace' || c.id === g.vil!.vrai); expect(dit(g)).toMatch(/dernière trace/); g.choses = g.choses!.filter((c) => c.k !== 'trace'); expect(dit(g)).toMatch(/^Attendez la nuit/);
    g.vil!.t = .02; run(g, .2); expect(dit(g)).toMatch(/^Chassez l’Ombre/); g.mobs.find((m) => m.k === 'ombre')!.hp = 0; g.mobs = g.mobs.filter((m) => m.k !== 'ombre'); run(g, .2); expect(dit(g)).toMatch(/jusqu’au matin/);
    g.vil!.t = .02; run(g, .2); for (let i = 0; i < 3; i++) essaiVillage(g, 'indice'); expect(dit(g)).toMatch(/^Sonnez la cloche/); essaiVillage(g, 'proces'); run(g, .2); expect(dit(g)).toMatch(/deux secondes à côté/);
  });
  it('les huit : quatre suspects après un indice, un seul après trois, et les partis ne comptent plus', () => {
    const g = partie('village'), n = () => suspects(vue(g)).filter((q) => q.etat === 'suspect'); run(g, .2); expect(n()).toHaveLength(8); essaiVillage(g, 'indice'); expect(n()).toHaveLength(4); essaiVillage(g, 'indice'); expect(n()).toHaveLength(2); essaiVillage(g, 'indice'); expect(n().map((q) => q.i)).toEqual([g.vil!.loup]);
    const p = (g.vil!.loup + 1) % 8; g.choses = g.choses!.filter((c) => c.k !== 'gens' || Number(c.nom) !== p); expect(suspects(vue(g))[p].etat).toBe('parti');
  });
  it('sur la route : manger, porter, choisir, tenir', () => {
    const g = partie('convoi'); run(g, 1); const v = g.conv!; expect(dit(g)).toMatch(/bientôt faim/); v.faim = 40; expect(dit(g)).toMatch(/^Escortez/); v.faim = 0; expect(dit(g)).toMatch(/a faim/); v.port = [1]; expect(dit(g)).toMatch(/^Apportez/); v.ph = 'choix'; expect(dit(g)).toMatch(/panneau/); v.ph = 'coquille'; expect(dit(g)).toMatch(/ressorte/);
  });
  it('sur la route : le Jardinier passe devant la salade, dès qu’il sale', () => {
    const g = partie('convoi'); run(g, 1); const v = g.conv!; v.per = 1e9; v.faim = 0; const m = addMob(g, 'jardinier', v.x + 60, v.y); m.born = 0; const p = g.players[0]; p.x = v.x + 500; for (const h of p.heroes) h.x = p.x; run(g, .3); expect(dit(g)).toBe('Battez le Jardinier : il sale Dame Coquille'); m.hp = 0; g.mobs = []; run(g, .2); expect(dit(g)).toMatch(/salade/);
  });
  it('aux Archives : les quatre livres, le retour, et combien il en reste', () => {
    const g = partie('archives'); run(g, .2); const v = g.arch!; expect(dit(g)).toBe('Allez chercher les 4 livres, et rapportez-les au milieu'); v.ch[0].st = 2; v.ch[0].par = 0; expect(dit(g)).toMatch(/^Rapportez le livre/); v.ch[0].st = 3; expect(dit(g)).toMatch(/^Ramassez/); v.ch[0].st = 4; expect(dit(g)).toBe('Encore 3 livres à rapporter au milieu'); v.ch[1].st = v.ch[2].st = 4; expect(dit(g)).toMatch(/^Encore un livre/); v.ch[3].st = 2; v.ch[3].par = 1; expect(dit(g)).toMatch(/^Protégez/); v.ph = 'complet'; expect(dit(g)).toMatch(/Auteur arrive/);
  });
  it('au Bois : la torche, la lanterne, les soins, puis les bougies jusque dans l’arène', () => {
    const g = partie('bois'); run(g, 1); g.players[0].torche = 0; expect(dit(g)).toMatch(/^Ramassez une torche/); essaiBois(g, 'torche'); expect(dit(g)).toMatch(/encore 4$/); const l = g.choses!.filter((c) => c.k === 'lanterne'); l[0].st = 1; expect(dit(g)).toMatch(/^Restez là/); l[0].st = 0; g.bois!.n = 3; expect(dit(g)).toMatch(/dernière lanterne$/);
    g.bois!.ph = 'vient'; g.bois!.t = 30; expect(dit(g)).toMatch(/finit sa ronde/); g.bois!.t = 6; expect(dit(g)).toMatch(/^Soignez-vous/); g.bois!.ph = 'cherche'; essaiBois(g, 'eteignoir'); expect(dit(g)).toMatch(/souffler les bougies/); const b = g.choses!.filter((c) => c.k === 'bougie'); b[0].st = b[1].st = 0; expect(dit(g)).toMatch(/encore 2$/); b[0].st = 2; expect(dit(g)).toMatch(/dernière bougie/);
    run(g, 4); const m = g.mobs.find((q) => q.k === 'eteignoir')!; m.st = 'chute'; m.stT = 3; expect(dit(g)).toMatch(/ébloui/);
  });
  it('sur la montagne : l’éboulement, le rocher, les braseros, Dragobert, la queue, puis Papy', () => {
    const g = partie('sommet'); run(g, 1); const v = g.som!, p = g.players[0], F = worldOf(g.seed).fal!, pose = (x: number, y: number) => { p.x = x; p.y = y; delete p.et; for (const h of p.heroes) { h.x = x; h.y = y; } }; expect(dit(g)).toMatch(/^Tenez bon : ses ronflements/); const c = g.choses!.find((q) => q.k === 'amas')!; c.st = 2; expect(dit(g)).toMatch(/^Encore 1 ronflement pour/); c.st = 3; expect(dit(g)).toMatch(/pour le pousser$/);
    v.so = { ph: 1, t: 3, r: 0 }; expect(dit(g)).toMatch(/derrière un rocher/); const a = F.abris.find((q) => Math.hypot(q.x - MILIEU, q.y - MILIEU) > 1640)!, l = Math.hypot(a.x - MILIEU, a.y - MILIEU); pose(a.x + (a.x - MILIEU) / l * 74, a.y + (a.y - MILIEU) / l * 74); expect(derriere(F, p)).toBeTruthy(); expect(dit(g)).toMatch(/^Bien cachés/); v.so = { ph: 0, t: 90, r: 0 };
    essaiSommet(g, 'palier'); expect(dit(g)).toMatch(/couvercles des braseros, encore 3$/); for (const q of g.choses!) if (q.k === 'brasero') q.st = 1; expect(dit(g)).toMatch(/encore 3 braseros/); essaiSommet(g, 'palier'); expect(dit(g)).toMatch(/monte derrière vous/); g.t = 300; run(g, 1); v.so = { ph: 0, t: 90, r: 0 }; expect(dit(g)).toMatch(/^Battez Dragobert/); essaiSommet(g, 'palier'); expect(dit(g)).toMatch(/ça fait du bruit/); v.att = 30; expect(dit(g)).toMatch(/encore 30 s$/); v.att = 0; essaiSommet(g, 'palier'); expect(dit(g)).toBe('Montez au sommet');
    essaiSommet(g, 'papy'); run(g, 5); expect(dit(g)).toMatch(/^Il ne quitte pas son lit/); g.choses!.push({ id: 9e6, k: 'dentier', x: p.x + 300, y: p.y, st: 0, pr: 0 }); expect(dit(g)).toMatch(/^Ramassez son dentier/); v.dent = { par: 0, t: 7 }; expect(dit(g)).toMatch(/^Courez avec le dentier, encore 7/); v.dent = { par: 1, t: 7 }; expect(dit(g)).toMatch(/dans le dos$/); v.dent = undefined; g.choses = []; v.f = 1; expect(dit(g)).toMatch(/bande rouge/); v.f = 2; expect(dit(g)).toMatch(/s’endort presque/);
  });
  it('au trône : les pylônes, puis le roi', () => { const g = partie('trone'); run(g, .5); expect(dit(g)).toBe('Brisez les pylônes, encore 3'); for (const c of g.choses!) if (c.k === 'pilone') c.st = 1; g.mobs = []; expect(dit(g)).toMatch(/réveiller/); });
});
