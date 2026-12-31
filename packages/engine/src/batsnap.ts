// Ce que l'écran reçoit pendant une « Bataille de château » : l'instantané habituel de mon camp, plus les équipes, les sbires et les tours des autres, chacun à sa couleur.
import { ECLAT, NEUTRE, RAPPEL, auFoyer, autres, visageB, type Bataille, type ScoreB } from './bataille';
import { alive, type Ev, type Game } from './game';
import { F, snapshot, type MobSnap, type Snap } from './snap';

/** Les listes par camp suivent l'ordre du terrain, jamais celui du joueur. */
export interface BatSnap {
  /** Combien de châteaux, et le mien */ n: 2 | 3; c: number; /** Secondes avant la vague */ v: number; /** Secondes avant que les Maîtres se lèvent (0 : ils sont debout) */ p: number;
  /** Tours : camp, route, rang, vie en %, protégée */ t: [number, number, number, number, 0 | 1][]; /** Châteaux : vie en %, points de vie, protégé */ h: [number, number, 0 | 1][];
  /** Équipes : x, y, camp, 1 si à terre, 1 si c'est moi */ e: [number, number, number, 0 | 1, 0 | 1][]; /** Sbires : x, y, camp */ s: [number, number, number][];
  /** Camps à signer, dans l'ordre du terrain : 0 vide, 1 gardé, 2 à signer ; secondes avant le retour ; signature en % ; le camp qui signe (−1 : personne) */ l: [0 | 1 | 2, number, number, number][];
  /** Une tour vise un héros : la tour (camp, route — −1 pour un château —, rang), où est le héros, 1 si c'est un des miens */ a: [number, number, number, number, number, 0 | 1][];
  /** Les coups d'éclat des Maîtres qui vont tomber : le camp, où, et où en est l'annonce, de 0 à 1 */ ec?: [number, number, number, number][];
  /** Secondes de Fanfare, par camp */ fa: number[]; /** Châteaux tombés, dans l'ordre */ ko: number[];
  /** Retour au château, de 0 à 1 */ r: number; /** Je vise d'abord les héros */ vi: 0 | 1; /** Je suis au château */ f: 0 | 1; /** Mon équipe trotte, de 0 à 1 */ tr: number; /** Le camp qui a gagné, ou −1 */ g: number; /** Le score de chaque camp */ sc: ScoreB[];
}
const R = Math.round, DEC = 5e8, VUE = 1300;
/** Les bruits d'un autre camp que je peux voir : ses gestes, pas ses chiffres ni ses annonces */
const MUET = ['xp', 'or', 'dinde', 'niveau', 'rassemble', 'coffre'];
function traduit(l: Ev[], n: number): Ev[] {
  return l.flatMap((e): Ev[] => { switch (e.e) { case 'k': case 'boom': case 'zap': case 'l': case 'rayon': return [e]; case 's': case 'ult': return [{ ...e, p: e.p + n }]; case 'x': return MUET.includes(e.k) ? [] : [{ ...e, p: e.p < 0 ? e.p : e.p + n }]; default: return []; } });
}
const de = (g: Game, moi: { x: number; y: number }, ev: Ev[]): Snap => { (g.yeux ??= {}).oeil = { x: moi.x, y: moi.y }; return snapshot(g, 'oeil', ev); };
/** Ce qu'on ajoute aux équipes d'une `Game` : le niveau, le retour au château, le fantôme */
const plus = (b: Bataille, c: number, l: Snap['pl'], en: 0 | 1 | 2): Snap['pl'] => l.map((q, i) => { const p = b.g[c].players[i]; return { ...q, lv: p.lvl, ...(en ? { en } : {}), ...(p.rap ? { rp: R((1 - p.rap.t / RAPPEL) * 100) / 100 } : {}), ...(b.ko.includes(c) ? { ko: 1 as const } : {}) }; });
/** `ev` : ce qui s'est passé dans chaque camp depuis la dernière image. Sans équipe dans ce camp, `id` regarde sa première équipe. */
export function batSnap(b: Bataille, c: number, id: string, ev: Ev[][]): Snap {
  const g = b.g[c], i = g.players.findIndex((p) => p.id === id), p = g.players[i] ?? (g.yeux?.[id] ? null : g.players[0]) ?? null, moi = p ? !alive(p) && p.oeil || p : g.yeux![id], a = snapshot(g, id, ev[c]), E = autres(b, c), z = E.map((e) => de(b.g[e], moi, ev[e])), dec: number[] = []; let n = g.players.length; for (const e of E) { dec.push(n); n += b.g[e].players.length; }
  const par = new Map([...b.sb.flat(), ...b.tr.flat(), ...b.ch, ...b.lieux.flatMap((l) => l.m)].map((m) => [m.id, m])), pres = (m: MobSnap) => Math.abs(m[2] - moi.x) < VUE && Math.abs(m[3] - moi.y) < VUE;
  /** Le vrai dessin, et la couleur : la mienne, celle du premier ou du deuxième adversaire, ou personne */
  const peint = (m: MobSnap): MobSnap[] => { const o = par.get(m[0]); if (!o || !pres(m)) return []; const q = [...m] as MobSnap, k = o.b!.c; q[1] = visageB(b, o); q[5] |= k === c ? F.ami : k === NEUTRE ? F.ami | F.tiers : k === E[1] ? F.tiers : 0; return [q]; }, miens = new Set([...b.sb[c], ...b.tr[c], b.ch[c]].map((m) => m.id));
  return {
    ...a, pl: [...plus(b, c, a.pl, 0), ...z.flatMap((q, k) => plus(b, E[k], q.pl, (k + 1) as 1 | 2))], m: [...a.m, ...z[0].m.filter((m) => miens.has(m[0]))].flatMap(peint),
    s: [...a.s, ...z.flatMap((q, k) => q.s.map((s): Snap['s'][number] => [s[0] + DEC * (k + 1), s[1], s[2], s[3], s[4], s[5], s[6] < 0 ? s[6] : s[6] + dec[k]])), ...b.tirs.filter((s) => Math.abs(s.x - moi.x) < VUE && Math.abs(s.y - moi.y) < VUE).map((s): Snap['s'][number] => [s.id, s.k, R(s.x), R(s.y), R(s.a * 100) / 100, s.gros ? 1 : 0, -1])],
    z: [...a.z, ...z.flatMap((q, k) => q.z.map((o): Snap['z'][number] => [o[0] + DEC * (k + 1), o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8] < 0 ? o[8] : o[8] + dec[k]]))], a: [...a.a, ...z.flatMap((q, k) => q.a.map((o): Snap['a'][number] => [o[0] + DEC * (k + 1), o[1] + dec[k], o[2], o[3], o[4], o[5], o[6], o[7]]))],
    ev: [...a.ev, ...z.flatMap((q, k) => traduit(q.ev, dec[k]))], bt: 999, porte: null, evt: null, over: null,
    bat: {
      n: b.n, c, v: Math.max(0, Math.ceil(b.vague)), p: b.leve ? 0 : Math.max(1, Math.ceil(b.leveA - b.t)), t: b.tr.flat().map((m) => [m.b!.c, m.b!.v, m.b!.n, m.hp > 0 ? Math.max(1, R(m.hp / m.max * 100)) : 0, m.prot ? 1 : 0]), h: b.ch.map((m) => [Math.max(m.hp > 0 ? 1 : 0, R(m.hp / m.max * 100)), Math.max(0, R(m.hp)), m.prot ? 1 : 0]),
      e: b.g.flatMap((q, k) => q.players.map((o): [number, number, number, 0 | 1, 0 | 1] => [R(o.x), R(o.y), k, alive(o) ? 0 : 1, o === p ? 1 : 0])), s: b.sb.flatMap((l, k) => l.map((m): [number, number, number] => [R(m.x), R(m.y), k])),
      l: b.lieux.map((l) => [l.st, l.st ? 0 : l.k === 'contrat' && b.marche ? -1 : Math.max(0, Math.ceil(l.t)), R(l.pr * 100), l.par]), a: [...b.tr.flat(), ...b.ch].flatMap((m): BatSnap['a'] => { const q = m.b!.vis, h = q && m.hp > 0 ? b.g[q[0]].players[q[1]]?.heroes[q[2]] : null; return h && h.dead <= 0 ? [[m.b!.c, m.b!.v, m.b!.n, R(h.x), R(h.y), q![0] === c && b.g[c].players[q![1]] === p ? 1 : 0]] : []; }),
      ...(b.ch.some((m) => (m.b!.ec?.v ?? 0) > 0) ? { ec: b.ch.flatMap((m, k): [number, number, number, number][] => { const q = m.b!.ec; return q && q.v > 0 && b.ch[k].hp > 0 ? [[k, R(q.x), R(q.y), R((1 - q.v / ECLAT.avant) * 100) / 100]] : []; }) } : {}), fa: b.fanf.map((q) => Math.max(0, Math.ceil(q))), ko: b.ko, r: p?.rap ? R((1 - p.rap.t / RAPPEL) * 100) / 100 : 0, vi: p?.vise ? 1 : 0, f: p && auFoyer(g, p) ? 1 : 0, tr: R((p?.trot ?? 0) * 10) / 10, g: b.fin ? b.fin.c : -1, sc: b.score.map((q) => ({ ...q })),
    },
  };
}
