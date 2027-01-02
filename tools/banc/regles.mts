// Les règles que le jeu doit toujours respecter, quoi que fassent les joueurs. Le banc d'essai les vérifie à chaque seconde de chaque partie jouée.
import { DT, MAX_PASSIVE_LVL, MAX_SKILL_LVL, MOBS, SIZE, estDonjon, setInput, snapshot, step, type Game, type Mob } from '../../packages/engine/src/index.ts';

export interface Faute { regle: string; detail: string; /** Seconde de la partie où on l'a vue la première fois */ t: number; /** Combien de fois */ n: number }
export type Fautes = Map<string, Faute>;
export const note = (F: Fautes, g: Game | null, regle: string, detail: string): void => { const f = F.get(regle); if (f) f.n++; else F.set(regle, { regle, detail: detail.slice(0, 300), t: Math.round(g?.t ?? 0), n: 1 }); };

/** Cherche partout un nombre qui n'en est pas un : une fois écrit pour l'envoi, il deviendrait « rien » */
export function casse(o: unknown, chemin = '', prof = 0): string | null {
  if (typeof o === 'number') return Number.isFinite(o) ? null : `${chemin} = ${o}`;
  if (!o || typeof o !== 'object' || prof > 9) return null;
  for (const [k, v] of Object.entries(o)) { const r = casse(v, chemin ? `${chemin}.${k}` : k, prof + 1); if (r) return r; }
  return null;
}
/** Au-delà, la partie enfle sans fin : quelque chose n'est jamais retiré */
const PLEIN = { mobs: 420, shots: 700, zones: 320, picks: 1500, minions: 160 } as const, PHOTO_MAX = 96 * 1024;
const LOUCHE = /undefined|\bNaN\b|\[object|Infinity|\bnull\b|\{\d\}|  \S/;

export function controle(g: Game, F: Fautes): void {
  const x = casse(g); if (x) note(F, g, 'nombre cassé dans la partie', x);
  for (const [k, max] of Object.entries(PLEIN) as [keyof typeof PLEIN, number][]) if (g[k].length > max) note(F, g, `trop de ${k}`, `${g[k].length} à la fois`);
  const donjon = estDonjon(g.lieu); g.players.forEach((p, i) => {
    const qui = `équipe ${i}`; if (p.gold < 0) note(F, g, 'or négatif', `${qui} : ${p.gold}`); if (p.xp < 0 || p.pend < 0) note(F, g, 'expérience négative', `${qui} : ${p.xp}, ${p.pend} niveau(x) en attente`);
    if (p.cards && !p.cards.length) note(F, g, 'menu de niveau sans carte', qui);
    if (!donjon && (p.x < -60 || p.y < -60 || p.x > SIZE + 60 || p.y > SIZE + 60)) note(F, g, 'équipe hors de la carte', `${qui} : ${Math.round(p.x)}, ${Math.round(p.y)}`);
    if ((p.att?.length ?? 0) > 40 || (p.att ?? []).some((q) => q.t < g.t - 1)) note(F, g, 'carte en route jamais arrivée', `${qui} : ${p.att!.length}`); if (p.cards?.some((c) => c.lvl > (c.k === 's' ? MAX_SKILL_LVL : MAX_PASSIVE_LVL))) note(F, g, 'carte au-delà du niveau maximum', qui);
    for (const h of p.heroes) {
      if (h.sk.length > 3) note(F, g, 'plus de trois attaques', h.id); if ((h.mpv ?? 0) > .7 || !(h.max > 0)) note(F, g, 'prix de vie démesuré', `${h.id} : ${h.mpv}`);
      if (h.hp > h.max * 1.001 + 1) note(F, g, 'vie au-dessus du maximum', `${h.id} : ${h.hp} sur ${h.max}`); if (h.hp <= 0 && h.dead <= 0) note(F, g, 'héros debout sans vie', h.id);
      if (h.dead <= 0 && Math.hypot(h.x - p.x, h.y - p.y) > 1500) note(F, g, 'héros perdu loin de son équipe', `${h.id} à ${Math.round(Math.hypot(h.x - p.x, h.y - p.y))} px`);
      for (const s of h.sk) if (s.lvl > MAX_SKILL_LVL || s.lvl < 1) note(F, g, 'attaque au-delà du niveau maximum', `${h.id}, ${s.id} : ${s.lvl}`); if (new Set(h.sk.map((s) => s.id)).size !== h.sk.length) note(F, g, 'attaque en double', h.id);
      for (const [k, l] of Object.entries(h.pa)) if (l! > MAX_PASSIVE_LVL) note(F, g, 'bonus au-delà du niveau maximum', `${h.id}, ${k} : ${l}`);
    }
  });
  for (const m of g.mobs) { if (m.hp <= 0 && !g.over) note(F, g, 'monstre mort resté sur la carte', m.k); if (m.hp > m.max * 1.001 + 1) note(F, g, 'monstre avec trop de vie', `${m.k} : ${m.hp} sur ${m.max}`); if (!donjon && (m.x < -1500 || m.y < -1500 || m.x > SIZE + 1500 || m.y > SIZE + 1500)) note(F, g, 'monstre parti au loin', `${m.k} : ${Math.round(m.x)}, ${Math.round(m.y)}`); }
  const ids = new Set<number>(); for (const m of g.mobs) { if (ids.has(m.id)) note(F, g, 'deux monstres avec le même numéro', m.k); ids.add(m.id); }
}
/** Ce que reçoit chaque écran : lisible, et pas trop lourd */
export function photos(g: Game, F: Fautes, max: { photo: number }): void {
  for (const id of [...g.players.map((p) => p.id), ...(g.mj ? [g.mj.id] : []), 'spectateur']) {
    const s = snapshot(g, id, g.ev), x = casse(s); if (x) note(F, g, 'nombre cassé envoyé à l’écran', x);
    const n = JSON.stringify(s).length; max.photo = Math.max(max.photo, n); if (n > PHOTO_MAX) note(F, g, 'image trop lourde à envoyer', `${Math.round(n / 1024)} ko`);
  }
}
export function phrase(g: Game, F: Fautes, t: string): void { if (LOUCHE.test(t) || !t.trim()) note(F, g, 'texte mal formé', `« ${t} »`); }

/** Les champs dans l'ordre alphabétique : un champ remis après la reprise passe en dernier, sans que rien n'ait changé */
const range = (o: unknown): unknown => Array.isArray(o) ? o.map(range) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).sort(([x], [y]) => x < y ? -1 : 1).map(([k, v]) => [k, range(v)])) : o;
/** Une partie se met de côté et se reprend : la copie écrite puis relue doit continuer exactement comme l'originale */
export function reprise(g: Game, F: Fautes): void {
  const a = structuredClone(g), b = JSON.parse(JSON.stringify(g)) as Game;
  for (const c of [a, b]) for (const p of c.players) setInput(c, p.id, .6, -.4);
  for (let i = 0; i < 240; i++) { step(a); step(b); a.ev.length = b.ev.length = 0; }
  const A = JSON.stringify(range(a)), B = JSON.stringify(range(b)); if (A === B) return; const u = JSON.parse(A) as Record<string, unknown>, v = JSON.parse(B) as Record<string, unknown>;
  note(F, g, 'partie reprise différente de l’originale', [...new Set([...Object.keys(u), ...Object.keys(v)])].filter((k) => JSON.stringify(u[k]) !== JSON.stringify(v[k])).join(', '));
}

