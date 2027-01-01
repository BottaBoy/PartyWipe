// Les treize héros de la 1.28 : leurs attaques, leurs dons, et la façon de les gagner.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, BUG, COLLE, ENTREE, FAIM, HEROES, HEROS_COFFRES, HERO_IDS, HIER, IMMUNISE, INDICES, MOBS, NUMERO, PASSIVES, POUSSE, PREMIER, SECRETS, SKILLS, VIES, addMob, cast, connus, goutDe, healHero, hurtHero, hurtMob, jaugeB, merite, newGame, refresh, retient, setInput, snapshot, step, viesDe, type Ev, type Game, type HeroId, type MobId, type PlayerSetup, type SkillId } from '../src';
const BANDE: HeroId[] = ['beta', 'ogre', 'anna', 'elfe', 'pierre', 'pirate', 'momie', 'voyante', 'marionnette', 'chatpitre', 'gouteur', 'sirene', 'maillard'];
const setup = (id: string, heroes: HeroId[]): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const calme = (g: Game) => { g.spawn = 9; g.wave = g.t + 99; g.semi = 99; g.bossT = 200; if (g.evt) g.evt.next = g.t + 99; if (g.porte) g.porte.next = g.t + 99; if (g.maitre) g.maitre.t = g.t + 999; };
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { calme(g); f?.(); step(g); } };
const scene = (heroes: HeroId[], mobs: [MobId, number, number][] = [], leg = false) => {
  const g = newGame(11, [setup('a', heroes)]); g.mobs = []; g.picks = []; const p = g.players[0], h = p.heroes[0]; for (const o of p.heroes) { o.sk = []; o.leg = leg; o.m.esquive = -9; }
  const m = mobs.map(([k, x, y]) => { const q = addMob(g, k, h.x + x, h.y + y); q.born = 0; q.hp = q.max = 1e6; q.dmg = .001; return q; }), muet = () => { for (const o of p.heroes) o.atk = 9; };
  return { g, p, h, m, muet };
};
const lance = (g: Game, id: SkillId, lvl = 1, ok = false, hi = 0) => cast(g, 0, hi, { id, lvl, cd: 0, max: 1, ring: 1 }, ok);
const vus = (g: Game, k: string) => g.ev.filter((x) => x.e === 'x' && (x as { k?: string }).k === k) as Extract<Ev, { e: 'x' }>[];
const frappe = (g: Game, hi: number, v: number, k = 'troll') => { const h = g.players[0].heroes[hi]; h.dash = 0; hurtHero(g, 0, h, v, k); };
/** Suit les événements pendant qu'on joue */
const note = (g: Game, s: number, k: string, f?: () => void): number => { let n = 0; g.ev = []; run(g, s, () => { n += vus(g, k).length; g.ev = []; f?.(); }); return n + vus(g, k).length; };

