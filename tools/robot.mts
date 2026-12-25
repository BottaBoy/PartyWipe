// Robot d'équilibrage. Usage : npx tsx tools/robot.mts PARTIES [numéro d'équipe 0-7]. EQUIPE=druide,archere OR=3 TIMING=.6 pour une équipe au choix. Donne la durée des parties, le rythme des niveaux et qui tombe.
import { BASE_HEROES, HEROES, newGame, results, step, type HeroId, type Track } from '../packages/engine/src/index.ts';
import { pilote } from './pilote.mts';
const N = Number(process.argv[2] ?? 12), only = process.argv[3], teams: [string, HeroId[], number, number, boolean?][] = [
  ['débutant, 2 héros', ['chevalier', 'archere'], 0, .3], ['2 héros, bon timing', ['chevalier', 'mage'], 0, .9], ['3 héros, or niv. 3', ['chevalier', 'archere', 'mage'], 3, .6], ['4 héros, or niv. 5', ['chevalier', 'archere', 'mage', 'pretre'], 5, .6], ['6 héros, or niv. 10', ['chevalier', 'berserk', 'archere', 'mage', 'pretre', 'necro'], 10, .7],
  ['bain de monstres, 2 héros', ['chevalier', 'archere'], 0, .5, true], ['bain de monstres, 3 héros', ['berserk', 'mage', 'pretre'], 0, .5, true], ['berserk et archère', ['berserk', 'archere'], 0, .5]];
const E = process.env.EQUIPE; if (E) teams.unshift([E, E.split(',') as HeroId[], Number(process.env.OR ?? 0), Number(process.env.TIMING ?? .6)]);
for (const [nom, team, up, skill, bain] of E ? [teams[0]] : only ? [teams[+only]] : teams) {
  const T: number[] = [], L: number[] = [], G: number[] = [], B: number[] = [], who: Record<string, number> = {}, down: Record<string, number> = {}, at: Record<number, number[]> = { 3: [], 5: [], 10: [], 15: [] }; let ms = 0, steps = 0, mobs = 0, mins = 0;
  for (let n = 0; n < N; n++) {
    const u: Record<Track, number> = { pv: up, force: up, cadence: up }, g = newGame(1000 + Number(process.env.GRAINE ?? 0) * 7919 + n * 77, [{ id: 'r', name: 'r', owned: BASE_HEROES, pity: 0, heroes: team.map((id) => ({ id, up: u, items: [] })) }]), joue = pilote(g, 'r', skill, bain), t0 = performance.now(), p = g.players[0], was = p.heroes.map(() => 0);
    while (!g.over && g.t < 2700) { joue(); step(g); g.ev.length = 0; steps++; mobs += g.mobs.length; p.heroes.forEach((h, i) => { if (h.dead > 0 && was[i] <= 0) down[HEROES[h.id].id] = (down[HEROES[h.id].id] ?? 0) + 1; was[i] = h.dead; }); for (const k of [3, 5, 10, 15]) if (p.lvl >= k && at[k].length <= n) { while (at[k].length < n) at[k].push(NaN); at[k].push(g.t); } }
    ms += performance.now() - t0; mins += g.t / 60; const r = results(g)[0]; T.push(r.t); L.push(r.lvl); G.push(r.gold); B.push(r.bosses); who[r.killer] = (who[r.killer] ?? 0) + 1;
  }
  const med = (a: number[]) => [...a].filter((x) => !Number.isNaN(x)).sort((x, y) => x - y)[a.length >> 1] ?? NaN, f = (s: number) => Number.isNaN(s) ? 'jamais' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  console.log(`${nom} : médiane ${f(med(T))}, de ${f(Math.min(...T))} à ${f(Math.max(...T))} ; niveau ${med(L)} (3 à ${f(med(at[3]))}, 5 à ${f(med(at[5]))}, 10 à ${f(med(at[10]))}, 15 à ${f(med(at[15]))}) ; or ${med(G)} ; boss ${med(B)} ; ${(mobs / steps).toFixed(0)} monstres ; ${(ms / steps).toFixed(3)} ms/pas\n   chutes par minute ${Object.entries(down).map(([k, v]) => `${k} ${(v / mins).toFixed(2)}`).join(', ')} ; tueurs ${JSON.stringify(who)}`);
}
