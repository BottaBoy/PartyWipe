// Le pilote des essais : fuit les ennemis, évite les zones rouges, va vers les coffres et les sources, tape les attaques.
// bain : fonce au contraire dans les monstres, pour vérifier que c'est dangereux.
import { ABRI, MOBS, PRES_POINT, ROULE, auFil, boulePos, boussole, butSalle, chemin, etageDe, pasSommet, trajetM, vue, feuProche, choose, estDonjon, guide, placeOf, planDonjon, setInput, tap, worldOf, type Game } from '../packages/engine/src/index.ts';
/** Où aller pendant un événement */
export const but = (g: Game, pi: number): { x: number; y: number } | null => {
  const v = g.vil, proces = g.lieu?.k === 'arene' && g.lieu.demon === 'garou' && g.lieu.ph === 0; if (v && proces) { const c = (g.choses ?? []).filter((q) => q.k === 'gens' && v.su.every((s, t) => s < 0 || (Number(q.nom) >> t & 1) === s))[0]; return c ? { x: c.x, y: c.y + 34 } : null; }
  if (g.meteo?.ph && !g.lieu && !process.env.SANSF) { const f = feuProche(worldOf(g.seed), g.players[pi]); if (f) return f.d < ABRI * .6 ? g.players[pi] : f.f; } // tempête : vers le feu le plus proche. SANSF=1 : il la brave
  const f = (k: string) => g.choses?.find((c) => c.k === k), e = g.evt, pt = f('point'); if (pt && g.arch?.ph === 'lecture' && !process.env.SANSP) return Math.hypot(pt.x - g.players[pi].x, pt.y - g.players[pi].y) < PRES_POINT * .5 ? g.players[pi] : pt; const BO = g.bois; if (BO && BO.ph !== 'fete' && !process.env.SANSV) { // le Bois : une torche, la lanterne la plus proche, puis les bougies de l'arène. SANSV=1 : il se promène dans le noir
    const p = g.players[pi], pres = (k: string, ok: (st: number) => boolean) => (g.choses ?? []).filter((c) => c.k === k && ok(c.st)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)), va = (c: { x: number; y: number } | undefined, r: number) => !c ? null : Math.hypot(c.x - p.x, c.y - p.y) < r ? p : c; if (g.lieu) return g.lieu.k === 'arene' && g.lieu.demon === 'eteignoir' ? va(pres('bougie', (s) => s !== 2)[pi % 2] ?? pres('bougie', (s) => s !== 2)[0], 50) : null;
    if (BO.ph === 'vient') return va(pres('lanterne', (s) => s === 2)[0], 120); const l = pres('lanterne', (s) => s !== 2)[0], t = pres('torche', () => true)[0], dt = t ? Math.hypot(t.x - p.x, t.y - p.y) : 1e9; if (!g.choses?.some((c) => c.k === 'porte')) return (p.torche ?? 0) > 3 ? va(l, 80) : dt < 520 ? t : va(l, 80);
  }
  if (g.lieu || process.env.SANS) return null; if (v && v.ph !== 'fete' && !process.env.SANSV) { // Sainte-Méfiance : la maison attaquée, puis les traces, puis la cloche. SANSV=1 : il se promène
    const m = (g.choses ?? []).find((c) => c.k === 'maison' && c.st === 1), p = g.players[pi], cl = f('cloche'); if (m) return { x: m.x, y: m.y + 185 }; const tr = (g.choses ?? []).filter((c) => c.k === 'trace').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (tr) return tr; if (cl && v.ph === 'jour' && v.su.every((s) => s >= 0)) return v.pret ? cl : { x: cl.x, y: cl.y + 260 };
  }
  const C = g.conv; if (C && C.ph !== 'fete' && !process.env.SANSV) { // le convoi : casser les chaînes, choisir une route (OSE=1 : celle des coffres), porter des salades
    const p = g.players[pi], pres = (l: { x: number; y: number }[]) => [...l].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], t = pres(g.mobs.filter((m) => m.k === 'percepteur' && m.st === 'chaine')); if (t) return Math.hypot(t.x - p.x, t.y - p.y) < 95 ? p : t;
    if (C.ph === 'choix') return (g.choses ?? []).find((c) => c.k === 'panneau' && c.st === (process.env.OSE ? 1 : 0)) ?? null; const n = C.port[pi] ?? 0, s = pres((g.choses ?? []).filter((c) => c.k === 'salade'));
    if (C.ph !== 'coquille' && n && (n >= 3 || C.faim < 9 || !s) && C.faim < 50) return Math.hypot(C.x - p.x, C.y - p.y) < 110 ? p : C; if (s && n < 3) return s; return Math.hypot(C.x - p.x, C.y - p.y) < 150 ? p : C;
  }
  const A = g.arch; if (A && A.ph === 'cherche' && !process.env.SANSV) { // les Archives : le catalogue, l'étagère de la fiche, et retour. FOUILLE=1 : il ouvre tout ce qu'il trouve dans le bon rayon
    const p = g.players[pi], cat = f('catalogue')!, E = worldOf(g.seed).arch!.et, m = placeOf(g).murs!, vers = (e: { x: number; y: number }) => { const l = [54, -54].map((d) => ({ x: e.x, y: e.y + d })).sort((a, b) => trajetM(m, p, a) - trajetM(m, p, b))[0]; return Math.hypot(l.x - p.x, l.y - p.y) < 26 ? p : l; };
    if (!A.ouv || A.ch.some((c) => c.st === 2 && c.par === pi)) return cat; const sol = A.ch.find((c) => c.st === 3); if (sol) return sol; const l = A.ch.filter((c) => c.st === 1).map((c) => E[c.e]).sort((a, b) => trajetM(m, p, a) - trajetM(m, p, b))[pi % 2 && A.ch.filter((c) => c.st === 1).length > 1 ? 1 : 0];
    if (l) return vers(process.env.FOUILLE ? E.filter((e, i) => e.r === l.r && !(A.lus & 1 << i) && !A.bas.includes(e.id)).sort((a, b) => trajetM(m, p, a) - trajetM(m, p, b))[0] ?? l : l);
  }
  const porte = f('porte'); if (porte && !process.env.SANSD) return porte.st ? porte : { x: porte.x, y: porte.y + 120 }; if (!e?.k) { const p = g.players[pi], l = g.t < Number(process.env.PYL ?? 150) ? [] : (g.choses ?? []).filter((c) => c.k === 'pilone' && !c.st).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)); return l[0] ? { x: l[0].x, y: l[0].y + 125 } : null; } // SANS=1 : il ignore les événements. Au trône, il va casser les pylônes à partir de 150 s (PYL=…)
  if (e.k === 'oeuf') return e.par === pi ? f('nid') ?? null : e.par < 0 ? f('oeuf') ?? null : null;
  if (e.k === 'cage') return f('cage') ?? null; if (e.k === 'autel') return f('autelm') ?? null; if (e.k === 'tombes') return { x: e.px, y: e.py };
  if (e.k === 'procession') { const m = g.mobs.find((q) => q.k === 'tresorier' && q.fixe); return m ? { x: m.x - Math.cos(e.a) * 40, y: m.y - Math.sin(e.a) * 40 } : null; }
  return null;
};
export const pilote = (g: Game, id: string, skill: number, bain = false) => {
  const p = g.players.find((q) => q.id === id)!, w = worldOf(g.seed); let sx = 0, sy = 0, vie = 0, fige = 0, vide = 0; // en donjon : vie des ennemis réveillés, et depuis quand elle ne baisse plus
  const jouer = (): void => {
    p.heroes.forEach((h, i) => h.sk.forEach((s, j) => { if (s.ring > 1.35 && s.ring < 1.39 && Math.random() < skill) tap(g, id, i, j); }));
    if (p.cards) choose(g, id, Math.floor(Math.random() * p.cards.length));
  };
  // sur la montagne : une source quand l'équipe est mal en point, un coffre s'il est tout près
  const detour = (q: ReturnType<typeof pasSommet>): ReturnType<typeof pasSommet> => {
    if (!q || q.vite || g.lieu || !w.fal) return q; const mal = p.heroes.some((h) => h.dead > 0) || p.heroes.reduce((a, h) => a + h.hp / h.max, 0) / p.heroes.length < .55, e = etageDe(p);
    const c = w.places.filter((o) => (o.k === 'source' ? mal : o.k === 'coffre') && !(g.used[o.id] === -1 || g.used[o.id] > g.t) && etageDe(o) === e && Math.hypot(o.x - p.x, o.y - p.y) < (o.k === 'source' ? 1300 : 520)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (!c) return q; const b = boussole(w.fal, p, c); return { x: b.x, y: b.y, vite: false, pres: 0 };
  };
  return () => {
    if (Math.round(g.t * 30) % 6 === 0) {
      let x = 0, y = 0;
      if (bain) { const m = g.mobs.filter((q) => q.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (m) { const d = Math.hypot(m.x - p.x, m.y - p.y) || 1; if (d > 24) { x = (m.x - p.x) / d; y = (m.y - p.y) / d; } } setInput(g, id, x, y); }
      else {
        const M = placeOf(g).murs; for (const m of g.mobs) { if (m.noir) continue; if (M && Math.hypot(m.x - p.x, m.y - p.y) < 190 && !vue(M, p, m, 0)) continue; if (m.k === 'pouledor' || m.k === 'tombeau' || m.k === 'pilone' || m.k === 'ombre' || m.k === 'percepteur') continue; const d = Math.hypot(m.x - p.x, m.y - p.y) || 1; if (d < 190) { x -= (m.x - p.x) / d * (190 - d) / 190; y -= (m.y - p.y) / d * (190 - d) / 190; } }
        for (const z of g.zones) if (z.foe) {
          if (z.k === 'anneau') { const d = Math.hypot(p.x - z.x, p.y - z.y) || 1, e = d - z.r; if (Math.abs(e) < z.w + 42) { const k = e >= 0 ? 1.5 : -1.5; x += (p.x - z.x) / d * k; y += (p.y - z.y) / d * k; } continue; } // anneaux du roi : le bord le plus proche
          if (g.conv?.vo?.vise && z.k === 'ligne') continue;
          if (z.k === 'barriere') continue; if (z.k === 'ligne' || z.k === 'rang') { const c = Math.cos(z.a), s = Math.sin(z.a), dx = p.x - z.x, dy = p.y - z.y, l = dx * c + dy * s, q = dy * c - dx * s; if (l > -30 && l < z.r + 30 && Math.abs(q) < z.w + 45) { const k = q >= 0 ? 1.4 : -1.4; x -= s * k; y += c * k; } continue; }
          const d = Math.hypot(z.x - p.x, z.y - p.y) || 1; if (d < z.r + 110) { x -= (z.x - p.x) / d; y -= (z.y - p.y) / d; }
        }
        const D = estDonjon(g.lieu) ? g.lieu : null;
        const SO = process.env.SANSV ? null : detour(pasSommet(g, g.players.indexOf(p))); if (SO && !g.choses?.some((c) => c.k === 'porte' && !g.som!.so.ph) || SO?.vite) { const d = Math.hypot(SO!.x - p.x, SO!.y - p.y) || 1; if (SO!.vite) { x *= .12; y *= .12; } if (d > SO!.pres + 4) { const k = SO!.vite ? 1.8 : 1.05; x += (SO!.x - p.x) / d * k; y += (SO!.y - p.y) / d * k; } sx += (x - sx) * .5; sy += (y - sy) * .5; const l = Math.hypot(sx, sy); setInput(g, id, l > .2 ? sx / l : 0, l > .2 ? sy / l : 0); jouer(); return; } // la montagne : se cacher, monter, et courir avec le dentier. SANSV=1 : il se promène
        if (D) { // donjon : vers la salle en cours, sans marcher sur les pièges qui s'annoncent
          const P = planDonjon(D.graine, D.d), r = P.rects[D.ph ? 8 : D.salle * 2], regle = process.env.SANSR ? null : butSalle(g, g.players.indexOf(p)), vite = regle && D.regle!.st > 0 && (D.regle!.k === 'lave' || D.regle!.k === 'cachette'), but = regle ?? { x: r.x + r.w / 2, y: r.y + r.h * (D.ph === 1 ? .7 : .55) }, q = guide(placeOf(g), p, but), d = Math.hypot(q.x - p.x, q.y - p.y) || 1, loin = Math.hypot(but.x - p.x, but.y - p.y); if (vite) { x *= .15; y *= .15; } // SANSR=1 : il ignore la règle de la salle
          if (regle ? loin > (vite ? 14 : 22) : loin > 60) { const k = regle ? 1.7 : q !== but || g.mobs.every((m) => m.dort) ? 1.1 : .35 + loin / 400; x += (q.x - p.x) / d * k; y += (q.y - p.y) / d * k; }
          if (D.regle?.boss && !process.env.SANSR) for (const f of D.regle.f) { const e = auFil(p, f); if (e > 62) continue; const fx = f[2] - f[0], fy = f[3] - f[1], fl = Math.hypot(fx, fy), c = Math.sign((p.x - f[0]) * -fy + (p.y - f[1]) * fx) || 1, n = { x: -fy / fl * c, y: fx / fl * c }, v = x * n.x + y * n.y; if (v < 0) { x -= v * n.x; y -= v * n.y; } if (e < 42) { x += n.x * 1.4; y += n.y * 1.4; } } // un fil : il le longe
          P.pieges.forEach((z, i) => { const s = D.pieges[i]; if (!s?.st || vite || z.k === 'encre' || z.k === 'toile') return; if (z.k === 'grisou' && s.st === 3) return; const c = ROULE.includes(z.k) ? boulePos(z, s.st === 2 ? 1 - s.t / s.d : .5) : z, l = Math.hypot(c.x - p.x, c.y - p.y) || 1; if (l < 120) { x -= (c.x - p.x) / l * 1.2; y -= (c.y - p.y) / l * 1.2; } });
        } else if (g.lieu) { const d = Math.hypot(g.lieu.x - p.x, g.lieu.y - p.y) || 1, k = d / g.lieu.r; x += (g.lieu.x - p.x) / d * k * 1.6; y += (g.lieu.y - p.y) / d * k * 1.6; } // arène : ne pas se coincer au bord
        // une équipe de bagarreurs qui garde ses distances n'en finirait jamais : au bout de dix secondes sans rien blesser, elle y va
        // salle vide : au bout de dix secondes devant une porte pleine de pièges, elle passe quand même
        if (D && !g.mobs.length && !butSalle(g, g.players.indexOf(p))) { if (!vide) vide = g.t; if (g.t - vide > 10) { const P = planDonjon(D.graine, D.d), r = P.rects[D.ph ? 8 : D.salle * 2], q = guide(placeOf(g), p, { x: r.x + r.w / 2, y: r.y + r.h * .7 }), d = Math.hypot(q.x - p.x, q.y - p.y) || 1; x = (q.x - p.x) / d; y = (q.y - p.y) / d; } } else vide = 0;
        if (D) { const l = g.mobs.filter((m) => m.hp > 0 && !m.dort && !m.prot && !m.st), v = l.reduce((a, m) => a + m.hp, 0); if (!l.length || v < vie - .5 || v > vie + .5) fige = g.t; vie = v; if (g.t - fige > 10 && !butSalle(g, g.players.indexOf(p))) { const m = l.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], q = guide(placeOf(g), p, m), d = Math.hypot(q.x - p.x, q.y - p.y) || 1; x = d > 24 ? (q.x - p.x) / d : 0; y = d > 24 ? (q.y - p.y) / d : 0; } }
        const O = g.conv?.vo, A = g.lieu?.k === 'arene' ? g.lieu : null; if (O?.vise && A) { const o = -A.r + 2 * A.r * (O.sur + .5) / (O.n + 1), q = o - (O.v ? p.x - A.x : p.y - A.y), k = Math.abs(q) > 26 ? Math.sign(q) * 2.6 : 0; if (O.v) x += k; else y += k; } // au péage : la voie libre
        // les tireurs doivent rester à portée des gros
        const gros = g.mobs.find((m) => MOBS[m.k].boss || m.k === 'tombeau' || m.k === 'pouledor' || m.k === 'gardien' || m.k === 'cocon' || m.k === 'ombre'); if (gros) { const d = Math.hypot(gros.x - p.x, gros.y - p.y) || 1; if (d > (gros.k === 'pouledor' ? 90 : 200) && d < 700) { x += (gros.x - p.x) / d * .9; y += (gros.y - p.y) / d * .9; } }
        const evt = but(g, g.players.indexOf(p)), goal = evt ?? w.places.filter((c) => (c.k === 'coffre' || c.k === 'source') && !(g.used[c.id] === -1 || g.used[c.id] > g.t)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], c0 = goal ?? { x: 2100, y: 2100 }, mu = g.lieu ? undefined : placeOf(g).murs, c = mu ? chemin(mu, p, c0) : w.fal && !g.lieu ? boussole(w.fal, p, c0) : c0, d = Math.hypot(c.x - p.x, c.y - p.y) || 1;
        const k = evt ? d < 30 ? 0 : mu ? 1.15 : .85 : .5; if (!D) { x += (c.x - p.x) / d * k; y += (c.y - p.y) / d * k; } sx += (x - sx) * .4; sy += (y - sy) * .4; const l = Math.hypot(sx, sy); setInput(g, id, l > .2 ? sx / l : 0, l > .2 ? sy / l : 0);
      }
    }
    jouer();
  };
};
