// Joue une partie en accéléré, avec les robots, et rend ce qui s'est passé. La même fiche rejoue exactement la même partie.
import { BASE_HEROES, CARTE_IDS, DT, HEROES, LEGENDAIRES, MOBS, RARITY, abandon, arene, choose, entre, estDonjon, givesLevels, graineDe, joueCarte, lance, newGame, ouvreTable, plafondSolo, rassemble, regarde, reroll, results, setInput, setOnline, step, tap, type CarteId, type DonjonId, type EvtId, type Game, type HeroId, type MalId, type MobId, type RegionId, type Track } from '../../packages/engine/src/index.ts';
import { pilote } from '../pilote.mts';
import { PAS_S, controle, guetteur, note, photos, phrase, reprise, type Faute, type Fautes } from './regles.mts';
import { joueBataille, type Camps } from './bataille.mts';

export type { Faute };
/** Une partie à jouer. Tout ce qui la décide est ici : copier la fiche suffit pour rejouer un problème. */
export interface Fiche {
  suite: string; nom: string; carte: RegionId; graine: number; /** Les héros de chaque joueur */ equipes: HeroId[][]; /** Niveau d'entraînement des héros, et rareté de leurs trois objets (−1 sans, 3 épiques avec l'objet légendaire) */ or: number; objets: number;
  /** Part des attaques parfaites réussies */ adresse: number; cran?: number; mal?: MalId; /** Commencer à cette seconde */ depuis?: number; /** Temps de jeu au plus */ jusqua: number;
  donjon?: DonjonId; evt?: EvtId; demon?: MobId; /** Contre le Maître */ contre?: boolean; /** Ordres absurdes en plus */ chaos?: boolean; /** Toutes les attaques au niveau 5 dès le départ, avec l'objet légendaire */ complet?: boolean; /** « Bataille de château » : les équipes de chaque camp, et le niveau de leurs robots */ camps?: Camps;
  /** Niveau d'expérience des héros, de 1 à 10 */ niv?: number; /** Grandes séries : sans la reprise ni les images envoyées, déjà vérifiées par les autres suites. Un quart de calcul en moins. */ leger?: boolean;
}
export type Fin = 'gagné' | 'tombé' | 'trop long' | 'planté';
export interface Compte { id: HeroId; /** « Bataille de château » : son camp */ c?: number; deg: number; soin: number; vaincus: number; chutes: number; /** Part du temps passée debout */ debout: number }
/** L'or du premier joueur : ce qu'il a à la fin de chaque minute, d'où il vient, et ce que vaudraient ses objets revendus à la taverne */
export interface Gains { minutes: number[]; coffres: number; pieces: number; objets: number }
export interface Bilan { gains?: Gains; fiche: Fiche; fin: Fin; /** « Bataille de château » : le camp qui gagne, −1 si personne */ camp?: number; t: number; tueur: string; niveau: number; or: number; heros: Compte[]; fautes: Faute[]; textes: string[]; /** Calcul moyen d'un pas, le plus lourd, et la plus grosse image envoyée */ ms: number; pire: number; photo: number; pile?: string; /** Secondes de calcul, tout compris */ cpu?: number }

