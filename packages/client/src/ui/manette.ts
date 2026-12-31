// La manette, partout : elle déplace l'équipe en partie, et passe d'un bouton à l'autre dans les menus. Rien ne tourne tant qu'aucune manette n'a bougé.
import { nomDe, type Action } from '../game/touches';
import { brut, h } from './dom';
import { tr } from '../i18n/tr';
/** Les boutons d'une manette standard, nommés par leur place */
export type Bouton = 'bas' | 'droite' | 'gauche' | 'haut' | 'lb' | 'rb' | 'lt' | 'rt' | 'select' | 'start' | 'l3' | 'r3' | 'croixH' | 'croixB' | 'croixG' | 'croixD';
const ORDRE: Bouton[] = ['bas', 'droite', 'gauche', 'haut', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'l3', 'r3', 'croixH', 'croixB', 'croixG', 'croixD'], MORT = .22;
/** Ce qui est écrit sur les boutons, selon la marque : Xbox et Steam, PlayStation, Nintendo */
const NOMS: Record<'x' | 'ps' | 'n', Partial<Record<Bouton, string>>> = { x: { bas: 'A', droite: 'B', gauche: 'X', haut: 'Y', lb: 'LB', rb: 'RB' }, ps: { bas: '✕', droite: '○', gauche: '□', haut: '△', lb: 'L1', rb: 'R1' }, n: { bas: 'B', droite: 'A', gauche: 'Y', haut: 'X', lb: 'L', rb: 'R' } }, CROIX: Partial<Record<Bouton, string>> = { croixH: '↑', croixB: '↓', croixG: '←', croixD: '→' };
const ROLE: Partial<Record<Action, Bouton>> = { attaque: 'bas', rassemble: 'gauche', ameliore: 'haut', relance: 'croixB', carte1: 'croixG', carte2: 'croixH', carte3: 'croixD', rentre: 'lb', vise: 'rb' };
let marque: keyof typeof NOMS = 'x', on = false, raf = 0, avant: boolean[] = [], axes: [number, number] = [0, 0], droit: [number, number] = [0, 0], repete = 0, sens = '', jeu: ((b: Bouton) => void) | null = null, dernier: { el: HTMLElement; r: DOMRect; k: string } | null = null, ouvert: HTMLElement | null = null, ouvertA = 0, colle = false;
/** La manette est ce que le joueur a touché en dernier */
export const surManette = (): boolean => on;
/** Le stick, ou rien si elle dort */
export const axe = (): [number, number] | null => on && (axes[0] || axes[1]) ? axes : null;
/** Le bouton est-il tenu enfoncé ? */
export const tenu = (b: Bouton): boolean => on && !!avant[ORDRE.indexOf(b)];
/** La partie prend les boutons ; null la rend aux menus */
export function branche(f: ((b: Bouton) => void) | null): void { jeu = f; }
export const nomBouton = (b: Bouton): string => CROIX[b] ?? NOMS[marque][b] ?? b.toUpperCase();
/** Ce qu'il faut toucher pour cette action, là, maintenant : une touche du clavier ou un bouton de la manette */
export const signeDe = (a: Action): string => on && ROLE[a] ? nomBouton(ROLE[a]!) : nomDe(a);
const ecris = (e: HTMLElement) => { const s = signeDe(e.dataset.a as Action); e.textContent = s.length > 2 ? tr(s) : s; };
/** La petite touche dessinée sur un bouton : elle change toute seule quand on prend ou pose la manette */
export function kbd(a: Action, cls = ''): HTMLElement { const e = h(`kbd${cls}`, { 'aria-hidden': 'true', 'data-a': a }, brut('')); ecris(e); return e; }
export const rafraichit = (): void => { for (const e of document.querySelectorAll<HTMLElement>('kbd[data-a]')) ecris(e); };
function mode(v: boolean): void { if (on === v) return; on = v; document.body.classList.toggle('manette', v); rafraichit(); if (v && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) note(document.activeElement); }
/** Un petit coup dans les mains */
export function secousse(ms: number, force: number): void { if (!on) return; const p = pad() as (Gamepad & { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } }) | null; try { void p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: force, weakMagnitude: force }).catch(() => null); } catch { /* pas de moteur */ } }

