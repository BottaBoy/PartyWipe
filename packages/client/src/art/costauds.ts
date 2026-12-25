// Les costauds de la huitième minute (lion pédant, dragonneau, pigeon déterminé), leur flamme, et les symboles des malédictions.
import { FIG, L, P, at, circ, g, gear } from './figures.js';
import { main, oeil, ombre, pieds } from './monstres';
const I = '#2B1840', C = { steel: '#DCE6F2', gold: '#FFC933', wood: '#A8643A', main: '#2F7BFF', pot: '#38C6B4', fire: '#FF6B2C', fire2: '#FFE05C', bone: '#FFF6E3', dark: I };
const F = FIG as Record<string, () => string>, tige = (d: string, c: string, w = 6) => L(d, I, w + 6) + L(d, c, w);
/** Couronne de mèches : crinière, fraise, nuage */
export const meches = (x: number, y: number, rx: number, ry: number, n: number, c: string, w = 4, k = 1.24) => {
  const p = (i: number, r: number) => { const a = i / n * 6.283; return `${(x + Math.sin(a) * rx * r).toFixed(1)},${(y - Math.cos(a) * ry * r).toFixed(1)}`; };
  return P(`M${p(0, 1)}${Array.from({ length: n }, (_, i) => `Q${p(i + .5, k * 1.12)} ${p(i + 1, 1)}`).join('')}Z`, c, { w });
};
export const COSTAUDS: Record<string, () => string> = {
  // il se tient droit, les yeux fermés, et n'a besoin que de son miroir
  lion: () => tige('M-20,-10C-44,-6 -56,-22 -48,-42', '#E0AC34', 5) + meches(-47, -48, 8, 9, 5, '#8A4A2E', 3.5) + pieds('#E0AC34', 15, 12) + tige('M-20,-40L-39,-30L-25,-19', '#E0AC34', 7) + P('M-25,-3C-31,-30 -26,-52 0,-53C27,-52 33,-28 27,-3Q0,4 -25,-3Z', '#E0AC34') + ombre('M-22,-6C-27,-28 -24,-42 -14,-49C-18,-32 -18,-16 -13,-2Q-21,-2 -22,-6Z') + P('M-8,-3C-14,-26 -4,-42 8,-42C21,-41 24,-20 19,-3Q5,1 -8,-3Z', '#FFDFA8', { w: 3.5 })
    + meches(3, -69, 33, 32, 13, '#8A4A2E') + meches(4, -68, 25, 24, 11, '#B5622E', 2.6, 1.2) + P(circ(-17, -93, 8), '#E0AC34', { w: 3.5 }) + P(circ(25, -95, 8), '#E0AC34', { w: 3.5 }) + P(circ(6, -68, 22, 20), '#F2C54B') + P('M4,-62C6,-70 28,-70 30,-61C31,-51 21,-48 17,-49C9,-48 3,-53 4,-62Z', '#FFF6E3', { w: 3 }) + P('M11,-68H24L17.500,-60Z', '#8E2418', { w: 3 }) + L('M17.500,-60V-56Q23,-50 29,-57', I, 3)
    + L('M-9,-74Q-3,-68 4,-74M17,-76Q22,-71 28,-76', I, 3.6) + L('M-11,-82Q-3,-90 5,-83M17,-86Q24,-92 29,-85', '#8A4A2E', 4.5) + meches(3, -46, 24, 7, 13, '#fff', 3, 1.3) + L('M-12,-46l3,4M-1,-45l1,5M10,-45l0,5M20,-46l-2,5', I, 2)
    + tige('M22,-34C32,-24 40,-28 43,-37', '#E0AC34', 7) + L('M44,-30V-50', I, 9) + L('M44,-30V-50', '#FFC933', 4) + P(circ(45, -66, 13, 17), '#FFC933', { w: 3.5 }) + P(circ(45, -66, 8.5, 12.5), '#CFE6F2', { w: 2.6 }) + L('M41,-66L47,-74M43,-60L50,-69', '#fff', 2.6) + main(44, -37, '#E0AC34'),
  // tout juste sorti de l'œuf, il en porte encore le chapeau
  dragonneau: () => tige('M-18,-8C-40,-2 -52,-14 -47,-30', '#E98A3A', 6) + P('M-56,-29L-47,-46L-37,-29Q-47,-24 -56,-29Z', '#C5341F', { w: 3.5 }) + P('M-16,-44C-40,-72 -60,-58 -58,-34C-50,-41 -44,-37 -40,-29C-35,-36 -26,-34 -16,-26Z', '#C5341F') + L('M-18,-38L-44,-54', I, 2.5) + pieds('#C4551F', 14, 12)
    + P('M-25,-3C-31,-28 -24,-48 1,-48C25,-48 31,-27 27,-3Q0,4 -25,-3Z', '#E98A3A') + ombre('M-22,-6C-27,-26 -23,-38 -14,-44C-18,-30 -18,-14 -13,-2Q-21,-2 -22,-6Z') + P('M-7,-3C-12,-24 -4,-38 9,-38C22,-37 24,-18 20,-3Q6,1 -7,-3Z', '#FFE0A0', { w: 3.5 }) + L('M-8,-14Q7,-10 21,-15M-7,-25Q8,-21 20,-26', I, 2.6)
    + P('M-25,-60C-28,-86 22,-94 32,-70C50,-70 53,-48 36,-44C12,-36 -22,-38 -25,-60Z', '#E98A3A') + `<circle cx="42" cy="-62" r="2.400" fill="${I}"/><circle cx="35" cy="-64" r="2.400" fill="${I}"/>` + L('M12,-47C24,-44 36,-46 44,-52', I, 3.2) + P('M20,-46L24,-38L28,-46.500Z', '#fff', { w: 2.4 }) + oeil(-1, -64, 9, { px: 3, py: 2 }) + oeil(19, -67, 9, { px: 3, py: 2 }) + `<ellipse cx="-12" cy="-51" rx="5" ry="3.400" fill="#C5341F" opacity=".45"/>`
    + P('M-26,-70C-27,-104 28,-108 31,-78L23,-73L15,-82L7,-74L-1,-83L-9,-74L-17,-81Z', '#FFF6E3') + P(circ(-6, -92, 4.5, 3.8), '#C9D7B0', { w: 2 }) + P(circ(13, -94, 5.5, 4.5), '#C9D7B0', { w: 2 }) + tige('M20,-28L34,-24', '#E98A3A', 6) + tige('M-20,-26L-31,-20', '#E98A3A', 6) + g('translate(58 -50) rotate(78)', at(0, 0, .62, gear.flame(P, C))),
  // un bandeau, une lettre, un but dans la vie
  pigeon: () => P('M-24,-30L-58,-20L-53,-31L-62,-38L-50,-43L-22,-48Z', '#5F6E86') + L('M-8,-10L-15,-1L-25,-3M10,-10L17,-3L27,-6', I, 9) + L('M-8,-10L-15,-1L-25,-3M10,-10L17,-3L27,-6', '#E0653A', 4.5)
    + P('M-34,-28C-38,-50 -16,-57 2,-55C18,-62 36,-50 34,-30C32,-12 16,-7 -4,-7C-24,-7 -32,-14 -34,-28Z', '#9AA7BC') + ombre('M-31,-26C-33,-40 -24,-48 -12,-51C-20,-38 -18,-20 -8,-9C-22,-9 -30,-14 -31,-26Z') + P('M3,-55C20,-62 36,-52 34,-34C26,-26 8,-32 3,-55Z', '#4F8F86', { w: 3.5 }) + L('M8,-43C15,-36 25,-35 33,-39', '#8E62C8', 5)
    + P(circ(20, -68, 19, 17.5), '#9AA7BC') + P('M36,-70C41,-73 45,-71 45,-68L55,-63L37,-57Z', '#FFC933', { w: 3.5 }) + L('M39,-64L50,-63', I, 2.6) + P(circ(40, -70.500, 4, 3.2), '#fff', { w: 2.4 }) + oeil(12, -67, 7, { px: 2, c: '#FFE05C' }) + oeil(29, -67, 7, { px: 2, c: '#FFE05C' }) + L('M1,-78L17,-71M39,-78L25,-71', I, 6)
    + P('M4,-79C2,-81 1,-84 0,-85L-19,-94L-15,-84L-25,-78L2,-74Z', '#C5341F', { w: 3.5 }) + P('M1,-75C8,-89 32,-89 39,-75L38,-82C31,-92 9,-92 3,-84Z', '#C5341F', { w: 3.5 })
    + P('M-30,-42C-16,-53 6,-46 8,-32C-2,-14 -26,-16 -36,-22C-32,-28 -33,-36 -30,-42Z', '#7D8CA6') + L('M-24,-26C-14,-22 -4,-25 1,-31M-24,-36C-14,-31 -4,-33 3,-38', '#4A5870', 4.5) + g('translate(16 -16) rotate(-10)', P('M-14,-9H14V9H-14Z', '#FFF6E3', { w: 3 }) + L('M-13,-8L0,2L13,-8', I, 2.4) + P(circ(0, 1, 4.6), '#C5341F', { w: 2.2 })),
};
export const TIRS_C: Record<string, () => string> = { flammeche: () => g('rotate(-90)', at(0, 0, .82, gear.flame(P, { ...C, fire: '#C5341F', fire2: '#FFC933' }))) };
/** Symboles des malédictions, dans un cadre de -34 à 34 */
export const MALS: Record<string, () => string> = {
  nuit: () => P('M8,-27C-14,-26 -27,-10 -24,8C-20,26 2,32 18,20C2,18 -8,6 -6,-8C-5,-17 1,-24 8,-27Z', '#FFE05C') + P('M17,-16L20,-9L27,-8L22,-3L23,4L17,1L11,4L12,-3L7,-8L14,-9Z', '#FFF6E3', { w: 2.8 }) + `<circle cx="-12" cy="4" r="2.600" fill="${I}" opacity=".4"/>`,
  haricots: () => P('M-22,-6C-26,-24 -2,-30 6,-16C10,-8 18,-8 23,2C30,18 10,30 -2,20C-14,14 -20,8 -22,-6Z', '#7FA32B') + `<path d="M-14,-8C-14,-15 -7,-18 -2,-15" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>` + L('M4,-19C8,-28 16,-26 18,-30', I, 4) + g('translate(20 -28)', at(0, 0, .5, gear.flame(P, C))) + L('M6,4l6,-3M6,12l7,1', I, 2.8),
  horaires: () => P(circ(0, 4, 22), '#FFF6E3') + L('M0,4V-9M0,4L10,9', I, 4.5) + L('M0,-13V-11M0,19V21M-17,4H-15M15,4H17', I, 3) + `<circle cx="0" cy="4" r="3.200" fill="#C5341F"/>` + P('M-13,-16L-16,-31L-7,-24L0,-34L7,-24L16,-31L13,-16Z', '#FFC933', { w: 3.5 }),
  famille: () => at(-15, 12, .46, F.gelee()) + at(15, 12, .46, F.gelee()) + at(0, 26, .62, F.gelee()),
  tisane: () => at(-5, 6, .95, gear.teapot(P, C)) + L('M20,-32V-12M11,-27L29,-17M29,-27L11,-17', '#fff', 7) + L('M20,-32V-12M11,-27L29,-17M29,-27L11,-17', '#2F7BFF', 3.4),
};
