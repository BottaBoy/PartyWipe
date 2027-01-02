// Les huit héros secrets de la 1.16 : leurs attaques, ce qui les rend uniques, et la façon de les gagner.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, chutesDe, HEROES, HEROS_COFFRES, HERO_IDS, INDICES, MOBS, PASSIVES, SECRETS, SKILLS, addMob, cast, especes, graineDe, hurtHero, hurtMob, merite, minuteParis, newGame, openChest, orTaille, refresh, retient, setInput, snapshot, speedOf, step, tard, tresor, ultime, type Ev, type Game, type HeroId, type MobId, type PlayerSetup, type SkillId } from '../src';
const NEUFS: HeroId[] = ['vampire', 'touriste', 'mouton', 'aventurier', 'barbare', 'ecchymose', 'faucheuse', 'prince'];
const setup = (id: string, heroes: HeroId[], leg = false): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: leg ? [{ tpl: `leg-${h}`, r: 3 }] : [] })) });
const calme = (g: Game) => { g.spawn = 9; g.wave = g.t + 99; g.semi = 99; g.bossT = 200; if (g.evt) g.evt.next = g.t + 99; if (g.porte) g.porte.next = g.t + 99; if (g.maitre) g.maitre.t = g.t + 999; };
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { calme(g); f?.(); step(g); } };
/** Une équipe sans attaque active, face à des monstres choisis ; `muet` : personne n'attaque */
const scene = (heroes: HeroId[], mobs: [MobId, number, number][] = [], leg = false) => {
  const g = newGame(11, [setup('a', heroes)]); g.mobs = []; g.picks = []; const p = g.players[0], h = p.heroes[0]; for (const o of p.heroes) { o.sk = []; o.leg = leg; }
  const m = mobs.map(([k, x, y]) => { const q = addMob(g, k, h.x + x, h.y + y); q.born = 0; q.hp = q.max = 1e6; q.dmg = .001; return q; }), muet = () => { for (const o of p.heroes) o.atk = 9; };
  return { g, p, h, m, muet };
};
const lance = (g: Game, id: SkillId, lvl = 1, ok = false, hi = 0) => cast(g, 0, hi, { id, lvl, cd: 0, max: 1, ring: 1 }, ok);
const vus = (g: Game, e: Ev['e'], k?: string) => g.ev.filter((x) => x.e === e && (!k || (x as { k?: string }).k === k));