describe('les treize nouveaux', () => {
  it('chacun a trois attaques, quatre bonus visibles, un don', () => {
    expect(HERO_IDS.slice(-13)).toEqual(BANDE);
    for (const id of BANDE) { const d = HEROES[id]; expect(d.don).toBeTruthy(); expect(d.skills).toHaveLength(3); for (const s of d.skills) expect(SKILLS[s].hero).toBe(id); expect(d.visibles.map((v) => PASSIVES[v].slot).sort()).toEqual(['autour', 'main', 'pieds', 'tete']); expect(HEROS_COFFRES).not.toContain(id); }
  });
  it('douze se gagnent en jouant, et leur indice ne donne jamais la réponse', () => { for (const id of BANDE.slice(1)) { expect(SECRETS).toContain(id); expect(INDICES[id], id).toBeTruthy(); expect(INDICES[id]).not.toMatch(/\d/); } });
  it('une partie avec eux reste légère, sans nombre cassé, et chacun se bat', () => {
    for (const l of [BANDE.slice(0, 5), BANDE.slice(5, 9), BANDE.slice(9)]) { const g = newGame(5, [setup('a', l)], 240); g.players[0].cards = null; g.players[0].pend = 0; for (const h of g.players[0].heroes) h.sk = HEROES[h.id].skills.map((id) => ({ id, lvl: 2, cd: 1, max: SKILLS[id].cd, ring: 0 })); let gros = 0; for (let i = 0; i < 50 * 30; i++) { for (const h of g.players[0].heroes) h.hp = Math.max(h.hp, h.max * .5); step(g); if (g.ev.length > 400) g.ev = g.ev.slice(-30); if (i % 60 === 0) { const s = JSON.stringify(snapshot(g, 'a', g.ev.slice(-20))); expect(s).not.toMatch(/NaN|null,null/); gros = Math.max(gros, s.length); } } expect(gros).toBeLessThan(26000); for (const h of g.players[0].heroes) expect([h.id, (h.deg ?? 0) > 100]).toEqual([h.id, true]); }
  });
  it('la même graine rejoue exactement la même partie', () => { const f = () => { const g = newGame(21, [setup('a', ['beta', 'anna', 'voyante', 'marionnette', 'maillard', 'pierre'])], 200); for (let i = 0; i < 25 * 30; i++) { step(g); g.players[0].cards = null; g.ev = []; } return JSON.stringify([g.mobs, g.players, g.minions, g.rs]); }; expect(f()).toBe(f()); });
  it('toutes leurs attaques qui frappent touchent, à tous les niveaux, avec et sans objet légendaire', () => {
    const doux: SkillId[] = ['correctif', 'rembobinage', 'bandages', 'tirage', 'jelesavais', 'bouchee', 'chant'];
    for (const leg of [false, true]) for (const lvl of [1, 5]) for (const id of BANDE) for (const s of HEROES[id].skills) { const { g, h, m, muet } = scene([id, 'mage'], [['gobelin', 70, 0], ['gobelin', 84, 16], ['gobelin', 60, -20]], leg); h.b = { faim: 1e9, pul: 1e9 }; muet(); lance(g, s, lvl); run(g, 3, muet); if (!doux.includes(s)) expect([s, leg, lvl, m.some((q) => q.hp < q.max)]).toEqual([s, leg, lvl, true]); expect(Number.isFinite(h.x + h.y + h.hp)).toBe(true); }
  });
});

describe('Sire Bêta, le cadeau des premiers testeurs', () => {
  it('ni coffre, ni secret, ni boss : il ne vient que de la main de l’admin', () => { const d = HEROES.beta; expect(d.offert).toBe(true); expect(d.via ?? d.faut).toBeUndefined(); expect(SECRETS).not.toContain('beta'); expect(HEROS_COFFRES).not.toContain('beta'); const tout = Object.fromEntries(HERO_IDS.flatMap((h) => (HEROES[h].faut ?? []).map(([k]) => [k, 1e6]))); expect(merite('beta', tout as never)).toBe(false); });
  it('qui ne l’a pas ne sait pas qu’il existe', () => { expect(connus((h) => h === 'chevalier')).not.toContain('beta'); expect(connus(() => false)).toHaveLength(HERO_IDS.length - 1); expect(connus((h) => h === 'beta')).toContain('beta'); });
  it('un coup sur six bugue, de trois façons, l’une après l’autre', () => {
    const { g, h, p } = scene(['beta', 'mage'], [['troll', 34, 0]]), n: string[] = []; g.ev = []; let coups = 0; run(g, 40, () => { p.heroes[1].atk = 9; for (const e of g.ev) { if (e.e === 'x' && ['bugdouble', 'buggeant', 'bugtraverse'].includes(e.k)) n.push(e.k); } g.ev = []; if (h.b?.n === 0 && h.b.bug !== undefined) coups = h.b.bug + 1; });
    expect(n.slice(0, 4)).toEqual(['bugdouble', 'buggeant', 'bugtraverse', 'bugdouble']); expect(coups).toBeGreaterThan(3); expect(BUG).toBe(6);
  });
  it('il se colorie avec le niveau de l’équipe', () => { const { p, h } = scene(['beta']); const c = (l: number) => { p.lvl = l; return Math.floor((jaugeB(p, h)[0] ?? 0) / 10); }; expect([c(1), c(5), c(12), c(20), c(60)]).toEqual([0, 1, 2, 4, 4]); });
});

