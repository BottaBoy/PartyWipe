// Une image pour le pas, une image pour la frappe. Le dessin est démonté (pieds, bras, corps), puis remonté dans une autre pose : ce que le héros porte suit tout seul.
export type Pose = 'marche' | 'coup';
/** Ce que fait le corps quand il frappe : il abat son arme, il pique droit devant, il tire et recule, il lance, il lève son bâton, il y va de tout son poids */
type Geste = 'taille' | 'pique' | 'tir' | 'lance' | 'baton' | 'poids';
type Boite = [number, number, number, number];
interface Piece { s: string; b: Boite }
type Tour = [angle: number, x: number, y: number];
interface Coup { av: Tour; ar: Tour; corps: [angle: number, x: number]; pieds: [number, number] }
interface Reglage {
  g: Geste;
  /** Où sont les pièces du bras de devant et du bras de derrière, d'après leur milieu */ av?: Boite; ar?: Boite;
  /** Les mêmes par leur rang dans le dessin, et les pieds aussi : `0-3,7` */ dv?: string; dr?: string; pg?: string; pd?: string;
  /** L'épaule de devant, celle de derrière */ ea?: [number, number]; er?: [number, number];
  /** Jusqu'où montent les pieds */ pied?: number;
  /** Ampleur du geste */ k?: number;
  /** Ni pieds ni bras : il s'étire et il se tasse */ mou?: true;
  /** Ce qui change dans la frappe */ t?: Partial<Coup>;
  /** Le pied de devant quand il frappe : un coup de pied */ kick?: string;
}