/** Une équipe qui pousse et n'avance plus : est-ce le robot, ou est-elle vraiment coincée ? On essaie huit directions sur des copies, sans monstres. */
const enferme = (g: Game, i: number): boolean => {
  for (let k = 0; k < 8; k++) {
    const c = structuredClone(g), p = c.players[i], x = p.x, y = p.y; c.mobs = c.mobs.filter((m) => MOBS[m.k].boss || m.fixe); c.shots = []; let loin = 0;
    for (let n = 0; n < 45; n++) { setInput(c, p.id, Math.cos(k * .7854), Math.sin(k * .7854)); step(c); loin = Math.max(loin, Math.hypot(p.x - x, p.y - y)); if (loin > 36) return false; }
  }
  return true;
};
/** À appeler chaque seconde : équipes coincées, boss qui ne perdent plus de vie */
export function guetteur(g: Game, F: Fautes): () => void {
  const ou = g.players.map((p) => ({ x: p.x, y: p.y, t: 0 })), gros = new Map<number, { pv: number; t: number }>(); let salle = '', dep = 0;
  return () => {
    const L = g.lieu; if (estDonjon(L) && g.players.some((p) => p.on && p.heroes.some((h) => h.dead <= 0))) { const c = `${L.graine}, salle ${L.salle}, étape ${L.ph}, règle ${L.regle?.k ?? 'aucune'} ${L.regle?.ph ?? ''} ${L.regle?.n ?? ''}, ${g.mobs.length} ennemi(s), vie ${Math.round(g.mobs.reduce((a, m) => a + m.hp, 0))}`; if (c !== salle) { salle = c; dep = 0; } else if (++dep === 90) note(F, g, 'donjon figé', `${L.d}, ${c}`); } else dep = 0;
    g.players.forEach((p, i) => {
      const o = ou[i], pousse = Math.hypot(p.ix, p.iy) > .5 && p.on && p.heroes.some((h) => h.dead <= 0); if (!pousse || Math.hypot(p.x - o.x, p.y - o.y) > 24) { o.x = p.x; o.y = p.y; o.t = 0; return; }
      if (++o.t === 8) { if (enferme(g, i)) note(F, g, 'équipe coincée dans le décor', `${Math.round(p.x)}, ${Math.round(p.y)}${g.lieu ? ` (${g.lieu.k})` : ''}`); o.t = 0; }
    });
    const vivants = g.players.some((p) => p.heroes.some((h) => h.dead <= 0)), pres = (m: Mob) => g.players.some((p) => p.heroes.some((h) => h.dead <= 0 && Math.hypot(h.x - m.x, h.y - m.y) < 260));
    for (const m of g.mobs) { if (!MOBS[m.k].boss || m.dort || m.k === 'dragonne') continue; const o = gros.get(m.id); if (!o || m.hp < o.pv - .5 || !vivants || !pres(m)) gros.set(m.id, { pv: m.hp, t: o && m.hp >= o.pv - .5 ? o.t : 0 }); else if (++o.t === 75) note(F, g, 'boss qui ne perd plus de vie', `${m.k} à ${Math.round(m.hp)} sur ${Math.round(m.max)}, 75 s au contact`); }
  };
}
export const PAS_S = Math.round(1 / DT);