const hasard = (n: number): (() => number) => { let s = (n * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Le grand but de chaque carte est atteint ? */
export const gagne = (g: Game, carte: RegionId): boolean => ({ plaine: !!g.maitre?.n, montagne: !!g.maitre?.n, trone: g.roi?.ph === 2, village: g.vil?.ph === 'fete', convoi: g.conv?.ph === 'fete', archives: g.arch?.ph === 'fete', bois: g.bois?.ph === 'fete', sommet: g.som?.ph === 'fete' })[carte];

/** Ce qu'un joueur, un doigt qui glisse ou un tricheur peut envoyer de pire */
function absurde(g: Game, r: () => number): void {
  const p = g.players[Math.floor(r() * g.players.length)], N = [-1, 0, 1.5, 7, 99, NaN, Infinity, 1e9], n = () => N[Math.floor(r() * N.length)];
  switch (Math.floor(r() * 10)) {
    case 0: setInput(g, p.id, n(), n()); break; case 1: tap(g, p.id, n(), n(), n()); break; case 2: choose(g, p.id, n()); break; case 3: reroll(g, p.id); break;
    case 5: setOnline(g, p.id, r() < .7); break; case 6: rassemble(g, p.id); break; case 7: regarde(g, p.id, n(), n()); regarde(g, 'spectateur', n(), n()); break; case 8: if (g.mj) joueCarte(g, (r() < .2 ? 'inconnue' : CARTE_IDS[Math.floor(r() * CARTE_IDS.length)]) as CarteId, n(), n()); break;
    default: setInput(g, 'personne', 1, 1); choose(g, 'personne', 0);
  }
}

export function joue(f: Fiche): Bilan {
  if (f.camps) return joueBataille(f, f.camps, hasard(f.graine));
  const F: Fautes = new Map(), textes = new Set<string>(), max = { photo: 0 }, r = hasard(f.graine + 17), up: Record<Track, number> = { pv: f.or, force: f.or, cadence: f.or }; Math.random = hasard(f.graine);
  const gains: Gains = { minutes: [], coffres: 0, pieces: 0, objets: 0 }; let g: Game | null = null, ms = 0, pire = 0, pas = 0, fin: Fin = 'trop long', pile: string | undefined; const bas: number[][] = [], chutes: number[][] = [];
  try {
    const objets = (h: HeroId) => [...(f.objets < 0 ? [] : ['epeeb', 'bouclier', 'carotte'].map((tpl) => ({ tpl, r: Math.min(2, f.objets) }))), ...(f.complet || f.objets > 2 ? LEGENDAIRES.filter((l) => l.pour === h).map((l) => ({ tpl: l.id, r: 3 })) : [])].slice(-3);
    g = newGame(graineDe(f.carte, f.graine), f.equipes.map((e, i) => ({ id: `j${i}`, name: `Zx${'abcdefgh'[i]}`, owned: BASE_HEROES, pity: 0, heroes: e.map((id) => ({ id, up, items: objets(id), ...(f.niv ? { niv: f.niv } : {}) })) })), f.depuis ?? 0, f.mal ?? null, f.cran ?? 0);
    const G = g; if (f.contre) ouvreTable(G, 'mj', 'Zxm').on = false; step(G);
    const calme = () => { G.bossT = Math.max(G.bossT, 400); if (G.evt) G.evt.next = 1e9; if (G.porte) G.porte.next = 1e9; };
    if (f.complet) for (const p of G.players) { givesLevels(G, p, 260); for (let k = 0; k < 400 && p.cards; k++) choose(G, p.id, Math.max(0, p.cards.findIndex((c) => c.k === 's'))); if (p.cards) note(F, G, 'menu de niveau jamais refermé', `encore ${p.pend} après 400 choix`); }
    if (f.donjon || f.evt || f.demon) { const l = G.players.map((p) => pilote(G, p.id, f.adresse)); for (let k = 0; k < PAS_S * 8; k++) { for (const j of l) j(); calme(); step(G); G.ev.length = 0; } for (const p of G.players) for (const h of p.heroes) { h.dead = 0; h.hp = h.max; } if (f.donjon) entre(G, f.donjon); else if (f.evt) { if (!lance(G, f.evt)) note(F, G, 'événement qui ne part pas', f.evt); } else arene(G, { x: Math.max(400, Math.min(3800, G.players[0].x)), y: Math.max(400, Math.min(3800, G.players[0].y)) }, f.demon!); }
    const J = G.players.map((p) => pilote(G, p.id, f.adresse)), guette = guetteur(G, F), t0 = G.t, met = Math.floor((20 + r() * Math.min(300, f.jusqua * .5)) * PAS_S), seul = !!(f.donjon || f.evt || f.demon); G.players.forEach((p, i) => { bas[i] = p.heroes.map(() => 0); chutes[i] = p.heroes.map(() => 0); }); const etait = G.players.map((p) => p.heroes.map((h) => h.dead > 0));
    while (!G.over && G.t - t0 < f.jusqua) {
      if (!seul && !f.contre && gagne(G, f.carte)) { fin = 'gagné'; break; } if (seul && !G.lieu && !G.evt?.k && G.t - t0 > 1) { fin = 'gagné'; break; }
      const avant = f.chaos ? null : G.players.map((p) => p.cards && p.pend - p.lvl /* un coup du robot peut aussi faire gagner un niveau : il ne compte pas */); if (f.chaos && r() < .12) absurde(G, r); if (!f.chaos || r() < .8) for (const j of J) j(); if (seul) calme();
      if (avant) G.players.forEach((p, i) => { if (typeof avant[i] === 'number' && p.cards && p.pend - p.lvl >= (avant[i] as number)) note(F, G, 'choisir une carte ne ferme pas le menu', `équipe ${i}`); });
      const bourse = G.players[0].gold, a = performance.now(); step(G); const d = performance.now() - a; ms += d; pas++;
      { const coffre = G.ev.reduce((s, e) => s + (e.e === 'coffre' && e.to === 'j0' ? e.or ?? 0 : 0), 0), plus = G.players[0].gold - bourse; gains.coffres += Math.min(plus, coffre); gains.pieces += plus - Math.min(plus, coffre); if (pas % (PAS_S * 60) === 0) gains.minutes.push(G.players[0].gold); } if (pas > 200) pire = Math.max(pire, d);
      for (const e of G.ev) if (e.e === 't' || e.e === 'dit') { if (!textes.has(e.t)) { textes.add(e.t); phrase(G, F, e.t); } }
      G.players.forEach((p, i) => p.heroes.forEach((h, k) => { const m = h.dead > 0; if (m) { bas[i][k]++; if (!etait[i][k]) chutes[i][k]++; } etait[i][k] = m; }));
      if (pas % PAS_S === 0) { controle(G, F); guette(); if (!f.leger && pas % (PAS_S * 5) === 0) photos(G, F, max); } if (pas === met && !f.leger) reprise(G, F); G.ev.length = 0;
    }
    if (G.over && fin !== 'gagné') fin = f.contre && G.mj?.gagne === 'heros' ? 'gagné' : 'tombé'; controle(G, F); photos(G, F, max); if (G.over) phrase(G, F, G.over.cause); else abandon(G);
    gains.objets = results(G)[0].items.reduce((s, i) => s + (i.r < 3 ? RARITY[i.r].vente : 0), 0);
    for (const x of results(G)) { if (x.gold < 0 || x.t < 0 || x.lvl < 1) note(F, G, 'bilan de fin impossible', `${x.gold} or, niveau ${x.lvl}, ${x.t} s`); if (x.items.some((i) => !i.tpl)) note(F, G, 'objet gagné inconnu', JSON.stringify(x.items)); if (G.players.length === 1 && !f.depuis && !f.contre) { const M = plafondSolo(x.t, G.cran, G.mal), n = x.items.filter((i) => i.r < 3).length; if (x.gold > M.or || n > M.objets) note(F, G, 'le serveur couperait un gain honnête', `${x.gold} or sur ${M.or}, ${n} objets sur ${M.objets}`); } if (new Set(x.fresh).size !== x.fresh.length || x.fresh.some((h) => !HEROES[h])) note(F, G, 'héros trouvé en double ou inconnu', x.fresh.join()); }
    if (seul && fin === 'trop long') { const L = G.lieu; note(F, G, f.donjon ? 'donjon jamais fini' : 'événement jamais fini', estDonjon(L) ? `${f.donjon}, salle ${L.salle}, étape ${L.ph}` : `${f.evt ?? f.demon} ; restent ${G.mobs.filter((m) => MOBS[m.k].boss || m.fixe).map((m) => m.k).slice(0, 6).join()}`); }
  } catch (e) { fin = 'planté'; pile = String((e as Error).stack).split('\n').slice(0, 5).join('\n'); note(F, g, 'le jeu plante', String((e as Error).message)); }
  const heros: Compte[] = g ? g.players.flatMap((p, i) => p.heroes.map((h, k): Compte => ({ id: h.id, deg: Math.round(h.deg ?? 0), soin: Math.round(h.soi ?? 0), vaincus: h.kills, chutes: chutes[i]?.[k] ?? 0, debout: 1 - (bas[i]?.[k] ?? 0) / Math.max(1, pas) }))) : [];
  return { gains, fiche: f, fin, t: Math.round(pas * DT), tueur: g?.over?.killer ?? '', niveau: g?.players[0]?.lvl ?? 0, or: g?.players[0]?.gold ?? 0, heros, fautes: [...F.values()], textes: [...textes], ms: ms / Math.max(1, pas), pire, photo: max.photo, ...(pile ? { pile } : {}) };
}
