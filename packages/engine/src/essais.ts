// Les boutons d'essai de l'admin : faire venir un monstre, un boss, un événement, une porte… Le même code seul et à plusieurs, sur l'appareil comme sur le serveur.
import { essaiArchives } from './archives';
import { essaiBois } from './bois';
import { essaiConvoi } from './convoi';
import { MOBS, type MobId } from './data';
import { DONJON_IDS, type DonjonId } from './donjon';
import { DUOS, type DuoId } from './duoliste';
import { essaiDuo, essaiDuos } from './duos';
import { EVTS, arene, coin, lance, type EvtId } from './events';
import { addMob, hurtMob, spawnPos, type Game } from './game';
import { appelleMaitre } from './maitre';
import { ouvre } from './portes';
import { essaiSommet } from './sommet';
import { essaiTombe } from './tombes';
import { tempete } from './meteo';
import { appelleRoi } from './trone';
import { ultime } from './ultimes';
import { essaiVillage } from './village';

/** Ce qui s'écrit après « v: », « c: »… pour chaque carte qui raconte une histoire */
const SUITES = {
  v: ['indice', 'nuit', 'proces', 'garou'], c: ['salade', 'carrefour', 'percepteur', 'coquille', 'peage'], b: ['chapitre', 'rendre', 'glisse', 'horreur', 'fleuve', 'cuisine', 'emploi', 'auteur', 'point'],
  n: ['torche', 'lanterne', 'eteignoir', 'bougies', 'versailles', 'luciole'], s: ['palier', 'ronfle', 'or', 'reveil', 'papy', 'phase', 'dentier', 'ancien', 'bravo'],
} as const;
type Lettre = keyof typeof SUITES;
type Un<L extends Lettre> = (typeof SUITES)[L][number];
/** L'admin appuie sur un bouton d'essai : ça arrive près de son équipe. `k` peut venir du réseau : ce qui n'est pas connu ne fait rien. Vrai : c'est parti. */
export function essaie(g: Game, id: string, k: unknown): boolean {
  if (typeof k !== 'string' || k.length > 40 || g.over || g.bat !== undefined || !g.players.length) return false; const pi = Math.max(0, g.players.findIndex((q) => q.id === id)), p = g.players[pi], [a, b] = k.split(':');
  if (Object.hasOwn(SUITES, a)) {
    if (!(SUITES[a as Lettre] as readonly string[]).includes(b)) return false; if (a === 'n') essaiBois(g, b as Un<'n'>, pi); else if (a === 's') essaiSommet(g, b as Un<'s'>); else if (g.lieu && b !== 'point') return false; else if (a === 'v') essaiVillage(g, b as Un<'v'>); else if (a === 'c') essaiConvoi(g, b as Un<'c'>); else essaiArchives(g, b as Un<'b'>, pi); return true;
  }
  if (k === 'duos') return essaiDuos(g, pi) > 0; if (a === 'duo') { if (!b || !Object.hasOwn(DUOS, b)) return false; essaiDuo(g, pi, b as DuoId); return true; }
  if (k === 'ultimes') { p.heroes.forEach((h) => ultime(g, pi, h)); return true; } if (k === 'legendes') { p.heroes.forEach((h) => { h.leg = true; }); return true; }
  if (g.lieu) return false;
  if (a === 'pose') { if (!Object.hasOwn(MOBS, b)) return false; for (let i = 0; i < 2; i++) { const q = spawnPos(g, p, i * 3.1, 230); addMob(g, b as MobId, q.x, q.y); } return true; }
  if (a === 'porte' || a === 'garde') return !g.mj && (!b || (DONJON_IDS as readonly string[]).includes(b)) && ouvre(g, (b || undefined) as DonjonId | undefined, a === 'garde', p); // contre le Maître, les portes restent fermées
  if (k === 'maitre') { if (g.mj) return false; appelleMaitre(g); } else if (k === 'tombe') essaiTombe(g, pi); else if (k === 'roi') appelleRoi(g); else if (k === 'pylones') { for (const m of [...g.mobs]) if (m.k === 'pilone') hurtMob(g, m, 1e9, pi); } else if (k === 'tempete') tempete(g, 3);
  else if ((EVTS as readonly string[]).includes(k)) return lance(g, k as EvtId, p); else if (Object.hasOwn(MOBS, k)) arene(g, coin(g, p, 60, 160, 150, 400), k as MobId); else return false; return true;
}
