// L'écran de fin est un parchemin : il se déroule entre deux rouleaux de bois, puis une plume y écrit tout, très vite. Un appui, une touche ou un coup de molette, et tout est écrit.
import { play } from '../game/audio';
import { PLUME } from './bravo';
import { h } from './dom';

/** Dérouler, puis écrire ce qui tient à l'écran, puis le reste, plus bas : en millisecondes */
export const DEROULE = 1050, ECRIT = 2300, SUITE = 700;
/** « Bravo ! » a déjà sa plume : la nôtre attend qu'elle ait fini */
const APRES_BRAVO = 2300;
/** À la fin d'une partie on a encore les doigts sur les touches : les appuis des premiers instants, et une touche restée enfoncée, ne comptent pas */
const GRACE = 500;
type Pas = { a: Text; o: HTMLElement; fait: Text; reste: HTMLElement; s: string; n: number } | { e: Element };
const calme = (): boolean => document.body.classList.contains('calme') || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Pose les rouleaux et la feuille. Rend de quoi tout finir d'un coup. */
export function parchemin(main: HTMLElement): void {
  const corps = main.querySelector<HTMLElement>('.wbody'); if (!corps) return; const bas = h('span.rlx.bas', { 'aria-hidden': 'true' }); corps.prepend(h('span.feuille', { 'aria-hidden': 'true' }), h('span.rlx', { 'aria-hidden': 'true' })); corps.append(bas); if (calme()) return;
  main.classList.add('roule'); main.setAttribute('aria-busy', 'true'); requestAnimationFrame(() => deroule(main, corps, bas));
}
function deroule(main: HTMLElement, corps: HTMLElement, bas: HTMLElement): void {
  if (!main.isConnected) { main.classList.remove('roule'); return; } const H = corps.offsetHeight, vu = Math.min(H, innerHeight - corps.getBoundingClientRect().top), pas = prepare(corps, main.classList.contains('bravo')), plume = h('span.ecrivain', { 'aria-hidden': 'true', html: PLUME }), mobile = h('span.rlx.descend', { 'aria-hidden': 'true' });
  corps.style.clipPath = `inset(0 -60px ${Math.max(0, H - 30)}px -60px)`; let i = 0, fini = false, raf = 0; const t0 = performance.now(), attente = main.classList.contains('bravo') ? APRES_BRAVO : 0; corps.append(mobile, plume); play('deroule');
  // ce qui est sous le bord de l'écran s'écrit bien plus vite
  const poids = pas.map((p) => 'e' in p ? 3 : p.s.length), sous = pas.findIndex((p) => ('e' in p ? p.e : p.o).getBoundingClientRect().top > innerHeight), K = sous < 0 ? pas.length : sous, A = poids.slice(0, K).reduce((a, b) => a + b, 0) || 1, B = poids.slice(K).reduce((a, b) => a + b, 0);
  const finir = (): void => { if (fini) return; fini = true; cancelAnimationFrame(raf); for (const p of pas) if ('e' in p) p.e.classList.remove('cache'); else p.o.replaceWith(p.a); plume.remove(); mobile.remove(); bas.hidden = false; corps.style.clipPath = ''; main.classList.remove('roule'); main.removeAttribute('aria-busy'); for (const [k, o] of ECOUTE) removeEventListener(k, appui, o); };
  const appui = (e: Event): void => { if (performance.now() - t0 > GRACE && !(e as KeyboardEvent).repeat) finir(); };
  const ECOUTE: [string, AddEventListenerOptions][] = [['pointerdown', { capture: true }], ['keydown', { capture: true }], ['wheel', { passive: true }]]; for (const [k, o] of ECOUTE) addEventListener(k, appui, o); bas.hidden = vu < H;
  let ecrits = 0; const tour = (n: number): void => {
    if (!main.isConnected) { finir(); return; } raf = requestAnimationFrame(tour); const t = n - t0, u = Math.min(1, t / DEROULE), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, y = 30 + (vu - 30) * e;
    if (u < 1) { corps.style.clipPath = `inset(0 -60px ${Math.max(0, H - y - 22)}px -60px)`; mobile.style.transform = `translateY(${Math.min(y, vu) - 13}px)`; return; } if (!mobile.hidden) { mobile.hidden = true; corps.style.clipPath = ''; play('plume'); }
    const w = t - DEROULE - attente; if (w < 0) return; const but = w < ECRIT ? A * w / ECRIT : A + B * Math.min(1, (w - ECRIT) / SUITE); let x = 0, y2 = 0, la = false;
    while (i < pas.length && ecrits < but) {
      const p = pas[i]; if ('e' in p) { p.e.classList.remove('cache'); p.e.classList.add('dessine'); ecrits += 3; i++; continue; }
      const c = Math.min(p.s.length - p.n, Math.ceil(but - ecrits)); p.n += c; ecrits += c; p.fait.data = p.s.slice(0, p.n); p.reste.textContent = p.s.slice(p.n); if (p.n >= p.s.length) i++; const r = p.reste.getClientRects()[0] ?? p.o.getClientRects()[p.o.getClientRects().length - 1]; if (r) { x = p.n < p.s.length ? r.left : r.right; y2 = r.bottom; la = true; }
    }
    if (la) { const o = corps.getBoundingClientRect(); if (y2 < innerHeight + 20) { plume.style.transform = `translate(${x - o.left}px,${y2 - o.top - 4}px) rotate(${Math.sin(n / 26) * 9}deg)`; plume.classList.add('va'); } else plume.classList.remove('va'); if (w < ECRIT) play('plume'); }
    if (i >= pas.length) finir();
  }; raf = requestAnimationFrame(tour);
}
/** Relève tout ce qu'il y a à écrire, dans l'ordre de la page. Le texte garde sa place, caché, pour que rien ne bouge pendant qu'on écrit. */
function prepare(corps: HTMLElement, bravo: boolean): Pas[] {
  const l: Pas[] = [], va = (n: Node): void => {
    if (n instanceof Text) { if (!n.data.trim()) return; const fait = new Text(''), reste = h('span.reste'), o = h('span.ecrit', null, fait, reste); reste.textContent = n.data; const p: Pas = { a: n, o, fait, reste, s: n.data, n: 0 }; n.replaceWith(o); l.push(p); return; }
    if (!(n instanceof Element) || n.classList.contains('rlx') || n.classList.contains('feuille') || n.classList.contains('wbtns') || (bravo && n.classList.contains('wtitle'))) return;
    if (n instanceof SVGElement || n.tagName === 'IMG' || n.matches('.wscene,.btn')) { n.classList.add('cache'); l.push({ e: n }); return; } if (n.matches('.wcard')) { n.classList.add('cache'); l.push({ e: n }); }
    for (const c of [...n.childNodes]) va(c);
  }; for (const c of [...corps.childNodes]) va(c); return l;
}