describe('Ogrégoire', () => {
  it('il avale un petit monstre de temps en temps, et prend son goût ; jamais un gros', () => {
    const { g, h, m, muet } = scene(['ogre'], [['saucisse', 40, 0], ['troll', 50, 10]]); m[1].hp = m[1].max = 1e6; m[1].elite = 'geant' as never; h.hp = h.max * .5; run(g, 4.5, muet); expect(m[0].hp).toBeLessThanOrEqual(0); expect(m[1].hp).toBeGreaterThan(0); expect(h.b?.gout).toBe(goutDe('saucisse')); expect(h.hp).toBeGreaterThan(h.max * .55); expect(jaugeB(g.players[0], h)).toEqual([1]);
    const q = addMob(g, 'gobelin', h.x + 30, h.y); q.born = 0; q.hp = q.max = 1e6; run(g, FAIM - 3, () => { muet(); q.x = h.x + 30; q.y = h.y; }); expect(q.hp).toBeGreaterThan(0); run(g, 4, () => { muet(); q.x = h.x + 30; q.y = h.y; }); expect(q.hp).toBeLessThanOrEqual(0);
  });
  it('croquant le blinde, sucré le presse', () => { for (const [k, f] of [['escargot', (h: { arm?: number }) => (h.arm ?? 0) >= 4], ['gobelin', (h: { haste: number }) => h.haste > 3]] as const) { const { g, h, muet } = scene(['ogre'], [[k, 40, 0]]); run(g, 4.5, muet); expect([k, f(h as never)]).toEqual([k, true]); } });
  it('avec Tallina, les dindes et les bouchées profitent à tout le monde', () => {
    const perd = (l: HeroId[]) => { const { g, p, muet } = scene(l, [['gobelin', 40, 0]]); const o = p.heroes[1]; o.hp = o.max * .4; run(g, 4.5, () => { muet(); }); return o.hp / o.max; }; expect(perd(['ogre', 'cuisiniere', 'mage'])).toBeGreaterThan(.42);
    const { g, p, muet } = scene(['ogre', 'cuisiniere'], [['gobelin', 40, 0]]); const dits: string[] = []; g.ev = []; run(g, 8, () => { muet(); for (const e of g.ev) if (e.e === 'dit') dits.push(`${e.h}`); g.ev = []; }); expect(dits.length).toBeGreaterThanOrEqual(2); void p;
  });
  it('il se gagne en mangeant cinq dindes dans une même partie, Tallina à côté', () => {
    const { g, p } = scene(['cuisiniere', 'mage']); for (let i = 0; i < 5; i++) { g.picks.push({ id: g.next++, k: 'dinde', x: p.x, y: p.y, v: 1, to: -1 }); run(g, .4); } expect(p.dindes).toBe(5); expect(merite('ogre', { dindes: 1 } as never)).toBe(true);
  });
});

describe('Anna Chronique', () => {
  it('son double rejoue ses tirs, quatre secondes plus tard, d’où elle était', () => { const { g, h, m } = scene(['anna'], [['troll', 120, 0]]); g.ev = []; const avant = note(g, HIER - .5, 'hier', () => { m[0].x = h.x + 120; m[0].y = h.y; }); expect(avant).toBe(0); const apres = note(g, 5, 'hier', () => { m[0].x = h.x + 120; m[0].y = h.y; }); expect(apres).toBeGreaterThan(2); expect(g.zones.filter((z) => z.k === 'double')).toHaveLength(1); });
  it('Rembobinage rend ce qui vient d’être perdu', () => { const { g, p, h, muet } = scene(['anna', 'mage']); muet(); const o = p.heroes[1]; o.max = o.hp = 400; frappe(g, 1, 200); const bas = o.hp; lance(g, 'rembobinage', 5); expect(o.hp - bas).toBeGreaterThan((400 - bas) * .6); lance(g, 'rembobinage', 5); expect(o.hp).toBeLessThanOrEqual(400); void h; });
  it('Déjà-vu renvoie les petits d’où ils viennent, pas les boss', () => { const { g, p, m, muet } = scene(['anna'], [['gobelin', 60, 0]]); muet(); const d = () => Math.hypot(m[0].x - p.x, m[0].y - p.y), a = d(); lance(g, 'dejavu'); expect(d()).toBeGreaterThan(a + 40); });
});

