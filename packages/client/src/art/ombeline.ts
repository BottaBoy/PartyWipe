// Ombeline Portée, l'Ombre à son compte : son corps, ce qu'elle porte, sa tenue blanche de plein midi, minuit pile, et ses ombres chinoises.
import { L, P, at, circ, g } from './figures.js';
import { branches } from './cour';
import { cape, eclat, joue, lis, miroir, pt, rep, tige } from './renfort';
const I = '#2B1840', PAGE = '#FFF6E3', OR = '#FFC933', LAITON = '#E6B23E', OMB = '#5B4C94', OMB2 = '#3E3270', CLAIR = '#8B7BC8', JAUNE = '#FFE05C', LIE = '#8E2418', ROSE = '#F08CA8', NOIR = '#2A2230';

/** Sa petite lanterne sourde : c'est elle qui fait voir plus loin */
const lampe = (c = JAUNE) => L('M-9,-20C-9,-34 9,-34 9,-20', I, 7) + L('M-9,-20C-9,-34 9,-34 9,-20', LAITON, 3) + P('M-12,-18H12L9,-24H-9Z', LAITON, { w: 3 }) + P('M-11,-18H11V8H-11Z', c, { w: 3.4 }) + lis('M0,-13C6,-6 6,1 0,5C-6,1 -6,-6 0,-13Z', '#FFFBEF', .95) + L('M0,-18V8', LAITON, 2.4) + P('M-14,8H14V14H-14Z', LAITON, { w: 3 });
/** Deux yeux ronds dans un bout de nuit */
const yeux = (s = 1) => at(0, 0, s, P('M-17,-2C-20,-18 -8,-20 -4,-13C0,-22 16,-20 17,-6C22,4 14,14 4,12C-2,18 -14,14 -14,8C-20,8 -20,2 -17,-2Z', OMB2, { w: 3 }) + P(circ(-6, -2, 6), JAUNE, { w: 2.4 }) + P(circ(8, -2, 6), JAUNE, { w: 2.4 }) + pt(-5, -1, 2.4, I) + pt(9, -1, 2.4, I));
const corps = (): string => P('M-20,-40C-27,-26 -34,-12 -46,1C-38,-3 -33,6 -25,0C-19,-4 -14,6 -6,1C0,-3 6,8 13,1C19,-4 24,6 31,0C37,-5 43,3 51,2C40,-10 33,-26 27,-40Z', OMB) + lis('M-18,-38C-24,-26 -30,-14 -38,-4C-32,-6 -29,1 -23,-3C-20,-14 -16,-28 -9,-38Z', I, .2) + L('M6,-22C8,-14 12,-8 18,-4M-6,-20C-7,-14 -9,-10 -12,-6', CLAIR, 3)
  + P('M-19,-27C-6,-22 14,-22 28,-27L29,-21C14,-15 -6,-15 -21,-21Z', LAITON, { w: 2.8 }) + P(circ(4, -20, 5), OR, { w: 2.6 })
  + tige('M-16,-36C-28,-34 -34,-28 -36,-20', OMB, 8) + P(circ(-36, -18, 6.5), OMB, { w: 3.2 })
  + P('M-21,-64C-23,-70 -26,-88 -34,-102C-20,-99 -10,-92 -5,-84C0,-86 8,-86 13,-84C18,-93 28,-101 41,-105C33,-90 30,-72 29,-62C29,-44 19,-35 4,-35C-12,-35 -21,-45 -21,-64Z', OMB) + lis('M-19,-62C-21,-70 -24,-84 -29,-97C-22,-94 -14,-88 -9,-82C-14,-72 -15,-54 -8,-38C-16,-42 -19,-50 -19,-62Z', I, .2) + L('M14,-80C20,-78 24,-72 25,-66', CLAIR, 3.4)
  + P('M-19,-42C-20,-34 -12,-34 -10,-38C-8,-31 0,-31 3,-36C6,-31 14,-31 16,-38C19,-34 27,-35 26,-42C14,-35 -6,-35 -19,-42Z', PAGE, { w: 2.8 })
  + P(circ(-5, -62, 9.5, 10.5), JAUNE, { w: 3 }) + P(circ(17, -62, 9.5, 10.5), JAUNE, { w: 3 }) + pt(-2.5, -61, 4.2, I) + pt(19.5, -61, 4.2, I) + pt(-4.5, -64, 1.6, '#fff') + pt(17.5, -64, 1.6, '#fff') + joue(-14, -50, ROSE) + joue(25, -50, ROSE)
  + P('M-1,-49C4,-46 10,-46 14,-49C14,-42 1,-41 -1,-49Z', LIE, { w: 2.6 }) + P('M9,-48L11,-44L13,-48Z', '#fff', { w: 1.6 });
