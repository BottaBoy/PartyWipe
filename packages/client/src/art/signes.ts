// Petits dessins des missions : dans l'annonce, dans le bandeau sous le chrono et sur les étiquettes du bord de l'écran.
import type { MobId, RegionId } from '@pw/engine';
import * as A from './art';
import { P, circ, feet, bean, shade } from './figures';
import { picTombe } from './trone';
const C = (body: string, vb: string, k = .7) => A.svgWrap(A.border(body, 'neutre', k), vb), T = (d: string, f: string, w = 3.6) => `<path d="${d}" fill="${f}" stroke="${A.K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
/** Le Roi Lichen, de près */
const tete = (k: string) => k ? C(A.roiBody(k), '-78 -250 150 168') : C(A.mobBody('lichen'), '-78 -252 156 170');
const mob = (id: MobId) => () => A.mobFull(id), dessins: Record<string, () => string> = {
  poule: mob('pouledor'), tombes: mob('tombeau'), procession: mob('tresorier'), tresor: mob('tresorier'),
  cage: () => C(A.choseBody('cage', 'archere'), '-62 -128 124 152'), oeuf: () => C(A.choseBody('oeuf'), '-36 -62 72 78'), nid: () => C(A.choseBody('nid'), '-76 -58 152 92'), autel: () => C(A.choseBody('autelm'), '-60 -104 120 124'),
  coffre: () => C(A.decor.coffre(), '-40 -58 80 68'), source: () => C(A.decor.source(), '-44 -84 88 98'), feu: () => C(A.decor.feu() + A.decor.flamme(), '-42 -64 84 86'),
  stele: () => C(A.steleBody(0), '-66 -124 132 146'), venge: () => C(A.steleBody(2), '-66 -128 132 150'), roivu: () => tete('dort'), pilones: mob('pilone'), pilone: () => C(A.ruineBody(), '-84 -110 232 136'), pilonefin: () => tete('dort'), roileve: () => tete('dort'), roi: () => tete(''), roibattu: () => C(A.roiBody('chute'), '-134 -262 278 316'), pics: () => C(A.recol(picTombe()), '-26 -78 52 98'),
  maitre: mob('maitre'), paravent: () => C(A.choseBody('paravent'), '-98 -152 196 180'), battu: () => C(A.maitreChute(), '-116 -230 232 264'), cran: () => C(A.de(26), '-36 -36 72 72', .6),
  boss: () => C(A.recol(A.orb.cranes()), '-24 -24 48 48', .4),
  presse: () => C(T('M-26,-44H26V-34H-26ZM-26,34H26V44H-26Z', '#8A4A2E') + T('M-20,-34H20C20,-12 6,-6 4,0C6,6 20,12 20,34H-20C-20,12 -6,6 -4,0C-6,-6 -20,-12 -20,-34Z', '#DCEAF0') + T('M-13,-20H13C10,-10 3,-6 0,-3C-3,-6 -10,-10 -13,-20Z', '#F2C54B', 2.4) + T('M-15,31C-12,16 -3,12 0,8C3,12 12,16 15,31Z', '#C5341F', 2.4) + `<g fill="none" stroke="${A.K}" stroke-width="4.200" stroke-linecap="round"><path d="M36,-22H54M34,0H60M36,22H52M-36,-22H-54M-34,0H-60M-36,22H-52"/></g>`, '-66 -54 132 108', .6),
  tempete: () => C(T('M-34,4C-52,2 -52,-24 -32,-25C-32,-46 -2,-52 6,-34C24,-44 42,-28 34,-14C50,-10 46,6 32,4Z', '#C9DCE6') + `<g fill="none" stroke="${A.K}" stroke-width="7.600" stroke-linecap="round"><path d="M-30,18H14C26,18 26,34 14,33M-18,32H-2"/></g><g fill="none" stroke="#5F9CC4" stroke-width="3.600" stroke-linecap="round"><path d="M-30,18H14C26,18 26,34 14,33M-18,32H-2"/></g>`, '-60 -60 120 108'),
};
const vus = new Map<string, string>();
/** Dessin d'une mission (`poule`, `porte:mine`, `garde:mine`…), vide s'il n'existe pas */
export function signe(k: string): string {
  let s = vus.get(k); if (s !== undefined) return s; const [a, b] = k.split(':'); s = a === 'porte' && b ? C(A.porteBody(b, true), '-96 -176 192 194', .8) : a === 'garde' ? A.mobFull('gardien') : a === 'zone' && b ? A.paysage(b as RegionId) : a === 'mal' && b ? A.icon(A.malIcon(b)) : dessins[a]?.() ?? ''; vus.set(k, s); return s;
}
/** Le gobelin qui rachète les objets : bourse pleine, dents dehors. `ravi` : il vient de faire affaire */
export const marchand = (ravi = false): string => A.svgWrap(A.border(A.recol(gobelin(ravi)), 'neutre', .7), '-78 -128 156 142', 'full');
const I = '#2B1840', Lg = (d: string, c = I, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const gobelin = (ravi: boolean): string => {
  const V = '#7DB33F', yeux = ravi ? Lg('M-19,-60Q-11,-72 -3,-60M9,-60Q17,-72 25,-60', I, 4.6) : P(circ(-10, -62, 9, 10), '#fff', { w: 3 }) + P(circ(16, -62, 9, 10), '#fff', { w: 3 }) + `<circle cx="-8" cy="-61" r="3.800" fill="${I}"/><circle cx="14" cy="-61" r="3.800" fill="${I}"/>`;
  return feet('#5A341D') + P('M-28,-72C-48,-92 -70,-92 -76,-84C-66,-80 -58,-58 -30,-54Z', V) + P('M34,-72C54,-92 72,-92 76,-84C68,-80 62,-58 34,-54Z', V) + bean(V, 32, 84) + shade(32, 84)
    + P('M-32,-36C-14,-28 18,-28 33,-36L36,-6C22,2 -20,2 -34,-6Z', '#8E3B6B') + P('M-7,-32H9V-3H-7Z', '#FFF6E3', { w: 3 }) + `<circle cx="1" cy="-24" r="2.600" fill="${I}"/><circle cx="1" cy="-13" r="2.600" fill="${I}"/>`
    + P('M-26,-80C-26,-86 32,-86 32,-80V-74H-26Z', '#5A341D', { w: 3.6 }) + P('M-15,-82L-11,-106C-4,-112 14,-112 20,-106L24,-82Z', '#5A341D') + P('M-14,-89L23,-89L24,-82L-15,-82Z', '#FFC933', { w: 3 })
    + yeux + P('M0,-58C-5,-50 -3,-44 4,-45C11,-44 12,-51 7,-58Z', '#8FC44C', { w: 3 }) + (ravi ? P('M-17,-42C-8,-46 18,-46 26,-42C24,-26 -14,-26 -17,-42Z', '#5A1030', { w: 3.4 }) + P('M-11,-43L-7,-37L-2,-44ZM8,-44L13,-37L18,-43Z', '#fff', { w: 2.2 }) : P('M-15,-41C-4,-36 14,-36 24,-42C20,-31 -10,-30 -15,-41Z', '#5A1030', { w: 3.4 }) + P('M-9,-40L-6,-35L-1,-38Z', '#fff', { w: 2.2 }))
    + P(ravi ? 'M36,-44C40,-60 44,-62 50,-68' : 'M34,-34C40,-34 42,-30 44,-28', V, { w: 4 }) + (ravi ? P(circ(52, -74, 7.5), V, { w: 3.5 }) + P(circ(56, -92, 11), '#FFC933', { w: 3.5 }) + Lg('M56,-97V-87', I, 3.4) : P('M38,-24C28,-4 34,6 52,6C70,6 74,-6 64,-24Z', '#C08A4A') + P('M40,-25H63L67,-34C58,-29 46,-29 36,-34Z', '#C08A4A', { w: 3.4 }) + Lg('M40,-25H63', '#C5341F', 3.6) + P(circ(51, -8, 8), '#FFC933', { w: 3 }) + Lg('M51,-11V-5', I, 2.8) + P(circ(43, -30, 7), V, { w: 3.5 }))
    + (ravi ? P('M-60,-22C-70,-2 -64,8 -46,8C-28,8 -24,-4 -34,-22Z', '#C08A4A') + P('M-58,-23H-35L-31,-32C-40,-27 -52,-27 -62,-32Z', '#C08A4A', { w: 3.4 }) + Lg('M-58,-23H-35', '#C5341F', 3.6) + P(circ(-47, -6, 8), '#FFC933', { w: 3 }) + Lg('M-47,-9V-3', I, 2.8) + P(circ(-39, -28, 7), V, { w: 3.5 }) : P(circ(-36, -28, 7), V, { w: 3.5 }));
};