function pad(): Gamepad | null { let m: Gamepad | null = null; for (const p of navigator.getGamepads?.() ?? []) if (p?.connected && (!m || p.timestamp > m.timestamp)) m = p; return m; }
const ote = (v: number) => Math.abs(v) < MORT ? 0 : (v - Math.sign(v) * MORT) / (1 - MORT);
function tour(): void {
  const p = pad(); if (!p) { raf = 0; axes = [0, 0]; mode(false); return; } raf = window.setTimeout(tour, 14); /* pas à chaque image : un appui bref se perdrait pendant qu'une page se redessine */ if (document.hidden || !document.hasFocus()) { avant = p.buttons.map(() => true); axes = [0, 0]; return; }
  const x = ote(p.axes[0] ?? 0), y = ote(p.axes[1] ?? 0), l = Math.hypot(x, y); axes = l > 1 ? [x / l, y / l] : [x, y]; droit = [ote(p.axes[2] ?? 0), ote(p.axes[3] ?? 0)]; const b = ORDRE.map((_, i) => !!p.buttons[i]?.pressed || (p.buttons[i]?.value ?? 0) > .5), neufs = ORDRE.filter((_, i) => b[i] && !avant[i]); avant = b;
  if (!on && (neufs.length || l > .4)) { marque = /054c|playstation|dualsense|dualshock/i.test(p.id) ? 'ps' : /057e|nintendo|pro controller|joy-con/i.test(p.id) ? 'n' : 'x'; mode(true); /* le premier appui réveille la manette : il ne lance rien par surprise */ if (!jeu || zone()) { retrouve(); const i = neufs.indexOf('bas'); if (i >= 0) neufs.splice(i, 1); } } if (!on) return;
  const z = zone(); if (z !== ouvert) { ouvert = z; ouvertA = performance.now(); colle = !!jeu && !!z; } if (jeu && !z) { for (const k of neufs) jeu(k); return; } menus(z ?? document.body, neufs, b, l);
}
// ---------- les menus
const VISES = 'button:not([disabled]),a[href],input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea,summary,[tabindex="0"]';
/** Ce qui est ouvert par-dessus le reste : une fenêtre, ou les cartes d'un niveau quand la partie attend */
function zone(): HTMLElement | null { const l = document.querySelectorAll<HTMLElement>('.modal,[role=dialog]:not(.modal),.cards.full'); for (let i = l.length - 1; i >= 0; i--) if (l[i].getClientRects().length && l[i].childElementCount) return l[i]; return null; }
const visible = (e: HTMLElement): boolean => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[inert],[hidden],[aria-hidden=true]'); };
const cible = (z: HTMLElement) => [...z.querySelectorAll<HTMLElement>(VISES)].filter(visible), cle = (e: HTMLElement) => e.id || `${e.tagName}.${e.className.split(' ')[0]}|${e.getAttribute('aria-label') ?? e.textContent?.slice(0, 40)}`;
function note(e: HTMLElement): void { dernier = { el: e, r: e.getBoundingClientRect(), k: cle(e) }; }
function va(e: HTMLElement | undefined): void { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); note(e); }
/** Le menu vient d'être redessiné : on revient sur le même bouton, sinon sur le plus proche */
function retrouve(z: HTMLElement = zone() ?? document.body): HTMLElement | null {
  const a = document.activeElement as HTMLElement | null; if (a && a !== document.body && z.contains(a) && visible(a)) { if (dernier?.el !== a) note(a); return a; } const l = cible(z); if (!l.length) return null;
  const d = dernier, m = d && l.find((e) => cle(e) === d.k), pres = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return Math.hypot(r.left - d!.r.left, r.top - d!.r.top); }; const e = m || (d && z === document.body ? l.reduce((p, c) => pres(c) < pres(p) ? c : p) : l.find((c) => c.matches('.card,.go')) ?? l[0]); va(e); return e;
}
/** Le bouton le plus proche dans cette direction : d'abord devant, et le moins de côté possible */
export function voisin(r: DOMRect, l: { el: HTMLElement; r: DOMRect }[], [dx, dy]: [number, number]): HTMLElement | undefined {
  let m: HTMLElement | undefined, s = 1e9; for (const q of l) { const devant = dx ? (dx > 0 ? q.r.left - r.right : r.left - q.r.right) : dy > 0 ? q.r.top - r.bottom : r.top - q.r.bottom, avance = dx ? (q.r.left + q.r.right - r.left - r.right) / 2 * dx : (q.r.top + q.r.bottom - r.top - r.bottom) / 2 * dy; if (avance < 6 || devant < -Math.min(dx ? r.width : r.height, dx ? q.r.width : q.r.height) * .5) continue;
    const cote = dx ? Math.max(0, q.r.top - r.bottom, r.top - q.r.bottom) + Math.abs(q.r.top + q.r.bottom - r.top - r.bottom) * .08 : Math.max(0, q.r.left - r.right, r.left - q.r.right) + Math.abs(q.r.left + q.r.right - r.left - r.right) * .08, v = Math.max(0, devant) + cote * 2.4; if (v < s) { s = v; m = q.el; } } return m;
}
/** Un curseur ou une liste changent avec la gauche et la droite */
function regle(e: HTMLElement, d: number): boolean {
  if (e instanceof HTMLInputElement && e.type === 'range') { const pas = (Number(e.max || 100) - Number(e.min || 0)) / 20; e.value = String(Number(e.value) + d * pas); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  if (e instanceof HTMLSelectElement) { const i = Math.max(0, Math.min(e.options.length - 1, e.selectedIndex + d)); if (i !== e.selectedIndex) { e.selectedIndex = i; e.dispatchEvent(new Event('change', { bubbles: true })); } return true; } return false;
}
const defile = (e: HTMLElement): HTMLElement => { let p: HTMLElement | null = e; while (p && p !== document.body) { if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; p = p.parentElement; } return document.scrollingElement as HTMLElement; };
function menus(z: HTMLElement, neufs: Bouton[], b: boolean[], l: number): void {
  const now = performance.now(); let dir: [number, number] | null = b[12] ? [0, -1] : b[13] ? [0, 1] : b[14] ? [-1, 0] : b[15] ? [1, 0] : l > .5 ? Math.abs(axes[0]) > Math.abs(axes[1]) ? [Math.sign(axes[0]), 0] : [0, Math.sign(axes[1])] : null; const a = retrouve(z);
  if (!dir) colle = false; else if (colle) dir = null; // les cartes s'ouvrent pendant qu'on court : le stick ne choisit rien avant d'être relâché
  if (Math.abs(droit[1]) > .2) defile(a ?? z).scrollBy(0, droit[1] * 18); const s = dir?.join() ?? ''; if (s !== sens) { sens = s; repete = 0; }
  if (dir && now >= repete) { repete = now + (repete ? 130 : 380); if (a && !(dir[0] && regle(a, dir[0]))) { const n = voisin(a.getBoundingClientRect(), cible(z).filter((e) => e !== a).map((el) => ({ el, r: el.getBoundingClientRect() })), dir); if (n) va(n); else if (dir[1]) defile(a).scrollBy({ top: dir[1] * 160, behavior: 'smooth' }); } }
  for (const k of neufs) {
    if (k === 'bas' && a) { if (jeu && now - ouvertA < 550) continue; /* des cartes s'ouvrent pendant qu'on attaque : ce doigt-là n'a rien choisi */ note(a); a.click(); } else if (k === 'droite') { const c = z.querySelector<HTMLElement>('.shead .x'); if (c && z.matches('.modal,[role=dialog]')) c.click(); else (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true })); }
    else if (k === 'start') { if (jeu) jeu('start'); else if (z === document.body) document.querySelector<HTMLElement>('.dock .btn.go:not([disabled]),.btn.go.big:not([disabled])')?.click(); }
    else if ((k === 'lb' || k === 'rb') && z === document.body) { const t = [...document.querySelectorAll<HTMLElement>('.tabs .tab')], i = t.findIndex((e) => e.classList.contains('on')); if (t.length) { const n = (i + (k === 'rb' ? 1 : -1) + t.length) % t.length; dernier = null; t[n].click(); va(document.querySelectorAll<HTMLElement>('.tabs .tab')[n]); } }
  }
}
const lance = () => { if (!raf) raf = window.setTimeout(tour, 14); };
/** À appeler une fois, au démarrage */
export function guetteManette(): void { if (!navigator.getGamepads) return; addEventListener('gamepadconnected', lance); if (pad()) lance(); for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, (v) => { if (v.isTrusted) mode(false); }, { capture: true, passive: true }); addEventListener('pointermove', (v) => { if (on && v.pointerType === 'mouse' && Math.abs(v.movementX) + Math.abs(v.movementY) > 6) mode(false); }, { passive: true }); }
