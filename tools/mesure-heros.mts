// Mesure des héros par les robots : chacun joue à la même place, avec les mêmes partenaires, sur les mêmes parties.
// Usage : npx tsx tools/mesure-heros.mts PARTIES héros,héros… [région]. Une ligne par héros : dégâts et soins par minute, élan de l'équipe, durée médiane.
import { HERO_IDS, graineDe, newGame, results, step, type HeroId, type RegionId } from '../packages/engine/src/index.ts';
import { equipeRobot, robot } from '../packages/server/src/robots.ts';
const N = Number(process.argv[2] ?? 6), qui = (process.argv[3] ? process.argv[3].split(',') : HERO_IDS) as HeroId[], region = (process.argv[4] ?? 'plaine') as RegionId, milieu = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1];
for (const h of qui) {
  const D: number[] = [], S: number[] = [], T: number[] = [], V: number[] = [], K: number[] = [];
  for (let k = 0; k < N; k++) {
    let x = 7 + k * 131; Math.random = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
    const team = [h, 'archere', 'pretre'].filter((v, i, l) => l.indexOf(v) === i) as HeroId[], g = newGame(graineDe(region, 500 + k * 77), [equipeRobot(-1, 'Mesure', team)]), r = robot(g, '-1'); let vif = 0, n = 0;
    while (!g.over && g.t < 900) { r(); step(g); g.ev.length = 0; n++; if (g.players[0].heroes[0].dead <= 0) vif++; }
    const b = results(g)[0].bilan![0], m = g.t / 60; D.push(b.d / m); S.push(b.s / m); T.push(g.t); V.push(vif / n); K.push(g.players[0].kills / m);
  }
  console.log([h.padEnd(11), `dégâts/min ${Math.round(milieu(D))}`.padEnd(18), `soins/min ${Math.round(milieu(S))}`.padEnd(16), `debout ${Math.round(milieu(V) * 100)} %`.padEnd(13), `éliminés/min ${Math.round(milieu(K))}`.padEnd(18), `tient ${Math.floor(milieu(T) / 60)}:${String(Math.floor(milieu(T) % 60)).padStart(2, '0')}`].join(' '));
}