describe('Elfonse Danlanuit', () => {
  it('le premier coup sur chaque ennemi fait trois fois plus mal, le deuxième non', () => { const { g, h, m } = scene(['elfe'], [['troll', 34, 0]]); h.m.crit = -9; const d: number[] = []; let v = m[0].hp; run(g, 6, () => { m[0].x = h.x + 34; m[0].y = h.y; if (m[0].hp < v) { d.push(v - m[0].hp); v = m[0].hp; } }); expect(d.length).toBeGreaterThan(2); expect(d[0] / d[1]).toBeGreaterThan(PREMIER * .8); expect(d[2] / d[1]).toBeLessThan(1.3); });
  it('Tour de lune : il fonce sur le groupe, frappe deux fois en cercle sans rien craindre, et retrouve sa place', () => {
    const { g, p, h, m, muet } = scene(['elfe', 'mage'], [['gobelin', 190, 0], ['gobelin', 230, 40], ['gobelin', 250, -40], ['gobelin', -240, 0]]); muet(); const bouge = () => { muet(); m.forEach((q, i) => { [q.x, q.y] = lieux[i]; }); }, lieux = m.map((q) => [q.x, q.y] as const), dx = h.x - p.x, dy = h.y - p.y; g.ev = [];
    lance(g, 'dixmille'); let loin = 0, tours = 0; const v = h.hp; run(g, .3, () => { bouge(); loin = Math.max(loin, Math.hypot(h.x - p.x, h.y - p.y)); hurtHero(g, 0, h, 50, 'troll'); }); tours = vus(g, 'tourlune').length; expect(loin).toBeGreaterThan(140); expect(h.hp).toBe(v); expect(tours).toBeGreaterThan(0);
    expect(m.slice(0, 3).every((q) => q.hp < q.max)).toBe(true); expect(m[3].hp).toBe(m[3].max); run(g, .6, bouge); expect(vus(g, 'tourlune')).toHaveLength(2); expect(h.b?.tour).toBeUndefined(); expect(Math.hypot(h.x - p.x - dx, h.y - p.y - dy)).toBeLessThan(45);
  });
  it('l’équipe a bougé pendant la charge : il revient près d’elle, pas d’où il est parti', () => { const { g, p, h, m, muet } = scene(['elfe', 'mage'], [['gobelin', 200, 0]]); muet(); lance(g, 'dixmille'); setInput(g, 'a', -1, 0); run(g, .9, () => { muet(); m[0].stun = 9; }); expect(h.b?.tour).toBeUndefined(); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(110); });
  it('ses coups le soignent un peu, ceux de ses attaques aussi ; jamais beaucoup d’un coup', () => {
    const { g, h, m, muet } = scene(['elfe'], [['troll', 34, 0]]), reste = () => { m[0].x = h.x + 34; m[0].y = h.y; }; h.m.regen = -.45; h.hp = h.max * .5; const a = h.hp; run(g, 6, reste); expect(h.hp).toBeGreaterThan(a + 2); expect(h.hp).toBeLessThan(a + h.max * .2);
    muet(); const b = h.hp; lance(g, 'dixmille', 5); run(g, .8, () => { muet(); reste(); }); expect(h.hp).toBeGreaterThan(b); expect(h.hp).toBeLessThanOrEqual(b + h.max * .02); const c = scene(['berserk'], [['troll', 34, 0]]); c.h.m.regen = -.45; c.h.hp = c.h.max * .5; const d = c.h.hp; run(c.g, 4, () => { c.m[0].x = c.h.x + 34; c.m[0].y = c.h.y; }); expect(c.h.hp).toBeCloseTo(d, 1);
  });
});

describe('Pierre Kiroule', () => {
  it('à l’arrêt il prend la mousse et protège l’équipe ; il roule, il écrase et la perd', () => {
    const { g, p, h, m, muet } = scene(['pierre', 'mage']); run(g, POUSSE + 1, muet); expect(h.jg).toBeGreaterThan(.95); expect(p.heroes[1].sh).toBeGreaterThan(0); expect(jaugeB(p, h)[0]).toBeGreaterThan(94);
    const q = addMob(g, 'troll', h.x + 20, h.y); q.born = 0; q.hp = q.max = 1e6; m.push(q); setInput(g, 'a', 1, 0); run(g, 1.2, () => { muet(); q.x = h.x + 14; q.y = h.y; }); expect(q.hp).toBeLessThan(1e6); expect(h.jg).toBeLessThan(.4); expect(jaugeB(p, h)[0]).toBeGreaterThanOrEqual(1000);
  });
});