export const HERO_O: Record<string, () => string> = {
  ombeline: () => corps() + tige('M20,-36C32,-36 38,-34 43,-32', OMB, 8) + at(48, -10, .96, lampe()) + P(circ(47, -36, 6.5), OMB, { w: 3.2 }),
  /** Ombres chinoises : un loup, un lapin, une main. Elles courent vers la droite. */
  ombreloup: () => P('M44,-40L30,-62L24,-46C4,-58 -22,-52 -40,-34C-54,-36 -64,-44 -70,-56C-74,-38 -62,-24 -46,-20C-52,-10 -60,-4 -66,4L-50,2L-34,-14C-20,-8 -4,-8 10,-14L22,4L36,2L26,-18C34,-20 42,-22 48,-20L62,-14L70,-26Z', OMB2) + P('M62,-14L48,-20L58,-26Z', '#fff', { w: 2 }) + P(circ(42, -34, 5), JAUNE, { w: 2.2 }) + pt(44, -34, 2, I) + L('M-30,-36C-16,-42 2,-42 14,-36', CLAIR, 3.4),
  ombrelapin: () => P('M20,-44C8,-66 -4,-84 4,-90C16,-92 26,-68 30,-50C38,-68 48,-86 58,-80C62,-68 48,-52 42,-42C54,-36 54,-18 38,-16C34,-8 28,-6 22,-6L36,4H8C-12,8 -42,4 -40,-16C-56,-14 -58,-32 -44,-34C-36,-46 0,-52 20,-44Z', OMB2) + P(circ(40, -32, 5), JAUNE, { w: 2.2 }) + pt(42, -32, 2, I) + L('M-26,-32C-16,-38 -2,-38 8,-34', CLAIR, 3.4) + P('M46,-20V-12L50,-13V-21Z', '#fff', { w: 1.8 }),
  ombremain: () => P('M-62,-6V-34C-46,-46 -30,-48 -12,-44C-16,-58 -14,-72 -4,-74C6,-74 8,-60 12,-50L54,-56C66,-56 66,-42 54,-42L30,-38L62,-36C74,-34 72,-20 60,-22L30,-24L54,-18C64,-14 60,-4 50,-6L20,-10L34,-4C42,2 34,8 26,6C6,2 -30,8 -62,-6Z', OMB2) + L('M-52,-26C-38,-34 -24,-36 -8,-34', CLAIR, 3.4) + P('M-70,-38H-58V-2H-70Z', PAGE, { w: 3 }) + pt(-64, -12, 2.4, I),
};
export const TETE_O: Record<'ombeline', [number, number]> = { ombeline: [3, -88] };

// ---------- ce qu'elle porte
const ombrelle = () => tige('M0,40V-34', NOIR, 4) + L('M0,40C0,50 12,50 12,42', I, 8) + L('M0,40C0,50 12,50 12,42', LAITON, 3.4) + P('M-42,-26C-40,-62 -14,-72 0,-74C14,-72 40,-62 42,-26C34,-33 24,-33 16,-26C10,-33 -10,-33 -16,-26C-24,-33 -34,-33 -42,-26Z', OMB2) + L('M0,-72C-10,-58 -15,-42 -16,-28M0,-72C10,-58 15,-42 16,-28', CLAIR, 3) + rep(9, (_, u) => P(circ(u * 38, -25 + Math.abs(u) * 1.5, 4.6), PAGE, { w: 2 })) + P(circ(0, -78, 4), LAITON, { w: 2.6 });
const voilette = (x: number, y: number) => g(`translate(${x} ${y})`, `<path d="M-20,12C-19,26 -17,38 -13,47M-9,14C-8,28 -7,40 -5,50M3,15V51M15,14C14,28 13,40 11,50M25,12C24,26 22,38 18,47M-21,24C-8,30 12,30 25,24M-18,37C-6,42 10,42 22,37" fill="none" stroke="${PAGE}" stroke-width="1.800" opacity=".75"/>`
  + P('M-42,12C-24,2 24,2 46,10C40,18 -34,20 -42,12Z', NOIR, { w: 3.4 }) + P('M-20,6C-20,-16 22,-18 24,4C10,9 -8,10 -20,6Z', NOIR, { w: 3.4 }) + P('M-20,3C-8,8 10,8 24,2V-5C10,1 -8,1 -20,-4Z', LIE, { w: 2.4 }) + P('M16,0C24,-22 44,-30 54,-20C46,-18 34,-10 26,4Z', '#E9ECF7', { w: 2.8 }) + L('M22,-2C30,-14 40,-20 48,-20', '#9C9FB8', 1.8) + P(circ(17, 0, 5), OR, { w: 2.4 }));
