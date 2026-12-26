// La taverne du joueur, brûlée par Pyrus : la ruine, douze travaux, puis des étages sans fin.
import { TRAVAUX } from '@pw/engine';
const K = '#3A2010', BOIS = '#A8643A', BOIS2 = '#8A5230', MUR = '#F3E3BC', PIERRE = '#C3BCA4', ROUGE = '#A32815', OR = '#F2C54B', VERT = '#6E9A4C', BLEU = '#27509F', SUIE = '#5B4A44', NUIT = '#3B2E33', CREME = '#FFFBEF';
const T = (d: string, f: string, w = 3) => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, Li = (d: string, c = K, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, F = (d: string, f: string, o = 1) => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const at = (x: number, y: number, s: number, b: string, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${s})">${b}</g>`, rep = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const texte = (x: number, y: number, t: string, s: number, c = K, r = 0) => `<text x="${x}" y="${y}" font-family="'Grenze Gotisch',serif" font-weight="800" font-size="${s}" fill="${c}" text-anchor="middle"${r ? ` transform="rotate(${r} ${x} ${y})"` : ''}>${t}</text>`;
const fumee = (x: number, y: number, c = '#EDE3CF') => T(`M${x - 5},${y}C${x - 20},${y - 8} ${x - 14},${y - 24} ${x - 2},${y - 22}C${x - 4},${y - 38} ${x + 20},${y - 40} ${x + 20},${y - 26}C${x + 32},${y - 22} ${x + 24},${y - 6} ${x + 10},${y - 9}C${x + 8},${y - 2} ${x},${y + 2} ${x - 5},${y}Z`, c, 2.6);
/** Une fenêtre à croisillons, éteinte ou allumée, ronde ou pointue */
const fen = (x: number, y: number, lum: boolean, k = 0) => (k % 3 === 1 ? T(`M${x - 11},${y + 13}V${y - 4}C${x - 11},${y - 20} ${x + 11},${y - 20} ${x + 11},${y - 4}V${y + 13}Z`, lum ? '#FFD978' : NUIT) : k % 3 === 2 ? `<circle cx="${x}" cy="${y}" r="13" fill="${lum ? '#FFD978' : NUIT}" stroke="${K}" stroke-width="3"/>` : T(`M${x - 11},${y - 13}H${x + 11}V${y + 13}H${x - 11}Z`, lum ? '#FFD978' : NUIT)) + (lum ? Li(`M${x},${y - 12}V${y + 12}M${x - 11},${y}H${x + 11}`, K, 2.2) : '');
const herbe = (x: number, y: number) => Li(`M${x},${y}l-4,-8M${x},${y}v-10M${x},${y}l4,-8`, '#5C7F3A', 2.4);
const citrouille = (x: number, y: number, s = 1) => at(x, y, s, T('M0,0C-16,0 -18,-20 -6,-20C-2,-23 2,-23 6,-20C18,-20 16,0 0,0Z', '#E98A3A', 2.8) + Li('M-5,-18C-9,-12 -8,-5 -5,-1M5,-18C9,-12 8,-5 5,-1', K, 1.8) + Li('M0,-21l3,-7', '#5C7F3A', 4));
const tonneau = (x: number, y: number, s = 1) => at(x, y, s, T('M-12,0C-17,-12 -17,-20 -12,-32H12C17,-20 17,-12 12,0Z', BOIS) + Li('M-15,-9H15M-15,-23H15', K, 2.6));
const poule = (x: number, y: number, s: number, c = OR) => at(x, y, s, T('M-20,-8C-26,-24 -18,-26 -14,-20C-8,-16 2,-18 6,-26C6,-38 20,-40 22,-28L30,-24L22,-21C24,-4 10,4 -2,4C-12,4 -18,0 -20,-8Z', c) + T('M9,-35C6,-44 13,-43 14,-39C16,-46 22,-43 19,-36Z', ROUGE, 2.4) + `<circle cx="15" cy="-28" r="2.200" fill="${K}"/>` + Li('M-10,-9C-6,-2 4,-3 7,-11', K, 2.4) + Li('M-2,4v9M6,3v9', K, 2.6));
const etageMur = ['#F3E3BC', '#E3C9A0', '#D9DDC0', '#E9D3C4', '#CFDCE2', '#F0DFA0'];
/** Un étage : pans de bois, deux fenêtres, et parfois un détail */
function etage(i: number, y: number): string {
  const d = [Li('M-60,0L-34,-40M60,0L34,-40', BOIS2, 6), Li('M-10,-40V0M10,-40V0', BOIS2, 5), Li('M-76,-20H76', BOIS2, 5), ''][i % 4], w = i % 5 === 4 ? T('M-22,2V-12H22V2Z', BOIS, 2.6) + Li('M-14,2V-12M-5,2V-12M5,2V-12M14,2V-12', K, 2) : '', l = i % 7 === 3 ? Li('M84,-34C112,-40 124,-26 120,-14', K, 2.6) + rep(3, (n) => T(`M${95 + n * 9},${-37 + n * 4}v12h7v-12Z`, [ROUGE, CREME, BLEU][n], 1.8)) : i % 7 === 6 ? T('M-84,-6H-104V-12H-84Z', BOIS2, 2.4) + at(-96, -12, .62, poule(0, -12, 1, CREME)) : '';
  return `<g transform="translate(0 ${y})">${T('M-82,2V-40H82V2Z', etageMur[i % 6])}${d}${fen(-44, -19, i % 3 !== 1, i)}${fen(44, -19, true, i)}${i % 2 ? fen(0, -19, i % 4 === 1, i + 1) : ''}${w}${l}${T('M-88,5V-1H88V5Z', BOIS2, 2.6)}</g>`;
}
/** Étages montrés : au-delà, le reste se perd dans un nuage */
const VUS = 7, H = 41;
export const hautTaverne = (n: number): number => Math.min(VUS, Math.max(0, n - TRAVAUX.length)) * H + (n - TRAVAUX.length > VUS ? 26 : 0);
/** Dessin complet. `n` : travaux finis */
export function taverne(n: number, cls = ''): string {
  const a = (k: number) => n >= k, et = Math.max(0, n - TRAVAUX.length), vu = Math.min(VUS, et), cache = et > VUS, h = hautTaverne(n), y0 = -88 - h, ciel = a(1) ? '#F1DFB0' : '#D8C3A6'; let s = '';
  s += F(`M-200,${-216 - h}H220V34H-200Z`, ciel) + T('M-210,-28C-160,-66 -112,-62 -84,-46C-40,-72 20,-74 64,-48C100,-70 170,-66 230,-34V40H-210Z', a(9) ? '#B9C27C' : '#BDB287', 2.6) + F('M-210,-5C-120,-16 -40,-10 20,-12C90,-16 150,-8 230,-10V40H-210Z', a(1) ? '#D9CB8C' : '#A99A7C') + Li('M-210,-5C-120,-16 -40,-10 20,-12C90,-16 150,-8 230,-10', K, 2.6);
  // écurie, à gauche
  if (a(8)) s += T('M-164,-2V-50H-92V-2Z', '#D9B98A') + T('M-172,-46L-128,-84L-84,-46Z', BOIS2) + T('M-150,-2V-34H-108V-2Z', NUIT) + T('M-150,-2V-17H-108V-2Z', BOIS) + Li('M-146,-9H-112', K, 2.4) + at(-130, -18, .62, T('M-14,4V-16C-16,-34 0,-40 10,-34L26,-22C30,-14 22,-8 16,-12L6,-14L10,4Z', '#C98A4C') + T('M-14,-6C-24,-22 -12,-42 4,-38C-4,-30 -8,-16 -8,-4Z', K, 2) + `<circle cx="7" cy="-25" r="2.600" fill="${K}"/>`) + F('M-104,-4C-100,-14 -90,-14 -86,-4Z', '#E2C35A') + Li('M-104,-4C-100,-14 -90,-14 -86,-4M-98,-8l3,-6M-92,-8l-2,-6', K, 2);
  // la maison
  if (!a(2)) { // murs brûlés
    s += T('M-84,0V-52L-70,-46L-62,-66L-50,-50L-38,-56V0Z', SUIE) + T('M38,0V-34L50,-40L58,-26L68,-60L84,-48V0Z', SUIE) + T('M-40,0V-14L-20,-20L-4,-10L16,-18L40,-12V0Z', SUIE) + Li('M-74,-20H-60M-52,-34H-44M54,-14H66M66,-34H76M-12,-5H4', '#2F2628', 2.4) + T('M-30,-4L22,-82L31,-77L-18,-2Z', NUIT) + T('M-66,-60L30,-40L28,-32L-68,-51Z', NUIT);
    if (!a(1)) s += T('M-34,2C-26,-14 -8,-16 2,-8C12,-18 30,-12 34,2Z', '#8C8078') + T('M-128,2C-120,-10 -104,-10 -98,2ZM94,3C102,-8 118,-8 126,3Z', '#8C8078', 2.6) + rep(3, (i) => at(-20 + i * 19, -8 - i % 2 * 3, .5 + i % 2 * .18, T('M0,-24C8,-14 10,-4 0,0C-10,-4 -6,-12 -3,-14C-3,-18 -2,-20 0,-24Z', '#FF6B2C', 4) + F('M0,-12C5,-7 4,-2 0,-1C-5,-2 -3,-7 0,-12Z', '#FFE05C'))) + at(-52, -70, 1.15, fumee(0, 0, '#9C8F88')) + at(44, -64, .9, fumee(0, 0, '#B4A79C'));
    else s += T('M-22,2C-16,-10 0,-12 8,2Z', '#8C8078', 2.6) + Li('M26,2L46,-46', K, 7) + Li('M26,2L46,-46', BOIS, 3.4) + T('M20,6L15,-10L34,-3L36,9Z', '#E2C35A', 2.6) + herbe(-116, 2) + herbe(112, 4);
    s += T('M100,4V-26H106V4Z', BOIS2, 2.6) + T('M74,-26V-50H134V-26Z', MUR, 2.8) + texte(104, -39, 'Pardon.', 15, ROUGE, -2) + texte(104, -29, 'Pyrus', 11, K, -2);
  } else {
    s += T('M-84,2V-86H84V2Z', MUR) + T('M-84,2V-16H84V2Z', PIERRE) + Li('M-62,2V-7M-40,-7V-16M-18,2V-7M22,-7V-16M46,2V-7M66,-7V-16M-84,-7H-26M26,-7H84', '#8F8870', 2) + Li('M-81,-86V-18M81,-86V-18M-81,-52H-26M26,-52H81M-81,-20L-58,-50M81,-20L58,-50', BOIS2, 6) + Li('M-84,-86H84', K, 3);
    if (!a(4)) s += T('M-19,2V-44H19V2Z', NUIT);
    if (!a(5)) s += T('M-66,-44H-44V-24H-66ZM44,-44H66V-24H44Z', NUIT) + (a(3) ? Li('M-70,-40L-40,-28M-70,-27L-40,-41M40,-40L70,-28', BOIS, 6) : '');
    else s += fen(-55, -34, true, 1) + fen(55, -34, true, 1) + [-55, 55].map((x) => T(`M${x - 17},-19H${x + 17}V-10H${x - 17}Z`, BOIS, 2.4) + rep(4, (i) => `<circle cx="${x - 12 + i * 8}" cy="-21" r="4" fill="${[ROUGE, OR, '#E2A48F', ROUGE][i]}" stroke="${K}" stroke-width="1.600"/>`)).join('');
    // étages
    for (let i = 0; i < vu; i++) s += etage(cache ? et - vu + i : i, -88 - i * H - (cache && i >= 2 ? 26 : 0));
    if (cache) s += T(`M-108,${-88 - H * 2 + 4}C-126,${-88 - H * 2 - 12} -104,${-88 - H * 2 - 36} -80,${-88 - H * 2 - 26}C-62,${-88 - H * 2 - 44} -26,${-88 - H * 2 - 40} -14,${-88 - H * 2 - 27}C6,${-88 - H * 2 - 44} 40,${-88 - H * 2 - 40} 50,${-88 - H * 2 - 26}C76,${-88 - H * 2 - 42} 118,${-88 - H * 2 - 26} 106,${-88 - H * 2 + 4}C80,${-88 - H * 2 + 14} -80,${-88 - H * 2 + 14} -108,${-88 - H * 2 + 4}Z`, CREME) + texte(0, -88 - H * 2 - 6, `Et encore ${et - vu} étage${et - vu > 1 ? 's' : ''}`, 19);
    // cheminée puis toit
    if (a(7)) s += T(`M38,${y0 + 4}V${y0 - 58}H58V${y0 + 4}Z`, PIERRE) + T(`M34,${y0 - 58}V${y0 - 67}H62V${y0 - 58}Z`, '#A99C7C') + fumee(46, y0 - 72) + at(66, y0 - 104, .7, fumee(0, 0));
    if (a(3)) s += T(`M-100,${y0 + 6}L-58,${y0 - 62}H58L100,${y0 + 6}Z`, ROUGE) + Li(`M-84,${y0 - 14}H84M-72,${y0 - 34}H72`, '#6E1A0E', 2.4) + Li(rep(9, (i) => `M${-72 + i * 18},${y0 - 14}v18`) + rep(7, (i) => `M${-54 + i * 18},${y0 - 34}v18`) + rep(5, (i) => `M${-36 + i * 18},${y0 - 60}v24`), '#6E1A0E', 2) + T(`M-104,${y0 + 9}V${y0 + 2}H104V${y0 + 9}Z`, BOIS2, 2.6) + (a(4) ? '' : T(`M-46,${y0 - 44}L-22,${y0 - 50}L-16,${y0 - 26}L-42,${y0 - 22}Z`, BLEU, 2.6) + Li(`M-42,${y0 - 40}l4,3M-26,${y0 - 44}l3,4M-22,${y0 - 30}l3,2`, CREME, 2));
    else s += Li(`M-80,-86L-52,-138M80,-86L52,-138M-52,-138H52M-30,-86V-138M30,-86V-138M0,-86V-138`, K, 9) + Li(`M-80,-86L-52,-138M80,-86L52,-138M-52,-138H52M-30,-86V-138M30,-86V-138M0,-86V-138`, BOIS, 4.4);
    if (a(7)) s += T(`M-16,${y0 - 16}V${y0 - 40}L0,${y0 - 54}L16,${y0 - 40}V${y0 - 16}Z`, MUR, 2.8) + fen(0, y0 - 29, true, 2).replace('r="13"', 'r="8"').replace(/M0,.*?"/, `M0,${y0 - 37}V${y0 - 21}M-8,${y0 - 29}H8"`);
    if (a(4)) s += T('M-20,2V-40C-20,-60 20,-60 20,-40V2Z', BOIS) + Li('M-8,2V-52M6,2V-52', K, 2.2) + `<circle cx="13" cy="-22" r="3" fill="${OR}" stroke="${K}" stroke-width="2"/>` + Li('M84,-74H122', K, 7) + Li('M84,-74H122', BOIS, 3.4) + Li('M96,-73v9M118,-73v9', K, 2.4) + T('M86,-64H130V-32C118,-24 98,-24 86,-32Z', CREME, 3) + poule(105, -44, .62);
  }
  // tables et tonneaux
  if (a(6)) s += tonneau(-104, 6, .86) + tonneau(-120, 10, .86) + at(128, 26, .92, T('M-28,-20H28V-14H-28Z', BOIS, 2.8) + Li('M-20,-14L-24,2M20,-14L24,2', K, 5) + T('M-12,-20V-34H0V-20Z', OR, 2.4) + T('M-14,-33C-14,-40 -2,-41 2,-33Z', CREME, 2.2) + T('M10,-20C8,-28 22,-28 20,-20Z', '#C98A4C', 2.2)) + at(88, 28, .95, T('M-9,-12H9V-7H-9Z', BOIS, 2.4) + Li('M-6,-7L-8,3M6,-7L8,3', K, 4));
  if (a(9)) s += T('M-166,30C-166,16 -92,14 -84,28Z', '#7A5233', 2.6) + citrouille(-150, 24, .72) + citrouille(-124, 22, .9) + citrouille(-100, 25, .66) + rep(3, (i) => herbe(-140 + i * 24, 30));
  if (a(10)) s += at(184, -4, 1, T('M-26,4V-8H26V4Z', BOIS) + T('M-26,-8V-58H26V-8Z', BLEU, 2.8) + T('M-30,-54V-66H30V-54C22,-46 16,-46 10,-54C4,-46 -4,-46 -10,-54C-16,-46 -22,-46 -30,-54Z', ROUGE, 2.8) + T('M-3,-12V-26C-14,-28 -12,-40 -2,-38C-2,-44 8,-46 8,-38C16,-36 14,-26 4,-26V-12Z', BOIS, 2.6) + Li('M3,-40L10,-52', K, 4)) ;
  if (a(11)) s += T('M-80,33V17H-20V33Z', PIERRE, 2.8) + poule(-52, 9, .94) + texte(-50, 29.5, 'En retard', 12.5, K);
  if (a(12)) { // guirlandes et drapeaux
    s += Li(`M0,${y0 - 62}V${y0 - 100}`, K, 5) + T(`M2,${y0 - 100}C18,${y0 - 106} 26,${y0 - 94} 44,${y0 - 100}L36,${y0 - 90}L44,${y0 - 80}C26,${y0 - 74} 18,${y0 - 86} 2,${y0 - 80}Z`, OR, 2.8) + Li('M-92,-72C-60,-56 -28,-56 0,-70C28,-56 60,-56 92,-72', K, 2) + rep(9, (i) => { const x = -80 + i * 20, y = -61 - (i === 4 ? 8 : i % 4 === 0 ? 4 : i === 3 || i === 5 ? 3 : 0); return T(`M${x - 5},${y}H${x + 5}L${x},${y + 10}Z`, [ROUGE, OR, BLEU, VERT][i % 4], 1.6); });
  }
  return `<svg viewBox="-200 ${-216 - h} 420 ${250 + h}" aria-hidden="true" class="${cls}">${s}</svg>`;
}