describe('Capitaine Barbe-à-Papa', () => {
  it('qui le frappe reste collé deux secondes, une fois de temps en temps', () => { const { g, h, m } = scene(['pirate'], [['troll', 20, 0]]); frappe(g, 0, 10); expect(m[0].stun).toBeGreaterThanOrEqual(COLLE * .9); m[0].stun = 0; frappe(g, 0, 10); expect(m[0].stun).toBe(0); void h; });
  it('il se colle aussi à ses alliés en vol : pendant l’abordage rien ne le touche', () => { const { g, h, muet } = scene(['pirate'], [['gobelin', 180, 0]]); muet(); lance(g, 'abordage'); run(g, .2, muet); const v = h.hp; hurtHero(g, 0, h, 50, 'troll'); expect(h.hp).toBe(v); run(g, 1, muet); expect(h.b?.bond).toBeUndefined(); });
});

describe('Ramsès Miettes', () => {
  it('chaque soin lui coûte des bandelettes : il soigne, accélère, et devient fragile', () => {
    const { g, p, h, muet } = scene(['momie', 'mage']); const o = p.heroes[1]; run(g, 12, () => { muet(); o.hp = o.max * .3; }); expect(h.jg).toBeGreaterThan(.2); const perte = (jg: number) => { const s = scene(['momie']); s.h.jg = jg; const v = s.h.hp; frappe(s.g, 0, 30); return v - s.h.hp; }; expect(perte(1) / perte(0)).toBeGreaterThan(1.2);
    run(g, 42, () => { muet(); for (const q of p.heroes) q.hp = q.max; }); expect(h.jg).toBe(0);
  });
});

describe('Eva Savoir', () => {
  it('elle annonce qui va tomber : juste, l’équipe est soignée ; faux, tant pis', () => {
    const { g, p, h, m, muet } = scene(['voyante', 'mage'], [['gobelin', 90, 0]]); run(g, 2, muet); expect(h.b?.cib?.[0]?.[0]).toBe(m[0].id); expect(g.zones.some((z) => z.k === 'presage')).toBe(true); const o = p.heroes[1]; o.hp = o.max * .5; hurtMob(g, m[0], 2e6, 0, { h: 1 }); expect(o.hp).toBeGreaterThan(o.max * .52); expect(jaugeB(p, h)).toEqual([1]);
    const s = scene(['voyante'], [['gobelin', 90, 0]]); expect(note(s.g, 11, 'rate', s.muet)).toBe(1); expect(s.h.jg ?? 0).toBe(0);
  });
  it('Je le savais : le prochain coup est évité, pas le suivant', () => { const { g, p, muet } = scene(['voyante', 'mage']); muet(); lance(g, 'jelesavais'); const o = p.heroes[1]; o.sh = 0; const v = o.hp; frappe(g, 1, 20); expect(o.hp).toBe(v); frappe(g, 1, 20); expect(o.hp).toBeLessThan(v); });
  it('le tirage sort une carte, deux au moment parfait', () => { const n = (ok: boolean) => { const l = new Set<number>(); for (let i = 0; i < 30; i++) { const { g, muet } = scene(['voyante', 'mage'], [['gobelin', 90, 0]]); g.rs = 7 + i * 7919; muet(); g.ev = []; lance(g, 'tirage', 1, ok); const e = g.ev.find((x) => x.e === 's') as { r?: number } | undefined; if (e?.r) l.add([1, 2, 4, 8].filter((b) => e.r! & b).length); } return [...l]; }; expect(n(false)).toEqual([1]); expect(n(true)).toEqual([2]); });
});

describe('Marion Nette', () => {
  it('de temps en temps un ennemi change de camp, un pantin à la fois, pour dix secondes', () => {
    const { g, m, muet } = scene(['marionnette'], [['gobelin', 80, 0], ['gobelin', 90, 10]]); run(g, 9.6, muet); const l = g.minions.filter((q) => q.k === 'pantin'); expect(l).toHaveLength(1); expect(l[0].mk).toBe('gobelin'); expect(m.filter((q) => q.hp <= 0)).toHaveLength(1); expect(JSON.stringify(snapshot(g, 'a', []))).toContain(':pantin/gobelin'); run(g, NUMERO + .5, muet); expect(g.minions.filter((q) => q.k === 'pantin')).toHaveLength(0); expect(ENTREE).toBeGreaterThan(NUMERO);
  });
  it('jamais un boss ni un champion', () => { const { g, m, muet } = scene(['marionnette'], [['troll', 80, 0]]); m[0].elite = 'geant' as never; run(g, 12, muet); expect(m[0].hp).toBeGreaterThan(0); expect(g.minions).toHaveLength(0); });
});