export const COIFFE_O: Record<string, (x: number, y: number) => string> = { voilette };
export const TENU_O: Record<string, () => string> = { ombrelle: () => at(-46, -46, .84, g('rotate(-10)', ombrelle())) + P(circ(-40, -24, 6.5), OMB, { w: 3.2 }) };
export const TOURNE_O: Record<string, () => string> = { yeuxronds: () => yeux() };
export const PASS_O: Record<string, () => string> = {
  voilette: () => at(-2, 2, .62, voilette(0, -10)), ombrelle: () => g('rotate(28)', at(0, 12, .62, ombrelle())), traine: () => P('M22,-26C6,-30 -4,-18 -8,-6C-12,6 -22,8 -32,20C-22,16 -18,24 -10,18C-2,14 2,24 10,18C16,14 22,20 30,16C22,4 28,-14 22,-26Z', OMB, { w: 3.6 }) + P(circ(2, 2, 4.6), JAUNE, { w: 2.2 }) + P(circ(14, 0, 4.6), JAUNE, { w: 2.2 }) + pt(3, 3, 1.8, I) + pt(15, 1, 1.8, I) + L('M8,-18C6,-12 4,-8 0,-6', CLAIR, 3), yeuxronds: () => at(-7, -7, .98, yeux()) + at(13, 13, .7, yeux()),
};
export const TIRS_O: Record<string, () => string> = {
  ombrette: () => P('M-26,0C-18,-3 -16,-10 -6,-12C10,-15 20,-7 20,0C20,8 10,14 -5,12C-14,11 -12,5 -26,8C-22,5 -22,3 -26,0Z', OMB2, { w: 3 }) + P(circ(4, -2, 4.4), JAUNE, { w: 2 }) + P(circ(13, -2, 4.4), JAUNE, { w: 2 }) + pt(5.500, -2, 1.8, I) + pt(14.500, -2, 1.8, I),
  /** Le cri du hibou : un « hou » bien rond */
  noyau: () => P('M-13,0C-12,-9 6,-12 13,-1C14,3 8,10 -2,9C-9,9 -13,6 -13,0Z', '#D8301C', { w: 3.4 }) + L('M-6,-4C-3,-6 2,-6 5,-4', '#fff', 2.6) + L('M-19,-5H-27M-20,2H-32M-18,8H-25', I, 5) + L('M-19,-5H-27M-20,2H-32M-18,8H-25', '#F2B9A4', 2.4),
  hou: () => P(circ(0, 0, 13), '#E8DDC0', { w: 3.2 }) + P(circ(0, 0, 6), '#8A6A4A', { w: 2.8 }) + L('M-20,-8Q-25,0 -20,8M20,-8Q25,0 20,8', '#E8DDC0', 3.6),
  facture: () => P('M-14,-17H15V17L10,13L5,17L0,13L-5,17L-10,13L-14,17Z', PAGE, { w: 3 }) + L('M-8,-10H4M-8,-4H8M-8,2H8', '#9B8556', 2.4) + L('M2,8H9M9,-10V-10', '#C5341F', 3.4),
};

