// Sainte-Méfiance : huit villageois, et l'un d'eux est un loup-garou. Le jour, on suit des traces ; la nuit, l'Ombre s'en prend à une maison. Trois indices désignent une seule personne. On l'accuse à la cloche, quand on veut.
import { ALLURE } from './data';
import { DT, addMob, bounds, dist, givesLevels, ouvreCoffre, rollItem, spawnPos, strike, worldOf, zone, type Game, type Mob } from './game';
import { FAUSSE, RATE_G, REUSSI, age, annonce, arene, chose, coin, fermeArene, fx, offre, pluie, say, tenu, up, type Arene, type Chose } from './events';
import { coupsA } from './courbe';
import { compte } from './contrats';
import { disent } from './repliques';
import { regionDe } from './regions';
import { SIZE, type Rock, type World } from './map';
import { between, pick, rand } from './rng';

/** Durée d'une journée et d'une nuit, en secondes. À `SEUL` secondes de partie, le loup-garou n'attend plus qu'on l'accuse. */
export const JOUR = 120, NUIT = 60, SEUL = 900;
/** Rayon de l'arène du procès ; distance à la cloche, à une trace, à une personne accusée ; secondes qu'il y faut */
export const ARENE_V = 390, PRES_CLOCHE = 74, PRES_TRACE = 78, PRES_GENS = 66, SONNE = 2, LIRE = 1.2, ACCUSE = 2, PROCES = 40;
/** Une porte tient ce temps-là, en secondes */
export const PORTE = 40;
/** Plus rien à suivre avant ce soir : la nuit vient au plus tard dans ce délai, en secondes. On n'attend jamais pour rien. */
export const COURT = 30;
/** Boss plus fort à chaque erreur : vie et dégâts */
export const RANCUNE = [.18, .08] as const;
export interface Habitant { nom: string; metier: string; mot: string; /** Accusé à tort, ou sa porte est tombée */ part: string }
/** Le numéro dit tout : 1 porte un chapeau, 2 porte une barbe, 4 porte des sabots (sinon des bottes) */
export const GENS: Habitant[] = [
  { nom: 'Jean Cive', metier: 'boucher', mot: 'Tout ce sang ? C’est le métier.', part: 'Il emporte le jambon.' },
  { nom: 'Aude Javel', metier: 'lavandière', mot: 'Je lave le linge sale. En public.', part: 'Le linge reste. Il est mouillé.' },
  { nom: 'Guy Tare', metier: 'ménestrel', mot: 'J’ai un alibi. En trois couplets.', part: 'Il chante en partant. Personne ne le retient.' },
  { nom: 'Père Colateur', metier: 'curé', mot: 'Je sais des choses. Je goutte à goutte.', part: 'La messe est annulée. Applaudissements.' },
  { nom: 'Rose Bif', metier: 'aubergiste', mot: 'La nuit ? Je fais la vaisselle. Fort.', part: 'Elle ferme l’auberge. Là, c’est grave.' },
  { nom: 'Paul Enta', metier: 'meunier', mot: 'Je suis blanc comme neige. C’est la farine.', part: 'Il laisse le moulin tourner tout seul.' },
  { nom: 'Barbe Arrasse', metier: 'forgeronne', mot: 'Oui, c’est mon vrai prénom.', part: 'Elle emporte l’enclume. Sous le bras.' },
  { nom: 'Maître Chandise', metier: 'maire', mot: 'J’ai toute confiance en personne.', part: 'Il démissionne. Il se réélira de loin.' },
];
export const TRAITS = ['chapeau', 'barbe', 'sabots'] as const;
/** Ce que dit un indice : d'abord « non », puis « oui » */
const DIT: [string, string][] = [
  ['Des cheveux pleins de feuilles. Le loup-garou ne porte pas de chapeau.', 'Un bout de feutre, avec sa plume. Le loup-garou porte un chapeau.'],
  ['Un rasoir, encore tiède. Le loup-garou n’a pas de barbe.', 'Un poil de barbe, très bien peigné. Le loup-garou a une barbe.'],
  ['Une semelle de cuir, mâchée. Le loup-garou porte des bottes.', 'Une écharde de bois ciré. Le loup-garou porte des sabots.'],
];
const RIEN = ['Fausse piste. C’était de la confiture.', 'Fausse piste. C’était le chat. Encore lui.', 'Fausse piste. Quelqu’un cherchait ce gant depuis 1212.', 'Fausse piste. Ce sont vos propres pas.', 'Fausse piste. Une flèche dit « c’est pas moi ».'];