describe('Le Chat Pitre', () => {
  it('neuf vies : il se relève huit fois, un peu moins solide, et la neuvième est la bonne', () => {
    const { g, h, muet } = scene(['chatpitre', 'mage']); muet(); const max = h.max; expect(viesDe(h)).toBe(VIES); for (let i = 1; i < VIES; i++) { h.m.esquive = -9; frappe(g, 0, 1e6); expect([i, h.dead > 0]).toEqual([i, false]); expect(viesDe(h)).toBe(VIES - i); } expect(h.max).toBeLessThan(max * .75); h.m.esquive = -9; frappe(g, 0, 1e6); expect(h.dead).toBeGreaterThan(0); expect(viesDe(h)).toBe(1);
  });
  it('Entrechat : il revient d’où il est parti', () => { const { g, h, muet } = scene(['chatpitre'], [['gobelin', 80, 0], ['gobelin', 100, 40]]); muet(); const x = h.x, y = h.y; g.players[0].ix = 0; lance(g, 'entrechat'); let loin = 0; run(g, .5, () => { muet(); loin = Math.max(loin, Math.hypot(h.x - x, h.y - y)); }); expect(loin).toBeGreaterThan(40); expect(h.b?.suite).toBeUndefined(); expect(Math.hypot(h.x - x, h.y - y)).toBeLessThan(30); });
});

describe('Jean Goûte', () => {
  it('moins il lui reste de vie, moins les coups lui font mal', () => { const perte = (k: number) => { const { g, h } = scene(['gouteur']); h.max = 1e4; h.hp = 1e4 * k; const v = h.hp; frappe(g, 0, 400); return v - h.hp; }, l = [1, .75, .5, .25, .05].map(perte); for (let i = 1; i < l.length; i++) expect(l[i]).toBeLessThan(l[i - 1]); expect(l[2] / l[0]).toBeCloseTo(1 - IMMUNISE / 2, 1); expect(l[4] / l[0]).toBeLessThan(.35); });
  it('la jauge dit combien', () => { const { p, h } = scene(['gouteur']); expect(jaugeB(p, h)).toEqual([0]); h.hp = h.max * .2; expect(jaugeB(p, h)).toEqual([60]); });
});

describe('Sire Ène', () => {
  it('il laisse des flaques où l’équipe se soigne et où les monstres glissent', () => { const { g, p, h, m, muet } = scene(['sirene', 'mage'], [['gobelin', 30, 0]]); const o = p.heroes[1]; o.hp = o.max * .3; g.ev = []; const n = note(g, 3, 'glissade', () => { muet(); m[0].x = h.x; m[0].y = h.y; o.x = h.x + 8; o.y = h.y; }); expect(n).toBeGreaterThan(0); expect(m[0].slow).toBeGreaterThan(0); expect(o.hp).toBeGreaterThan(o.max * .3); });
  it('la vague emporte tout devant elle', () => { const { g, h, m, muet } = scene(['sirene'], [['gobelin', 60, 0]]); muet(); const d = () => Math.hypot(m[0].x - h.x, m[0].y - h.y), a = d(); lance(g, 'vague'); let max = 0; run(g, 1, () => { muet(); max = Math.max(max, d()); }); expect(max).toBeGreaterThan(a + 25); });
});

describe('Colin Maillard', () => {
  it('il tire sur n’importe qui à portée, et ses flèches rebondissent', () => { const { g, h, m } = scene(['maillard'], [['troll', 60, 0], ['troll', -70, 0], ['troll', 0, 80]]); run(g, 14, () => { m.forEach((q, i) => { q.x = h.x + [60, -70, 0][i]; q.y = h.y + [0, 0, 80][i]; q.stun = 9; }); }); expect(m.every((q) => q.hp < 1e6)).toBe(true); });
  it('Fléchette compte ses ennemis, pour lui', () => { const { g, p } = scene(['archere']); g.ev = []; for (let i = 0; i < 6; i++) { const q = addMob(g, 'gobelin', p.x + 60, p.y); q.born = 0; q.hp = 1; hurtMob(g, q, 9, 0, { h: 0 }); } expect((p as unknown as { faits?: Record<string, number> }).faits?.flechette ?? JSON.stringify(g).match(/"flechette":(\d+)/)?.[1]).toBeTruthy(); expect(MOBS.gobelin).toBeTruthy(); void retient; void healHero; void refresh; });
});
