// Équilibrage de « Contre le Maître » : des équipes robots contre le Maître joué par le jeu. Usage : npx tsx tools/contre.mts PARTIES [équipes par partie]. OR=3 pour des héros améliorés, TIMING=.6, REGION=montagne, ENCRE=1.2 pour un Maître plus généreux. Dit qui gagne, quand, et ce que chacun emporte.
import { BASE_HEROES, CARTE_IDS, DT, encreA, graineDe, newGame, orMaitre, ouvreTable, results, step, type HeroId, type RegionId, type Track } from '../packages/engine/src/index.ts';
import { pilote } from './pilote.mts';
const N = Number(process.argv[2] ?? 8), only = process.argv[3] ? Number(process.argv[3]) : 0, up = Number(process.env.OR ?? 2), skill = Number(process.env.TIMING ?? .55), plus = Number(process.env.ENCRE ?? 1), region = (process.env.REGION ?? 'plaine') as RegionId;
const L: HeroId[] = ['chevalier', 'archere', 'mage', 'pretre', 'berserk', 'necro'], u: Record<Track, number> = { pv: up, force: up, cadence: up }, f = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;
for (const n of only ? [only] : [1, 2, 3, 5]) {
  let gagne = 0, avant = 0, reste = 0; const T: number[] = [], O: number[] = [], M: number[] = [], C: number[] = [], D: number[] = [], V: number[] = [];
  for (let k = 0; k < N; k++) {
    const nb = Math.max(1, Math.floor(6 / n)), g = newGame(graineDe(region, 500 + k * 131), Array.from({ length: n }, (_, i) => ({ id: `j${i}`, name: `j${i}`, owned: BASE_HEROES, pity: 0, heroes: (n === 1 ? L.slice(0, Number(process.env.HEROS ?? 4)) : Array.from({ length: Math.min(nb, 2) }, (_, j) => L[(i * 2 + j) % 6])).map((id) => ({ id, up: u, items: [] })) }))), m = ouvreTable(g, 'm', 'Robot'), J = g.players.map((p) => pilote(g, p.id, skill)); m.on = false; let pv = 1;
    while (!g.over && g.t < 1200) { for (const j of J) j(); if (plus !== 1) m.encre += encreA(g) * (plus - 1) * DT; step(g); g.ev.length = 0; const b = g.mobs.find((q) => q.k === 'maitre'); if (b) pv = b.hp / b.max; }
    if (m.gagne === 'heros') { gagne++; D.push(g.t - 480); } else if (g.t < 480) avant++; else reste += pv; T.push(g.t); O.push(med(results(g).map((r) => r.gold))); M.push(orMaitre(g)); C.push(m.n); V.push(med(results(g).map((r) => r.lvl)));
  }
  console.log(`${n} équipe(s) : les héros gagnent ${gagne} fois sur ${N}, tombent ${avant} fois avant le duel ; fin à ${f(med(T))} (${T.map(f).join(' ')}) ; duel gagné en ${Math.round(med(D))} s ; vie du Maître quand il gagne ${N - gagne - avant ? Math.round(reste / (N - gagne - avant) * 100) : 0} % ; niveau ${med(V)} ; or ${med(O)}, Maître ${med(M)} ; ${med(C)} cartes`);
}
void CARTE_IDS;
