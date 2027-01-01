// Les tombes des amis : là où un ami a perdu, à la même minute, sa tombe sort de terre. On bat les fantômes de son équipe, et tout le monde est payé, lui compris.
import { ALLURE, HEROES, MOBS, type HeroId, type MobId } from './data';
import { DT, addMob, d2, dist, drop, hurtHero, worldOf, type Game, type Mob } from './game';
import { annonce, chose, find, fx, nearest, up } from './events';
import { SIZE } from './map';
import { auCentre } from './labyrinthe';
import { histoireSeule } from './ombres';
import { accessible, surPlat } from './falaises';
import { between, pick, rand } from './rng';

/** Une défaite d'ami : qui, quand, où, à cause de quoi, avec quelle équipe */
export interface Tombe { id: number; nom: string; t: number; x: number; y: number; par: string; team: HeroId[] }
/** st : 0 pas encore là, 1 posée, 2 fantômes dehors, 3 vengée. cid : la pierre */
export interface EtatTombe extends Tombe { st: 0 | 1 | 2 | 3; cid: number }
/** En dessous, pas de tombe : on n'a pas eu le temps d'être regretté */
export const TOMBE_MIN = 60;
/** À cette distance, les fantômes sortent ; au-delà de l'autre, ils retournent à leur pierre */
const PRES_TOMBE = 105, LAISSE = 400;
/** Or pour chacun, et autant pour l'ami */
export const orTombe = (t: number): number => 40 + 8 * Math.min(15, Math.floor(t / 60));

const PAR: Record<MobId | 'zone' | 'piege' | 'pic' | 'foule' | 'etagere', string> = {
  escargot: 'un escargot', gelee: 'une gelée au citron', lapin: 'un lapin', poule: 'une poule', belier: 'un bélier', squelette: 'un squelette', gargouille: 'une gargouille', gobelin: 'un gobelin', taupe: 'une taupe', pigeon: 'un pigeon', dragonneau: 'un bébé dragon', lion: 'un lion qui posait', geleeroyale: 'une gelée royale', troll: 'un troll de péage', noir: 'le chevalier noir', coffre: 'un coffre', roiescargot: 'le Roi Escargot', roilapin: 'Sa Majesté Lapin', dragon: 'le dragon', dragobert: 'Dragobert',
  bonhomme: 'un bonhomme de neige', tete: 'une boule de neige', manchot: 'un manchot', loup: 'un loup en doudoune', glacon: 'un glaçon', sapin: 'un sapin', yeti: 'le yéti', mammouth: 'Maurice le Mammouth', enrhume: 'un dragon enrhumé',
  goule: 'une goule en pantoufles', banshee: 'une banshee enrouée', recousu: 'le Recousu', ossidraga: 'Dame Ossidraga', bloc: 'un glaçon trop grand', pilone: 'un pylône', lichen: 'le Roi Lichen',
  carton: 'un carton à pattes', limace: 'une limace', douanier: 'un douanier', jardinier: 'le Jardinier', percepteur: 'un percepteur', barriere: 'Dame Barrière',
  rat: 'un rat de bibliothèque', avion: 'un avion en papier', chut: 'un « chut »', dico: 'le Dictionnaire', censeur: 'le Censeur', auteur: 'l’Auteur', etagere: 'une étagère mal montée',
  papillon: 'un papillon de nuit', penombre: 'une pénombre', timide: 'un tireur timide', hibou: 'un hibou', luciole: 'une luciole', croquemitaine: 'le Croque-mitaine', eteignoir: 'l’Éteignoir',
  kobold: 'un kobold comptable', piecette: 'une pièce de monnaie', salamandre: 'une salamandre tiède', notaire: 'le Notaire', papy: 'Papy Romane',
  citrouille: 'une citrouille', corbeau: 'un corbeau', cane: 'une cane bavarde', louveteau: 'un louveteau en stage', epouvantard: 'l’Épouvantard', ombre: 'une ombre', petiteombre: 'une petite ombre', garou: 'Jean-Loup Garou', foule: 'une tomate',
  gardien: 'Sire Aubergine', livre: 'un livre', encrier: 'un encrier', plume: 'une plume', moine: 'Dom Robusta', saucisse: 'une saucisse', braisette: 'une braise', gril: 'un barbecue', golem: 'Braséro le Ventru', arachnee: 'une petite araignée', sauteuse: 'une araignée sauteuse', cocon: 'un cocon', aragne: 'Mamie Huit-Pattes', nain: 'un nain en grève', chauvesouris: 'une chauve-souris', wagonnet: 'un wagonnet', balourd: 'le Balourd',
  pouledor: 'une poule en or', geolier: 'un geôlier', tombeau: 'une tombe', pelerin: 'un pèlerin', tresorier: 'un trésorier', dragonne: 'une mère inquiète', feufollet: 'un feu follet', demonmoyen: 'un démon moyen', belze: 'Belzé Ki Buth', maitre: 'le Maître du Donjon', fantome: 'un autre fantôme', zone: 'un rond rouge', piege: 'un piège signalé', pic: 'un pic de glace',
};
/** « une poule », « Mamie Huit-Pattes » : à mettre après « par » */
export const parQui = (k: string): string => Object.hasOwn(PAR, k) ? PAR[k as MobId] : 'quelque chose';
/** De Paul, d'Anna */
export const deNom = (n: string): string => `${/^[aeiouyhàâéèêëîïôùûœæ]/i.test(n) ? 'd’' : 'de '}${n}`;
export const epitaphe = (q: { nom: string; par: string }): string => `Ci-gît l’équipe ${deNom(q.nom)}, vaincue par ${parQui(q.par)}.`;

