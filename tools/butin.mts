// Compte les objets gagnés par partie, et d'où ils viennent. Usage : npx tsx tools/butin.mts PARTIES EQUIPE OR [MAL]
import { BASE_HEROES, newGame, results, step, type HeroId } from '../packages/engine/src/index.ts';
import { pilote } from './pilote.mts';
const N = Number(process.argv[2] ?? 8), team = (process.argv[3] ?? 'chevalier,archere,mage').split(',') as HeroId[], up = Number(process.argv[4] ?? 3), mal = (process.argv[5] ?? null) as never, l: { t: number; n: number; fin: number; coffre: number; boss: number; autre: number }[] = [];
for (let n = 0; n < N; n++) {
  const g = newGame(5000 + n * 77, [{ id: 'r', name: 'r', owned: BASE_HEROES, pity: 0, heroes: team.map((id) => ({ id, up: { pv: up, force: up, cadence: up }, items: [] })) }], 0, mal), joue = pilote(g, 'r', .7), o = { coffre: 0, boss: 0, autre: 0 }; let avant = 0;
  while (!g.over && g.t < 1800) { joue(); avant = g.players[0].items.length; step(g); for (const e of g.ev) if (e.e === 'coffre' && e.quoi === 'objet') o.coffre++; else if (e.e === 'coffre' && e.quoi === 'butin') o.autre++; else if (e.e === 'loot') o.boss++; g.ev.length = 0; }
  const r = results(g)[0]; l.push({ t: r.t, n: r.items.length, fin: r.items.length - avant, ...o });
}
const moy = (k: keyof (typeof l)[0]) => (l.reduce((a, x) => a + x[k], 0) / l.length).toFixed(1);
console.log(`${team.join('+')}, or ${up}, ${mal ?? 'sans malédiction'} : ${(Number(moy('t')) / 60).toFixed(1)} min, ${moy('n')} objets (fin ${moy('fin')}, coffres ${moy('coffre')}, boss ${moy('boss')}, événements ${moy('autre')})`);
