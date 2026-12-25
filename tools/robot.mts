// Robot d'équilibrage. Usage : npx tsx tools/robot.mts PARTIES [numéro d'équipe 0-4]. Donne la durée des parties.
import { BASE_HEROES, newGame, results, step, type HeroId, type Track } from '../packages/engine/src/index.ts';
import { pilote } from './pilote.mts';
const N = Number(process.argv[2] ?? 12), only = process.argv[3], teams: [string, HeroId[], number, number][] = [
  ['débutant, 2 héros', ['chevalier', 'archere'], 0, .3], ['2 héros, bon timing', ['chevalier', 'mage'], 0, .9], ['3 héros, or niv. 3', ['chevalier', 'archere', 'mage'], 3, .6], ['4 héros, or niv. 5', ['chevalier', 'archere', 'mage', 'pretre'], 5, .6], ['6 héros, or niv. 10', ['chevalier', 'berserk', 'archere', 'mage', 'pretre', 'necro'], 10, .7]];
for (const [nom, team, up, skill] of only ? [teams[+only]] : teams) {
  const T: number[] = [], L: number[] = [], G: number[] = [], who: Record<string, number> = {}; let ms = 0, steps = 0, mobs = 0;
  for (let n = 0; n < N; n++) {
    const u: Record<Track, number> = { pv: up, force: up, cadence: up }, g = newGame(1000 + n * 77, [{ id: 'r', name: 'r', owned: BASE_HEROES, pity: 0, heroes: team.map((id) => ({ id, up: u, items: [] })) }]), joue = pilote(g, 'r', skill), t0 = performance.now();
    while (!g.over && g.t < 2700) { joue(); step(g); g.ev.length = 0; steps++; mobs += g.mobs.length; }
    ms += performance.now() - t0; const r = results(g)[0]; T.push(r.t); L.push(r.lvl); G.push(r.gold); who[r.killer] = (who[r.killer] ?? 0) + 1;
  }
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1], f = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  console.log(`${nom} : médiane ${f(med(T))}, de ${f(Math.min(...T))} à ${f(Math.max(...T))} ; niveau ${med(L)} ; or ${med(G)} ; ${(mobs / steps).toFixed(0)} monstres ; ${(ms / steps).toFixed(3)} ms/pas ; tueurs ${JSON.stringify(who)}`);
}
