// Les robots de la « Bataille de château » : ils suivent leur route avec leurs sbires, se battent quand ils sont les plus forts, et rentrent se soigner avant de tomber.
import { ROUTES, CHATEAUX, PAS_TOUR, enRoute, surVoie } from './champ';
import { auFoyer, rappelle, vigueur, viseHeros, type Bataille } from './bataille';
import { alive, choose, d2, dist, refresh, setInput, tap, type Party } from './game';
import type { HeroId } from './data';

/** Facile, normal, costaud */
export type NiveauB = 0 | 1 | 2;
/** Une fois sur combien il réussit un coup parfait ; sous quelle part de vie il rentre ; combien il doit être plus fort pour attaquer une équipe */
const ADRESSE = [.05, .38, .8], FUITE = [.16, .36, .34], AUDACE = [1.6, 1.1, .95];
/** Trois équipes équilibrées par nombre de héros : un costaud devant, un tireur, un soigneur ou un bagarreur */
export const EQUIPES_B: HeroId[][] = [['chevalier', 'archere', 'pretre'], ['paladine', 'mage', 'barde'], ['cuisiniere', 'artificier', 'druide'], ['chevalier', 'mage', 'pretre'], ['mime', 'demoniste', 'necro'], ['paladine', 'archere', 'druide']];
export const NOMS_B = ['Boulon', 'Cliquet', 'Rivet', 'Ressort', 'Escabeau', 'Manivelle'];