// ---------- en plein midi, et à minuit pile
const soleilDos = () => at(3, -62, 1, P(branches(0, 0, 14, 74, 54), OR, { w: 3.6 }) + P(circ(0, 0, 50), '#FFE9A0', { w: 3 }));
export const EPI_O: Record<'ombeline', { c: Record<string, string>; dos: () => string; face: () => string }> = {
  ombeline: { c: { [OMB]: '#FFFBEF', [CLAIR]: '#F2C54B', '#FFF6E3': '#F2C54B', [LAITON]: '#C5341F' }, dos: () => soleilDos() + cape('#F2C54B', '#FFFBEF'), face: () => eclat(-27, -14, 6) + eclat(32, -12, 5) + eclat(22, -92, 6) },
};
/** Sa grande ombre, derrière elle, et une horloge qui n'avance plus */
export const ULT_O: Record<'ombeline', { c: number; dos: () => string; tete: (x: number, y: number) => string }> = {
  ombeline: { c: 0x8b7bc8, dos: () => P('M-58,2C-96,-4 -92,-34 -72,-40C-96,-100 -72,-138 -34,-144L-54,-170L-14,-152C-2,-154 10,-154 20,-152L62,-171L42,-144C80,-134 100,-98 78,-38C98,-32 102,-2 64,2Z', OMB2) + lis('M-50,-4C-80,-60 -66,-124 -24,-138C-44,-94 -42,-40 -16,-2Z', CLAIR, .4) + P('M-60,-128L-24,-116L-40,-100C-54,-100 -60,-112 -60,-128ZM68,-128L32,-116L48,-100C62,-100 68,-112 68,-128Z', JAUNE, { w: 3.4 }) + pt(-39, -112, 3.8, I) + pt(47, -112, 3.8, I) + miroir(P('M-70,-70C-96,-74 -112,-96 -108,-118L-96,-106L-90,-122L-80,-106L-70,-116C-70,-100 -64,-90 -56,-86Z', OMB2), 4),
    tete: (x, y) => at(x, y - 14, 1, P(circ(0, 0, 21), PAGE, { w: 3.6 }) + rep(12, (i) => { const a = i * .5236; return pt(Math.cos(a) * 15.500, Math.sin(a) * 15.500, i % 3 ? 1.2 : 2, I); }) + L('M0,2V-12', I, 4) + L('M0,2V-8', '#C5341F', 2.4) + pt(0, 2, 2.6, I) + P('M-8,-24L-5,-31H5L8,-24Z', LAITON, { w: 2.8 })) },
};
/** Lampe à éclairer le noir : elle éteint ce qu'elle éclaire */
export const LEG_O: Record<string, () => string> = {
  lampenoire: () => P('M-2,-16L28,-30V18L-2,6Z', OMB2, { w: 3.4 }) + pt(12, -9, 2, PAGE) + pt(20, 4, 1.8, PAGE) + pt(21, -17, 1.6, PAGE) + P('M-28,-10H-10V0H-28Z', LAITON, { w: 3.6 }) + P('M-12,-16H-2L2,-20V10L-2,6H-12Z', '#C98B2A', { w: 3.6 }) + L('M-23,-5H-17', I, 3) + P('M-24,0L-20,20H-12L-15,0Z', LAITON, { w: 3.4 }),
};
/** Pictogrammes de ses attaques */
export const GLYPHES_O: Record<string, string> = {
  ombreportee: 'M-9.500,-12A3.400,3.400 0 1,0 -9.400,-12ZM-12.500,-4H-6.500V3L-7.500,3.500V9H-11.500V3.500L-12.500,3ZM-4.500,6.500L6,1L8,-3L9.500,.5L13,.5L11,3.500C11.500,6 9,8 6,8L-4.500,9.500Z',
  extinction: 'M-1.500,-13H1.500L10,1.500C11.500,4 -11.500,4 -10,1.500ZM-4,5.500H4V13H-4ZM-13,5L-7.500,6.500L-8,8.500L-13,7.500ZM13,5L7.500,6.500L8,8.500L13,7.500ZM-12,12L-7,10.500V12.500L-12,14ZM12,12L7,10.500V12.500L12,14Z',
  chinoises: 'M-12,12V3C-9,-1 -6,-2 -3,-2L-9,-9C-11,-12 -8,-14 -6,-12L1,-5L0,-12C0,-15 4,-15 4,-12L6,-3C10,-3 13,0 13,3C13,5 11,6 9,5.500L5,5C5,9 2,12 -2,12ZM5.500,-.5A1.200,1.200 0 1,0 5.600,-.5Z',
};
