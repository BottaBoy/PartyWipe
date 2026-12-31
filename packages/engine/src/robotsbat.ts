// Les robots de la « Bataille de château » : ils suivent leur route avec leurs sbires, se battent quand ils sont les plus forts, et rentrent se soigner avant de tomber.
import { enFace, enRoute, surVoie, voies } from './champ';
import { auFoyer, autres, planDe, rappelle, tientB, vigueur, viseHeros, type Bataille, type EtatLieu } from './bataille';
import { RING, alive, choose, d2, dist, refresh, setInput, tap, type Party } from './game';
import type { HeroId } from './data';

/** Facile, normal, costaud */
export type NiveauB = 0 | 1 | 2;
/** Une fois sur combien il réussit un coup parfait ; sous quelle part de vie il rentre ; combien il doit être plus fort pour attaquer une équipe */
const ADRESSE = [.05, .38, .8], FUITE = [.16, .36, .34], AUDACE = [1.6, 1.1, .95];
/** Trois équipes équilibrées par nombre de héros : un costaud devant, un tireur, un soigneur ou un bagarreur */
export const EQUIPES_B: HeroId[][] = [['chevalier', 'archere', 'pretre'], ['paladine', 'mage', 'barde'], ['cuisiniere', 'artificier', 'druide'], ['chevalier', 'mage', 'pretre'], ['mime', 'demoniste', 'necro'], ['paladine', 'archere', 'druide']];
export const NOMS_B = ['Boulon', 'Cliquet', 'Rivet', 'Ressort', 'Escabeau', 'Manivelle', 'Engrenage', 'Poulie'];