describe('les huit secrets', () => {
  it('chacun a trois attaques, quatre bonus visibles, un don et un indice', () => {
    expect(HERO_IDS.slice(18, 26)).toEqual(NEUFS); expect(SECRETS.slice(0, 8)).toEqual(NEUFS);
    for (const id of NEUFS) { const d = HEROES[id]; expect(d.don).toBeTruthy(); for (const s of d.skills) expect(SKILLS[s].hero).toBe(id); expect(d.visibles.map((v) => PASSIVES[v].slot).sort()).toEqual(['autour', 'main', 'pieds', 'tete']); expect(HEROS_COFFRES).not.toContain(id); }
    for (const id of HERO_IDS) expect(!!INDICES[id]).toBe(!!HEROES[id].via || !!HEROES[id].faut); // un indice seulement pour ceux qu'on ne trouve pas dans les coffres
  });
  it('jamais dans un coffre', () => { const g = newGame(3, [setup('a', ['chevalier'])]); for (let i = 0; i < 300; i++) openChest(g, 0); expect(g.players[0].owned.some((h) => NEUFS.includes(h))).toBe(false); });
  it('une partie avec eux reste légère, sans nombre cassé, et chacun se bat', () => {
    for (const l of [NEUFS.slice(0, 4), NEUFS.slice(4)]) { const g = newGame(5, [setup('a', l)], 240); g.players[0].cards = null; g.players[0].pend = 0; for (const h of g.players[0].heroes) h.sk = HEROES[h.id].skills.map((id) => ({ id, lvl: 2, cd: 1, max: SKILLS[id].cd, ring: 0 })); for (let i = 0; i < 50 * 30; i++) { for (const h of g.players[0].heroes) h.hp = Math.max(h.hp, h.max * .5); step(g); if (g.ev.length > 400) g.ev = g.ev.slice(-30); } const s = JSON.stringify(snapshot(g, 'a', g.ev.slice(-20))); expect(s).not.toMatch(/NaN|null,null/); expect(s.length).toBeLessThan(24000); for (const h of g.players[0].heroes) expect([h.id, (h.deg ?? 0) > 100]).toEqual([h.id, true]); }
  });
  it('toutes leurs attaques touchent, à tous les niveaux, avec et sans objet légendaire', () => {
    for (const leg of [false, true]) for (const id of NEUFS) for (const s of HEROES[id].skills) { if (['transfusion', 'crop', 'masque', 'gardenoire'].includes(s)) continue; const { g, h, m, muet } = scene([id], [['gobelin', 70, 0], ['gobelin', 84, 16], ['gobelin', 60, -20]], leg); muet(); lance(g, s, 3); run(g, 2.6, muet); expect([s, leg, m.some((q) => q.hp < q.max)]).toEqual([s, leg, true]); expect(Number.isFinite(h.x + h.y)).toBe(true); }
  });
});
describe('Comte Globule', () => {
  it('sa poche se remplit quand il mord, et pleine, elle le relève une fois', () => {
    const { g, h, m } = scene(['vampire', 'mage'], [['troll', 70, 0]]); lance(g, 'prise'); expect(h.jg).toBeGreaterThan(.2); expect(m[0].hp).toBeLessThan(1e6); h.jg = 1; h.dash = 0; hurtHero(g, 0, h, 9999, 'troll'); expect(h.dead).toBe(0); expect(h.hp).toBeCloseTo(h.max * .5, 0); expect(h.jg).toBe(0); hurtHero(g, 0, h, 9999, 'troll'); expect(h.dead).toBeGreaterThan(5);
  });
  it('la Transfusion soigne mieux avec une poche pleine, et la vide', () => {
    const soin = (q: number, leg = false) => { const { g, h, p } = scene(['vampire', 'mage'], [], leg), o = p.heroes[1]; o.hp = 5; h.jg = q; lance(g, 'transfusion', 1); return [o.hp - 5, h.jg]; }; const [a, x] = soin(0), [b, y] = soin(1), [, z] = soin(1, true); expect(b).toBeGreaterThan(a * 2); expect(x).toBe(0); expect(y).toBe(0); expect(z).toBe(.5);
  });
  it('Nuée : intouchable, il traverse et mord, puis il revient à lui', () => { const { g, h, m, muet } = scene(['vampire'], [['gobelin', 60, 0]]); lance(g, 'nuee'); run(g, .5, muet); expect(snapshot(g, 'a', []).pl[0].h[0][4] & 131072).toBeTruthy(); const v = h.hp; hurtHero(g, 0, h, 50, 'gobelin'); expect(h.hp).toBeGreaterThanOrEqual(v); expect(m[0].hp).toBeLessThan(1e6); run(g, 2, muet); expect(h.act).toBeUndefined(); hurtHero(g, 0, h, 20, 'gobelin'); expect(h.hp).toBeLessThan(h.max); });
});
describe('Rose Ouelle', () => {
  it('chaque espèce vaincue la rend plus forte', () => { const { g, p, h } = scene(['touriste']); const f = h.m.force; for (const k of ['gobelin', 'gobelin', 'lapin'] as MobId[]) { const m = addMob(g, k, h.x + 50, h.y); m.born = 0; hurtMob(g, m, 9999, 0, { h: 0 }); } expect(especes(p)).toBe(2); expect(h.m.force - f).toBeCloseTo(.03); expect(snapshot(g, 'a', []).pl[0].h[0][9]).toBe(2); });
  it('Enlèvement : le groupe monte, puis tombe ; un boss reste au sol mais prend le coup', () => { const { g, m, muet } = scene(['touriste'], [['gobelin', 120, 0], ['gobelin', 130, 20], ['golem', 150, -10]]); lance(g, 'enlevement'); run(g, .8, muet); expect(m[0].air).toBeGreaterThan(0); expect(m[2].air ?? 0).toBe(0); expect(m[0].hp).toBe(1e6); run(g, 1, muet); expect(m[0].hp).toBeLessThan(1e6); expect(m[2].hp).toBeLessThan(1e6); });
  it('Rond dans l’herbe : l’équipe frappe plus fort dedans, plus dehors', () => { const { g, p, h, muet } = scene(['touriste', 'mage']); lance(g, 'crop'); run(g, .5, muet); expect(h.bless).toBeGreaterThan(0); p.x += 600; for (const o of p.heroes) o.x += 600; run(g, .7, muet); expect(h.bless).toBeLessThanOrEqual(0); });
});
describe('Le Grand Mêêêchant Loup', () => {
  it('les loups s’en prennent aux autres d’abord', () => { const cible = (k: MobId) => { const { g, p, muet } = scene(['mouton', 'chevalier']); const [a, b] = p.heroes; run(g, 1, muet); const m = addMob(g, k, (a.x + b.x) / 2, (a.y + b.y) / 2 + (a.x === b.x ? 0 : 70)); m.born = 0; m.hp = m.max = 1e6; m.dmg = 8; const [x, y] = [a.hp, b.hp]; b.leg = false; run(g, 5, () => { muet(); a.hp = Math.min(a.hp, x); }); return [x - a.hp, y - b.hp]; }; const [mouton, chevalier] = cible('loup'); expect(chevalier).toBeGreaterThan(mouton); });
  it('le troupeau bouscule en ligne, une seule fois chacun ; avec la sonnette, il repasse', () => { const coups = (leg: boolean) => { const { g, m, muet } = scene(['mouton'], [['troll', 120, 0], ['gobelin', 0, 260]], leg); lance(g, 'troupeau'); g.ev = []; run(g, 3, () => { muet(); m[0].stun = m[1].stun = 9; m[0].kx = m[0].ky = 0; }); expect(m[1].hp).toBe(1e6); return vus(g, 'd').length; }; expect(coups(false)).toBe(1); expect(coups(true)).toBe(2); });
  it('Bas les masques : il mord deux fois plus vite', () => { const n = (b: boolean) => { const { g } = scene(['mouton'], [['troll', 60, 0]]); if (b) lance(g, 'masque'); g.ev = []; run(g, 3.5); return vus(g, 'x', 'griffe').length; }; expect(n(true)).toBeGreaterThan(n(false) * 1.7); });
});
describe('Indigo Jaune', () => {
  it('son fouet touche tout ce qui est devant, de loin, et rien derrière', () => { const { g, h, m } = scene(['aventurier'], [['troll', 80, 0], ['troll', 112, 14], ['troll', -100, 0]]); h.atk = 0; for (const q of m) q.stun = 9; step(g); expect(m[0].hp).toBeLessThan(1e6); expect(m[1].hp).toBeLessThan(1e6); expect(m[2].hp).toBe(1e6); });
  it('les pièges lui font moitié moins mal', () => { const perte = (id: HeroId) => { const { g, h } = scene([id]); h.m.esquive = -9; const v = h.hp; hurtHero(g, 0, h, 60, 'piege'); return v - h.hp; }; expect(perte('aventurier')).toBeLessThanOrEqual(30); expect(perte('berserk')).toBeGreaterThan(50); });
  it('Grand claquement : il ramène ; Gros rocher : il écrase loin devant', () => { const { g, h, m, muet } = scene(['aventurier'], [['gobelin', 170, 0], ['gobelin', 320, 6]]); lance(g, 'claquement'); expect(m[1].hp).toBe(1e6); m[0].stun = m[1].stun = 9; run(g, .8, muet); expect(m[0].x - h.x).toBeLessThan(110); lance(g, 'rocher'); run(g, 1.5, muet); expect(m[1].hp).toBeLessThan(1e6); });
  it('la relique attire les petits et leur tire dessus', () => { const { g, m, muet } = scene(['aventurier'], [['gobelin', 170, 40], ['gobelin', 130, 0]]); lance(g, 'musee'); const z = g.zones.find((q) => q.k === 'musee')!; m[0].x = z.x + 120; m[0].y = z.y; m[0].stun = 9; run(g, 1.6, muet); expect(Math.hypot(m[0].x - z.x, m[0].y - z.y)).toBeLessThan(80); expect(m[0].hp + m[1].hp).toBeLessThan(2e6); });
});
describe('Orcan Izé', () => {
  it('Coup planifié : il prépare, encaisse mieux, puis frappe ; validé, il recommence', () => { const n = (leg: boolean) => { const { g, h, m, muet } = scene(['barbare'], [['troll', 90, 0]], leg); h.m.esquive = -9; m[0].stun = 99; lance(g, 'planifie'); expect(m[0].hp).toBe(1e6); const v = h.hp; hurtHero(g, 0, h, 50, 'troll'); expect(v - h.hp).toBeLessThan(32); g.ev = []; run(g, 2, () => { muet(); m[0].x = h.x + 90; m[0].y = h.y; m[0].kx = m[0].ky = 0; }); return vus(g, 'd').length; }; expect(n(false)).toBe(1); expect(n(true)).toBe(2); });
  it('Réunion de chantier : il retombe sur eux et les assomme', () => { const { g, h, m, muet } = scene(['barbare'], [['gobelin', 180, 0]]); m[0].stun = 0; lance(g, 'reunion'); run(g, .8, muet); expect(Math.hypot(h.x - m[0].x, h.y - m[0].y)).toBeLessThan(130); expect(m[0].stun).toBeGreaterThan(.5); });
  it('les haches reviennent toutes', () => { const { g, muet } = scene(['barbare'], [['troll', 118, 0]]); lance(g, 'hachesvolee', 5); expect(g.zones.filter((z) => z.k === 'hache')).toHaveLength(6); run(g, 2.2, muet); expect(g.zones.filter((z) => z.k === 'hache')).toHaveLength(0); });
});
describe('Sire Ecchymose', () => {
  it('blessé, il frappe plus fort', () => { const coup = (q: number) => { const { g, h, m } = scene(['ecchymose'], [['troll', 60, 0]]); h.hp = h.max * q; h.m.crit = -9; h.atk = 0; m[0].stun = 9; step(g); return 1e6 - m[0].hp; }; expect(coup(.1)).toBeGreaterThan(coup(1) * 1.3); });
  it('à zéro, il tient 4 s puis tombe ; soigné à temps, il reste debout', () => {
    const { g, h, muet } = scene(['ecchymose', 'mage']); h.m.esquive = -9; hurtHero(g, 0, h, 9999, 'troll'); expect(h.dead).toBe(0); hurtHero(g, 0, h, 9999, 'troll'); expect(h.dead).toBe(0); run(g, 3.5, muet); expect(h.dead).toBe(0); run(g, 1, muet); expect(h.dead).toBeGreaterThan(5); expect(g.last.k).toBe('troll');
    const s = scene(['ecchymose', 'mage']); s.h.m.esquive = -9; hurtHero(s.g, 0, s.h, 9999, 'troll'); run(s.g, 1, s.muet); s.h.hp = s.h.max * .4; run(s.g, 5, s.muet); expect(s.h.dead).toBe(0); expect(s.h.agon).toBe(0);
  });
  it('seul au monde, son sursis fini, la partie se termine', () => { const { g, h, muet } = scene(['ecchymose']); h.m.esquive = -9; hurtHero(g, 0, h, 9999, 'troll'); expect(g.over).toBeNull(); run(g, 4.5, muet); expect(g.over?.hero).toBe('ecchymose'); });
  it('Garde noire : rien ne passe, puis tout repart', () => { const rendu = (v: number) => { const { g, h, m, muet } = scene(['ecchymose'], [['troll', 80, 0]]); lance(g, 'gardenoire'); const a = h.hp; if (v) hurtHero(g, 0, h, v, 'troll'); expect(h.hp).toBe(a); run(g, 2.5, () => { muet(); m[0].stun = 9; }); return 1e6 - m[0].hp; }; expect(rendu(60)).toBeGreaterThan(rendu(0) + 50); });
  it('Charge noire : aller, retour, et du feu noir sur la ligne', () => { const { g, h, m, muet } = scene(['ecchymose'], [['troll', 110, 0]]); const x = h.x; lance(g, 'chargenoire'); expect(h.x).toBeGreaterThan(x + 150); expect(g.zones.filter((z) => z.k === 'feunoir').length).toBeGreaterThan(3); g.ev = []; m[0].stun = 9; run(g, .5, () => { muet(); m[0].kx = m[0].ky = 0; }); expect(Math.abs(h.x - x)).toBeLessThan(60); expect(m[0].hp).toBeLessThan(1e6); });
  it('Glas : les petits fuient, les gros sont fragilisés', () => { const { g, m } = scene(['ecchymose'], [['gobelin', 80, 0], ['noir', -90, 0]]); lance(g, 'glas'); expect(m[0].peur).toBeGreaterThan(1); expect(m[1].peur ?? 0).toBe(0); expect(m[1].vuln).toBeGreaterThan(4); });
});
describe('Blasphemouser Mockery', () => {
  it('un héros qui tombe la renforce, douze fois au plus, jamais elle-même', () => { const { g, p, h } = scene(['faucheuse', 'mage']); const f = h.m.force; for (let i = 0; i < 14; i++) { p.heroes[1].dead = 0; p.heroes[1].hp = 1; p.heroes[1].m.esquive = -9; hurtHero(g, 0, p.heroes[1], 99, 'lapin'); } expect(h.jg).toBe(12); expect(h.m.force - f).toBeCloseTo(.36); });
  it('C’est l’heure : les presque morts tombent, les autres non, le boss prend un gros coup', () => { const { g, m } = scene(['faucheuse'], [['gobelin', 60, 0], ['gobelin', 70, 20], ['golem', 120, 0]]); m[0].hp = 1.5e5; lance(g, 'heure'); expect(m[0].hp).toBeLessThanOrEqual(0); expect(m[1].hp).toBeGreaterThan(9e5); expect(1e6 - m[2].hp).toBeGreaterThan(80); });
  it('avec le carnet plein, chaque achevé recharge le reste', () => { const { g, h, m } = scene(['faucheuse'], [['gobelin', 60, 0], ['gobelin', 70, 20]], true); h.sk = [{ id: 'moisson', lvl: 1, cd: 8, max: 10, ring: 0 }]; for (const q of m) q.hp = 10; lance(g, 'heure'); expect(h.sk[0].cd).toBeCloseTo(6.4); });
  it('Visite à domicile : elle part, intouchable, et revient près de l’équipe', () => { const { g, p, h, m, muet } = scene(['faucheuse', 'chevalier'], [['gobelin', 260, 0]]); lance(g, 'visite'); expect(h.x).toBeGreaterThan(p.x + 150); const v = h.hp; hurtHero(g, 0, h, 90, 'gobelin'); expect(h.hp).toBe(v); run(g, 1.2, muet); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(90); expect(m[0].hp).toBeLessThan(1e6); });
});
describe('Dragobert', () => {
  it('l’or le fait grandir, avec de la vie en plus, douze crans au plus', () => { const { g, p, h } = scene(['prince']); const v = h.max; tresor(g, p, orTaille(1)); expect(h.jg).toBe(1); tresor(g, p, orTaille(3) - orTaille(1)); expect(h.jg).toBe(3); expect(h.max).toBeGreaterThan(v * 1.09); tresor(g, p, 1e6); expect(h.jg).toBe(12); });
  it('Envol : l’équipe passe une porte pendant le vol, il atterrit avec elle', () => { const { g, h } = scene(['prince'], [['gobelin', 200, 0]]); lance(g, 'envol'); expect(h.act?.k).toBe('envol'); const p = g.players[0]; p.x += p.x > 2000 ? -1700 : 1700; run(g, .1); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(60); expect(h.act).toBeUndefined(); });
  it('Envol : en l’air rien ne le touche, il retombe et laisse du feu', () => { const { g, h, m, muet } = scene(['prince'], [['gobelin', 200, 0]]); lance(g, 'envol'); run(g, .3, muet); const v = h.hp; hurtHero(g, 0, h, 90, 'gobelin'); expect(h.hp).toBe(v); run(g, .6, muet); expect(m[0].hp).toBeLessThan(1e6); expect(g.zones.some((z) => z.k === 'feuami')).toBe(true); });
  it('Coup de queue : deux fois plus fort derrière', () => { const { g, m } = scene(['prince'], [['gobelin', 60, 0], ['gobelin', -80, 0]]); lance(g, 'queue'); expect(1e6 - m[1].hp).toBeGreaterThan((1e6 - m[0].hp) * 1.8); });
});
describe('formes ultimes', () => { it('chacune fait quelque chose', () => { for (const id of NEUFS) { const { g, h, m, muet } = scene([id], [['troll', 100, 0]]); ultime(g, 0, h); const v = m[0].hp; run(g, 5, () => { muet(); m[0].stun = 9; m[0].kx = m[0].ky = 0; }); expect([id, m[0].hp < v]).toEqual([id, true]); } }); });

