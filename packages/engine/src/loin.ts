// Héros à distance : ce qui blesse autour d'un bagarreur ne leur sert à rien, les ennemis ne viennent pas jusqu'à eux.
// Leur zone au sol et leurs objets tournants partent donc sur l'ennemi qu'ils visent, et reviennent quand il n'y a plus personne.
import { HEROES, PASSIVES, type HeroId, type PassiveId } from './data';
import { DT, type Game, type Hero } from './game';
import { vue } from './labyrinthe';
import type { World } from './map';
import { formeDe } from './talents';

/** Portée à partir de laquelle on se bat de loin ; vitesse de la zone vers sa cible, en pixels par seconde ; son rayon ; rayon de la ronde des objets */
export const TIR = 180, SUIT = 420, SOUS = 46, RONDE = 54;
/** Ce qui blesse au sol. Ce qui soigne reste sous le héros, pour l'équipe. */
export const AU_SOL = ['ronces', 'braises', 'brume', 'clous', 'lumiere', 'tempo', 'tapis', 'semelles', 'sable', 'cones', 'etincelles', 'cales', 'traine'] as const;
/** Ceux-là ralentissent aussi : ils blessent un peu moins */
export const LENTS: readonly string[] = ['brume', 'lumiere', 'clous', 'tapis', 'sable', 'traine'];
export const deLoin = (id: HeroId): boolean => HEROES[id].portee >= TIR;
export const tireur = (h: Hero): boolean => formeDe(h).portee >= TIR;
/** Dégâts d'un passif de héros à distance, chaque demi-seconde, sur sa cible et ses voisins */
export const pique = (id: string, l: number): number => (1 + .8 * l) * (LENTS.includes(id) ? .7 : 1);
/** Où sont sa zone et ses objets : sur lui, ou en route vers sa cible */
export function foyer(g: Game, h: Hero, w: World): { x: number; y: number } {
  const t = tireur(h) && h.tgt ? g.mobs.find((m) => m.id === h.tgt && m.hp > 0) : undefined, but = t && (!w.murs || vue(w.murs, h, t, 0)) ? t : null;
  if (!but && h.ox === undefined) return h;
  let x = h.ox ?? h.x, y = h.oy ?? h.y; if ((x - h.x) ** 2 + (y - h.y) ** 2 > 620 * 620) { x = h.x; y = h.y; } // il vient de changer de lieu
  const o = but ?? h, dx = o.x - x, dy = o.y - y, l = Math.hypot(dx, dy), k = l > SUIT * DT ? SUIT * DT / l : 1; x += dx * k; y += dy * k;
  if (!but && k === 1) { delete h.ox; delete h.oy; return h; }
  h.ox = x; h.oy = y; return { x, y };
}
/** Le même passif ne dit pas la même chose à un bagarreur et à un tireur */
const DE_LOIN: Record<string, string> = {
  'Pique tout autour': 'Pique le sol sous sa cible', 'Brûle tout autour': 'Brûle le sol sous sa cible', 'Brûlent tout autour': 'Brûlent le sol sous sa cible',
  'Ralentit et abîme autour': 'Ralentit et abîme sa cible et ses voisins', 'Piquent et ralentissent autour': 'Piquent et ralentissent sous sa cible', 'Blesse et repousse autour, en rythme': 'Blesse et repousse sa cible, en rythme',
  'Brûlent en tournant': 'Tournent autour de sa cible et la brûlent', 'Ébouillantent en tournant': 'Tournent autour de sa cible et l’ébouillantent', 'Cognent en tournant': 'Tournent autour de sa cible et la cognent', 'Cogne en tournant': 'Tourne autour de sa cible et la cogne',
  'Piquent en tournant': 'Tournent autour de sa cible et la piquent', 'Mordent en tournant': 'Tournent autour de sa cible et la mordent', 'Coupent en tournant': 'Tournent autour de sa cible et la coupent',
};
export const effetPour = (p: PassiveId, h?: HeroId | null): string => h && deLoin(h) ? DE_LOIN[PASSIVES[p].effet] ?? PASSIVES[p].effet : PASSIVES[p].effet;
