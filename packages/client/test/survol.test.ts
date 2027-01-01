import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/render/scene', () => ({ LOUPE_JEU: 1 })); // pas de dessin ici
const { Survol } = await import('../src/game/survol');

const equipe = (id: string, x: number, y: number, mort = false) => ({ id, x, y, h: [[0, 0, 0, mort ? 1 : 0]] }) as never;
const fabrique = (spect = false) => {
  const el = () => ({ addEventListener: vi.fn(), classList: { add: vi.fn(), remove: vi.fn() } }) as unknown as HTMLElement, net = { oeil: null as { x: number; y: number } | null, regarde: vi.fn() }, scene = { loupe: 1, zoom: 1, app: { renderer: true }, resize: vi.fn() };
  return { net, scene, s: new Survol(net as never, scene as never, el(), el(), spect) };
};

describe('le regard, quand l’équipe est à terre', () => {
  it('le doigt qui faisait marcher l’équipe ne promène pas le regard tant qu’il n’est pas relevé', () => {
    const { s, net } = fabrique(); s.entre({ x: 1000, y: 1000 }); for (let i = 0; i < 60; i++) s.bouge(1 / 60, [1, 0], [equipe('a', 1000, 1000, true)], 'a'); expect(net.oeil).toEqual({ x: 1000, y: 1000 });
    s.bouge(1 / 60, [0, 0], [], 'a'); for (let i = 0; i < 60; i++) s.bouge(1 / 60, [1, 0], [], 'a'); expect(net.oeil!.x).toBeGreaterThan(1500);
  });
  it('la hauteur réglée par le joueur ne change ni à terre ni debout', () => {
    const { s, scene } = fabrique(); s.regle(.8); expect(scene.loupe).toBeCloseTo(.8); s.entre({ x: 500, y: 500 }); expect(scene.loupe).toBeCloseTo(.8); s.sort(); expect(scene.loupe).toBeCloseTo(.8);
    s.entre({ x: 500, y: 500 }); s.loupe(-1); expect(scene.loupe).toBeCloseTo(.64); s.sort(); expect(scene.loupe).toBeCloseTo(.8);
  });
  it('quand les autres passent une porte, il regarde là où est son équipe, pas l’endroit qu’ils ont quitté', () => {
    const { s, net } = fabrique(); s.entre({ x: 3000, y: 3000 }); s.lieu({ x: 700, y: 900 }); expect(net.oeil).toEqual({ x: 700, y: 900 }); expect(net.regarde).toHaveBeenLastCalledWith(700, 900, true);
    s.suivre('b'); s.lieu({ x: 200, y: 200 }); s.bouge(1 / 60, [0, 0], [equipe('b', 1500, 1600)], 'a'); expect(net.oeil).toEqual({ x: 1500, y: 1600 });
  });
  it('celui qui regarde sans jouer se remet à suivre quelqu’un', () => {
    const { s, net } = fabrique(true); s.bouge(1 / 60, [0, 0], [], 'z'); s.bouge(1 / 60, [1, 0], [], 'z'); expect(s.suit).toBe(null); s.lieu(); s.bouge(1 / 60, [0, 0], [equipe('b', 1500, 1600)], 'z'); expect(net.oeil).toEqual({ x: 1500, y: 1600 });
  });
});
