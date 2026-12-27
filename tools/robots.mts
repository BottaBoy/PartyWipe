// Les robots d'essai du salon contre le Maître joué par le jeu. Usage : npx tsx tools/robots.mts PARTIES ROBOTS [région]. Dit qui gagne, quand, et le temps de calcul.
import { graineDe, newGame, ouvreTable, step, type RegionId } from '../packages/engine/src/index.ts';
import { ROBOTS, ROBOT_MAITRE, equipeRobot, robot } from '../packages/server/src/robots.ts';
const N = Number(process.argv[2] ?? 6), n = Number(process.argv[3] ?? 2), region = (process.argv[4] ?? 'plaine') as RegionId, f = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let gagne = 0; const T: number[] = []; let ms = 0, pas = 0;
for (let k = 0; k < N; k++) {
  const g = newGame(graineDe(region, 900 + k * 77), ROBOTS.slice(0, n).map((r, i) => equipeRobot(-1 - i, r.nom, r.team.slice(0, Math.min(3, Math.floor(6 / n)))))); ouvreTable(g, '-9', ROBOT_MAITRE).on = false; const R = g.players.map((p) => robot(g, p.id));
  while (!g.over && g.t < 1200) { const t = performance.now(); for (const r of R) r(); ms += performance.now() - t; pas++; step(g); g.ev.length = 0; } if (g.mj!.gagne === 'heros') gagne++; T.push(g.t);
}
console.log(`${region}, ${n} robot(s) : les héros gagnent ${gagne} fois sur ${N} ; fins à ${T.map(f).join(' ')} ; ${(ms / pas).toFixed(3)} ms par pas pour les robots`);
