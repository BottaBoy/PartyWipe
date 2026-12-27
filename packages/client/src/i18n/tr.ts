// Le jeu est écrit en français. En anglais, chaque texte passe par ici juste avant d'être affiché : phrase entière, sinon modèle à trous, sinon phrase par phrase.
// Le dictionnaire (en.json) n'est chargé que par ceux qui jouent en anglais. Un texte sans traduction reste en français.
export type Langue = 'fr' | 'en';
interface Modele { re: RegExp; sur: string; en: string; /** Commence par un trou : il ne doit pas avaler le début d'une autre phrase */ nu: boolean }
let mots: Map<string, string> | null = null, modeles: Modele[] = [], cache = new Map<string, string>();
/** Ce qui n'a pas trouvé de traduction, pour les essais */
export const manque = new Set<string>(); Object.assign(globalThis, { pwManque: manque });
const net = (s: string): string => s.replace(/\u00a0|\u202f/g, ' ').replace(/\u00ad/g, ''), LETTRES = /[A-Za-zÀ-ÿœŒ]{2}/;
/** Chiffres et guillemets à l'anglaise : +10%, 12.4, 2,500, “comme ça” */
export const typo = (s: string): string => s.replace(/(\d) %/g, '$1%').replace(/(\d),(\d)/g, '$1.$2').replace(/(\d) (?=\d{3}(?!\d))/g, '$1,').replace(/« ?/g, '“').replace(/ ?»/g, '”').replace(/ ([:;!?])/g, '$1');
export function pose(d: Record<string, string> | null): void {
  mots = d && new Map(Object.entries(d)); cache = new Map(); modeles = []; manque.clear(); if (!mots) return;
  for (const [fr, en] of mots) {
    if (!/\{\d\}/.test(fr)) continue; const bouts = fr.split(/\{\d\}/), lettres = bouts.join('').replace(/[^A-Za-zÀ-ÿœŒ]/g, '').length; if (!lettres && fr === en) continue;
    modeles.push({ re: new RegExp(`^${fr.split(/(\{\d\})/).map((b, i, l) => /^\{\d\}$/.test(b) ? /[a-zà-ÿ]$/.test(l[i - 1]) && l[i + 1] === '' && i + 2 < l.length ? '(e?s|x|e|)' : '([^]*?)' : b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('')}$`), sur: [...bouts].sort((a, b) => b.length - a.length)[0], en, nu: !bouts[0] });
  }
  modeles.sort((a, b) => b.re.source.replace(/\(\[\^\]\*\?\)/g, '').length - a.re.source.replace(/\(\[\^\]\*\?\)/g, '').length);
}
const change = (s: string, f: 'toUpperCase' | 'toLowerCase'): string => s.charAt(0)[f]() + s.slice(1);
/** Le texte tel quel, avec ou sans majuscule */
function exact(s: string): string | undefined { const d = mots!.get(s); if (d !== undefined) return d; const h = s.charAt(0), bas = h === h.toLowerCase(), a = mots!.get(change(s, bas ? 'toUpperCase' : 'toLowerCase')); return a === undefined ? undefined : change(a, bas ? 'toLowerCase' : 'toUpperCase'); }
/** Où couper, comment recoller en anglais, et comment c'était en français */
const SEPS: [RegExp, string, string][] = [[/(?<=[.!?…]»?) (?=[^a-z:;!?»])/, ' ', ' '], [/ : /, ': ', ' : '], [/ · /, ' · ', ' · '], [/ ?\n ?/, '\n', '\n'], [/, /, ', ', ', ']];
/** Un texte entier : connu, entre guillemets, ponctué par le code, ou un modèle à trous */
function bout(s: string, prof: number): string | null {
  if (prof > 6) return null; const d = exact(s); if (d !== undefined) return d; if (!LETTRES.test(s)) return typo(s); if (/^[A-Z0-9]{5}$/.test(s)) return s; // le code d'un salon
  let m = /^« ?([^]*?) ?»$/.exec(s); if (m) { const x = exact(m[1]) ?? (/[«»]/.test(m[1]) ? null : cherche(m[1], prof + 1)); if (x !== null) return `“${x.replace(/“/g, '‘').replace(/”/g, '’')}”`; }
  m = /^([^()]+) \(([^()]+)\)$/.exec(s); if (m) { const x = exact(m[1]), y = exact(m[2]); if (x !== undefined && y !== undefined) return `${x} (${y})`; }
  m = /^([).,;:(+\s]*)([^]*?)( ?[.!?…:,;(]*)$/.exec(s)!; if ((m[1] || m[3]) && m[2]) { const x = exact(m[2]) ?? bout(m[2], prof + 1); if (x !== null) return m[1] + x + m[3].trim(); }
  for (const o of modeles) { if (!s.includes(o.sur)) continue; const r = o.re.exec(s); if (!r || (o.nu && / : |[.!?…] /.test(r[1]))) continue; const vs = r.slice(1).map((v) => dans(v, prof + 1)); if (vs.some((v) => v === null)) continue; return o.en.replace(/\{(\d)\}/g, (_, i) => vs[Number(i)] ?? ''); }
  const nombre = /^([+×−-]?[\d:.,]+(?: \d{3})*) (.+)$/.exec(s); if (nombre) { const x = exact(nombre[2]) ?? bout(nombre[2], prof + 1); if (x !== null) return `${typo(nombre[1])} ${x === 'boss' && nombre[1] !== '1' ? 'bosses' : x}`; }
  // un nom, puis ce qu'il fait : « Le Roi Escargot sort du château ! »
  const c = m[2]; for (let i = c.indexOf(' '); i > 0; i = c.indexOf(' ', i + 1)) { const x = exact(c.slice(0, i)), y = mots!.get(c.slice(i + 1)); if (x !== undefined && y !== undefined) return `${m[1]}${x} ${y}${m[3].trim()}`; }
  return null;
}
/** Un texte entier, sinon plusieurs phrases ou une liste collées par le code : les plus longs morceaux connus d'abord */
function cherche(s: string, prof: number, q = 0): string | null {
  if (prof > 5) return null; const b = bout(s, prof); if (b !== null) return b;
  for (; q < SEPS.length; q++) {
    const [sep, joint, colle] = SEPS[q], l = s.split(sep), n = l.length; if (n < 2 || n > 14) continue; const fin: (string | null)[] = Array(n + 1).fill(null); fin[n] = '';
    for (let i = n - 1; i >= 0; i--) for (let j = n; j > i; j--) { if (fin[j] === null || (i === 0 && j === n)) continue; const y = cherche(l.slice(i, j).join(colle), prof + 1, q + 1); if (y !== null) { fin[i] = y + (j < n ? joint : '') + fin[j]; break; } }
    if (fin[0] !== null) return fin[0];
  }
  return null;
}
/** Ce qui remplit un trou : un texte connu, un nombre, un pluriel, ou un pseudo (un seul mot). Sinon, le modèle n'est pas le bon. */
function dans(v: string, prof: number): string | null {
  const [, a, t, b] = /^(\s*)([^]*?)(\s*)$/.exec(v)!; if (t.length < 3) return t.length > 1 && mots!.has(t) ? a + mots!.get(t)! + b : typo(v); const x = cherche(t, prof); if (x !== null) return a + x + b;
  const de = /^(?:de |d’)(.+)$/.exec(t), n = de ? cherche(de[1], prof) ?? (/\s/.test(de[1]) ? null : de[1]) : null; return n !== null ? `${a}of ${n}${b}` : /\s/.test(t) ? null : v;
}
/** Traduit un texte affiché. En français, il ne change pas. */
export function tr(s: string): string {
  if (!mots || !s) return s; const c = cache.get(s); if (c !== undefined) return c;
  const [, a, t, b] = /^(\s*)([^]*?)(\s*)$/.exec(net(s))!; let r = s; if (t) { const x = cherche(t, 0); if (x === null) manque.add(t); r = a + (x ?? typo(t)) + b; }
  if (cache.size > 4000) cache.clear(); cache.set(s, r); return r;
}
const CLE = 'pw.langue'; let langue: Langue = 'fr';
export const laLangue = (): Langue => langue;
/** Celle qu'on a choisie, sinon le français si on jouait déjà avant l'anglais, sinon celle du navigateur */
export const voulue = (): Langue => { let v: string | null = null, avant = false; try { v = localStorage.getItem(CLE); avant = Object.keys(localStorage).some((k) => k.startsWith('pw.')); } catch { /* navigation privée */ } return v === 'fr' || v === 'en' ? v : avant || (navigator.languages?.[0] ?? navigator.language ?? 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'; };
export const choisit = (l: Langue): void => { try { localStorage.setItem(CLE, l); } catch { /* navigation privée */ } };
export async function chargeLangue(l: Langue = voulue()): Promise<void> {
  try { pose(l === 'en' ? (await import('./en.json')).default as Record<string, string> : null); langue = l; } catch (e) { console.error(e); langue = 'fr'; return; } choisit(l);
  document.documentElement.lang = langue;
}
