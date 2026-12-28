// Le jeu est écrit en français. Dans une autre langue, chaque texte passe par ici juste avant d'être affiché : phrase entière, sinon modèle à trous, sinon phrase par phrase.
// Un dictionnaire (en.json, de.json) n'est chargé que par ceux qui jouent dans cette langue. Un texte sans traduction reste en français.
export type Langue = 'fr' | 'en' | 'de';
export type Etrangere = Exclude<Langue, 'fr'>;
/** Ce qui change d'une langue à l'autre, en dehors des mots */
interface Regle { typo: (s: string) => string; /** Guillemets, puis ceux qu'on met dedans */ q: [string, string, string, string]; de: string; et: string; /** Le seul nom que le code compte sans le traduire lui-même */ boss: [string, string]; /** Peut-on lui ôter sa majuscule ? Un nom allemand la garde partout. */ bas: (s: string) => boolean }
const PETITS = new Set('der die das den dem des ein eine einen einem einer eines kein keine keinen keiner dein deine deinen deiner deinem ihr ihre ihren ihrer euer eure euren eurer sein seine seinen seiner mein meine unser unsere dieser diese dieses diesen dieser jeder jede jedes alle alles allen beide viele viel wenig weniger mehr manche andere nächste nächster nächstes er sie es du wir ich man wer was wie wo wann warum wohin nicht nichts nie niemand noch nur nun schon so sehr zu zum zur von vom mit ohne auf aus an am in im ins bei beim bis durch für gegen hinter nach neben seit über um unter vor während wegen zwischen und oder aber denn weil wenn dass damit als ob sobald solange dann da hier dort jetzt heute immer wieder fast ganz auch sogar gerade gleich zuerst zusammen allein ist sind war wird hat haben kann zwei drei vier fünf sechs sieben acht neun zehn bereit fertig leer offen gewöhnlich selten episch legendär'.split(' '));
const REGLES: Record<Etrangere, Regle> = {
  // +10%, 12.4, 2,500, “comme ça”
  en: { typo: (s) => s.replace(/(\d) %/g, '$1%').replace(/(\d),(\d)/g, '$1.$2').replace(/(\d) (?=\d{3}(?!\d))/g, '$1,').replace(/« ?/g, '“').replace(/ ?»/g, '”').replace(/ ([:;!?])/g, '$1'), q: ['“', '”', '‘', '’'], de: 'of ', et: 'and', boss: ['boss', 'bosses'], bas: () => true },
  // +10 %, 12,4, 2.500, „comme ça“
  de: { typo: (s) => s.replace(/(\d) %/g, '$1\u00a0%').replace(/(\d) (?=\d{3}(?!\d))/g, '$1.').replace(/« ?/g, '„').replace(/ ?»/g, '“').replace(/ ([:;!?])/g, '$1'), q: ['„', '“', '‚', '‘'], de: 'von ', et: 'und', boss: ['Boss', 'Bosse'], bas: (s) => { const [a, b] = s.split(/[ ,]/); return PETITS.has(a.toLowerCase()) || (/^[A-ZÄÖÜ][a-zäöüß]+e[rsn]?$/.test(a) && !!b && /^[A-ZÄÖÜ]/.test(b)); } },
};
let R: Regle = REGLES.en;
interface Modele { re: RegExp; sur: string; en: string; /** Commence par un trou : il ne doit pas avaler le début d'une autre phrase */ nu: boolean }
let mots: Map<string, string> | null = null, modeles: Modele[] = [], cache = new Map<string, string>();
/** Ce qui n'a pas trouvé de traduction, pour les essais */
export const manque = new Set<string>(); Object.assign(globalThis, { pwManque: manque });
const net = (s: string): string => s.replace(/\u00a0|\u202f/g, ' ').replace(/\u00ad/g, ''), LETTRES = /[A-Za-zÀ-ÿœŒ]{2}/;
/** Chiffres et guillemets à la mode de la langue */
export const typo = (s: string): string => R.typo(s);
export function pose(d: Record<string, string> | null, l: Etrangere = 'en'): void {
  R = REGLES[l]; mots = d && new Map(Object.entries(d)); cache = new Map(); modeles = []; manque.clear(); if (!mots) return;
  for (const [fr, en] of mots) {
    if (!/\{\d\}/.test(fr)) continue; const bouts = fr.split(/\{\d\}/), lettres = bouts.join('').replace(/[^A-Za-zÀ-ÿœŒ]/g, '').length; if (!lettres && fr === en) continue;
    modeles.push({ re: new RegExp(`^${fr.split(/(\{\d\})/).map((b, i, l) => /^\{\d\}$/.test(b) ? /[a-zà-ÿ]$/.test(l[i - 1]) && l[i + 1] === '' && i + 2 < l.length ? '(e?s|x|e|)' : '([^]*?)' : b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('')}$`), sur: [...bouts].sort((a, b) => b.length - a.length)[0], en, nu: !bouts[0] });
  }
  modeles.sort((a, b) => b.re.source.replace(/\(\[\^\]\*\?\)/g, '').length - a.re.source.replace(/\(\[\^\]\*\?\)/g, '').length);
}
const change = (s: string, f: 'toUpperCase' | 'toLowerCase'): string => s.charAt(0)[f]() + s.slice(1);
/** Le texte tel quel, avec ou sans majuscule */
function exact(s: string): string | undefined { const d = mots!.get(s); if (d !== undefined) return d; const h = s.charAt(0), bas = h === h.toLowerCase(), a = mots!.get(change(s, bas ? 'toUpperCase' : 'toLowerCase')); return a === undefined ? undefined : bas ? R.bas(a) ? change(a, 'toLowerCase') : a : change(a, 'toUpperCase'); }
/** Où couper, comment recoller dans l'autre langue, et comment c'était en français */
const SEPS: [RegExp, string, string][] = [[/(?<=[.!?…]»?) (?=[^a-z:;!?»])/, ' ', ' '], [/ : /, ': ', ' : '], [/ · /, ' · ', ' · '], [/ ?\n ?/, '\n', '\n'], [/, /, ', ', ', ']];
/** Un texte entier : connu, entre guillemets, ponctué par le code, ou un modèle à trous */
function bout(s: string, prof: number): string | null {
  if (prof > 6) return null; const d = exact(s); if (d !== undefined) return d; if (!LETTRES.test(s)) return typo(s); if (/^[A-Z0-9]{5}$/.test(s)) return s; // le code d'un salon
  let m = /^« ?([^]*?) ?»$/.exec(s); if (m) { const x = exact(m[1]) ?? (/[«»]/.test(m[1]) ? null : cherche(m[1], prof + 1)); if (x !== null) { const [o, f, oo, ff] = R.q; return o + [...x].map((c) => c === o ? oo : c === f ? ff : c).join('') + f; } }
  m = /^([^()]+) \(([^()]+)\)$/.exec(s); if (m) { const x = exact(m[1]), y = exact(m[2]); if (x !== undefined && y !== undefined) return `${x} (${y})`; }
  m = /^([).,;:(+\s]*)([^]*?)( ?[.!?…:,;(]*)$/.exec(s)!; if ((m[1] || m[3]) && m[2]) { const x = exact(m[2]) ?? bout(m[2], prof + 1); if (x !== null) return m[1] + x + m[3].trim(); }
  for (const o of modeles) { if (!s.includes(o.sur)) continue; const r = o.re.exec(s); if (!r || (o.nu && / : |[.!?…] /.test(r[1]))) continue; const vs = r.slice(1).map((v) => dans(v, prof + 1)); if (vs.some((v) => v === null)) continue; return o.en.replace(/\{(\d)\}/g, (_, i) => vs[Number(i)] ?? ''); }
  const nombre = /^([+×−-]?[\d:.,]+(?: \d{3})*) (.+)$/.exec(s); if (nombre) { const x = exact(nombre[2]) ?? bout(nombre[2], prof + 1); if (x !== null) return `${typo(nombre[1])} ${x === R.boss[0] && nombre[1] !== '1' ? R.boss[1] : x}`; }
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
  const de = /^(?:de |d’)(.+)$/.exec(t), n = de ? cherche(de[1], prof) ?? (/\s/.test(de[1]) ? null : de[1]) : null; return n !== null ? `${a}${R.de}${n}${b}` : /\s/.test(t) ? null : v;
}
/** Traduit un texte affiché. En français, il ne change pas. */
export function tr(s: string): string {
  if (!mots || !s) return s; const c = cache.get(s); if (c !== undefined) return c;
  const [, a, t, b] = /^(\s*)([^]*?)(\s*)$/.exec(net(s))!; let r = s; if (t) { const x = cherche(t, 0); if (x === null) manque.add(t); r = a + (x ?? typo(t)) + b; }
  if (cache.size > 4000) cache.clear(); cache.set(s, r); return r;
}
const CLE = 'pw.langue'; let langue: Langue = 'fr';
export const laLangue = (): Langue => langue;
/** « Alba, Bob et Carl » */
export const liaison = (): string => mots ? R.et : 'et';
const connue = (v: string | null | undefined): v is Langue => v === 'fr' || v === 'en' || v === 'de';
/** Celle qu'on a choisie, sinon le français si on jouait déjà avant les traductions, sinon celle du navigateur, sinon l'anglais */
export const voulue = (): Langue => { let v: string | null = null, avant = false; try { v = localStorage.getItem(CLE); avant = Object.keys(localStorage).some((k) => k.startsWith('pw.')); } catch { /* navigation privée */ } if (connue(v)) return v; if (avant) return 'fr'; const n = (navigator.languages?.[0] ?? navigator.language ?? 'fr').toLowerCase().slice(0, 2); return connue(n) ? n : 'en'; };
export const choisit = (l: Langue): void => { try { localStorage.setItem(CLE, l); } catch { /* navigation privée */ } };
export async function chargeLangue(l: Langue = voulue()): Promise<void> {
  try { if (l === 'fr') pose(null); else pose((l === 'de' ? await import('./de.json') : await import('./en.json')).default as Record<string, string>, l); langue = l; } catch (e) { console.error(e); langue = 'fr'; return; } choisit(l);
  document.documentElement.lang = langue;
}
