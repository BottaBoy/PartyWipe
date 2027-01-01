// Ce qui a le droit d'être à l'écran, en quelle taille et combien de temps. Toutes les règles d'affichage du combat sont ici, l'écran ne fait que les suivre :
// un seul but en gros, les autres en petit et peu nombreux ; une annonce se lit puis s'en va ; ce qui n'est pas utile tout de suite attend.
import { EVTS, type EvtId } from '@pw/engine';
/** Une chose à indiquer au bord de l'écran. `m` : sa distance en mètres. `tm` : secondes qui restent, pour une mission. */
export interface But { k: string; x: number; y: number; t: string; c: string; s: string; d?: number; m?: number; tm?: number }
export type Rang = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** Les missions qui passent : leur flèche porte l'icône et le temps qui reste */
export const MISSIONS = ['oeuf', 'nid', 'cage', 'autel', 'poule', 'tombes', 'tresor'];
const HISTOIRE = ['proces', 'dame', 'panneau0', 'panneau1', 'torche', 'eteinte', 'amas', 'fondu', 'brasero', 'queue', 'papy', 'dragobert', 'archives', 'trace', 'paravent'];
/** Du plus pressé au moins pressé : 0 on va mourir, 1 on porte quelque chose, 2 boss et salle du donjon, 3 l'histoire de la carte, 4 un donjon, 5 une mission, 6 les pylônes et de quoi se soigner, 7 un coffre, 8 les amis */
export function rang(q: But): Rang {
  if (q.c === 'ally') return 8; if (q.k === 'feu' || q.k === 'abri' || q.k === 'porteV' || (q.k === 'elle' && q.c === 'foe')) return 0;
  if (q.s === 'nid' || q.s === 'dentier' || q.s === 'bougie' || q.k === 'cat' || q.k === 'voleur' || q.k.startsWith('re') || (q.s.startsWith('chapitre:') && q.c === 'foe')) return 1;
  if (q.k === 'salle' || q.s === 'boss') return 2; if (q.s.startsWith('porte:')) return 4; if (HISTOIRE.includes(q.s) || q.s.startsWith('chapitre:')) return 3;
  return MISSIONS.includes(q.s) || q.s === 'stele' ? 5 : q.s === 'coffre' ? 7 : 6;
}
/** Un donjon, une mission qui passe, un livre des Archives et l'endroit où le rapporter : un symbole suffit, sans un mot ni un chiffre. Le temps qui reste se lit sur l'anneau autour. */
export const muet = (q: But): boolean => /^(porte|chapitre):/.test(q.s) || q.s === 'archives' || (q.s !== 'nid' && MISSIONS.includes(q.s));
/** Une mission, un donjon : il reste rangé au bord, et un appui dessus donne le texte à qui le veut */
export const auBord = (k: string): boolean => EVTS.includes(k as EvtId) || k.startsWith('porte:') || k.startsWith('garde:');
/** Ce que le bandeau du haut montre déjà, ou ce qui se dessine mieux que ça ne s'écrit : livres, lanternes, escaliers, indices, pylônes */
const DESSINES = ['archives', 'chapitre', 'rendu', 'complet', 'lanterne', 'lanternes', 'palier', 'indice', 'pilone', 'aube'];
/** L'annonce n'est alors que son symbole */
export const annonceMuette = (k: string): boolean => auBord(k) || DESSINES.includes(k.split(':')[0]);
export const SIGNE_MS = 1900;
/** La victoire : on voit les objets et les niveaux tomber, le titre suffit */
export const titreSeul = (k: string): boolean => ['roman', 'lune', 'livree', 'roibattu', 'garoubattu'].includes(k);
/** Combien de petites flèches, et combien d'amis, en plus du but principal */
export const PLACE = { tel: { petits: 3, amis: 3, pareils: 1 }, grand: { petits: 6, amis: 7, pareils: 2 } } as const;
/** Deux portes de donjon, c'est la même envie : au téléphone, seule la plus proche compte */
const famille = (q: But): string => q.c === 'ally' ? q.k : q.s.startsWith('porte:') ? 'porte' : q.s || q.k;
/** Un but, une fois trié. `gros` : le but principal, un seul, plus le nid quand on porte l'œuf. `la` : il est déjà à l'écran, on n'a pas besoin de le montrer. */
export interface Vu extends But { gros: boolean }
export function trie(l: But[], tel: boolean, la: (q: But) => boolean): Vu[] {
  const P = tel ? PLACE.tel : PLACE.grand, n = new Map<string, number>(), o = l.map((q, i) => ({ q, i, r: rang(q) })).sort((a, b) => a.r - b.r || (famille(a.q) === famille(b.q) ? (a.q.m ?? 0) - (b.q.m ?? 0) : 0) || a.i - b.i), out: Vu[] = []; let petits = 0, amis = 0;
  if (tel) { const A = o.filter((x) => x.r === 8).sort((a, b) => (a.q.m ?? 0) - (b.q.m ?? 0)); o.splice(o.length - A.length, A.length, ...A); }
  o.forEach(({ q, r }, i) => {
    const f = famille(q), k = n.get(f) ?? 0, vu = la(q); /* au téléphone, celle qu'on voit déjà suffit ; ailleurs, il y a la place de montrer aussi les suivantes */ if (tel || !vu) n.set(f, k + 1); if (k >= P.pareils || vu) return; const livre = q.s.startsWith('chapitre:'), gros = (i === 0 && r < 7 && !livre) || q.s === 'nid'; /* l'œuf dans les bras, le nid se voit toujours en grand, même en pleine tempête */
    if (gros) out.push({ ...q, gros }); else if (r === 8) { if (amis++ < P.amis) out.push({ ...q, gros }); } else if (livre /* les quatre comptent autant : on les voit toujours tous */ || petits++ < P.petits) out.push({ ...q, gros });
  }); return out;
}
/** Deux lettres pour un ami, dans une pastille à sa couleur */
export const initiales = (n: string): string => { const l = n.trim().split(/[\s_.-]+/).filter(Boolean), a = [...(l[0] ?? '?')]; return ((l.length > 1 ? a[0] + [...l[1]][0] : a.slice(0, 2).join(''))).toUpperCase(); };
const entre = (a: number, v: number, b: number) => Math.round(Math.max(a, Math.min(b, v)));
/** Millisecondes à l'écran : de quoi lire, pas plus, et jamais plus que prévu */
export const tempsAnnonce = (a: { titre: string; texte: string; gain?: string; ms: number }, tel: boolean): number => Math.min(a.ms, entre(2000, 1100 + (tel ? 36 : 42) * (a.titre.length + a.texte.length + (a.gain?.length ?? 0)), tel ? 4200 : 5000));
export const tempsNote = (t: string, attendent: number): number => attendent > 2 ? 1100 : entre(1400, 900 + 32 * t.length, 2600);
/** La consigne se relit d'un appui : elle ne reste que ce temps-là. Un chiffre qui change n'en fait pas une nouvelle. */
export const CONSIGNE_MS = 4500;
export const memeConsigne = (a: string, b: string): boolean => a.replace(/\d+/g, '#') === b.replace(/\d+/g, '#');
/** Au téléphone, l'heure du boss ne sert que quand il approche */
export const BOSS_PROCHE = 60;
/** Messages qui attendent leur tour, au plus : les moins utiles s'effacent */
export const allege = <T extends { c: string; a?: unknown }>(l: T[], max = 2): T[] => { const n = l.filter((o) => !o.a); if (n.length <= max) return l; const x = n.find((o) => o.c === 'info') ?? n[0]; return allege(l.filter((o) => o !== x), max); };