const nombres = (s: string): number[] => (s.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number);
type M = [number, number, number, number, number, number];
const par = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const matrice = (t: string): M => {
  let m: M = [1, 0, 0, 1, 0, 0]; for (const [, k, a] of t.matchAll(/(\w+)\(([^)]*)\)/g)) { const v = nombres(a), r = v[0] * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
    if (k === 'translate') m = par(m, [1, 0, 0, 1, v[0], v[1] ?? 0]); else if (k === 'scale') m = par(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]); else if (k === 'rotate') m = par(par(par(m, [1, 0, 0, 1, v[1] ?? 0, v[2] ?? 0]), [c, n, -n, c, 0, 0]), [1, 0, 0, 1, -(v[1] ?? 0), -(v[2] ?? 0)]); else if (k === 'matrix') m = par(m, v as M); }
  return m;
};
/** Les points par où passe un tracé : assez pour savoir où il est */
function points(d: string): [number, number][] {
  const o: [number, number][] = []; let x = 0, y = 0, X = 0, Y = 0;
  for (const [, c, a] of d.matchAll(/([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g)) {
    const K = c.toUpperCase(), r = c !== K, v = nombres(a), n = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 }[K] ?? 0; if (!n) { x = X; y = Y; continue; }
    for (let i = 0; i + n <= v.length; i += n) {
      const q = v.slice(i, i + n), bx = r ? x : 0, by = r ? y : 0; if (K === 'H') x = bx + q[0]; else if (K === 'V') y = by + q[0]; else { if (K === 'A') { o.push([x + (bx + q[5] - x) / 2, y - q[1]], [x + (bx + q[5] - x) / 2, y + q[1]]); } x = bx + q[n - 2]; y = by + q[n - 1]; if (K === 'C') o.push([(bx + q[0] + bx + q[2]) / 2, (by + q[1] + by + q[3]) / 2]); }
      if (K === 'M' && !i) { X = x; Y = y; } o.push([x, y]);
    }
  }
  return o;
}
export function boite(s: string): Boite {
  const b: Boite = [1e9, 1e9, -1e9, -1e9], pile: M[] = [[1, 0, 0, 1, 0, 0]], met = (m: M, x: number, y: number) => { const u = m[0] * x + m[2] * y + m[4], v = m[1] * x + m[3] * y + m[5]; b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); };
  for (const [t, fin, nom, at, seul] of s.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    void t; if (fin) { if (nom === 'g') pile.pop(); continue; } const a = (k: string) => new RegExp(`\\b${k}="([^"]*)"`).exec(at)?.[1], tr = a('transform'), m = tr ? par(pile[pile.length - 1], matrice(tr)) : pile[pile.length - 1]; if (nom === 'g') { if (!seul) pile.push(m); continue; }
    if (nom === 'path') for (const [x, y] of points(a('d') ?? '')) met(m, x, y); else if (nom === 'circle' || nom === 'ellipse') { const x = Number(a('cx') ?? 0), y = Number(a('cy') ?? 0), u = Number(a('r') ?? a('rx') ?? 0), v = Number(a('r') ?? a('ry') ?? 0); met(m, x - u, y - v); met(m, x + u, y + v); } else if (nom === 'rect') { const x = Number(a('x') ?? 0), y = Number(a('y') ?? 0); met(m, x, y); met(m, x + Number(a('width') ?? 0), y + Number(a('height') ?? 0)); }
  }
  return b;
}
/** Les pièces posées l'une sur l'autre, dans l'ordre */
export function pieces(s: string): Piece[] {
  const l: Piece[] = []; let n = 0, d = 0;
  for (const m of s.matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)) { if (m[1]) n--; else if (!m[3]) n++; if (!n) { const f = m.index + m[0].length, t = s.slice(d, f); d = f; l.push({ s: t, b: boite(t) }); } }
  return l;
}
const T = (t: string, l: string[]) => l.length ? `<g transform="${t}">${l.join('')}</g>` : '';
const DEVANT: Boite = [23, -68, 140, 14], DERRIERE: Boite = [-140, -68, -23, 14];
const dans = (z: Boite, [a, b, c, d]: Boite) => { const x = (a + c) / 2, y = (b + d) / 2; return x > z[0] && x < z[2] && y > z[1] && y < z[3]; };
/** Bras de devant, bras de derrière, corps, pieds : ce que chaque geste leur fait. Un angle positif penche vers l'avant. */
const GESTE: Record<Geste, Coup> = {
  taille: { av: [46, 12, 2], ar: [-16, -4, 0], corps: [11, 5], pieds: [-7, 8] }, pique: { av: [16, 19, -1], ar: [-20, -6, 0], corps: [12, 6], pieds: [-9, 9] }, tir: { av: [-7, 11, -3], ar: [-8, -5, 0], corps: [-7, -4], pieds: [-6, 5] },
  lance: { av: [30, 14, -9], ar: [-18, -4, 0], corps: [9, 4], pieds: [-6, 7] }, baton: { av: [-14, 5, -4], ar: [40, 66, -3], corps: [6, 3], pieds: [-6, 6] }, poids: { av: [20, 14, -4], ar: [-20, 8, -6], corps: [15, 9], pieds: [-7, 9] },
};
const rangs = (t?: string) => new Set((t ?? '').split(',').filter(Boolean).flatMap((x) => { const [a, b] = x.split('-').map(Number); return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i); }));
/** Remonte le dessin dans la pose voulue */
export function prend(s: string, pose: Pose, r: Reglage): string {
  const k = r.k ?? 1; if (r.mou) return pose === 'marche' ? T('scale(1.09 .9)', [s]) : T(`translate(${10 * k} 0) rotate(${9 * k}) scale(.93 1.1)`, [s]);
  const l = pieces(s), G = { ...GESTE[r.g], ...r.t }, h = r.pied ?? -9, ea = r.ea ?? [20, -32], er = r.er ?? [-20, -32], n = pose === 'coup', baton = r.g === 'baton';
  const [dv, dr, pg, pd] = [r.dv, r.dr, r.pg, r.pd].map(rangs), nomme = r.dv !== undefined;
  const sorte = l.map((p, i) => {
    const [a, b, c, d] = p.b, x = (a + c) / 2; if (dv.has(i)) return 1; if (dr.has(i)) return 2; if (pg.has(i)) return 3; if (pd.has(i)) return 4;
    if (!r.pg && (b + d) / 2 > h && d - b < 24 * k + 2 && c - a < 40 * k && Math.abs(x) < 40 * k && Math.abs(x) > 3) return x < 0 ? 3 : 4;
    return nomme ? 0 : dans(r.av ?? DEVANT, p.b) ? 1 : dans(r.ar ?? DERRIERE, p.b) ? 2 : 0;
  });
  const tour = ([a, x, y]: Tour, [u, v]: [number, number]) => `translate(${x * k} ${y * k}) rotate(${a} ${u} ${v})`;
  const bras = n ? [tour(G.av, ea), tour(G.ar, er)] : [tour([-11, 1, 0], ea), tour(baton ? [-9, -1, -2] : [12, 2, -1], er)], corps = n ? `translate(${G.corps[1] * k} 0) rotate(${G.corps[0]})` : `translate(1 ${-3 * k}) rotate(5)`;
  const pied = n ? [`translate(${G.pieds[0] * k} 0)`, r.kick ?? `translate(${G.pieds[1] * k} 0)`] : [`translate(${-8 * k} ${-2 * k}) rotate(22 ${-13 * k} 0)`, `translate(${8 * k} ${-6 * k}) rotate(-16 ${14 * k} 0)`];
  // l'ordre du dessin ne change pas : on ferme un groupe à chaque fois que la sorte change. Sauf le bâton : il passe devant le corps quand on le brandit
  let o = '', i = 0; const haut: string[] = [];
  while (i < l.length) { const t = sorte[i], b: string[] = []; while (i < l.length && sorte[i] === t) b.push(l[i++].s); if (t === 2 && n && baton) haut.push(...b); else o += t > 2 ? T(pied[t - 3], b) : T(t ? `${corps} ${bras[t - 1]}` : corps, b); }
  return o + T(`${corps} ${bras[1]}`, haut);
}
/** Le cadre du dessin, un peu plus grand : l'arme part devant, la tête monte */
export const ample = ([x, y, w, h]: Boite, k = 1): Boite => [x - 34 * k, y - 22 * k, w + 92 * k, h + 44 * k];
/** Le geste de chaque héros, et ce qui est particulier à son dessin */
export const HEROS_P: Record<string, Reglage> = {
  chevalier: { g: 'taille' }, archere: { g: 'tir' }, mage: { g: 'baton' }, berserk: { g: 'taille' }, pretre: { g: 'lance' }, necro: { g: 'baton' }, voleuse: { g: 'pique' }, artificier: { g: 'lance' }, paladine: { g: 'taille' }, druide: { g: 'baton' },
  barde: { g: 'tir', ar: [-140, -30, -8, 14], er: [-8, -20], t: { ar: [-30, 8, -4] } }, demoniste: { g: 'baton' }, canin: { g: 'taille', av: [23, -42, 140, 14] }, cuisiniere: { g: 'taille' }, automate: { g: 'tir' }, bibliothecaire: { g: 'lance' }, duelliste: { g: 'pique' }, mime: { g: 'poids', t: { av: [0, 13, 0] } }, vampire: { g: 'pique' }, touriste: { g: 'tir' },
  mouton: { g: 'poids' }, aventurier: { g: 'lance' }, barbare: { g: 'taille' }, ecchymose: { g: 'taille' }, faucheuse: { g: 'lance' }, prince: { g: 'taille', av: [23, -40, 140, 14] }, soleil: { g: 'lance' }, lune: { g: 'lance' }, cavalier: { g: 'pique' }, paysan: { g: 'pique' },
  roi: { g: 'baton', t: { ar: [44, 80, -4] } }, arcaniste: { g: 'lance' }, fee: { g: 'lance' }, porteur: { g: 'lance' }, armoire: { g: 'poids' }, tatane: { g: 'poids', pied: -13, kick: 'translate(12 -8) rotate(-68 15 -20)', t: { corps: [-9, -3], av: [-20, 0, 0] } }, ombeline: { g: 'lance' }, beta: { g: 'taille' }, ogre: { g: 'taille' }, anna: { g: 'tir' },
  elfe: { g: 'taille' }, pierre: { g: 'poids', ea: [44, -38], t: { av: [-48, 10, -2] } }, pirate: { g: 'taille' }, momie: { g: 'lance' }, voyante: { g: 'lance' }, marionnette: { g: 'lance' }, chatpitre: { g: 'poids' }, gouteur: { g: 'taille' }, sirene: { g: 'lance' }, maillard: { g: 'tir' },
  ours: { g: 'poids' },
};
/** Les boss : leurs pièces sont nommées par leur rang, leur dessin ne porte pas d'objets */
export const BOSS_P: Record<string, Reglage> = {
  roiescargot: { g: 'poids', mou: true }, roilapin: { g: 'taille', dv: '0,18', ea: [28, -19] },
  dragon: { g: 'poids', dv: '1', dr: '0', ea: [40, -60], er: [-40, -60], k: 1.5, t: { av: [-24, 0, -4], ar: [24, 0, -4] } }, enrhume: { g: 'poids', dv: '1', dr: '0', ea: [40, -60], er: [-40, -60], k: 1.5, t: { av: [-24, 0, -4], ar: [24, 0, -4] } },
  demonmoyen: { g: 'taille', dv: '23-25', dr: '21-22', ea: [43, -32], er: [-40, -36], k: 1.2 }, belze: { g: 'taille', dv: '27-30', dr: '31-32', ea: [71, -40], er: [-56, -44], k: 1.3 },
  moine: { g: 'lance', dv: '26-34', dr: '21-25', ea: [52, -60], er: [-54, -60], k: 1.4 }, golem: { g: 'taille', dv: '34-39', dr: '30-33', pg: '0', pd: '1', ea: [88, -100], er: [-88, -100], k: 1.6, t: { av: [24, 8, 0] } },
  aragne: { g: 'poids', dv: '0-10', dr: '11-21', ea: [44, -60], er: [-44, -60], k: 1.5, t: { av: [-16, 6, -2], ar: [10, 8, 0], corps: [7, 9] } }, mammouth: { g: 'poids', dv: '14-28', dr: '0-1', pg: '2-3,6-7', pd: '4-5,8-9', ea: [44, -92], er: [-84, -50], k: 1.4, t: { av: [-20, 6, -2], corps: [3, 10] } },
  balourd: { g: 'taille', dv: '17-22', dr: '14-16', ea: [54, -96], er: [-52, -84], k: 1.3 }, ossidraga: { g: 'poids', dv: '47-71', dr: '0', pg: '8-11,35-38', pd: '12-15,39-42', ea: [56, -92], er: [-40, -90], k: 1.4, t: { av: [14, 12, 6], ar: [20, 0, 0], corps: [3, 8] } },
  lichen: { g: 'taille', dv: '27-31', dr: '24-26', ea: [54, -96], er: [-52, -96], k: 1.3, t: { av: [-58, 4, 2] } }, garou: { g: 'poids', dv: '25-27', dr: '9-11', ea: [48, -80], er: [-38, -82], k: 1.4, t: { av: [-52, 8, 0], ar: [36, 0, 0], corps: [9, 8] } },
  barriere: { g: 'taille', dv: '28-31', dr: '24-27', ea: [40, -72], er: [-38, -74], k: 1.2, t: { av: [38, 6, 0] } }, auteur: { g: 'taille', dv: '26-29', dr: '30-33', ea: [44, -64], er: [-40, -64], k: 1.2 },
  eteignoir: { g: 'taille', dv: '11-12,15-16', dr: '9-10,13-14', ea: [40, -94], er: [-36, -94], k: 1.2 }, dragobert: { g: 'taille', dv: '38-39', dr: '31', ea: [40, -30], er: [-30, -48] },
  // les petits boss
  geleeroyale: { g: 'poids', mou: true }, tresorier: { g: 'poids', mou: true }, troll: { g: 'taille', ar: [0, 0, 0, 0], k: 1.2 }, noir: { g: 'taille', k: 1.2 }, gardien: { g: 'taille', av: [23, -150, 140, 14], ea: [40, -52], k: 1.2, t: { av: [38, 6, 0] } }, yeti: { g: 'poids', dv: '', k: 1.2 },
  recousu: { g: 'taille', av: [44, -112, 140, 14], ea: [52, -88], k: 1.3, t: { av: [-34, 6, 0] } }, epouvantard: { g: 'poids', k: 1.2 }, jardinier: { g: 'poids', dv: '', k: 1.2 }, dico: { g: 'poids', dv: '', k: 1.3 }, croquemitaine: { g: 'taille', av: [36, -112, 140, 14], ea: [42, -88], k: 1.3, t: { av: [-34, 6, 0] } }, notaire: { g: 'poids', av: [50, -190, 140, 14], ar: [-140, -96, -34, 14], ea: [44, -96], k: 1.3, t: { av: [28, 8, 0] } },
  papy: { g: 'taille', dv: '29-32', dr: '22-28', ea: [66, -74], er: [-68, -74], k: 1.4 }, maitre: { g: 'poids', dv: '0', pg: '99', t: { av: [8, 6, -9], corps: [2, 2] }, ea: [0, -110] },
};
