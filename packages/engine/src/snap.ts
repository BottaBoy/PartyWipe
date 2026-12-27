// Instantané envoyé à l'affichage : le même en solo et à plusieurs. Nombres arrondis pour rester léger.
import { DONJONS, estDonjon, type DonjonId } from './donjon';
import { EVT_NOM, up } from './events';
import { age } from './events';
import type { MalId } from './maledictions';
import { aCran, maitreLa } from './maitre';
import { VENT, abrite } from './meteo';
import { surGlace } from './map';
import { PROCES, vilSnap } from './village';
import { regionDe } from './regions';
import { convSnap, type ConvSnap } from './convoi';
import { archSnap, type ArchSnap } from './archives';
import { HERO_IDS, MOBS, PASSIVES, xpNeed, type HeroId, type PassiveId, type Slot } from './data';
import { RING, placeOf, speedOf, type Card, type Ev, type Game, type Hero, type Loot, type Over, type Party } from './game';
import { especes } from './renfort';
import { jaugeC, midi, mine } from './cour';
/** id, sorte, x, y, vie en %, drapeaux, élan x, élan y */
/** Les boss ont deux valeurs de plus : leurs points de vie, et leur maximum. Un fantôme en a une : le rang du héros qu'il était. */
export type MobSnap = [number, string, number, number, number, number, number, number, number?, number?];
export const F = { elite: 1, stun: 2, slow: 4, born: 8, hit: 16, vuln: 32, arme: 64, gauche: 128, petit: 256, calme: 512, dort: 1024, fier: 2048, glisse: 4096, peur: 8192, retard: 16384, duel: 32768, chute: 65536, assis: 131072, tourne: 262144, air: 524288, canard: 1048576, grince: 2097152, cherche: 4194304, chaine: 8388608 } as const;
/** héros : x, y, vie en %, mort (s), drapeaux, élan x, élan y, points de vie, points de vie au maximum, et la jauge de ceux qui en ont une : poche de sang en %, espèces, carnet, taille */
export type HeroSnap = [number, number, number, number, number, number, number, number, number, number?];
export const HF = { hit: 1, sh: 2, haste: 4, bless: 8, dash: 16, gauche: 32, swing: 64, toile: 128, fumee: 256, ours: 512, armure: 1024, seve: 2048, feint: 4096, surch: 8192, renv: 16384, rip: 32768, duel: 65536, nuee: 131072, masque: 262144, prepare: 524288, agonie: 1048576, noire: 2097152, vol: 4194304, visite: 8388608, cache: 16777216, range: 33554432, creme: 67108864, midi: 134217728, equilibre: 268435456, sandales: 536870912, avale: 1073741824 } as const;
export interface PartySnap { id: string; n: string; x: number; y: number; on: number; h: HeroSnap[]; ids: HeroId[]; v: string[] }
/** n : ordre de départ parmi les attaques de l'équipe, 1 = la prochaine ; 0 = prête, mais elle attend une cible */
export interface HudSkill { id: string; l: number; cd: number; q: number; n: number }
export interface Hud { lvl: number; xp: number; gold: number; pend: number; cards: Card[] | null; re: number; kills: number; sp: number; team: [string, number][]; /** contrats du tavernier : code, avancement */ ct?: [string, number][]; /** sur la glace : vitesse de l'équipe */ gl?: [number, number]; /** dans le vent : poussée */ ve?: [number, number]; h: { hp: number; max: number; sh: number; sk: HudSkill[]; pa: [string, number][]; /** porte son objet légendaire */ leg?: 1 }[] }
export interface Snap { /** joueurs qui n'ont pas ouvert cette région */ pr?: string[]; /** cran de difficulté */ cran?: number; /** Sainte-Méfiance : 0 jour, 1 nuit, 2 fête ; secondes ; chapeau, barbe et sabots du coupable (−1 inconnu) ; combien de villageois restent */ vil?: [number, number, number, number, number, number]; /** Le Grand Déménagement */ conv?: ConvSnap; /** Les Archives sans fin */ arch?: ArchSnap; /** secondes avant le Maître du Donjon, quand il approche */ ma?: number; t: number; pl: PartySnap[]; m: MobSnap[]; s: [number, string, number, number, number, number, number][]; z: [number, string, number, number, number, number, number, number, number][]; k: [number, number, number, number, number][]; a: [number, number, number, number, number, number, number, string?][]; /** objets d'événement : id, sorte, x, y, état, progression en %, héros en cage */ c: [number, string, number, number, number, number, string][]; /** arène : x, y, rayon, étape */ /** ou donjon : sorte, graine, salle, étape */ lieu: ['arene', number, number, number, number] | ['donjon', number, DonjonId, number, number] | null; /** événement en cours et secondes restantes (négatif : nombre de monstres) */ evt: [string, number] | null; /** porte ouverte : titre, secondes, équipes présentes, équipes debout */ porte: [string, number, number, number] | null; /** pièges : numéro, état, progression en % */ pi: [number, number, number][]; u: number[]; ev: Ev[]; me: Hud; bt: number; /** malédiction de la partie */ mal?: MalId; /** tempête : étape (1 annoncée, 2 elle souffle), secondes, direction du vent, à l'abri, froid en % */ met?: [number, number, number, number, number]; loot: (Omit<Loot, 'votes'> & { mine: string | null })[]; over: Over | null }
const R = Math.round, r1 = (n: number) => Math.round(n * 10) / 10;
export const visOf = (pa: Partial<Record<PassiveId, number>>): string => {
  const by: Partial<Record<Slot, [PassiveId, number]>> = {};
  for (const [id, l] of Object.entries(pa) as [PassiveId, number][]) { const s = PASSIVES[id].slot; if (s && (!by[s] || by[s]![1] < l)) by[s] = [id, l]; }
  return Object.values(by).map(([id, l]) => `${id}:${l}`).join(',');
};
/** Ordre de départ des attaques d'une équipe, calculé sur les vraies durées : arrondies, deux attaques proches échangeraient leur place sans arrêt */
export function rangs(heroes: Game['players'][number]['heroes']): Map<object, number> {
  const l = heroes.filter((h) => h.dead <= 0).flatMap((h) => h.sk).filter((s) => s.ring > 0 || s.cd > 0).map((s) => ({ s, t: s.ring > 0 ? RING - s.ring : RING + s.cd }));
  return new Map(l.sort((a, b) => a.t - b.t).map(({ s }, i) => [s, i + 1]));
}
const GESTE = { nuee: HF.nuee, planifie: HF.prepare, reunion: HF.prepare, visite: HF.visite, envol: HF.vol, charge: 0 } as const;
const GESTE_C = { cache: HF.cache, placard: HF.range, piste: HF.dash | HF.sandales, sandales: HF.sandales, avale: HF.avale } as const;
const gestes = (h: Hero): number => (h.act ? GESTE[h.act.k] : 0) | ((h.masq ?? 0) > 0 ? HF.masque : 0) | ((h.agon ?? 0) > 0 ? HF.agonie : 0) | ((h.gn ?? 0) > 0 ? HF.noire : 0) | (h.ac ? GESTE_C[h.ac.k] : 0) | ((h.creme ?? 0) > 0 ? HF.creme : 0) | (midi(h) ? HF.midi : 0) | ((h.eq ?? 0) > 0 ? HF.equilibre : 0);
/** Ce que montre la jauge d'un héros, s'il en a une */
const jauge = (p: Party, h: Hero): [] | [number] => h.id === 'vampire' ? [R((h.jg ?? 0) * 100)] : h.id === 'touriste' ? [especes(p)] : h.id === 'faucheuse' || h.id === 'prince' ? [h.jg ?? 0] : jaugeC(p, h);
const PK = { xp: 0, or: 1, dinde: 2 } as const;
export function snapshot(g: Game, id: string, ev: Ev[], view = 1300): Snap {
  const pi = Math.max(0, g.players.findIndex((p) => p.id === id)), me = g.players[pi], near = (o: { x: number; y: number }) => Math.abs(o.x - me.x) < view && Math.abs(o.y - me.y) < view;
  const calmes = new Set([...(g.neutres ?? []), ...(g.dehors?.mobs ?? [])]), e = g.evt, L = g.lieu, po = g.porte, rg = rangs(me.heroes);
  return {
    t: Math.round(g.t * 1000) / 1000,
    pl: g.players.map((p) => ({ id: p.id, n: p.name, x: r1(p.x), y: r1(p.y), on: p.on ? 1 : 0, ids: p.heroes.map((h) => h.id), v: p.heroes.map((h) => [visOf(h.pa), h.epi ? 'epi:1' : '', h.ult ? 'ult:1' : ''].filter(Boolean).join(',')), h: p.heroes.map((h): HeroSnap => [r1(h.x), r1(h.y), R(h.hp / h.max * 100), Math.ceil(h.dead), (h.hit > 0 ? 1 : 0) | (h.sh > 0 ? 2 : 0) | (h.haste > 0 ? 4 : 0) | (h.bless > 0 ? 8 : 0) | (h.dash > 0 ? 16 : 0) | (h.face < 0 ? 32 : 0) | (h.swing > 0 ? 64 : 0) | ((h.toile ?? 0) > 0 ? 128 : 0) | ((h.fum ?? 0) > 0 ? 256 : 0) | ((h.ours ?? 0) > 0 ? 512 : 0) | ((h.armT ?? 0) > 0 ? 1024 : 0) | ((h.hotT ?? 0) > 0 ? 2048 : 0) | ((h.feint ?? 0) > 0 ? HF.feint : 0) | ((h.surch ?? 0) > 0 ? HF.surch : 0) | ((h.renv ?? 0) > 0 ? HF.renv : 0) | ((h.rip ?? 0) > 0 ? HF.rip : 0) | ((h.duelT ?? 0) > 0 ? HF.duel : 0) | gestes(h), r1(h.sx), r1(h.sy), h.dead > 0 ? 0 : Math.max(1, R(h.hp)), h.max, ...jauge(p, h)]) })),
    // le public d'une arène et les escargots en procession sont là, mais ne comptent pas comme des ennemis
    m: [...g.mobs.filter((m) => m.hp > 0 && (near(m) || MOBS[m.k].boss) && !(m.k === 'tresorier' && m.fixe && m.born >= 1)), ...(g.neutres ?? []).filter((m) => m.born <= 0 && near(m)), ...(estDonjon(g.lieu) ? [] : (g.dehors?.mobs ?? []).filter(near))].map((m) => [m.id, m.k, r1(m.x), r1(m.y), Math.max(1, R(m.hp / m.max * 100)), (m.elite ? 1 : 0) | (m.stun > 0 || m.st === 'chute' ? 2 : 0) | (m.st === 'chute' ? F.chute : 0) | (m.st === 'assis' ? F.assis : 0) | (m.st === 'chaine' ? F.chaine : 0) | (m.st === 'tourne' ? F.tourne : 0) | (m.st === 'cherche' ? F.cherche : 0) | (m.slow > 0 && !MOBS[m.k].solide ? 4 : 0) | (m.born > 0 && !(m.k === 'tresorier' && m.fixe) ? 8 : 0) | (m.hit > 0 ? 16 : 0) | (m.vuln > 0 ? 32 : 0) | (m.st === 'arme' || m.st === 'roule' ? 64 : 0) | (m.face < 0 ? 128 : 0) | (m.small ? 256 : 0) | (m.dort ? 1024 : 0) | (m.st === 'pose' || m.st === 'fier' ? 2048 : 0) | (m.k === 'manchot' && m.hop % 1 < .5 && m.stun <= 0 && m.born <= 0 ? 4096 : 0) | (calmes.has(m) ? 512 : 0) | ((m.peur ?? 0) > 0 ? F.peur : 0) | ((m.du ?? 0) > 0 ? F.retard : 0) | (m.dp !== undefined ? F.duel : 0) | ((m.air ?? 0) > 0 ? F.air : 0) | ((m.cn ?? 0) > 0 ? F.canard : 0) | ((m.gr ?? 0) > 0 ? F.grince : 0), m.swing > 0 ? r1(m.ax) : 0, m.swing > 0 ? r1(m.ay) : 0, ...(MOBS[m.k].boss ? [Math.max(1, R(m.hp)), R(m.max)] : m.fh ? [HERO_IDS.indexOf(m.fh)] : [])] as MobSnap),
    s: g.shots.filter(near).map((s) => [s.id, s.k, R(s.x), R(s.y), R(Math.atan2(s.vy, s.vx) * 100) / 100, s.big ? 1 : 0, s.p]),
    z: g.zones.filter((z) => near(z) && z.k !== 'ult').map((z) => [z.id, z.k, R(z.x), R(z.y), R(z.r), R(z.a * 100) / 100, R(z.w * 100) / 100, R(z.t / z.dur * 100) / 100, z.foe ? -1 : z.p]),
    k: g.picks.filter(near).map((k) => [k.id, PK[k.k], R(k.x), R(k.y), k.v]),
    a: g.minions.map((q) => [q.id, q.p, r1(q.x), r1(q.y), R(q.hp / q.max * 100), q.face, q.swing > 0 ? 1 : 0, q.geant ? ':gerard' : q.k === 'sire' || q.k === 'paysan' ? `:${q.k}${mine(g, q)}` : q.k ? `:${q.k}${q.ttl > 1e5 ? q.pas ? '2' : '1' : ''}` : q.hero ?? '']),
    c: (g.choses ?? []).map((c) => [c.id, c.k, c.x, c.y, c.st, R(c.pr * 100), c.hero ?? c.d ?? c.nom ?? '']),
    lieu: estDonjon(L) ? ['donjon', L.graine, L.d, L.salle, L.ph] : L ? ['arene', R(L.x), R(L.y), L.r, L.ph] : null, pi: estDonjon(L) ? L.pieges.flatMap((q, i): [number, number, number][] => q.st ? [[i, q.st, R((1 - q.t / q.d) * 100)]] : []) : [],
    porte: !L && po?.id && g.choses?.some((c) => c.id === po.id && c.st) ? [DONJONS[po.d as DonjonId].nom, Math.max(0, Math.ceil(po.t)), po.pres, up(g).length] : null,
    evt: estDonjon(L) ? L.ph === 0 ? L.salle === 1 && L.calme > 0 && L.calme <= 30 && g.mobs.some((m) => m.dort) ? ['Repos', Math.ceil(L.calme)] : [`Salle ${L.salle} sur 3`, -g.mobs.filter((m) => m.hp > 0).length] : L.ph === 1 ? ['Arène du boss', 0] : null : L ? L.demon === 'garou' && (L.ph === 0 || L.ph === 3) ? ['Procès', L.ph ? 0 : Math.max(0, Math.ceil(PROCES - L.t))] : ['Arène', 0] : e?.k ? [EVT_NOM[e.k], Math.max(0, Math.ceil(e.t))] : null,
    u: Object.entries(g.used).filter(([, v]) => v === -1 || v > g.t).map(([k]) => Number(k)),
    ev: ev.filter((e) => !('to' in e) || !e.to || e.to === me.id),
    me: { lvl: me.lvl, xp: R(me.xp / xpNeed(me.lvl) * 1000) / 1000, gold: me.gold, pend: me.pend, cards: me.cards, re: aCran(g, 8) ? -1 : 1 - me.reroll, kills: me.kills, sp: speedOf(me), team: Object.entries(me.team) as [string, number][], ...(me.gx !== undefined && surGlace(placeOf(g), me.x, me.y) ? { gl: [r1(me.gx), r1(me.gy ?? 0)] as [number, number] } : {}), ...(me.vent && g.meteo ? { ve: [r1(Math.cos(g.meteo.a) * VENT), r1(Math.sin(g.meteo.a) * VENT)] as [number, number] } : {}), ...(me.ct?.length ? { ct: me.ct.map((c): [string, number] => [c.id, Math.floor(c.n)]) } : {}),
      h: me.heroes.map((h) => ({ hp: h.dead > 0 ? 0 : Math.max(1, R(h.hp)), max: h.max, sh: R(h.sh), sk: h.sk.map((s) => ({ id: s.id, l: s.lvl, cd: s.ring > 0 ? 1 : Math.max(0, Math.min(1, R((1 - s.cd / s.max) * 100) / 100)), q: s.ring > 0 ? R(s.ring / RING * 1000) / 1000 : 0, n: rg.get(s) ?? 0 })), pa: Object.entries(h.pa) as [string, number][], ...(h.leg ? { leg: 1 as const } : {}) })) },
    bt: R(g.bossT), ...(g.mal ? { mal: g.mal } : {}), ...(g.cran ? { cran: g.cran } : {}), ...(g.presse ? { pr: g.presse } : {}), ...(g.vil ? { vil: vilSnap(g)! } : {}), ...(g.conv ? { conv: convSnap(g)! } : {}), ...(g.arch ? { arch: archSnap(g)! } : {}), ...(g.maitre && !maitreLa(g) && !L && g.maitre.t - g.t < 90 ? { ma: Math.max(0, Math.ceil(g.maitre.t - g.t)) } : {}), ...(g.meteo?.ph && !L ? { met: [g.meteo.ph, Math.max(0, Math.ceil(g.meteo.t)), R(g.meteo.a * 100) / 100, regionDe(g.seed) === 'trone' ? abrite(placeOf(g), me) ? 1 : 0 : g.meteo.ph === 2 && !me.vent || (g.meteo.ph === 1 && abrite(placeOf(g), me)) ? 1 : 0, R((me.froid ?? 0) * 100)] as [number, number, number, number, number] } : {}), loot: g.loot.map((l) => ({ id: l.id, it: l.it, t: R(l.t), mine: l.votes[me.id] ?? null })), over: g.over,
  };
}

