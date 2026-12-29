// Les robots d'essai : l'administrateur les assoit au salon quand personne n'est là. Ils fuient les monstres, sortent des zones rouges, ouvrent les coffres et frappent à peu près en rythme. Pas plus malins que ça.
import { ABRI, auFil, butSalle, choose, estDonjon, feuProche, guide, placeOf, planDonjon, setInput, tap, vote, worldOf, type Game, type HeroId, type PlayerSetup } from '@pw/engine';
/** Noms et équipes, dans l'ordre d'arrivée. Quand les places manquent, seuls les premiers héros viennent. */
export const ROBOTS: { nom: string; team: HeroId[] }[] = [
  { nom: 'Boulon', team: ['chevalier', 'archere', 'pretre'] }, { nom: 'Cliquet', team: ['berserk', 'mage', 'necro'] }, { nom: 'Rivet', team: ['archere', 'pretre', 'chevalier'] }, { nom: 'Ressort', team: ['mage', 'chevalier', 'pretre'] }, { nom: 'Escabeau', team: ['necro', 'berserk', 'archere'] },
  { nom: 'Tournevis', team: ['pretre', 'archere', 'berserk'] }, { nom: 'Manivelle', team: ['berserk', 'pretre', 'mage'] },
];
export const ROBOT_MAITRE = 'Automaître';
/** Améliorations de leurs héros, une fois sur combien ils réussissent un coup parfait quand l'occasion passe, et d'où ils reviennent vers une équipe humaine */
const NIVEAU = 3, ADRESSE = .5, LAISSE = 460;
export const estRobot = (id: string | number): boolean => Number(id) < 0;
export const equipeRobot = (uid: number, nom: string, team: HeroId[]): PlayerSetup => ({ id: String(uid), name: nom, owned: team, pity: 0, heroes: team.map((id) => ({ id, up: { pv: NIVEAU, force: NIVEAU, cadence: NIVEAU }, items: [] })) });
/** Ce que fait un robot, à appeler avant chaque pas de jeu */
export function robot(g: Game, id: string): () => void {
  const p = g.players.find((q) => q.id === id)!, w = worldOf(g.seed); let sx = 0, sy = 0, n = Math.floor(Math.random() * 6);
  const pousse = (x: number, y: number, r: number): [number, number] => { const d = Math.hypot(x - p.x, y - p.y) || 1, k = d < r ? (r - d) / r : 0; return [-(x - p.x) / d * k, -(y - p.y) / d * k]; };
  return () => {
    p.heroes.forEach((h, i) => h.sk.forEach((s, j) => { if (s.ring > 1.35 && s.ring < 1.39 && Math.random() < ADRESSE) tap(g, id, i, j); }));
    if (p.cards) choose(g, id, Math.floor(Math.random() * p.cards.length)); for (const l of g.loot) if (!l.votes[id]) vote(g, id, l.id, 'p'); // les objets sont pour les humains
    if (++n % 6) return; let x = 0, y = 0; const va = (c: { x: number; y: number }, k: number) => { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d > 30) { x += (c.x - p.x) / d * k; y += (c.y - p.y) / d * k; } };
    for (const m of g.mobs) { const [a, b] = pousse(m.x, m.y, 190); x += a; y += b; }
    for (const z of g.zones) if (z.foe) {
      if (z.k === 'ligne' || z.k === 'rang') { const c = Math.cos(z.a), s = Math.sin(z.a), dx = p.x - z.x, dy = p.y - z.y, l = dx * c + dy * s, q = dy * c - dx * s; if (l > -30 && l < z.r + 30 && Math.abs(q) < z.w + 45) { const k = q >= 0 ? 1.4 : -1.4; x -= s * k; y += c * k; } continue; }
      const d = Math.hypot(z.x - p.x, z.y - p.y) || 1; if (d < z.r + 110) { x -= (z.x - p.x) / d; y -= (z.y - p.y) / d; }
    }
    const proche = <T extends { x: number; y: number }>(l: T[]): T | undefined => [...l].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    const duel = g.mobs.find((m) => m.k === 'maitre'), feu = g.meteo?.ph && !g.lieu ? feuProche(w, p) : null, ami = proche(g.players.filter((q) => q !== p && !estRobot(q.id) && q.on && q.heroes.some((h) => h.dead <= 0)));
    if (feu) { if (feu.d > ABRI * .6) va(feu.f, 1.1); } else if (duel) { if (Math.hypot(duel.x - p.x, duel.y - p.y) > 200) va(duel, .9); } else if (estDonjon(g.lieu)) { // il suit la règle de la salle ; tant qu'elle dort, il laisse passer les humains devant
      const D = g.lieu, z = planDonjon(D.graine, D.d).rects[D.ph ? 8 : D.salle * 2], b = butSalle(g, g.players.indexOf(p)), vite = !!b && !!D.regle?.st && (D.regle.k === 'lave' || D.regle.k === 'cachette'), dort = !D.ph && !D.regle?.ph, c = b ?? (dort && ami ? ami : { x: z.x + z.w / 2, y: z.y + z.h * (D.ph === 1 ? .7 : .55) }); if (vite) { x *= .15; y *= .15; }
      if (Math.hypot(c.x - p.x, c.y - p.y) > (vite ? 14 : b ? 22 : dort && ami ? 110 : 60)) va(guide(placeOf(g), p, c), b ? 1.7 : dort || D.ph === 1 ? 1.1 : .6);
      if (D.regle?.boss) for (const f of D.regle.f) { const e = auFil(p, f); if (e > 62) continue; const fx = f[2] - f[0], fy = f[3] - f[1], l = Math.hypot(fx, fy) || 1, s = Math.sign((p.x - f[0]) * -fy + (p.y - f[1]) * fx) || 1; x += -fy / l * s * 1.5; y += fx / l * s * 1.5; }
    } else if (g.lieu) va(g.lieu, .8);
    else if (ami && Math.hypot(ami.x - p.x, ami.y - p.y) > LAISSE) va(ami, .9);
    else { const c = proche(w.places.filter((q) => (q.k === 'coffre' || q.k === 'source') && !(g.used[q.id] === -1 || g.used[q.id] > g.t))); if (c) va(c, .5); }
    sx += (x - sx) * .4; sy += (y - sy) * .4; const l = Math.hypot(sx, sy); setInput(g, id, l > .2 ? sx / l : 0, l > .2 ? sy / l : 0);
  };
}
