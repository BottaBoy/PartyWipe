// Ce que l'écran reçoit pendant une « Bataille de château » : l'instantané habituel de mon camp, plus les équipes, les sbires et les tours d'en face, dessinés en rouge.
import { PATIENCE, RAPPEL, auFoyer, visageB, type Bataille, type ScoreB } from './bataille';
import { alive, type Ev, type Game } from './game';
import { F, snapshot, type MobSnap, type Snap } from './snap';

/** Mon camp ; secondes avant la vague ; secondes avant que les Maîtres se lèvent (0 : ils sont debout) ; tours : camp, route, rang, vie en %, protégée ; châteaux : vie en %, points de vie, protégé ; équipes : x, y, camp, 1 si à terre, 1 si c'est moi ; sbires : x, y, camp ; retour au château de 0 à 1 ; je vise les héros ; je suis au château ; mon équipe trotte, de 0 à 1 ; qui a gagné ; le score de chaque camp */
export interface BatSnap { c: number; v: number; p: number; t: [number, number, number, number, 0 | 1][]; h: [number, number, 0 | 1][]; e: [number, number, number, 0 | 1, 0 | 1][]; s: [number, number, number][]; r: number; vi: 0 | 1; f: 0 | 1; tr: number; g: number; sc: [ScoreB, ScoreB] }
const R = Math.round, DEC = 5e8;
/** Les bruits de l'autre camp que je peux voir : ses gestes, pas ses chiffres ni ses annonces */
const MUET = ['xp', 'or', 'dinde', 'niveau', 'rassemble', 'coffre'];
function traduit(l: Ev[], n: number): Ev[] {
  return l.flatMap((e): Ev[] => { switch (e.e) { case 'k': case 'boom': case 'zap': case 'l': case 'rayon': return [e]; case 's': case 'ult': return [{ ...e, p: e.p + n }]; case 'x': return MUET.includes(e.k) ? [] : [{ ...e, p: e.p < 0 ? e.p : e.p + n }]; default: return []; } });
}
const de = (g: Game, moi: { x: number; y: number }, ev: Ev[]): Snap => { g.yeux = { oeil: { x: moi.x, y: moi.y } }; return snapshot(g, 'oeil', ev); };
export function batSnap(b: Bataille, c: number, id: string, ev: [Ev[], Ev[]]): Snap {
  const g = b.g[c], f = b.g[1 - c], i = g.players.findIndex((p) => p.id === id), p = g.players[i], a = snapshot(g, id, ev[c]), z = de(f, p, ev[1 - c]), n = g.players.length, vu = (m: MobSnap) => m[1] !== 'b_heros' && m[1] !== 'b_renfort', visages = new Map([...b.sb[0], ...b.sb[1]].map((m) => [m.id, visageB(m)])), peint = (ami: number) => (m: MobSnap): MobSnap => { const q = [...m] as MobSnap; q[1] = visages.get(q[0]) ?? q[1]; q[5] |= ami; return q; }, amis = z.m.filter(vu).map(peint(F.ami));
  return {
    ...a, pl: [...a.pl, ...z.pl.map((q) => ({ ...q, en: 1 as const }))], m: [...a.m.filter(vu).map(peint(0)), ...amis],
    s: [...a.s, ...z.s.map((s): Snap['s'][number] => [s[0] + DEC, s[1], s[2], s[3], s[4], s[5], s[6] < 0 ? s[6] : s[6] + n]), ...b.tirs.filter((s) => Math.abs(s.x - p.x) < 1300 && Math.abs(s.y - p.y) < 1300).map((s): Snap['s'][number] => [s.id, s.k, R(s.x), R(s.y), R(s.a * 100) / 100, s.gros ? 1 : 0, -1])],
    z: [...a.z, ...z.z.map((q): Snap['z'][number] => [q[0] + DEC, q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8] < 0 ? q[8] : q[8] + n])], a: [...a.a, ...z.a.map((q): Snap['a'][number] => [q[0] + DEC, q[1] + n, q[2], q[3], q[4], q[5], q[6], q[7]])],
    ev: [...a.ev, ...traduit(z.ev, n)], bt: 999, porte: null, evt: null, over: null,
    bat: { c, v: Math.max(0, Math.ceil(b.vague)), p: b.leve ? 0 : Math.max(1, Math.ceil(PATIENCE - b.t)), t: b.tr.flat().map((m) => [m.b!.c, m.b!.v, m.b!.n, m.hp > 0 ? Math.max(1, R(m.hp / m.max * 100)) : 0, m.prot ? 1 : 0]), h: b.ch.map((m) => [Math.max(m.hp > 0 ? 1 : 0, R(m.hp / m.max * 100)), Math.max(0, R(m.hp)), m.prot ? 1 : 0]), e: b.g.flatMap((q, k) => q.players.map((o): [number, number, number, 0 | 1, 0 | 1] => [R(o.x), R(o.y), k, alive(o) ? 0 : 1, o === p ? 1 : 0])), s: b.sb.flatMap((l, k) => l.map((m): [number, number, number] => [R(m.x), R(m.y), k])), r: p.rap ? R((1 - p.rap.t / RAPPEL) * 100) / 100 : 0, vi: p.vise ? 1 : 0, f: auFoyer(g, p) ? 1 : 0, tr: R((p.trot ?? 0) * 10) / 10, g: b.fin ? b.fin.c : -1, sc: [{ ...b.score[0] }, { ...b.score[1] }] },
  };
}
