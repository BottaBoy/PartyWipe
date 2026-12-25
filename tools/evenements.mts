// Essaie chaque événement plusieurs fois à une minute donnée. Usage : npx tsx tools/evenements.mts [minute] [fois] [niveau d'or] [joueurs] [événement]
import { BASE_HEROES, EVTS, arene, lance, newGame, step, worldOf, type Ev, type EvtId, type MobId } from '../packages/engine/src/index.ts';
import { pilote } from './pilote.mts';
const min = Number(process.argv[2] ?? 3), N = Number(process.argv[3] ?? 10), up = Number(process.argv[4] ?? 1), J = Number(process.argv[5] ?? 1), demons: MobId[] = ['feufollet', 'demonmoyen', 'belze'];
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? NaN;
for (const quoi of ([...EVTS.filter((e) => e !== 'autel'), ...demons] as (EvtId | MobId)[]).filter((e) => !process.argv[6] || process.argv[6].split(',').includes(e))) {
  const T: number[] = [], or: number[] = [], pv: number[] = [], fins: Record<string, number> = {}; let morts = 0, fait = 0;
  for (let n = 0; n < N; n++) {
    let g = newGame(300 + n * 41, []); for (let s = 0; s < 30; s++) { // une vraie partie menée jusqu'à la minute voulue
      g = newGame(300 + n * 41 + s * 1000, Array.from({ length: J }, (_, i) => ({ id: `j${i}`, name: `j${i}`, owned: BASE_HEROES, pity: 0, heroes: (['chevalier', 'archere', 'mage'] as const).slice(0, J > 2 ? 1 + (i % 2) : 3).map((id) => ({ id, up: { pv: up, force: up, cadence: up }, items: [] })) }))); g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 };
      const l = g.players.map((p) => pilote(g, p.id, .6)); while (!g.over && g.t < min * 60) { l.forEach((f) => f()); step(g); g.ev.length = 0; } if (!g.over && !g.mobs.some((m) => m.k === 'dragon' || m.k.startsWith('roi'))) break; }
    if (g.over) continue; g.bossT = 200; const l = g.players.map((p) => pilote(g, p.id, .6)), o0 = g.players[0].gold, t0 = g.t, evs: Ev[] = [];
    if (demons.includes(quoi as MobId)) arene(g, { x: Math.max(400, Math.min(3800, g.players[0].x + 60)), y: Math.max(400, Math.min(3800, g.players[0].y)) }, quoi as MobId); else lance(g, quoi as EvtId);
    let bas = 1; while (!g.over && g.t < t0 + 150 && (g.lieu || g.evt!.k)) { l.forEach((f) => f()); step(g); evs.push(...g.ev); g.ev.length = 0; const h = g.players.flatMap((p) => p.heroes); bas = Math.min(bas, h.reduce((a, q) => a + Math.max(0, q.hp) / q.max, 0) / h.length); }
    const dt = g.t - t0; for (let i = 0; i < 150 && !g.over; i++) { l.forEach((f) => f()); step(g); g.ev.length = 0; } // le temps de ramasser
    fait++; if (g.over) morts++; T.push(dt); or.push(g.players[0].gold - o0); pv.push(bas); const fin = evs.filter((e) => e.e === 't').map((e) => (e as { t: string }).t).at(-1) ?? '?'; fins[fin] = (fins[fin] ?? 0) + 1;
  }
  console.log(`${quoi} : ${fait} essais, durée ${med(T).toFixed(0)} s (max ${Math.max(...T).toFixed(0)}), or +${med(or)}, vie au plus bas ${(med(pv) * 100).toFixed(0)} %, défaites ${morts}\n   ${Object.entries(fins).map(([k, v]) => `${v}× ${k}`).join(' | ')}`);
}
void worldOf;
