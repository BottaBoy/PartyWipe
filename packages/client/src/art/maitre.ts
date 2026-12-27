// Le Maître du Donjon : roux, barbu, et bien caché. Son paravent reprend le violet et l'or de Sire Aubergine. Celui qui le joue choisit sa tenue et celle du paravent.
import { TENUE_BASE, tenueSure } from '@pw/engine';
import { L, P, circ, g } from './figures.js';
import { oeil, ombre } from './monstres';
const I = '#2B1840', OR = '#E0AC34', OR2 = '#FFE05C', PEAU = '#FFD3A8';
/** Poils : couleur, reflet, ombre. Robe : couleur, plis. Paravent : panneau, clair, foncé, côtés. */
const POILS = [['#D9622B', '#F08A45', '#A8431A'], ['#7A4A26', '#A06E42', '#4E2C14'], ['#E3B23C', '#F6D777', '#B07E1C'], ['#E4E4E0', '#FFFFFF', '#A4A6A2'], ['#3F3A46', '#665F72', '#211D27'], ['#3F7FC4', '#7AB2EA', '#275489']], ROBES = [['#2E6B4F', '#3F8A68'], ['#2F5DA8', '#5385D3'], ['#A93226', '#D35A4B'], ['#C28A1E', '#E6B544'], ['#3B3542', '#5F576B'], ['#C25B86', '#E58CB0']], PARAVENTS = [['#6B3FA0', '#8E62C8', '#4B2B78', '#5E3691'], ['#2F4A8C', '#5577C4', '#1F3163', '#28407A'], ['#9A2F3E', '#C95A66', '#6B1B2A', '#86283A'], ['#2F6F52', '#54A07A', '#1D4A37', '#286047'], ['#4A4650', '#77717F', '#2E2B34', '#403C47'], ['#E9D6A8', '#C99A4A', '#CDB07A', '#DCC48E']];
/** La tenue en cours de dessin. habille() la change avant chaque dessin. */
let [ROUX, ROUX2, ROUX3] = POILS[0], [ROBE, ROBE2] = ROBES[0], [V, V2, V3, V4] = PARAVENTS[0], BARBE = 0, YEUX = 0, TETE = 0, MOTIF = 0;
const habille = (t?: string): void => { const [b, p, y, k, r, v, m] = [...tenueSure(t)].map(Number); [ROUX, ROUX2, ROUX3] = POILS[p]; [ROBE, ROBE2] = ROBES[r]; [V, V2, V3, V4] = PARAVENTS[v]; BARBE = b; YEUX = y; TETE = k; MOTIF = m; };
const F = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`, pt = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const tige = (d: string, c: string, w = 6) => L(d, I, w + 6) + L(d, c, w), poing = (x: number, y: number, r: number) => P(circ(x, y, r), PEAU, { w: 4 });
const miroir = (s: string) => s + g('scale(-1 1)', s);
/** Dé à vingt faces */
export const de20 = (r: number, c = '#C5341F', c2 = '#E0705A'): string => { const p = [0, 1, 2, 3, 4, 5].map((i) => [Math.sin(i * 1.0472) * r, -Math.cos(i * 1.0472) * r].map((v) => Math.round(v * 10) / 10)), t = r * .56, T = [[0, -t], [t * .87, t * .5], [-t * .87, t * .5]].map((q) => q.map((v) => Math.round(v * 10) / 10)), M = (l: number[][]) => `M${l.map((q) => q.join(',')).join('L')}Z`; return P(M(p), c, { w: Math.max(2.4, r * .16) }) + F(M(T), c2) + L(M(T) + [[0, 0], [0, 1], [0, 5], [1, 1], [1, 2], [1, 3], [2, 3], [2, 4], [2, 5]].map(([a, b]) => `M${T[a].join(',')}L${p[b].join(',')}`).join(''), I, Math.max(1.4, r * .08)); };
const lys = (x: number, y: number, s: number) => g(`translate(${x} ${y}) scale(${s})`, F('M0,-14C6,-7 6,-1 2,5H-2C-6,-1 -6,-7 0,-14ZM-3,5C-14,6 -16,-5 -9,-7C-11,-2 -6,-1 -3,2ZM3,5C14,6 16,-5 9,-7C11,-2 6,-1 3,2ZM-6,6H6V9H-6ZM-3,9H3L0,16Z', OR));
/** Rinceau doré, d'un côté : une tige qui s'enroule, trois feuilles et une perle */
const rinceau = (): string => L('M0,-2C-4,-14 -15,-12 -15,-22C-15,-30 -5,-30 -6,-23C-6,-19 -11,-20 -10,-23', OR, 2.4) + F('M-4,-10C-10,-12 -13,-7 -11,-3C-7,-3 -4,-6 -4,-10ZM-14,-17C-20,-17 -21,-11 -18,-8C-14,-9 -13,-13 -14,-17Z', V2) + pt(-8.500, -34, 2, OR2);
/** Le médaillon du paravent */
const MOTIFS: (() => string)[] = [
  () => de20(12.5),
  () => P('M-10,-2C-11,-15 11,-15 10,-2C10,3 7,4 6,9H-6C-7,4 -10,3 -10,-2Z', '#FFF6E3', { w: 2.8 }) + pt(-4.200, -2.500, 2.900, I) + pt(4.200, -2.500, 2.900, I) + L('M-2,5V9M2,5V9', I, 1.8),
  () => P('M0,-13L3.700,-4.400L13,-3.600L6,2.500L8,11.500L0,6.800L-8,11.500L-6,2.500L-13,-3.600L-3.700,-4.400Z', OR2, { w: 2.8 }),
  () => P('M-13,0C-7,-10 7,-10 13,0C7,10 -7,10 -13,0Z', '#FFF6E3', { w: 2.8 }) + pt(0, 0, 5.4, '#3F8A68') + pt(0, 0, 2.6, I),
  () => P('M0,12C-13,6 -11,-6 0,-6C11,-6 13,6 0,12Z', '#F4E3EC', { w: 2.8 }) + F('M-9,-1C-8,-6 8,-6 9,-1C4,1 -4,1 -9,-1Z', '#C25B9A') + L('M0,-6C-1,-10 -5,-12 -7,-12M0,-6C1,-10 5,-12 7,-12M0,-6V-13', '#5FA03A', 2.6),
  () => [35, -35].map((a) => g(`rotate(${a})`, P('M-1.900,-14H1.900V6H-1.900Z', '#DDE6EC', { w: 2.2 }) + P('M-5,5H5V8H-5Z', OR, { w: 2 }) + L('M0,8V13', I, 3.4))).join(''),
];
/** Panneaux du paravent, dessinés à plat : le milieu, puis un côté */
const milieu = (): string => P('M-30,7V-104C-30,-112 -18,-111 -13,-119Q0,-134 13,-119C18,-111 30,-112 30,-104V7Z', V) + F('M-23,-1V-101C-22,-106 -12,-106 -8,-112Q0,-121 8,-112C12,-106 22,-106 23,-101V-1Z', V3) + L('M-23,-1V-101C-22,-106 -12,-106 -8,-112Q0,-121 8,-112C12,-106 22,-106 23,-101V-1Z', OR, 3)
  + lys(0, -92, .92) + P(circ(0, -57, 19.5), OR, { w: 3 }) + F(circ(0, -57, 15.5), V) + g('translate(0 -57)', MOTIFS[MOTIF]()) + miroir(g('translate(0 -5)', rinceau())) + pt(0, -8, 2.6, OR2) + miroir(pt(-16, -74, 2, OR2) + pt(-17, -42, 2, OR2)) + P(circ(0, -131, 5.5), OR, { w: 3 }) + pt(-1.5, -133, 1.6, '#fff');
const cote = (): string => P('M-82,-5V-94C-82,-103 -71,-103 -66,-111Q-56,-125 -46,-111C-41,-104 -30,-106 -30,-99V7Z', V4) + F('M-75,-10V-91C-74,-96 -66,-97 -61,-104Q-56,-111 -51,-104C-47,-98 -38,-99 -37,-95V-3Z', V3) + L('M-75,-10V-91C-74,-96 -66,-97 -61,-104Q-56,-111 -51,-104C-47,-98 -38,-99 -37,-95V-3Z', OR, 2.8)
  + lys(-56, -84, .74) + F('M-56,-68L-47,-54L-56,-40L-65,-54Z', V2) + L('M-56,-68L-47,-54L-56,-40L-65,-54Z', OR, 2.4) + F('M-56,-60L-52,-54L-56,-48L-60,-54Z', OR2) + g('translate(-56 -8) scale(.86)', miroir(rinceau())) + pt(-56, -12, 2.2, OR2) + P(circ(-56, -120, 4.5), OR, { w: 2.8 });
const paravent = (): string => miroir(P('M-81,-6H-71L-72,7H-83Z', OR, { w: 3 })) + g('', cote()) + g('scale(-1 1)', cote()) + ombre('M-82,-5V-94L-66,-108C-72,-70 -70,-34 -60,-1Z') + miroir(P('M-35,4H-24L-25,15H-37Z', OR, { w: 3 })) + milieu() + miroir(P(circ(-30, -84, 4), OR, { w: 2.6 }) + P(circ(-30, -20, 4), OR, { w: 2.6 }));
/** Couché par terre, vu de biais */
const couche = (): string => g('translate(0 4) matrix(1.12 0 .22 .24 6 0)', miroir(P('M-81,-6H-71L-72,7H-83Z', OR, { w: 3 })) + g('', cote()) + g('scale(-1 1)', cote()) + milieu());

/** Ce qui pousse au menton. Sans barbe, le menton se voit : la figure descend plus bas. */
const BARBES: (() => string)[] = [
  () => P('M-31,-159C-35,-134 -21,-115 0,-114C21,-115 35,-134 31,-159C27,-148 16,-146 0,-147C-16,-146 -27,-148 -31,-159Z', ROUX) + L('M-22,-134C-20,-127 -16,-122 -11,-119M22,-134C20,-127 16,-122 11,-119M-2,-120V-117', ROUX3, 2.8),
  () => P('M-31,-159C-44,-124 -24,-90 0,-84C24,-90 44,-124 31,-159C27,-148 16,-146 0,-147C-16,-146 -27,-148 -31,-159Z', ROUX) + L('M-24,-130C-23,-116 -17,-104 -9,-97M24,-130C23,-116 17,-104 9,-97M-4,-118V-96M6,-119L4,-94', ROUX3, 3),
  () => P('M-31,-159C-38,-130 -22,-108 0,-107C22,-108 38,-130 31,-159C27,-148 16,-146 0,-147C-16,-146 -27,-148 -31,-159Z', ROUX) + [-11, 11].map((x) => [0, 9, 18].map((d) => P(circ(x + d * x * -.01, -106 + d, 6.8 - d * .1), ROUX, { w: 3 })).join('') + P(circ(x * .82, -80, 4.4), OR, { w: 2.6 })).join('') + L('M-22,-132C-20,-124 -16,-118 -11,-114M22,-132C20,-124 16,-118 11,-114', ROUX3, 2.8),
  () => P('M-12,-124C-13,-111 -5,-103 0,-101C5,-103 13,-111 12,-124C6,-119 -6,-119 -12,-124Z', ROUX) + L('M-3,-115V-107M4,-116L3,-108', ROUX3, 2.4), () => '', () => '',
];
/** Ce qu'il porte sur la tête */
const COIFFES: (() => string)[] = [
  () => g('translate(33 -166) rotate(24)', P('M0,10C-9,-6 -7,-28 6,-42C15,-26 12,-4 4,10Z', '#FFF6E3', { w: 3 }) + L('M2,14L5,-30', I, 2)),
  () => P('M-29,-190C-20,-214 -12,-236 14,-248C10,-230 22,-208 29,-190Z', ROBE) + P('M-49,-186C-34,-200 34,-200 49,-186C34,-176 -34,-176 -49,-186Z', ROBE) + L('M-27,-192C-12,-187 12,-187 27,-192', OR, 4.5) + g('translate(2 -212) scale(.5)', MOTIFS[2]()),
  () => P('M-24,-192L-30,-222L-14,-208L0,-230L14,-208L30,-222L24,-192C10,-187 -10,-187 -24,-192Z', OR) + pt(0, -201, 3.600, '#C5341F') + pt(-14, -199, 2.600, '#5F9BE0') + pt(14, -199, 2.600, '#5F9BE0') + pt(0, -231, 3.400, OR2),
  () => P('M-38,-180C-36,-212 -4,-230 26,-214C48,-204 60,-184 57,-160C50,-170 44,-180 35,-184C12,-192 -16,-190 -38,-180Z', '#BFD8F0') + L('M-12,-214L-6,-190M12,-216L16,-190M34,-208L36,-186', '#7FA6D0', 3) + P('M-42,-176C-28,-190 24,-194 40,-180C42,-172 38,-170 34,-172C16,-182 -18,-180 -36,-168C-42,-168 -44,-172 -42,-176Z', '#FFF6E3', { w: 3.4 }) + P(circ(57, -154, 8), '#FFF6E3', { w: 3.4 }),
  () => miroir(P('M19,-194C34,-198 42,-210 40,-232C56,-214 54,-188 33,-178C28,-182 22,-188 19,-194Z', '#E9D6A8') + L('M36,-198L43,-192M40,-209L48,-204', '#A8875A', 2.6)), () => '',
];
/** Sa tête : tignasse, barbe et moustache, et ce qu'il porte dessus. `gene` : il vient de faire 1 */
const tete = (gene: boolean): string => P('M-40,-140C-56,-164 -46,-196 -22,-200C-12,-214 22,-214 28,-200C50,-198 56,-164 40,-140C34,-128 -34,-128 -40,-140Z', ROUX) + ombre('M-38,-142C-52,-164 -44,-192 -24,-197C-34,-176 -34,-156 -26,-134Z') + P(circ(-30, -158, 6.5), PEAU, { w: 3 }) + P(circ(30, -158, 6.5), PEAU, { w: 3 }) + P(BARBE > 2 ? 'M-29,-158C-31,-190 31,-190 29,-158C30,-105 -30,-105 -29,-158Z' : 'M-29,-158C-31,-190 31,-190 29,-158C29,-128 -29,-128 -29,-158Z', PEAU)
  + (TETE ? '' : COIFFES[0]()) + BARBES[BARBE]()
  + P('M-34,-160C-42,-184 -20,-200 -4,-194C10,-204 42,-192 34,-160C28,-171 20,-176 12,-173C4,-181 -8,-180 -13,-172C-22,-176 -29,-171 -34,-160Z', ROUX) + L('M-24,-182C-18,-188 -12,-189 -6,-187M10,-190C18,-190 24,-185 27,-178M-2,-201C2,-206 8,-207 13,-205', ROUX2, 3.6)
  + (gene ? P(circ(1, -131, 8, 9.5), '#5A1030', { w: 3.4 }) + F(circ(1, -127, 5, 3.6), '#E0705A') : P('M-12,-137C-5,-133 7,-133 15,-139C12,-124 -6,-122 -12,-137Z', '#5A1030', { w: 3.2 }) + F('M-8,-136C-2,-133 6,-133 11,-136L9,-131C4,-129 -3,-129 -6,-131Z', '#fff'))
  + (BARBE === 5 ? '' : P('M0,-148C-7,-155 -21,-152 -27,-141C-18,-138 -7,-138 0,-143C7,-138 18,-138 27,-141C21,-152 7,-155 0,-148Z', ROUX2, { w: 3.6 })) + P('M-3,-160C-9,-148 9,-148 4,-160Z', '#F0A890', { w: 3 })
  + g(gene ? 'rotate(9 0 -164)' : '', (YEUX === 3 ? L('M-32,-176L30,-184', I, 4) + P('M-25,-172C-24,-180 -3,-181 -2,-173C-2,-160 -8,-154 -14,-155C-21,-156 -26,-162 -25,-172Z', '#3B3542', { w: 3 }) : oeil(-13, -165, 9.5, gene ? { px: 0, py: -2 } : { px: 2, py: 2 })) + oeil(14, -165, 9.5, gene ? { px: 0, py: -2 } : { px: 2, py: 2 }) + (YEUX === 1 ? [-13, 14] : YEUX === 2 ? [14] : []).map((x) => L(circ(x, -165, 12), I, 6) + L(circ(x, -165, 12), OR, 2.8)).join('') + (YEUX === 1 ? L('M-1,-166Q0.5,-169 2,-166', I, 5) + L('M-1,-166Q0.5,-169 2,-166', OR, 2.4) : YEUX === 2 ? L('M25,-160C32,-148 34,-134 31,-122', OR, 2.2) : ''))
  + (gene ? L('M-24,-187L-8,-184M26,-187L10,-184', ROUX3, 5.5) + L('M40,-190C46,-182 46,-176 41,-174C36,-176 36,-182 40,-190Z', '#5F9BE0', 3) : L('M-26,-180L-6,-177M27,-187Q17,-190 8,-181', ROUX3, 5.5)) + (TETE ? COIFFES[TETE]() : '');
/** Debout derrière son paravent : on ne voit que la tête, les épaules, et la main qui tient le dé */
const debout = (): string => g('translate(0 -13)', tige('M36,-112C58,-110 64,-126 62,-140', ROBE, 12) + P('M-46,-92C-48,-124 -26,-130 0,-130C26,-130 48,-124 46,-92Z', ROBE) + L('M-34,-116C-24,-112 -14,-111 -6,-112M34,-116C24,-112 14,-111 6,-112', ROBE2, 3.6) + tete(false) + poing(62, -146, 9.5) + g('translate(68 -166) rotate(12)', de20(17)) + poing(56, -152, 6)) + paravent() + P('M-58,-104C-60,-118 -34,-120 -34,-107C-34,-98 -56,-96 -58,-104Z', PEAU, { w: 4 }) + L('M-52,-104V-98M-45,-105V-98M-39,-104V-99', I, 2.6);
/** Le paravent est tombé : dessous, il est en pyjama */
const chute = (): string => { const pan = (s: number) => g(`scale(${s} 1)`, P('M2,-52H34C36,-34 34,-18 31,-8H8C6,-22 2,-34 2,-52Z', '#BFD8F0') + L('M12,-48L14,-12M22,-49L22,-12', '#7FA6D0', 3) + P('M4,-4C4,-16 34,-16 38,-2C38,6 6,7 4,-4Z', '#F2A9B8', { w: 4 }) + P('M20,-13C16,-28 24,-30 26,-14Z', '#F2A9B8', { w: 3 }) + P('M29,-12C30,-27 38,-25 34,-10Z', '#F2A9B8', { w: 3 }) + pt(30, -6, 1.8, I));
  return pan(-1) + pan(1) + P('M-38,-44C-46,-92 -34,-128 0,-130C34,-128 46,-92 38,-44C22,-36 -22,-36 -38,-44Z', ROBE) + ombre('M-36,-46C-43,-90 -34,-118 -20,-125C-28,-96 -28,-66 -22,-40Z') + P('M-9,-128H10L7,-40H-6Z', '#FFF6E3', { w: 3.4 }) + [-108, -88, -68].map((y) => pt(0.5, y, 3, OR)).join('') + L('M-38,-60C-20,-54 20,-54 38,-60', OR, 5) + tete(true)
  + tige('M-36,-108C-58,-112 -66,-126 -64,-144', ROBE, 13) + poing(-64, -150, 10) + L('M-70,-158L-74,-166M-64,-160V-169M-58,-158L-54,-166', I, 7) + L('M-70,-158L-74,-166M-64,-160V-169M-58,-158L-54,-166', PEAU, 3.4) + tige('M36,-108C58,-112 66,-126 64,-144', ROBE, 13) + poing(64, -150, 10) + L('M70,-158L74,-166M64,-160V-169M58,-158L54,-166', I, 7) + L('M70,-158L74,-166M64,-160V-169M58,-158L54,-166', PEAU, 3.4) + g('translate(0 22)', couche()); };
const en = (f: () => string) => (t: string = TENUE_BASE): string => { habille(t); return f(); };
export const MAITRE_ART: Record<string, (t?: string) => string> = { maitre: en(debout), maitrechute: en(chute), paravent: en(paravent) };
export const CADRE_MAITRE: [number, number, number, number] = [-116, -240, 232, 274];
/** Un chapeau pointu, une couronne ou des cornes : il faut plus de place en haut */
export const cadreMaitre = (t: string): [number, number, number, number] => '1234'.includes(t[3]) ? [-116, -276, 232, 310] : CADRE_MAITRE;