/** ph : le jour, la nuit, ou la fête quand tout est fini. t : secondes avant la suite. loup : le coupable. su : ce qu'on sait de chaque trait (−1, rien). part : ceux qui sont partis, un bit chacun. vrai : la trace qui dit quelque chose. pret : on s'est éloigné de la cloche, elle peut sonner. fautes : accusations fausses. aide : secondes avant le prochain bâton. n : nuits passées */
export interface Village { ph: 'jour' | 'nuit' | 'fete'; t: number; n: number; loup: number; su: number[]; part: number; vrai: number; pret: boolean; fautes: number; aide: number; meute: number; dit?: boolean; mot?: boolean; /** Il s'est montré tout seul */ seul?: boolean }
export const enVillage = (g: Game): boolean => regionDe(g.seed) === 'village';
const milieu = SIZE / 2, present = (V: Village, i: number): boolean => !(V.part & 1 << i);
/** Ceux qui restent, coupable compris */
export const restent = (V: Village): number[] => GENS.map((_, i) => i).filter((i) => present(V, i));
/** Les maisons de la carte : `v` est le numéro de celui qui y habite */
export const maisons = (w: World): Rock[] => w.rocks.filter((r) => r.k === 'maison');
const seuil = (g: Game, i: number): { x: number; y: number } => { const m = maisons(worldOf(g.seed)).find((r) => r.v === i)!; return { x: m.x, y: m.y + 62 }; };
const bit = (i: number, t: number): number => i >> t & 1;
/** Tout ce qu'on sait suffit à désigner une personne */
export const saitTout = (V: Village): boolean => V.su.every((s) => s >= 0);
const gens = (g: Game): Chose[] => (g.choses ?? []).filter((c) => c.k === 'gens'), qui = (c: Chose): number => Number(c.nom);
const ote = (g: Game, f: (c: Chose) => boolean): void => { g.choses = (g.choses ?? []).filter((c) => !f(c)); };

function etat(g: Game): Village {
  if (g.vil) return g.vil; const V: Village = g.vil = { ph: 'jour', t: JOUR, n: 0, loup: Math.floor(rand(g) * GENS.length), su: [-1, -1, -1], part: 0, vrai: 0, pret: false, fautes: 0, aide: 0, meute: 0 };
  chose(g, 'cloche', milieu, milieu); GENS.forEach((_, i) => { const s = seuil(g, i); chose(g, 'gens', s.x, s.y + 20, { nom: String(i) }); }); traces(g, V); return V;
}
/** Trois traces par jour, de trois côtés différents. Une seule dit quelque chose. */
function traces(g: Game, V: Village): void {
  ote(g, (c) => c.k === 'trace'); if (saitTout(V)) return; const a0 = rand(g) * 6.283, bonne = Math.floor(rand(g) * 3);
  for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094, q = coin(g, { x: milieu, y: milieu, dx: Math.cos(a), dy: Math.sin(a) }, 820, 1260, 70), c = chose(g, 'trace', q.x, q.y); if (i === bonne) V.vrai = c.id; }
}
/** On apprend quelque chose de plus sur le coupable */
export function indice(g: Game): void {
  const V = etat(g), l = [0, 1, 2].filter((t) => V.su[t] < 0); if (!l.length) return; const t = pick(g, l), v = bit(V.loup, t); V.su[t] = v; annonce(g, `indice:${t}:${v}`, `${DIT[t][v]}${l.length === 1 ? ' Une seule personne correspond : sonnez la cloche.' : l.length === 2 ? ' Il en manque encore un.' : ' Il en manque encore deux.'}`);
  if (saitTout(V)) { for (const c of (g.choses ?? []).filter((q) => q.k === 'trace')) fx(g, 'pouf', c.x, c.y); ote(g, (c) => c.k === 'trace'); }
}
/** Il est parti chez sa sœur. Ils y vont tous. */
function partir(g: Game, V: Village, i: number): void { V.part |= 1 << i; for (const c of gens(g)) if (qui(c) === i) fx(g, 'pouf', c.x, c.y); ote(g, (c) => c.k === 'gens' && qui(c) === i); const s = seuil(g, i), m = (g.choses ?? []).find((c) => c.k === 'maison' && c.nom === String(i)) ?? chose(g, 'maison', s.x, s.y - 62, { nom: String(i) }); m.st = 2; m.pr = 0; }

