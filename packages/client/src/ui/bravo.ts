// La fin de l'aventure : « Party Wipe », où une plume raye « Wipe » et écrit « Bravo ! ». Toutes les cartes vues d'en haut, et ce qu'il reste à faire.
import { HERO_IDS, MAX_CRAN, ORDRE, REGIONS, type MobId, type RegionId, type Result } from '@pw/engine';
import * as A from '../art/art';
import type { Livre } from './bestiaire';
import { h } from './dom';
/** Celui qu'il faut avoir battu pour dire qu'une carte est finie */
export const CHEFS: Record<RegionId, MobId> = { plaine: 'maitre', montagne: 'enrhume', trone: 'lichen', village: 'garou', convoi: 'barriere', archives: 'auteur', bois: 'eteignoir', sommet: 'papy' };
/** Cartes finies, avec ce que cette partie vient d'ajouter */
export const finies = (livre: Livre | undefined, r: Result): Set<RegionId> => new Set(ORDRE.filter((z) => z === 'sommet' || ((livre?.[CHEFS[z] as never] as number[] | undefined)?.[0] ?? 0) + (r.betes?.[CHEFS[z] as never] ?? 0) > 0));
export interface Reste { heros: number; cartes: number; crans: number }
export const reste = (heros: number, crans: number, f: Set<RegionId>): Reste => ({ heros: Math.max(0, HERO_IDS.length - heros), cartes: ORDRE.filter((z) => !f.has(z)).length, crans: Math.max(0, MAX_CRAN - crans) });
/** « Il te reste 14 héros à trouver, 3 cartes à finir et 6 crans à ouvrir. » */
export function phraseReste(q: Reste): string {
  const l = [q.heros ? `${q.heros} héros à trouver` : '', q.cartes ? `${q.cartes} ${q.cartes > 1 ? 'cartes' : 'carte'} à finir` : '', q.crans ? `${q.crans} ${q.crans > 1 ? 'crans' : 'cran'} à ouvrir` : ''].filter(Boolean); if (!l.length) return 'Il ne te reste rien à trouver. À nous, si.';
  return `Il te reste ${l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0]}.`;
}
// ---------- le titre : la plume raye, puis écrit
const PLUME = `<svg class="bvpl" viewBox="-8 -76 74 82" aria-hidden="true"><path d="M0,0C8,-20 14,-34 24,-48C36,-64 52,-72 60,-70C62,-58 54,-38 40,-26C28,-16 16,-12 8,-10Z" fill="#FFFDF5" stroke="${A.K}" stroke-width="4" stroke-linejoin="round"/><path d="M0,0C12,-22 28,-44 50,-62M22,-28L36,-28M30,-38L44,-40" fill="none" stroke="${A.K}" stroke-width="3" stroke-linecap="round"/></svg>`;
export const titreBravo = (): HTMLElement => h('h1.wtitle.bv', { 'aria-label': 'Bravo !' }, h('span.bva', { 'aria-hidden': 'true' }, 'Party ', h('i', null, 'Wipe', h('span.bvr', { html: `<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M6,38C40,20 74,44 106,28C136,14 160,40 194,20" fill="none" stroke="${A.K}" stroke-width="9" stroke-linecap="round"/></svg>` }))), h('span.bvb', { 'aria-hidden': 'true' }, 'Bravo !'), h('span.bvp', { 'aria-hidden': 'true', html: PLUME }));
// ---------- le paysage
const T = (d: string, f: string, w = 3) => `<path d="${d}" fill="${f}" stroke="${A.K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, nuage = (x: number, y: number, s: number, o = .94) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-34,10C-48,8 -46,-10 -30,-10C-28,-26 -4,-28 2,-16C14,-24 32,-16 28,-4C42,-4 42,12 28,12Z" fill="#FFFDF5" opacity="${o}"/>`;
const ROND = 28, PLACES: [number, number][] = [[44, 100], [110, 84], [176, 78], [242, 84], [308, 100], [78, 158], [274, 158]];
/** Du haut du sommet : chaque carte dans un rond, dans la brume tant qu'elle n'est pas finie. Devant, l'équipe, et lui qui dort. */
export function dessinBravo(all: Result[], f: Set<RegionId>, vue = '0 0 350 330', taille = ''): string {
  const eq = all.flatMap((r) => r.team.map((id) => ({ id, epi: !!r.epi?.includes(id) }))).slice(0, 6), P = [[58, 306], [292, 306], [242, 316], [18, 318], [334, 318], [104, 324]];
  const carte = (z: RegionId, i: number) => { const [x, y] = PLACES[i], fini = f.has(z), dedans = A.paysage(z).replace(/^<svg[^>]*>|<\/svg>$/g, ''); return `<g transform="translate(${x} ${y})"><circle r="${ROND + 4}" fill="${A.K}"/><g clip-path="url(#bvc)"><g transform="scale(.56) translate(-110 -52)">${dedans}</g>${fini ? '' : `<rect x="-34" y="-34" width="68" height="68" fill="#E9EEF2" opacity=".5"/>${nuage(-12, -12, .7, .8)}${nuage(12, 17, .75, .85)}`}</g><circle r="${ROND + 1}" fill="none" stroke="${fini ? '#F2C54B' : '#B9C4CE'}" stroke-width="4"/>${fini ? `<g transform="translate(20 -20)"><circle r="9.500" fill="#4FA62E" stroke="${A.K}" stroke-width="2.600"/><path d="M-4,0L-1,4L5,-4" fill="none" stroke="#FFFDF5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}</g>`; };
  return `<svg viewBox="${vue}"${taille}><defs><clipPath id="bvc"><circle r="${ROND}"/></clipPath></defs><path d="M-110,-20H470V340H-110Z" fill="#F7CF8E"/><circle cx="176" cy="60" r="112" fill="#FCE3AC"/><circle cx="176" cy="60" r="74" fill="#FFF3CF"/>`
    // au loin, d'autres montagnes : on ne sait pas encore
    + `<g opacity=".55">${T('M-110,58L-60,14L-30,40L6,-2L40,38L70,18L100,48L150,10L186,46L216,20L252,44L290,-4L328,40L362,12L400,44L470,24V130H-110Z', '#C3B4C9', 2.6)}</g>${T('M289,-6V-28L306,-22L289,-15', '#C5341F', 2.4)}<text x="6" y="24" text-anchor="middle" font-size="20" font-weight="700" fill="${A.K}" opacity=".6">?</text><text x="150" y="36" text-anchor="middle" font-size="18" font-weight="700" fill="${A.K}" opacity=".6">?</text>${nuage(66, 42, 1, .8)}${nuage(228, 36, 1.2, .8)}${nuage(330, 46, .9, .8)}${nuage(-40, 50, 1.2, .8)}`
    + T('M-110,108C-40,72 30,96 90,84C160,70 230,72 280,86C340,98 400,82 470,108V340H-110Z', '#B9C27C', 2.6) + `<path d="M44,100L110,84L176,78L242,84L308,100L274,158M44,100L78,158C116,196 176,186 214,214" fill="none" stroke="#F4E6C2" stroke-width="9" stroke-linecap="round"/>`
    + ORDRE.filter((z) => z !== 'sommet').map(carte).join('') + T('M-110,250C-40,214 20,232 70,214C120,196 230,194 282,214C330,232 400,216 470,250V360H-110Z', '#A98C7A') + `<path d="M-110,262C-40,228 20,244 74,226C124,208 226,206 278,226C330,244 400,230 470,262V360H-110Z" fill="#E6BD6C"/>` + [[20, 262], [96, 246], [150, 300], [206, 298], [262, 250], [334, 266], [44, 288], [306, 286], [176, 318]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#F2C54B" stroke="${A.K}" stroke-width="1.600"/>`).join('')
    + `<g transform="translate(180 284) scale(.62)">${A.border(A.papyBody('papydort'), 'neutre', .6)}</g><g font-size="17" font-weight="700" fill="${A.K}"><text class="bvz" x="126" y="197">z</text><text class="bvz" x="141" y="183" style="animation-delay:.3s">z</text><text class="bvz" x="157" y="167" style="animation-delay:.6s">z</text></g>`
    + eq.map((x, i) => `<g class="bob" style="animation-delay:${i * -.17}s"><g transform="translate(${P[i][0]} ${P[i][1]}) scale(.56)">${A.border(A.heroBody(x.id, x.epi ? ['epi'] : []), 'moi')}</g></g>`).join('') + '</svg>';
}
/** « C'était l'aventure. La première. » Puis merci. */
export const suiteBravo = (q: Reste): HTMLElement => h('section.wcard.bvs', null, h('p.bvl', null, phraseReste(q)), h('p.bvf', null, 'C’était l’aventure. La première.'), h('p.wsmall', null, 'Merci à celles et ceux qui ont joué quand rien ne marchait encore. Les rayures sont d’origine.'));
export const nomFin = REGIONS.sommet.nom;
