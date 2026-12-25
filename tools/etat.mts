// Fabrique une partie enregistrée à une minute donnée, pour regarder le milieu de partie. Usage : npx tsx tools/etat.mts ID MINUTES héros,héros… NIVEAU_OR > partie.json
import { BASE_HEROES, newGame, step, type HeroId } from '../packages/engine/src/index.ts';
import { pilote } from './pilote.mts';
const [id, min, team, up = '6'] = process.argv.slice(2), n = Number(up);
for (let s = 1; s < 60; s++) { const g = newGame(s * 991, [{ id, name: 'Elio', owned: BASE_HEROES, pity: 0, heroes: (team.split(',') as HeroId[]).map((h) => ({ id: h, up: { pv: n, force: n, cadence: n }, items: [] })) }]), joue = pilote(g, id, .8); const cartes = process.env.CARTES; while (!g.over && (g.t < Number(min) * 60 || (cartes && !g.players[0].cards))) { if (!(cartes && g.players[0].cards && g.t >= Number(min) * 60)) joue(); step(g); g.ev.length = 0; } if (!g.over) { process.stdout.write(JSON.stringify(g)); process.exit(0); } }
process.exit(1);