// ---------- le jour, la nuit
/** Monstres visés, en multiple : le jour est calme, la nuit ne l'est pas */
export const fouleV = (g: Game): number => !g.vil ? 1 : g.vil.ph === 'jour' ? .74 : g.vil.ph === 'nuit' ? 1.12 : 1;
/** À chaque pas, dehors */
export function villageStep(g: Game): void {
  if (!enVillage(g)) return; const V = etat(g), P = up(g);
  if (!V.mot && g.t > 5) { V.mot = true; annonce(g, 'village', 'Il faut trois indices pour l’accuser. Chaque jour, trois traces, mais une seule est vraie. Chaque nuit, chassez l’Ombre : elle laisse un indice.'); }
  const jour = V.ph !== 'nuit'; for (const c of gens(g)) { const i = qui(c), s = seuil(g, i); c.st = jour ? 0 : 1; c.x = Math.round(s.x + (jour ? Math.sin(g.t * .33 + i * 2.1) * 46 : 0)); c.y = Math.round(s.y + (jour ? 22 + Math.cos(g.t * .26 + i * 1.3) * 12 : 0)); }
  if (V.ph === 'fete') return; V.t -= DT; if (jour) enquete(g, V); else veillee(g, V); if (g.lieu) return;
  if (g.t >= SEUL && !V.seul) { V.seul = true; demasque(g, 'Il en avait assez d’attendre qu’on l’accuse. Il s’est accusé tout seul.'); return; }
  if (jour) { if (!V.dit && V.t < 15) { V.dit = true; say(g, 'La nuit tombe dans 15 secondes. Rentrez au village !', 'boss'); } if (V.t <= 0) tombeNuit(g, V, P.length); }
  else if (V.t <= 0) leveJour(g, V);
}
/** La vraie trace est lue : les fausses s'effacent, et la nuit n'attend pas */
function finTraces(g: Game, V: Village): void {
  if (saitTout(V)) return; for (const c of g.choses ?? []) if (c.k === 'trace') fx(g, 'pouf', c.x, c.y); ote(g, (c) => c.k === 'trace'); if (V.t > COURT) V.t = COURT;
  say(g, 'Plus de vraie trace aujourd’hui. La nuit vient, et l’Ombre laissera un indice.', 'info');
}
function enquete(g: Game, V: Village): void {
  const P = up(g);
  for (const c of [...(g.choses ?? [])]) {
    if (c.k === 'trace') {
      const n = P.filter((p) => dist(p, c) < PRES_TRACE).length; c.pr = Math.max(0, c.pr + (n ? DT / LIRE : -DT / 2)); c.st = n; if (c.pr < 1) continue; ote(g, (q) => q.id === c.id); fx(g, 'loupe', c.x, c.y);
      const min = age(g) / 60; tenu(g, c, c.id === V.vrai ? REUSSI : FAUSSE); if (c.id === V.vrai) { indice(g); finTraces(g, V); } else { say(g, pick(g, RIEN), 'info'); pluie(g, c.x, c.y, 8, 2 + Math.round(min * .7), 2 + Math.round(min * .7)); }
    } else if (c.k === 'cloche') {
      const n = P.filter((p) => dist(p, c) < PRES_CLOCHE).length; if (!n && P.every((p) => dist(p, c) > PRES_CLOCHE + 26)) V.pret = true;
      c.st = V.pret ? n : -1; c.pr = Math.max(0, Math.min(1, c.pr + (n && V.pret ? DT / SONNE : -DT))); if (c.pr >= 1) { c.pr = 0; c.st = 0; V.pret = false; tenu(g, c); proces(g); return; }
    }
  }
}
function tombeNuit(g: Game, V: Village, n: number): void {
  const min = age(g) / 60, l = restent(V).filter((i) => i !== V.loup); V.dit = false; if (!l.length) { V.seul = true; demasque(g, `Il ne reste que ${GENS[V.loup].nom} au village. Et ${GENS[V.loup].nom} a très faim.`); return; }
  V.ph = 'nuit'; V.t = NUIT; V.n++; V.meute = 5; for (const c of g.choses ?? []) if (c.k === 'cloche') { c.st = -2; c.pr = 0; } for (const c of (g.choses ?? []).filter((q) => q.k === 'trace')) fx(g, 'pouf', c.x, c.y); ote(g, (c) => c.k === 'trace');
  const i = pick(g, l), s = seuil(g, i), m = addMob(g, 'ombre', s.x, s.y + 10); m.fixe = true; m.born = 1.2; m.stT = 2.5; m.tb = chose(g, 'maison', s.x, s.y - 62, { nom: String(i), st: 1, pr: 1 }).id;
  for (const p of up(g)) for (let j = 0; j < Math.round(7 + min * 1.1); j++) { const q = spawnPos(g, p, j / (7 + min * 1.1) * 6.283, 420); addMob(g, 'louveteau', q.x, q.y); } void n;
  fx(g, 'nuit', m.x, m.y); annonce(g, 'nuit', `L’Ombre gratte à la porte de ${GENS[i].nom}. Chassez-la avant que la porte ne cède : elle laissera un indice.`);
}
function veillee(g: Game, V: Village): void {
  V.meute -= DT; if (V.meute <= 0) { V.meute = Math.max(2.4, 4.6 - age(g) / 260); for (const p of up(g)) if (g.mobs.filter((m) => m.k === 'louveteau').length < 14 + g.players.length * 6) { const a = rand(g) * 6.283; for (let i = 0; i < 3; i++) { const q = spawnPos(g, p, a + i * .12); addMob(g, 'louveteau', q.x, q.y); } } }
  const c = (g.choses ?? []).find((q) => q.k === 'maison' && q.st === 1); if (!c) return; const m = g.mobs.find((q) => q.k === 'ombre' && q.hp > 0); if (!m) { c.st = 0; ote(g, (q) => q.id === c.id); return; }
  c.pr = Math.max(0, c.pr - (m.born > 0 || m.stun > 0 ? 0 : DT / PORTE)); if (c.pr > 0) return; const i = Number(c.nom);
  fx(g, 'portecasse', c.x, c.y + 40); m.hp = 0; fx(g, 'pouf', m.x, m.y); partir(g, V, i); annonce(g, 'parti', `La porte a cédé. ${GENS[i].nom} part vivre chez sa sœur. ${GENS[i].part}`);
}
function leveJour(g: Game, V: Village): void {
  V.ph = 'jour'; V.t = JOUR; V.dit = false; for (const c of g.choses ?? []) if (c.k === 'cloche') c.st = 0; for (const m of g.mobs) if (m.k === 'ombre' || m.k === 'louveteau') { m.hp = 0; fx(g, 'pouf', m.x, m.y); } ote(g, (c) => c.k === 'maison' && c.st === 1); traces(g, V); fx(g, 'coq', milieu, milieu);
  annonce(g, 'aube', saitTout(V) ? 'Le coq a chanté. Vous savez tout : sonnez la cloche.' : 'Le coq a chanté. Il y a de nouvelles traces autour du village.');
}
/** Elle gratte à la porte. Qui s'approche prend un coup de patte, annoncé. */
export function ombre(g: Game, m: Mob): boolean {
  m.stT -= DT; const l = up(g).filter((p) => dist(p, m) < 250); if (m.st === 'arme') { if (m.stT > 0) return true; m.st = ''; m.stT = 2.1; m.swing = .25; strike(g, m, (h) => dist(h, m) < 104, m.dmg * 1.2); g.ev.push({ e: 'boom', k: 'choc', x: Math.round(m.x), y: Math.round(m.y), r: 98 }); return true; }
  if (l.length && m.stT <= 0) { m.st = 'arme'; m.stT = .85; zone(g, { k: 'alerte', x: m.x, y: m.y, r: 98, dur: .85, foe: true, mob: m.id }); return true; }
  if (Math.floor(g.t * 2.2) !== Math.floor((g.t - DT) * 2.2)) { m.swing = .16; m.ax = 0; m.ay = -1; if (Math.floor(g.t * 2.2) % 3 === 0) fx(g, 'gratte', m.x, m.y - 40); } return true;
}
/** Chassée : elle a laissé quelque chose */
export function ombreBattue(g: Game, m: Mob): void { const V = etat(g); g.zones = g.zones.filter((z) => z.mob !== m.id); ote(g, (c) => c.id === m.tb); fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y + 20, 10, 3 + Math.round(age(g) / 60), 3 + Math.round(age(g) / 60), 70); if (saitTout(V)) say(g, 'L’Ombre s’enfuit. La maison est sauvée.', 'bien'); else indice(g); }