/** Ses héros sont moins solides et frappent moins fort, ou l'inverse : bien jouer ne suffit pas à faire sentir un niveau */
const TREMPE = [-.2, 0, .25];
export function trempe(b: Bataille, c: number, id: string, niv: NiveauB): void { const p = b.g[c].players.find((q) => q.id === id); if (!p || !TREMPE[niv]) return; for (const h of p.heroes) { h.base = { ...h.base, pv: h.base.pv + TREMPE[niv], force: h.base.force + TREMPE[niv] }; h.m = h.base; } refresh(p); for (const h of p.heroes) h.hp = h.max; }
/** Ce que fait un robot, à appeler avant chaque pas */
export function robotB(b: Bataille, c: number, id: string, niv: NiveauB): () => void {
  const g = b.g[c], f = b.g[1 - c], i = g.players.findIndex((q) => q.id === id), p = g.players[i], n = g.players.length; let route = n > 1 ? i % 2 : Math.random() < .5 ? 0 : 1, tic = Math.floor(Math.random() * 6), rentre = false, sx = 0, sy = 0, pense = 0, ax = p.x, ay = p.y, bute = 0, biais = 0, essais = 0;
  const L = (v: number) => ROUTES[v].l, miens = (v: number) => b.sb[c].filter((m) => m.b!.v === v && m.hp > 0), leurs = (v: number) => b.sb[1 - c].filter((m) => m.b!.v === v && m.hp > 0);
  /** Où en sont les sbires d'en face, mesuré depuis mon château : plus c'est petit, plus ça presse */
  const presse = (v: number) => leurs(v).reduce((a, m) => Math.min(a, L(v) - m.b!.s), L(v)), tourEux = (v: number) => b.tr[1 - c].filter((m) => m.hp > 0 && m.b!.v === v).sort((x, y) => y.b!.n - x.b!.n)[0], tourMoi = (v: number) => b.tr[c].filter((m) => m.hp > 0 && m.b!.v === v).sort((x, y) => y.b!.n - x.b!.n)[0];
  /** D'une route à l'autre : tout droit par le milieu, jamais en passant sous le château d'en face */
  const traverse = () => { const a = enRoute(c, 1 - route, p), z = enRoute(c, route, p); return surVoie(c, route, Math.min(a.d < z.d ? a.s : z.s, L(route) / 2 - 200)); };
  const vie = () => p.heroes.reduce((a, h) => a + (h.dead > 0 ? 0 : h.hp), 0) / p.heroes.reduce((a, h) => a + h.max, 0);
  const choisit = () => {
    const a = presse(0), z = presse(1), autre = 1 - route, lui = f.players.length === 1 && n === 1 && alive(f.players[0]) ? f.players[0] : null;
    if (lui && !auFoyer(f, lui) && Math.min(a, z) > 900) { const k = vigueur(p) / Math.max(.1, vigueur(lui)), v = enRoute(c, 0, lui).d < enRoute(c, 1, lui).d ? 0 : 1; if (k > AUDACE[niv]) { route = v; return; } if (k < .7) { route = 1 - v; return; } } // en duel : on cherche l'autre quand on est le plus fort, on l'évite sinon
    if (n === 1 || (n > 2 && i === 2)) { if ((autre ? z : a) < (route ? z : a) - 420 && (autre ? z : a) < 2300) route = autre; return; }
    // de temps en temps toute l'équipe pousse la même route, celle où les tours d'en face ont le plus souffert
    const ensemble = b.t > 240 && b.t % 170 < 75, reste = (v: number) => b.tr[1 - c].filter((m) => m.hp > 0 && m.b!.v === v).length, mieux = reste(0) === reste(1) ? Math.floor(b.t / 170) % 2 : reste(0) < reste(1) ? 0 : 1; route = ensemble && presse(1 - mieux) > 1100 ? mieux : i % 2;
  };
  /** Il pousse depuis une seconde sans avancer : un décor barre la ligne droite. Il le longe d'un côté, puis de l'autre, un peu plus longtemps à chaque fois. */
  const contourne = (x: number, y: number): [number, number] => {
    if ((!x && !y) || (p.gel ?? 0) > 0 || p.rap) { ax = p.x; ay = p.y; bute = biais = 0; return [x, y]; }
    if (Math.hypot(p.x - ax, p.y - ay) > 40) { ax = p.x; ay = p.y; bute = 0; if (!biais) essais = 0; } else if (!biais && ++bute >= 5) { biais = 4 + 3 * Math.min(4, essais++); bute = 0; }
    if (!biais) return [x, y]; biais--; const a = (essais % 2 ? 1 : -1) * 1.45, co = Math.cos(a), si = Math.sin(a); return [x * co - y * si, x * si + y * co];
  };
  return () => {
    p.heroes.forEach((h, j) => h.sk.forEach((s, k) => { if (s.ring > 1.35 && s.ring < 1.39 && Math.random() < ADRESSE[niv]) tap(g, id, j, k); }));
    if (p.cards) { const l = p.cards.map((q, j) => ({ j, k: (q.k === 's' ? 2 : 1) + (niv > 1 && q.lvl > 1 ? .5 : 0) + Math.random() * [4, 1.6, .8][niv] })).sort((x, y) => y.k - x.k); choose(g, id, l[0].j); }
    if (++tic % 6) return; if (!alive(p)) { setInput(g, id, 0, 0); rentre = false; return; } if ((pense -= 6 / 30) <= 0) { pense = [6, 2.5, 1.2][niv]; choisit(); }
    const v = vie(), foyer = auFoyer(g, p), ici = enRoute(c, route, p), pres = (r: number) => f.players.filter((q) => alive(q) && d2(q, p) < r * r), amis = g.players.filter((q) => q !== p && alive(q) && d2(q, p) < 520 * 520), eux = pres(520), force = (l: Party[]) => l.reduce((a, q) => a + vigueur(q), 0), k = eux.length ? force([p, ...amis]) / Math.max(.1, force(eux)) : 9;
    if (v < FUITE[niv] || (p.heroes.some((h) => h.dead > 0) && v < .55 && !eux.length)) rentre = true; if (rentre && foyer && v > .93) rentre = false; let bx = p.x, by = p.y, stop = false; const vers = (s: number) => { const q = ici.d > 170 ? traverse() : surVoie(c, route, ici.s + Math.max(-130, Math.min(130, s - ici.s))); bx = q.x; by = q.y; stop = ici.d <= 170 && Math.abs(s - ici.s) < 26; };
    viseHeros(b, c, id, eux.length > 0 && k > AUDACE[niv] && !rentre);
    if (rentre) { const danger = pres(620).length || b.sb[1 - c].some((m) => d2(m, p) < 330 * 330) || b.tr[1 - c].some((m) => m.hp > 0 && d2(m, p) < 340 * 340); if (foyer || (!danger && ici.s > 700)) { stop = true; if (!foyer && !p.rap) rappelle(b, c, id); } else vers(-200); }
    else if (foyer && p.heroes.some((h) => h.dead > 0 && h.dead < 9)) stop = true; // on attend celui qui se relève
    else {
      const M = miens(route), av = M.reduce((a, m) => Math.max(a, m.b!.s), 0), E = presse(route), tE = tourEux(route), sE = tE ? L(route) - PAS_TOUR[tE.b!.n] : L(route), tM = tourMoi(route), garde = tM ? PAS_TOUR[tM.b!.n] + 90 : 260, appui = M.filter((m) => m.b!.s > sE - 330).length;
      let s = E < L(route) && E < av + 260 ? E - (niv ? 70 : 20) : av - 30; if (!av) s = Math.min(E - 60, garde); if (av && E < av - 500) s = E; if (appui < (niv ? 2 : 1)) s = Math.min(s, sE - 390); // jamais sous une tour sans sbires devant
      if (eux.length && k < .7) s = Math.min(s, ici.s - 260); vers(Math.max(120, s));
      if (eux.length && k > AUDACE[niv] && !b.tr[1 - c].some((m) => m.hp > 0 && dist(m, eux[0]) < 300 && k < 2.2) && dist(eux[0], CHATEAUX[1 - c]) > 420) { const o = [...eux].sort((x, y) => vigueur(x) - vigueur(y))[0], l = dist(o, p) || 1; bx = o.x + (p.x - o.x) / l * 70; by = o.y + (p.y - o.y) / l * 70; stop = l < 90; }
    }
    const l = Math.hypot(bx - p.x, by - p.y) || 1, x = stop ? 0 : (bx - p.x) / l, y = stop ? 0 : (by - p.y) / l; if (stop && (rentre || foyer)) { sx = sy = 0; } const vif = [.16, .5, .7][niv]; sx += (x - sx) * vif; sy += (y - sy) * vif; const q = Math.hypot(sx, sy), [ix, iy] = contourne(q > .25 ? sx / q : 0, q > .25 ? sy / q : 0); setInput(g, id, ix, iy);
  };
}
