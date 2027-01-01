// Les boutons d'essai de l'admin : le même code seul et à plusieurs, et rien d'inconnu ne passe.
import { describe, expect, it } from 'vitest';
import { DONJON_IDS, REGION_IDS, addMob, essaie, graineDe, newGame, snapshot, step, type Game, type HeroId, type PlayerSetup, type RegionId } from '../src';
const setup = (id: string): PlayerSetup => { const l: HeroId[] = ['chevalier', 'mage']; return { id, name: id, owned: [...l], pity: 0, heroes: l.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) }; };
const partie = (r: RegionId = 'plaine', n = 2): Game => { const g = newGame(graineDe(r, 7), Array.from({ length: n }, (_, i) => setup(`j${i}`))); g.spawn = g.wave = g.semi = g.bossT = 1e9; if (g.evt) g.evt.next = 1e9; g.mobs = []; const a = g.players[0]; if (n > 1) { a.x = 700; a.y = 700; for (const h of a.heroes) { h.x = 700; h.y = 700; } } return g; };
const loin = (g: Game, i: number, o: { x: number; y: number }) => Math.hypot(g.players[i].x - o.x, g.players[i].y - o.y);
/** Tout ce que l'écran propose */
const TOUT = ['roi', 'pylones', 'tempete', 'v:indice', 'v:nuit', 'v:proces', 'v:garou', 'c:salade', 'c:carrefour', 'c:percepteur', 'c:coquille', 'c:peage', 'b:chapitre', 'b:rendre', 'b:glisse', 'b:horreur', 'b:fleuve', 'b:cuisine', 'b:emploi', 'b:auteur', 'b:point', 'n:torche', 'n:lanterne', 'n:luciole', 'n:eteignoir', 'n:bougies', 'n:versailles', 's:ronfle', 's:palier', 's:or', 's:reveil', 's:papy', 's:phase', 's:dentier', 's:ancien', 's:bravo', 'mammouth', 'poule', 'cage', 'oeuf', 'autel', 'tombes', 'procession', 'feufollet', 'belze', ...DONJON_IDS.map((d) => `porte:${d}`), 'garde:', 'pose:lion', 'moine', 'golem', 'maitre', 'tombe', 'ultimes', 'legendes'];

describe('les essais de l’admin', () => {
  it('à plusieurs, tout arrive près de son équipe à lui, pas près de la première', () => {
    for (const k of ['pose:lion', 'poule', 'cage', 'porte:volcan', 'tombe']) { const g = partie(); expect(essaie(g, 'j1', k), k).toBe(true); const o = k.startsWith('pose') || k === 'poule' ? g.mobs[0] : g.choses!.at(-1)!; expect(loin(g, 1, o), k).toBeLessThan(700); expect(loin(g, 1, o), k).toBeLessThan(loin(g, 0, o)); }
    const g = partie(); essaie(g, 'j1', 'ultimes'); essaie(g, 'j1', 'legendes'); expect(g.players[1].heroes.every((h) => h.ult && h.leg)).toBe(true); expect(g.players[0].heroes.some((h) => h.ult || h.leg)).toBe(false); expect(essaie(g, 'j1', 'golem')).toBe(true); expect(g.lieu).toMatchObject({ k: 'arene', demon: 'golem' }); expect(essaie(g, 'j1', 'pose:lion')).toBe(false);
  });
  it('ce qui est inconnu ne fait rien, même écrit exprès pour casser', () => { const g = partie(), a = JSON.stringify(g); for (const k of [undefined, null, 3, {}, '', 'x', 'pose:', 'pose:toString', 'constructor', '__proto__', 'porte:enfer', 'v:tout', 'b:fiche', 's:', 'z'.repeat(5000)]) expect(essaie(g, 'j0', k), String(k).slice(0, 20)).toBe(false); expect(JSON.stringify(g)).toBe(a); });
  it('celui qui regarde sans jouer peut aussi s’en servir', () => { const g = partie(); expect(essaie(g, 'personne', 'pose:lion')).toBe(true); expect(g.mobs).toHaveLength(2); });
  it('chaque bouton, sur chaque carte : la partie continue', () => {
    for (const r of REGION_IDS) for (const k of TOUT) { const g = partie(r); for (let i = 0; i < 4; i++) step(g); if (r === 'bois' || r === 'plaine') addMob(g, 'gobelin', g.players[0].x + 90, g.players[0].y); essaie(g, 'j1', k); for (let i = 0; i < 45; i++) { g.ev = []; for (const p of g.players) for (const h of p.heroes) h.hp = h.max; step(g); } const s = JSON.stringify(snapshot(g, 'j1', [])); expect(s, `${r} ${k}`).not.toMatch(/NaN/); }
  });
});
