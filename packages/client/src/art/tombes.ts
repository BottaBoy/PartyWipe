// La stèle d'un ami, les fantômes de son équipe, et ce qu'ils lancent.
const K = '#3A2010', T = (d: string, f: string, w = 3.6) => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, Li = (d: string, c = K, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fleur = (x: number, y: number, c: string) => Li(`M${x},${y + 13}C${x - 1},${y + 8} ${x + 1},${y + 5} ${x},${y}`, '#4C7A3D', 3) + [0, 72, 144, 216, 288].map((a) => `<circle cx="${(x + 5 * Math.sin(a / 57.3)).toFixed(1)}" cy="${(y - 5 * Math.cos(a / 57.3)).toFixed(1)}" r="3.600" fill="${c}" stroke="${K}" stroke-width="1.200"/>`).join('') + `<circle cx="${x}" cy="${y}" r="2.600" fill="#F2C54B"/>`;
/** `st` : 0 posée, 1 les fantômes sont dehors, 2 vengée, avec des fleurs */
export function stele(st = 0): string {
  const o = T('M-58,8C-54,-12 -28,-16 0,-16C28,-16 54,-12 58,8C36,16 -36,16 -58,8Z', st === 1 ? '#6E8FA8' : '#8A5A38') + (st === 1 ? T('M-34,2C-30,-8 30,-8 34,2C20,8 -20,8 -34,2Z', '#26333F', 3) : Li('M-40,2q8,-6 15,0M22,4q8,-6 15,0', '#5E3A22', 3));
  const p = T('M-34,-6V-74C-34,-112 34,-112 34,-74V-6Z', '#C3BCA4') + `<path d="M-29,-9V-74C-29,-90 -20,-99 -10,-102C-18,-86 -19,-40 -16,-9Z" fill="#fff" opacity=".35"/>` + T('M-42,2V-12H42V2Z', '#A9A188');
  const e = Li('M-15,-82L15,-52M15,-82L-15,-52', K, 9) + Li('M-15,-82L15,-52M15,-82L-15,-52', '#E8E2CF', 4.4) + Li('M-17,-58L-9,-50M17,-58L9,-50', K, 6) + Li('M-20,-40H20M-13,-29H13', '#6F684F', 4), f = st === 2 ? '' : Li('M34,-66L22,-58L28,-48L18,-40', '#6F684F', 3);
  return o + p + e + f + (st === 2 ? T('M-36,-94C-22,-116 22,-116 36,-94C24,-104 -24,-104 -36,-94Z', '#6E9A4C', 3) + [[-30, -98, '#E2A48F'], [-14, -107, '#F2C54B'], [4, -109, '#C5341F'], [21, -104, '#FBF3DF']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5.500" fill="${c}" stroke="${K}" stroke-width="2"/>`).join('') + fleur(-44, -10, '#C5341F') + fleur(-28, -5, '#E2A48F') + fleur(30, -6, '#F0C84F') + fleur(46, -11, '#7FA8E0') : '');
}
const mele = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), hex = (c: number[]) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
/** Les couleurs d'un héros, lavées à l'eau de lune. Les traits restent foncés, donc lisibles. */
export const spectre = (s: string): string => s.replace(/#fff\b/gi, '#ffffff').replace(/#([0-9a-f]{6})/gi, (_, x: string) => { const c = [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)), l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255; return hex(mele(mele([58, 92, 122], [246, 252, 255], Math.min(1, l * 1.15)), c, .2)); });
/** Le bas du corps se perd dans une traîne */
export const traine = (): string => `<path d="M-30,-26C-34,-8 -36,2 -26,8C-20,12 -16,2 -10,4C-4,6 -4,14 4,12C10,10 10,2 16,3C22,4 24,12 31,7C38,1 35,-12 32,-26C16,-20 -14,-20 -30,-26Z" fill="#DDF0FC" stroke="#3A5C7A" stroke-width="3.600" stroke-linejoin="round"/>`;
/** Le tir d'un fantôme : un petit morceau de lui */
export const ame = (): string => `<path d="M-22,0C-12,-3 -8,-11 2,-11C12,-11 17,-5 17,0C17,6 12,11 2,11C-8,11 -12,4 -22,0Z" fill="#CFEAFB" stroke="#2F5876" stroke-width="3.400" stroke-linejoin="round"/><circle cx="5" cy="-3" r="2.400" fill="#2F5876"/><circle cx="11" cy="-2" r="2.400" fill="#2F5876"/>`;
