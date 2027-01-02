// Une carte choisie brille, s'avance un peu, puis part en éclats vers le héros qui la reçoit. Les deux autres s'effacent.
// Tout se joue sur des copies, posées par-dessus l'écran : la partie, elle, n'attend pas.
import { h } from '../ui/dom';

/** Durées, en millisecondes : elle brille, puis elle éclate ; les éclats volent ; le gain reste sur le portrait */
export const BRILLE = 260, VOLE = 520, RESTE = 1500;
/** Plus d'éclats pour une grande carte que pour une case de téléphone */
const combienDe = (r: DOMRect): number => Math.round(Math.min(64, 22 + r.width * r.height / 900));
const calme = (): boolean => document.body.classList.contains('calme') || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** `vers` : le portrait de celui qui la reçoit, ou ceux de toute l'équipe. `arrive` : les éclats y sont. */
export function envole(root: HTMLElement, cartes: HTMLElement[], i: number, vers: HTMLElement[], teintes: string[], arrive: () => void): void {
  const la = cartes.map((e) => e.getBoundingClientRect()), R = la[i]; if (calme() || !R?.width) { arrive(); return; }
  const de = cartes[i].closest('.cards'), boite = h(`div.envols${de?.classList.contains('side') ? '.side' : ''}`, { 'aria-hidden': 'true' });
  cartes.forEach((e, j) => { const c = e.cloneNode(true) as HTMLElement, r = la[j]; c.removeAttribute('id'); c.tabIndex = -1; c.classList.remove('appui'); c.classList.add(j === i ? 'prise' : 'laissee'); c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; boite.append(c); });
  root.append(boite); window.setTimeout(() => boite.remove(), BRILLE + 260); window.setTimeout(() => eclats(root, R, vers.filter((e) => e.isConnected).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0), teintes), BRILLE); window.setTimeout(arrive, BRILLE + VOLE * .8);
}
/** Les éclats : ils s'écartent un peu, puis filent vers les portraits. La toile ne couvre que leur trajet. */
function eclats(root: HTMLElement, R: DOMRect, vers: DOMRect[], teintes: string[]): void {
  if (!root.isConnected) return; const buts = vers.length ? vers : [R], M = 44, x0 = Math.min(R.left, ...buts.map((b) => b.left)) - M, y0 = Math.min(R.top, ...buts.map((b) => b.top)) - M, x1 = Math.max(R.right, ...buts.map((b) => b.right)) + M, y1 = Math.max(R.bottom, ...buts.map((b) => b.bottom)) + M;
  const c = h<HTMLCanvasElement>('canvas.eclats', { 'aria-hidden': 'true' }), d = Math.min(1.5, devicePixelRatio || 1), w = x1 - x0, H = y1 - y0; c.width = Math.ceil(w * d); c.height = Math.ceil(H * d); c.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${H}px`; const k = c.getContext('2d'); if (!k) return; k.scale(d, d); root.append(c);
  const P = Array.from({ length: combienDe(R) }, (_, n) => { const a = Math.random() * 6.283, v = 10 + Math.random() * 30, b = buts[n % buts.length], x = R.left + Math.random() * R.width - x0, y = R.top + Math.random() * R.height - y0; return { x, y, ex: x + Math.cos(a) * v, ey: y + Math.sin(a) * v - 8, bx: b.left + b.width / 2 - x0 + (Math.random() - .5) * b.width * .5, by: b.top + b.height / 2 - y0 + (Math.random() - .5) * b.height * .5, t: Math.random() * .28, r: 2 + Math.random() * 3.2, c: teintes[n % teintes.length] }; });
  const t0 = performance.now(), pas = (): void => {
    const u = (performance.now() - t0) / VOLE; if (u >= 1.05 || !c.isConnected) { c.remove(); return; } k.clearRect(0, 0, w, H);
    for (const p of P) { const q = Math.max(0, Math.min(1, (u - p.t) / (1 - p.t))), o = Math.min(1, u / .3), e = q * q * (3 - 2 * q), x = (p.x + (p.ex - p.x) * o) * (1 - e) + p.bx * e, y = (p.y + (p.ey - p.y) * o) * (1 - e) + p.by * e, r = p.r * (1 - q * .55); k.beginPath(); k.arc(x, y, r, 0, 6.283); k.fillStyle = p.c; k.fill(); k.lineWidth = 1.2; k.strokeStyle = 'rgba(58,32,16,.75)'; k.stroke(); }
    requestAnimationFrame(pas);
  }; requestAnimationFrame(pas); window.setTimeout(() => c.remove(), VOLE * 3); // onglet caché : rien ne reste
}
/** Ce que le héros vient de gagner, un instant sur son portrait */
export function gagne(root: HTMLElement, face: HTMLElement | undefined, dedans: () => Node): void {
  const r = face?.getBoundingClientRect(); if (!r?.width) return; const e = h('div.gagne', { 'aria-hidden': 'true' }, dedans()); e.style.left = `${r.left + r.width / 2}px`; e.style.top = `${r.top + r.height * .45}px`; root.append(e);
  face!.classList.remove('recoit'); void face!.offsetWidth; face!.classList.add('recoit'); window.setTimeout(() => face!.classList.remove('recoit'), 500); window.setTimeout(() => e.remove(), RESTE);
}