/** Ses héros sont moins solides et frappent moins fort, ou l'inverse : bien jouer ne suffit pas à faire sentir un niveau */
const TREMPE = [-.2, 0, .25];
export function trempe(b: Bataille, c: number, id: string, niv: NiveauB): void { const p = b.g[c].players.find((q) => q.id === id); if (!p || !TREMPE[niv]) return; for (const h of p.heroes) { h.base = { ...h.base, pv: h.base.pv + TREMPE[niv], force: h.base.force + TREMPE[niv] }; h.m = h.base; } refresh(p); for (const h of p.heroes) h.hp = h.max; }
/** Ce que fait un robot, à appeler avant chaque pas. Il peut aussi tenir la place d'un joueur qui a perdu la liaison. */
export function robotB(b: Bataille, c: number, id: string, niv: NiveauB): () => void {
  const g = b.g[c], P = planDe(b), T = P.tours, i = g.players.findIndex((q) => q.id === id), p = g.players[i], n = g.players.length, [V0, V1] = voies(P, c), E = autres(b, c), chezMoi = P.chateaux[c];
  let route = n > 1 ? i % 2 ? V1 : V0 : Math.random() < .5 ? V0 : V1, tic = Math.floor(Math.random() * 6), rentre = false, sx = 0, sy = 0, pense = 0, ax = p.x, ay = p.y, bute = 0, biais = 0, essais = 0, but: EtatLieu | null = null, depuis = 0;
  const L = (v: number) => P.routes[v].l, autre = (v: number) => v === V0 ? V1 : V0, face = (v: number) => enFace(P, c, v), vivante = (v: number) => tientB(b, face(v)), miens = (v: number) => b.sb[c].filter((m) => m.b!.v === v && m.hp > 0), /** Ceux qui viennent vers moi par cette route, même partis d'un château plus loin */ leurs = (v: number) => E.flatMap((e) => b.sb[e].filter((m) => m.b!.v === v && m.hp > 0)), rivaux = () => E.flatMap((e) => b.g[e].players), murs = () => E.flatMap((e) => b.tr[e].filter((m) => m.hp > 0));
  /** Où en sont les sbires d'en face, mesuré depuis mon château : plus c'est petit, plus ça presse */
  const presse = (v: number) => leurs(v).reduce((a, m) => Math.min(a, L(v) - m.b!.s), L(v)), reste = (e: number, v: number) => b.tr[e].filter((m) => m.hp > 0 && m.b!.v === v), tourEux = (v: number) => reste(face(v), v).sort((x, y) => y.b!.n - x.b!.n)[0], tourMoi = (v: number) => reste(c, v).sort((x, y) => y.b!.n - x.b!.n)[0];
  /** D'une route à l'autre : tout droit par le milieu, jamais en passant sous le château d'en face */
  const traverse = () => { const a = enRoute(P, c, autre(route), p), z = enRoute(P, c, route, p); return surVoie(P, c, route, Math.min(a.d < z.d ? a.s : z.s, L(route) / 2 - 200)); };
  const vie = () => p.heroes.reduce((a, h) => a + (h.dead > 0 ? 0 : h.hp), 0) / p.heroes.reduce((a, h) => a + h.max, 0), force = (l: Party[]) => l.reduce((a, q) => a + vigueur(q), 0);
  const choisit = () => {
    const mort = !vivante(V0) ? V0 : !vivante(V1) ? V1 : -1; if (mort >= 0) { const u = presse(mort); route = u < 1500 && (n === 1 ? u < presse(autre(mort)) - 200 : i % 2 === 1 || u < 700) ? mort : autre(mort); return; } // le château d'à côté est tombé : on pousse vers celui qui reste, et on ne garde l'autre route que si des sbires y arrivent
    const a = presse(V0), z = presse(V1), l = rivaux(), lui = l.length === 1 && n === 1 && alive(l[0]) ? l[0] : null;
    if (lui && !auFoyer(b.g[E[0]], lui) && Math.min(a, z) > 900) { const k = vigueur(p) / Math.max(.1, vigueur(lui)), v = enRoute(P, c, V0, lui).d < enRoute(P, c, V1, lui).d ? V0 : V1; if (k > AUDACE[niv]) { route = v; return; } if (k < .7) { route = autre(v); return; } } // en duel : on cherche l'autre quand on est le plus fort, on l'évite sinon
    if (n === 1 || (n > 2 && i === 2)) { const u = presse(autre(route)); if (u < presse(route) - 420 && u < 2300) route = autre(route); return; }
    // de temps en temps toute l'équipe pousse la même route, celle où les tours d'en face ont le plus souffert
    const ensemble = b.t > 240 && b.t % 170 < 75, r0 = reste(face(V0), V0).length, r1 = reste(face(V1), V1).length, mieux = r0 === r1 ? Math.floor(b.t / 170) % 2 ? V1 : V0 : r0 < r1 ? V0 : V1; route = ensemble && presse(autre(mieux)) > 1100 ? mieux : i % 2 ? V1 : V0;
  };
  /** Un camp à signer vaut le détour s'il est de son côté, si rien ne presse, et si l'équipe est en forme. Le boss se tente à partir du niveau 8. */
  const signer = (): EtatLieu | null => {
    if (Math.random() > [.25, .8, 1][niv] || vie() < .7 || Math.min(presse(V0), presse(V1)) < 1000 || p.heroes.some((h) => h.dead > 0)) return null; let r: EtatLieu | null = null, bd = 950;
    for (const l of b.lieux) { if (!l.st || (l.k === 'contrat' && l.st === 1 && p.lvl < 8) || murs().some((m) => dist(m, l) < 380) || g.players.some((q) => q !== p && dist(q, l) < 260 && l.k !== 'contrat')) continue; const mien = dist(l, chezMoi), loin = Math.min(...E.map((e) => dist(l, P.chateaux[e]))); if (mien > loin + 120 || b.t < 60) continue; const d = dist(l, p); if (d < bd) { bd = d; r = l; } } return r;
  };
  /** Il pousse depuis une seconde sans avancer : un décor barre la ligne droite. Il le longe d'un côté, puis de l'autre, un peu plus longtemps à chaque fois. */
  const contourne = (x: number, y: number): [number, number] => {
    if ((!x && !y) || (p.gel ?? 0) > 0 || p.rap) { ax = p.x; ay = p.y; bute = biais = 0; return [x, y]; }
    if (Math.hypot(p.x - ax, p.y - ay) > 40) { ax = p.x; ay = p.y; bute = 0; if (!biais) essais = 0; } else if (!biais && ++bute >= 5) { biais = 4 + 3 * Math.min(4, essais++); bute = 0; }
    if (!biais) return [x, y]; biais--; const a = (essais % 2 ? 1 : -1) * 1.45, co = Math.cos(a), si = Math.sin(a); return [x * co - y * si, x * si + y * co];
  };
  return () => {
    // il appuie au bon moment s'il est adroit, sinon à la fin du cercle : ici rien ne part tout seul
    p.heroes.forEach((h, j) => h.sk.forEach((s, k) => { if (s.pret === undefined) return; if (s.ring > 1.35 && s.ring < 1.39 && Math.random() < ADRESSE[niv]) tap(g, id, j, k); else if (s.ring >= RING && s.ring < RING + .05) tap(g, id, j, k, 1); }));
    if (p.cards) { const l = p.cards.map((q, j) => ({ j, k: (q.k === 's' ? 2 : 1) + (niv > 1 && q.lvl > 1 ? .5 : 0) + Math.random() * [4, 1.6, .8][niv] })).sort((x, y) => y.k - x.k); choose(g, id, l[0].j); }
    if (++tic % 6) return; if (!alive(p)) { setInput(g, id, 0, 0); rentre = false; but = null; return; } if ((pense -= 6 / 30) <= 0) { pense = [6, 2.5, 1.2][niv]; choisit(); if (!but && !rentre) { but = signer(); depuis = b.t; } }
    const v = vie(), foyer = auFoyer(g, p), ici = enRoute(P, c, route, p), pres = (r: number) => rivaux().filter((q) => alive(q) && d2(q, p) < r * r), amis = g.players.filter((q) => q !== p && alive(q) && d2(q, p) < 520 * 520), eux = pres(520), k = eux.length ? force([p, ...amis]) / Math.max(.1, force(eux)) : 9, visee = murs().find((m) => m.b!.col?.some((q) => q[0] === c && q[1] === i));
    if (v < FUITE[niv] || (p.heroes.some((h) => h.dead > 0) && v < .55 && !eux.length)) rentre = true; if (rentre && foyer && v > .93) rentre = false; if (but && (rentre || !but.st || b.t - depuis > 45 || (eux.length && k < .85) || presse(route) < 650)) but = null;
    let bx = p.x, by = p.y, stop = false; const vers = (s: number) => { const q = ici.d > 170 ? traverse() : surVoie(P, c, route, ici.s + Math.max(-130, Math.min(130, s - ici.s))); bx = q.x; by = q.y; stop = ici.d <= 170 && Math.abs(s - ici.s) < 26; };
    const sousTour = (o: Party, r = 300) => murs().some((m) => dist(m, o) < r); viseHeros(b, c, id, eux.length > 0 && k > AUDACE[niv] && !rentre && !(niv && sousTour(eux[0]) && k < 2.2));
    if (rentre) { const danger = pres(620).length || E.some((e) => b.sb[e].some((m) => d2(m, p) < 330 * 330)) || murs().some((m) => d2(m, p) < 340 * 340) || b.lieux.some((l) => l.m.some((m) => d2(m, p) < 300 * 300)); if (foyer || (!danger && ici.s > 700)) { stop = true; if (!foyer && !p.rap) rappelle(b, c, id); } else vers(-200); }
    else if (foyer && p.heroes.some((h) => h.dead > 0 && h.dead < 9)) stop = true; // on attend celui qui se relève
    else if (but) { const m = but.m.filter((q) => q.hp > 0).sort((x, y) => d2(x, p) - d2(y, p))[0], o = but.st === 1 && m ? m : but, l = dist(o, p) || 1, r = o === m ? 70 : 24; stop = l < r; bx = o.x; by = o.y; }
    else if (visee && niv) vers(Math.max(120, ici.s - 320)); // la tour ne vise plus que nous : on sort de sa zone
    else {
      const M = miens(route), av = M.reduce((a, m) => Math.max(a, m.b!.s), 0), D = presse(route), tE = tourEux(route), sE = tE ? L(route) - T[tE.b!.n] : L(route), tM = tourMoi(route), garde = tM ? T[tM.b!.n] + 90 : 260, appui = M.filter((m) => m.b!.s > sE - 330).length;
      let s = D < L(route) && D < av + 260 ? D - (niv ? 70 : 20) : av - 30; if (!av) s = Math.min(D - 60, garde); if (av && D < av - 500) s = D; if (appui < (niv ? 2 : 1)) s = Math.min(s, sE - 390); // jamais sous une tour sans sbires devant
      if (eux.length && k < .7) s = Math.min(s, ici.s - 260); vers(Math.max(120, s));
      if (eux.length && k > AUDACE[niv] && !(sousTour(eux[0]) && k < 2.2) && !E.some((e) => dist(eux[0], P.chateaux[e]) <= 420)) { const o = [...eux].sort((x, y) => vigueur(x) - vigueur(y))[0], l = dist(o, p) || 1; bx = o.x + (p.x - o.x) / l * 70; by = o.y + (p.y - o.y) / l * 70; stop = l < 90; }
    }
    const l = Math.hypot(bx - p.x, by - p.y) || 1, x = stop ? 0 : (bx - p.x) / l, y = stop ? 0 : (by - p.y) / l; if (stop && (rentre || foyer)) { sx = sy = 0; } const vif = [.16, .5, .7][niv]; sx += (x - sx) * vif; sy += (y - sy) * vif; const q = Math.hypot(sx, sy), [ix, iy] = contourne(q > .25 ? sx / q : 0, q > .25 ? sy / q : 0); setInput(g, id, ix, iy);
  };
}