const PLAINTES = ['On avait presque gagné.', 'C’était quoi, ce rond rouge ?', 'Il reste de la dinde ?', 'J’avais dit à gauche.', 'Quelqu’un a vu mes jambes ?', 'On m’avait promis un coffre.', 'Bouh. Pardon. Réflexe.', 'C’était pas ma faute.', 'Vous êtes combien, vous ?', 'J’ai froid. Enfin, je crois.'];

/** Des tombes prêtes à servir. Celles d'avant le départ choisi (essais) ne viendront pas. */
export const prepare = (l: Tombe[], startAt: number): EtatTombe[] => l.filter((q) => q.t > startAt && q.team.length).map((q) => ({ ...q, st: 0, cid: 0 }));
/** L'endroit libre le plus proche : une tombe dans un rocher, ça ne se visite pas */
function degage(g: Game, x: number, y: number): { x: number; y: number } {
  const w = worldOf(g.seed); if (w.murs) return auCentre({ x, y }); if (w.fal) { const q = accessible(w.fal, { x, y }, g.som?.n ?? 0); x = q.x; y = q.y; } const dedans = (v: number) => Math.max(230, Math.min(SIZE - 230, v)), libre = (a: number, b: number) => w.places.every((p) => dist(p, { x: a, y: b }) > (p.k === 'chateau' ? 260 : 130)) && w.rocks.every((r) => dist(r, { x: a, y: b }) > r.r + 60) && (g.choses ?? []).every((c) => dist(c, { x: a, y: b }) > 190) && (!w.fal || surPlat({ x: a, y: b }, 70));
  x = dedans(x); y = dedans(y); for (let r = 0; r <= 900; r += 60) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i / 12 * 6.283 + r, u = dedans(x + Math.cos(a) * r), v = dedans(y + Math.sin(a) * r); if (libre(u, v)) return { x: u, y: v }; }
  return { x, y };
}
/** Sort de terre maintenant */
export function pose(g: Game, q: EtatTombe): void {
  const c = degage(g, q.x, q.y); q.st = 1; q.x = c.x; q.y = c.y; q.cid = chose(g, 'stele', c.x, c.y, { nom: q.nom }).id; fx(g, 'apparait', c.x, c.y); annonce(g, `stele:${q.nom}`, `${epitaphe(q)} Approche-toi, et bats leurs fantômes.`);
}
const siens = (g: Game, q: EtatTombe): Mob[] => g.mobs.filter((m) => m.k === 'fantome' && m.tb === q.id && m.hp > 0);
/** Hors d'un donjon ou d'une arène, à chaque pas */
export function tombes(g: Game): void {
  for (const q of g.tombes ?? []) {
    if (!q.st) { if (g.t >= q.t && !histoireSeule(g) && !g.mobs.some((m) => MOBS[m.k].boss) && !(g.tombes ?? []).some((o) => o.st === 1 || o.st === 2)) pose(g, q); continue; }
    const c = g.choses?.find((o) => o.id === q.cid);
    if (q.st === 1 && c && up(g).some((p) => d2(p, c) < PRES_TOMBE * PRES_TOMBE)) {
      q.st = 2; c.st = 1; const n = Math.min(6, q.team.length), a0 = rand(g) * 6.283;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, m = addMob(g, 'fantome', q.x + Math.cos(a) * 74, q.y + Math.sin(a) * 54); m.fh = q.team[i]; m.tb = q.id; m.fixe = true; m.born = .7 + i * .12; m.stT = 1.5 + i * .8; if (HEROES[m.fh].role === 'tank') m.hp = m.max *= 1.5; }
      fx(g, 'fantomes', q.x, q.y); parle(g, siens(g, q));
    } else if (q.st === 2) {
      const l = siens(g, q); if (l.length) { if (rand(g) < DT * .16) parle(g, l); continue; }
      q.st = 3; if (c) c.st = 2; (g.venges ??= []).push(q.id); const or = orTombe(q.t); for (const p of g.players) p.gold += or;
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; drop(g, 'xp', q.x + Math.cos(a) * 44, q.y + Math.sin(a) * 32, 5); }
      fx(g, 'venge', q.x, q.y); annonce(g, 'venge', `L’équipe ${deNom(q.nom)} est vengée. +${or} or pour ${g.players.length > 1 ? 'chacun' : 'toi'}, et autant pour ${q.nom}.`);
    }
  }
}
function parle(g: Game, l: Mob[]): void { if (l.length) g.ev.push({ e: 'dit', m: pick(g, l).id, t: pick(g, PLAINTES) }); }
/** Un fantôme traverse tout, sauf l'ennui : il reste près de sa pierre. Les tireurs gardent leurs distances, par habitude. */
export function fantome(g: Game, m: Mob): boolean {
  const q = g.tombes?.find((o) => o.id === m.tb), p = nearest(g, m), loin = !!q && dist(p, q) > LAISSE, d = MOBS.fantome, tire = !!m.fh && !!HEROES[m.fh].shot;
  let h: { x: number; y: number } | null = null, hi = -1, pi = -1, bd = 1e18; if (!loin) g.players.forEach((o, i) => o.heroes.forEach((e, j) => { if (e.dead > 0) return; const l = d2(e, m) * (HEROES[e.id].role === 'tank' ? .45 : 1); if (l < bd) { bd = l; h = e; hi = j; pi = i; } }));
  const but = h ?? q; if (!but) return true; const dx = (but as { x: number }).x - m.x, dy = (but as { y: number }).y - m.y, l = Math.hypot(dx, dy) || 1, v = d.vitesse * ALLURE * (m.slow > 0 ? .5 : 1) * (1 + Math.sin(g.t * 2 + m.id) * .25), garde = h ? tire ? 150 : 24 : 60;
  if (l > garde) { m.x += dx / l * v * DT; m.y += dy / l * v * DT; } else if (tire && h && l < 95) { m.x -= dx / l * v * .7 * DT; m.y -= dy / l * v * .7 * DT; }
  m.face = dx > 0 ? 1 : -1; m.atk -= DT; if (!h || m.atk > 0 || l > (tire ? 210 : d.portee + 8)) return true;
  m.atk = tire ? 2.4 : d.cadence; m.swing = .22; m.ax = dx / l; m.ay = dy / l;
  if (tire) g.shots.push({ id: g.next++, k: 'ame', x: m.x, y: m.y - 20, vx: dx / l * 150 * ALLURE, vy: dy / l * 150 * ALLURE, ttl: 1.7, r: 8, dmg: m.dmg * .8, p: -1, h: 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: false, src: 'fantome' });
  else hurtHero(g, pi, g.players[pi].heroes[hi], m.dmg, 'fantome'); return true;
}
/** Une tombe pour les essais de l'administrateur */
export const essaiTombe = (g: Game, pi = 0): void => { const p = g.players[pi], q: EtatTombe = { id: -g.next++, nom: 'Paul', t: Math.max(TOMBE_MIN, g.t), x: p.x + between(g, 200, 260) * (rand(g) < .5 ? 1 : -1), y: p.y + between(g, -90, 90), par: 'poule', team: p.heroes.map((h) => h.id), st: 0, cid: 0 }; (g.tombes ??= []).push(q); pose(g, q); };
/** Où l'équipe est tombée. Dans un donjon : devant sa porte. */
export const lieuChute = (g: Game, p: { x: number; y: number }): [number, number] => [Math.round(g.dehors?.x ?? p.x), Math.round(g.dehors?.y ?? p.y)];