describe('comment on les gagne', () => {
  const partie = (region: 'plaine' | 'montagne' = 'plaine') => { const g = newGame(graineDe(region, 7), [setup('a', ['chevalier']), setup('b', ['mage'])]); g.mobs = []; return g; }, a = (g: Game, h: HeroId) => g.players.every((p) => p.owned.includes(h) && p.fresh.filter((q) => q === h).length === 1);
  it('les compteurs : loups, élèves de Sire Aubergine, chevaliers noirs, œufs, trois donjons', () => {
    for (const [h, l] of [['mouton', [['loup', 60]]], ['barbare', [['gardien', 5]]], ['ecchymose', [['noir', 10]]], ['prince', [['oeuf', 3]]], ['aventurier', [['biblio', 1], ['volcan', 1], ['arachnides', 1]]]] as [HeroId, [string, number][]][]) { const g = partie(); l.forEach(([k, n], i) => { for (let j = 0; j < n; j++) { if (i === l.length - 1 && j === n - 1) expect([h, a(g, h)]).toEqual([h, false]); retient(g, k); } }); expect([h, a(g, h)]).toEqual([h, true]); expect(vus(g, 'coffre').length).toBe(2); }
    const g = partie(); retient(g, 'mine'); retient(g, 'biblio'); retient(g, 'volcan'); expect(a(g, 'aventurier')).toBe(false); // la mine ne remplace pas les araignées
  });
  it('le compte continue d’une partie à l’autre', () => { const s = setup('a', ['chevalier']); s.zones = ['plaine']; s.faits = { noir: 9 }; const g = newGame(4, [s]); retient(g, 'noir'); expect(g.players[0].owned).toContain('ecchymose'); expect(merite('ecchymose', { noir: 9 })).toBe(false); });
  it('de 23 h à 1 h à Paris, trois minutes de jeu', () => {
    expect([tard(1379), tard(1380), tard(1439), tard(1440), tard(30), tard(60), tard(720)]).toEqual([false, true, true, true, true, false, false]); expect(minuteParis(new Date('2026-12-26T22:30:00Z'))).toBe(23 * 60 + 30); expect(minuteParis(new Date('2026-07-01T22:10:00Z'))).toBe(10);
    const nuit = (mn?: number) => { const g = partie(); g.mn = mn; run(g, 185, () => { for (const p of g.players) for (const h of p.heroes) h.hp = h.max; g.mobs = []; g.ev = []; }); return g.players[0].owned.includes('vampire'); }; expect(nuit(1385)).toBe(true); expect(nuit(700)).toBe(false); expect(nuit()).toBe(false);
  });
  it('des ronds dans la plaine, toujours dans le même sens', () => {
    const tourne = (region: 'plaine' | 'montagne', sens: (t: number) => number) => { const g = partie(region); const w = 2.2; run(g, 24, () => { const t = g.t; setInput(g, 'a', Math.cos(sens(t) * w), Math.sin(sens(t) * w)); g.mobs = []; g.ev = []; }); return g.players[0].owned.includes('touriste'); };
    expect(tourne('plaine', (t) => t)).toBe(true); expect(tourne('plaine', (t) => -t)).toBe(true); expect(tourne('montagne', (t) => t)).toBe(false); expect(tourne('plaine', (t) => Math.sin(t) * 2)).toBe(false); expect(tourne('plaine', () => 0)).toBe(false); void speedOf; void refresh;
  });
  it('cinq chutes par héros mené, quinze au plus, et seulement les siennes', () => {
    expect([1, 2, 3, 6].map(chutesDe)).toEqual([5, 10, 15, 15]); const g = partie(), h = g.players[0].heroes[0];
    for (let i = 0; i < 5; i++) { h.dead = 0; h.hp = 1; h.m.esquive = -9; hurtHero(g, 0, h, 99, 'lapin'); run(g, 1.1, () => { g.mobs = []; }); expect(g.players[0].owned.includes('faucheuse')).toBe(i === 4); } expect(g.players[1].owned).not.toContain('faucheuse'); expect(MOBS.loup).toBeTruthy();
  });
});