// ---------- le procès
/** Tout le village autour de la cloche. Il suffit d'aller se placer à côté de quelqu'un. */
export function proces(g: Game): void {
  if (g.lieu || g.over) return; const V = etat(g), l = restent(V); arene(g, { x: milieu, y: milieu }, 'garou', ARENE_V, 'Les monstres attendent dehors. Eux aussi veulent savoir.');
  l.forEach((i, j) => { const c = gens(g).find((q) => qui(q) === i)!, a = j / l.length * 6.283 - 1.57; c.x = Math.round(milieu + Math.cos(a) * 168); c.y = Math.round(milieu + Math.sin(a) * 214); c.st = 2; c.pr = 0; });
  g.players.forEach((p, i) => { const a = i / g.players.length * 6.283 + 1.57, x = milieu + Math.cos(a) * 66, y = milieu + 20 + Math.sin(a) * 50, dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; for (const h of p.heroes) { h.x += dx; h.y += dy; } });
  fx(g, 'dong', milieu, milieu); annonce(g, 'proces', 'Placez-vous deux secondes à côté de la personne que vous accusez.');
}
/** Le bord de l'arène, pour ceux qui regardent */
const gradins = (g: Game, L: Arene): void => { const l = gens(g); l.forEach((c, j) => { const a = (j + .5) / l.length * 6.283 - 1.57; c.x = Math.round(L.x + Math.cos(a) * (L.r - 22)); c.y = Math.round(L.y + Math.sin(a) * (L.r - 22)); c.st = 3; c.pr = 0; }); };
/** Le loup-garou se montre. Sans procès, l'arène se ferme d'abord. */
function demasque(g: Game, mot: string): void { const V = etat(g); if (g.lieu) return; for (const m of g.mobs) if (m.k === 'ombre') m.hp = 0; ote(g, (c) => c.k === 'trace' || (c.k === 'maison' && c.st === 1)); arene(g, { x: milieu, y: milieu }, 'garou', ARENE_V); annonce(g, 'demasque', mot); transforme(g, V, g.lieu as unknown as Arene); }
function transforme(g: Game, V: Village, L: Arene): void { const c = gens(g).find((q) => qui(q) === V.loup)!; L.ph = 1; L.t = 0; L.mob = 0; V.ph = 'jour'; V.aide = 9; if (dist(c, L) > L.r) { c.x = L.x; c.y = L.y - 150; } fx(g, 'mue', c.x, c.y); }
/** L'arène du village, à chaque pas. ph : 0 le procès, 1 le combat, 2 c'est gagné, 3 c'était quelqu'un d'autre */
export function areneGarou(g: Game, L: Arene): void {
  const V = etat(g), P = up(g);
  if (L.ph === 0) {
    if (L.t < 1.2) return; let q: Chose | null = null; for (const c of gens(g)) { const n = P.filter((p) => dist(p, c) < PRES_GENS).length; c.pr = Math.max(0, c.pr + (n ? DT / ACCUSE : -DT)); if (c.pr >= 1) q = c; }
    if (!q) { if (L.t > PROCES) { say(g, 'Personne n’ose accuser personne. Tout le monde rentre chez soi.', 'info'); fermeArene(g, L); } return; }
    const i = qui(q); tenu(g, q, i === V.loup ? REUSSI : RATE_G); if (i === V.loup) { annonce(g, 'demasque', `${GENS[i].nom} soupire, enlève ses chaussures, et devient beaucoup plus grand. C’était bien le loup-garou.`); transforme(g, V, L); return; }
    L.ph = 3; L.t = 0; V.fautes++; for (const c of gens(g)) { c.st = 3; c.pr = 0; } annonce(g, 'tort', `${GENS[i].nom} n’a rien fait, et part vivre chez sa sœur. Le village vous jette des tomates. Le loup-garou rit, et reprend des forces.`); partir(g, V, i); fx(g, 'huees', L.x, L.y); return;
  }
  if (L.ph === 3) { // la foule a l'œil, et de la réserve
    const l = gens(g); if (L.t < 2.6 && l.length && Math.floor(L.t * 6) !== Math.floor((L.t - DT) * 6)) for (const p of P) { const c = pick(g, l), a = Math.atan2(p.y - c.y, p.x - c.x) + between(g, -.12, .12), v = 330 * ALLURE; g.shots.push({ id: g.next++, k: 'tomate', x: c.x, y: c.y - 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: 1.4, r: 9, dmg: 5 * coupsA(age(g) / 60), p: -1, h: 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: false, src: 'foule' }); }
    if (L.t > 3.6) fermeArene(g, L); return;
  }
  if (L.ph === 1 && !L.mob) {
    if (L.t < 1.7) return; const c = gens(g).find((q) => qui(q) === V.loup)!, m = addMob(g, 'garou', c.x, c.y); ote(g, (q) => q.id === c.id); m.max = m.hp *= 1 + RANCUNE[0] * V.fautes; m.dmg *= 1 + RANCUNE[1] * V.fautes; m.born = 1; m.stT = 2.2; L.mob = m.id; gradins(g, L); disent(g, 'boss'); fx(g, 'demon', m.x, m.y);
    say(g, V.fautes ? `Jean-Loup Garou, ${V.fautes > 1 ? 'très ' : ''}sûr de lui !` : 'Jean-Loup Garou est là !', 'boss'); return;
  }
  if (L.ph === 1) { const m = g.mobs.find((q) => q.id === L.mob && q.hp > 0); if (m) { baton(g, V, L, m); return; } L.ph = 2; L.t = 0; for (const q of g.mobs) { q.hp = 0; fx(g, 'pouf', q.x, q.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0); ote(g, (c) => c.k === 'baton'); }
  else if (L.ph === 2 && L.t > 2.8) fermeArene(g, L);
}
/** Un villageois sauvé lance un bâton. Jean-Loup sait que c'est un piège. Il y va quand même. Plus il reste de monde, plus ça arrive. */
export const tousLes = (n: number): number => n ? Math.max(8, 26 / Math.sqrt(n)) : 1e9;
function baton(g: Game, V: Village, L: Arene, m: Mob): void {
  if (m.st === 'cherche' || m.st === 'chute') return; V.aide -= DT; if (V.aide > 0 || m.st || m.born > 0) return; const l = gens(g); if (!l.length) { V.aide = 1e9; return; }
  const c = pick(g, l), p = up(g)[0] ?? g.players[0], a = Math.atan2(L.y - p.y, L.x - p.x) + between(g, -.7, .7), b = chose(g, 'baton', L.x + Math.cos(a) * (L.r - 110), L.y + Math.sin(a) * (L.r - 110)); V.aide = tousLes(l.length); m.st = 'cherche'; m.stT = 2.4; m.ex = b.x; m.ey = b.y; m.kx = m.ky = 0;
  g.zones = g.zones.filter((z) => z.mob !== m.id || z.k !== 'ligne'); fx(g, 'lance', c.x, c.y - 20, Math.round((Math.atan2(b.y - c.y, b.x - c.x) + 7) * 100)); g.ev.push({ e: 'dit', m: m.id, t: pick(g, ['Un bâton ! Non. Non. SI.', 'Je n’irai pas. J’y vais.', 'C’est bas. C’est très bas. Lance encore !', 'Pas ça ! Oh, il est joli.']) });
}
/** Il court après le bâton, puis il le mâche. C'est le moment. Vrai : il est occupé. */
export function garou(g: Game, m: Mob, w: World): boolean {
  if (m.st === 'cherche') { m.stT -= DT; const dx = m.ex! - m.x, dy = m.ey! - m.y, l = Math.hypot(dx, dy) || 1, v = Math.min(l, 430 * ALLURE * DT); m.x += dx / l * v; m.y += dy / l * v; m.face = dx > 0 ? 1 : -1; bounds(m, w, 20, true); if (l > 16 && m.stT > 0) return true; m.st = 'chute'; m.stT = 3.2; fx(g, 'machouille', m.x, m.y); return true; }
  if (m.st === 'chute') { m.stT -= DT; m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = .8; ote(g, (c) => c.k === 'baton'); } return true; }
  return false;
}
/** Tout est bien qui finit bien. Sauf pour un. */
export function garouBattu(g: Game, m: Mob): void {
  const V = etat(g), min = age(g) / 60, n = gens(g).length; V.ph = 'fete'; V.t = 0; g.zones = g.zones.filter((z) => !z.foe); for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); givesLevels(g, p, 2); }
  annonce(g, 'garoubattu', n ? `Un objet épique, un objet rare et deux niveaux par personne. ${n > 1 ? `Les ${n} villageois sauvés ont fait une collecte.` : 'Le dernier villageois a fait une collecte.'}` : 'Un objet épique, un objet rare et deux niveaux par personne. Il n’y a plus personne pour applaudir.');
  fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y + 50, 20 + n * 3, 5 + Math.round(min * 1.2), 6 + Math.round(min), 140); offre(g, () => ({ ...rollItem(g, 0), r: 2 })); offre(g, () => ({ ...rollItem(g, 0), r: 1 })); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire'); ote(g, (c) => c.k === 'baton' || c.k === 'trace');
}
/** Tout le monde rentre chez soi quand l'arène s'ouvre */
export function rentre(g: Game): void { for (const c of gens(g)) { c.st = 0; c.pr = 0; } }
/** Boutons d'essai : un indice, la nuit, le procès, le combat */
export function essaiVillage(g: Game, k: 'indice' | 'nuit' | 'proces' | 'garou'): void { if (!enVillage(g) || g.lieu) return; const V = etat(g); if (V.ph === 'fete') { V.ph = 'jour'; V.t = JOUR; V.seul = false; V.fautes = 0; if (!gens(g).some((c) => qui(c) === V.loup)) { V.part &= ~(1 << V.loup); const s = seuil(g, V.loup); chose(g, 'gens', s.x, s.y + 20, { nom: String(V.loup) }); } } if (k === 'indice') indice(g); else if (k === 'nuit') V.t = Math.min(V.t, V.ph === 'jour' ? .1 : 0); else if (k === 'proces') proces(g); else demasque(g, 'Essai : il se montre.'); }
/** Pour l'instantané : nuit, secondes, ce qu'on sait, combien restent */
export const vilSnap = (g: Game): [number, number, number, number, number, number] | null => { const V = g.vil; return V ? [V.ph === 'nuit' ? 1 : V.ph === 'fete' ? 2 : 0, Math.max(0, Math.ceil(V.t)), V.su[0], V.su[1], V.su[2], restent(V).length] : null; };
