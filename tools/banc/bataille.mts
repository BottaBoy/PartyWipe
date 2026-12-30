// « Bataille de château » : deux ou trois camps de robots, jusqu'au bout. Mêmes règles que les autres parties, vérifiées dans chaque camp.
import { DT, SIZE, batSnap, newBataille, pasBataille, robotB, trempe, type HeroId, type NiveauB, type PlayerSetup } from '../../packages/engine/src/index.ts';
import { PAS_S, casse, controle, note, phrase, type Fautes } from './regles.mts'; import type { Bilan, Fiche, Fin } from './partie.mts';
/** Les équipes de chaque camp, joueur par joueur, et le niveau des robots de chaque camp */
export interface Camps { equipes: HeroId[][][]; niv: NiveauB[] }
export function joueBataille(f: Fiche, k: Camps, hasard: () => number): Bilan {
  const F: Fautes = new Map(), textes = new Set<string>(), up = { pv: f.or, force: f.or, cadence: f.or }; Math.random = hasard; let ms = 0, pire = 0, pas = 0, photo = 0, fin: Fin = 'trop long', pile: string | undefined;
  const b = newBataille(k.equipes.map((l, c) => l.map((e, i): PlayerSetup => ({ id: `${c}${i}`, name: `Zx${'abcdefghijkl'[c * 4 + i]}`, owned: e, pity: 0, heroes: e.map((id) => ({ id, up, items: [] })) }) as PlayerSetup)), f.graine), tous = b.g.flatMap((g, c) => g.players.map((p) => ({ g, p, c, x: p.x, y: p.y, t: 0, bas: p.heroes.map(() => 0), chutes: p.heroes.map(() => 0), etait: p.heroes.map(() => false) })));
  const l0 = b.g[0], R = b.g.flatMap((g, c) => g.players.map((p) => { trempe(b, c, p.id, k.niv[c]); return robotB(b, c, p.id, k.niv[c]); })), sbires = () => b.sb.flat();
  try { // les cibles « heros » et « renfort » ne sont que le reflet des autres camps, recopié à chaque pas
    while (!b.fin && b.t < f.jusqua) {
      for (const r of R) r(); const a = performance.now(); pasBataille(b); const d = performance.now() - a; ms += d; pas++; if (pas > 200) pire = Math.max(pire, d);
      for (const g of b.g) for (const e of g.ev) if ((e.e === 't' || e.e === 'dit') && !textes.has(e.t)) { textes.add(e.t); phrase(l0, F, e.t); }
      for (const o of tous) o.p.heroes.forEach((h, i) => { const m = h.dead > 0; if (m) { o.bas[i]++; if (!o.etait[i]) o.chutes[i]++; } o.etait[i] = m; });
      if (pas % PAS_S === 0) {
        for (const g of b.g) controle({ ...g, t: b.t, mobs: g.mobs.filter((m) => m.hp > 0 && m.b?.r !== 'heros' && m.b?.r !== 'renfort') }, F); const { g: _g, cib: _c, ...reste } = b, x = casse(reste); if (x) note(F, l0, 'nombre cassé dans la partie', x);
        for (const m of sbires()) if (m.x < -60 || m.y < -60 || m.x > SIZE + 60 || m.y > SIZE + 60) note(F, l0, 'sbire hors de la carte', `${m.k} : ${Math.round(m.x)}, ${Math.round(m.y)}`); if (sbires().length > 130 * b.n) note(F, l0, 'trop de sbires', String(sbires().length));
        for (const o of tous) { const debout = o.p.heroes.some((h) => h.dead <= 0), pousse = Math.hypot(o.p.ix, o.p.iy) > .5; if (!debout || !pousse || Math.hypot(o.p.x - o.x, o.p.y - o.y) > 24) { o.x = o.p.x; o.y = o.p.y; o.t = 0; } else if (++o.t === 30) note(F, l0, 'équipe coincée dans le décor', `${Math.round(o.p.x)}, ${Math.round(o.p.y)} (bataille)`); }
        if (pas % (PAS_S * 5) === 0) for (const [c, g] of b.g.entries()) for (const p of g.players) { const s = batSnap(b, c, p.id, b.g.map((o) => o.ev)), y = casse(s), n = JSON.stringify(s).length; if (y) note(F, l0, 'nombre cassé envoyé à l’écran', y); photo = Math.max(photo, n); if (n > 96 * 1024) note(F, l0, 'image trop lourde à envoyer', `${Math.round(n / 1024)} ko`); }
      }
      for (const g of b.g) g.ev.length = 0;
    }
    if (b.fin) fin = b.fin.c === 0 ? 'gagné' : 'tombé'; else note(F, l0, 'bataille sans fin', `châteaux à ${b.ch.map((m) => Math.round(m.hp / m.max * 100)).join(', ')} % après ${Math.round(b.t / 60)} min`);
  } catch (e) { fin = 'planté'; pile = String((e as Error).stack).split('\n').slice(0, 5).join('\n'); note(F, l0, 'le jeu plante', String((e as Error).message)); }
  for (const x of F.values()) x.t = Math.min(x.t || Math.round(b.t), Math.round(b.t));
  return { fiche: f, fin, camp: b.fin?.c ?? -1, t: Math.round(pas * DT), tueur: '', niveau: tous[0].p.lvl, or: 0, heros: tous.flatMap((o) => o.p.heroes.map((h, i) => ({ id: h.id, deg: Math.round(h.deg ?? 0), soin: Math.round(h.soi ?? 0), vaincus: h.kills, chutes: o.chutes[i], c: o.c, debout: 1 - o.bas[i] / Math.max(1, pas) }))), fautes: [...F.values()], textes: [...textes], ms: ms / Math.max(1, pas), pire, photo, ...(pile ? { pile } : {}) };
}
