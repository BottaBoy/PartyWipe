// Une mise à jour arrive pendant une partie : le serveur la met de côté, puis la relit avec le nouveau moteur. Continue-t-elle ?
// Dans l'ancienne version : npx tsx tools/banc/version.mts ecris DOSSIER. Dans la nouvelle : npx tsx tools/banc/version.mts relis DOSSIER. Sort en erreur si une partie casse.
import fs from 'node:fs'; import path from 'node:path';
import * as E from '../../packages/engine/src/index.ts'; import { pilote } from '../pilote.mts'; import { PAS_S, controle, guetteur, note, photos, type Fautes } from './regles.mts';
const { BASE_HEROES, DONJON_IDS, MJ_REGIONS, ORDRE, VERSION, arene, entre, graineDe, lance, newGame, ouvreTable, step } = E; type Game = E.Game;
const [quoi, dir] = process.argv.slice(2); if (!['ecris', 'relis'].includes(quoi) || !dir) { console.log('Usage : version.mts ecris|relis DOSSIER'); process.exit(2); }
let s = 1; const graine = (n: number) => { s = n; }; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const EQ: E.HeroId[][][] = [[['chevalier', 'archere', 'mage', 'pretre']], [['chevalier', 'mage'], ['archere', 'pretre'], ['berserk', 'necro']]], up = { pv: 8, force: 8, cadence: 8 };
const ouvre = (carte: E.RegionId, n: number, k: number, depuis = 0): Game => newGame(graineDe(carte, n), EQ[k].map((e, i) => ({ id: `j${i}`, name: `Zx${'abc'[i]}`, owned: BASE_HEROES, pity: 0, heroes: e.map((id) => ({ id, up, items: [{ tpl: 'epeeb', r: 1 }] })) })), depuis, null, 0);
/** Avance de tant de secondes ; chaque seconde, `voit` regarde */
const avance = (g: Game, sec: number, voit: (n: number) => void = () => {}): void => { const J = g.players.map((p) => pilote(g, p.id, .7)); for (let i = 1; i <= sec * PAS_S && !g.over; i++) { for (const j of J) j(); step(g); g.ev.length = 0; if (i % PAS_S === 0) voit(i / PAS_S); } };
const l = (k: string): string => k.replace(/\.json$/, '');
if (quoi === 'ecris') {
  fs.mkdirSync(dir, { recursive: true }); let n = 0; const pose = (g: Game, nom: string): void => { if (g.over) return; n++; fs.writeFileSync(path.join(dir, `${nom}.json`), JSON.stringify(g)); };
  for (const [i, carte] of ORDRE.entries()) for (const k of [0, 1]) for (const depuis of [0, 480]) { graine(100 + i * 10 + k); const g = ouvre(carte, 9000 + i * 10 + k, k, depuis); avance(g, 300, (t) => { if ([40, 110, 180, 300].includes(t)) pose(g, `${carte}-${EQ[k].length}j-${depuis + t}s`); }); }
  for (const carte of ['plaine', 'village', 'convoi', 'sommet'] as E.RegionId[]) { for (const d of DONJON_IDS) { graine(7); const g = ouvre(carte, 77, 0, 240); avance(g, 8); entre(g, d); avance(g, 45, (t) => { if (t === 4 || t === 45) pose(g, `${carte}-donjon-${d}-${t}s`); }); } for (const e of ['poule', 'cage', 'oeuf', 'tombes', 'procession'] as E.EvtId[]) { graine(8); const g = ouvre(carte, 78, 0, 240); avance(g, 8); if (lance(g, e)) { avance(g, 5); pose(g, `${carte}-${e}`); } } graine(9); const g = ouvre(carte, 79, 0, 240); avance(g, 8); arene(g, { x: g.players[0].x, y: g.players[0].y }, 'belze'); avance(g, 5); pose(g, `${carte}-demon`); }
  for (const carte of MJ_REGIONS as E.RegionId[]) for (const k of [0, 1]) { graine(10 + k); const g = ouvre(carte, 90 + k, k); ouvreTable(g, 'mj', 'Zxm').on = false; avance(g, 200, (t) => { if (t % 65 === 0) pose(g, `${carte}-maitre-${EQ[k].length}j-${t}s`); }); }
  fs.writeFileSync(path.join(dir, 'version.txt'), VERSION); console.log(`${n} parties en cours mises de côté par la ${VERSION}, dans ${dir}.`);
} else {
  const de = fs.readFileSync(path.join(dir, 'version.txt'), 'utf8'), F = new Map<string, { n: number; ex: string[] }>(), jeu = (E as unknown as { reprise?: (g: Game) => Game }).reprise ?? ((g: Game) => g), files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort(), sec = Number(process.env.SECONDES ?? 150);
  for (const [i, f] of files.entries()) {
    const fautes: Fautes = new Map(), max = { photo: 0 }; let g = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Game; graine(500 + i);
    if (g.v !== 1) { console.log(`  ${l(f)} : partie refusée par la nouvelle version`); continue; }
    try { g = jeu(g); const voit = guetteur(g, fautes); avance(g, sec, (t) => { controle(g, fautes); voit(); if (t % 5 === 0) photos(g, fautes, max); }); } catch (e) { note(fautes, g, 'le jeu plante', String((e as Error).stack).split('\n').slice(0, 3).join(' | ')); }
    for (const x of fautes.values()) { const o = F.get(x.regle) ?? { n: 0, ex: [] }; o.n++; if (o.ex.length < 6) o.ex.push(`${l(f)} : ${x.detail}, après ${Math.round(x.t - 0)} s`); F.set(x.regle, o); }
  }
  console.log(`${files.length} parties de la ${de} reprises par la ${VERSION}, ${sec} s chacune.`); for (const [k, o] of F) console.log(`CASSÉ ${k} (${o.n})\n${o.ex.map((x) => `    ${x}`).join('\n')}`); if (!F.size) console.log('Toutes continuent sans rien casser.'); process.exit(F.size ? 1 : 0);
}
