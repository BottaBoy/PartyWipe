// Ce qu'il faut faire maintenant, en une ligne sous le chrono. Seulement là où il y a une histoire : trône, village, route, archives, bois.
import { F, GENS, type Snap } from '@pw/engine';

/** Vide quand il n'y a rien à dire de plus que « tapez dessus ». moi : ma place dans la liste des équipes */
export function consigne(s: Snap, moi: number): string {
  if (s.vil) return village(s); if (s.bois) return bois(s, s.bois, moi); if (s.lieu) return ''; if (s.conv) return route(s.conv, moi); if (s.arch) return archives(s.arch, moi);
  const roi = s.c.some((c) => c[1] === 'roi'), n = s.c.filter((c) => c[1] === 'pilone' && !c[4]).length; return !roi ? '' : n > 1 ? `Brisez les pylônes, encore ${n}` : n ? 'Brisez le dernier pylône' : 'Restez à côté du roi pour le réveiller';
}
/** En donjon : la règle de la salle, ou celle du boss */
export function epreuve(s: Snap): string {
  const R = s.re; if (!R || !R.ph) return ''; if (R.ph === 2) return s.m.length ? 'Battez les derniers monstres' : ''; const n = R.but - R.n, alerte = R.st > 0;
  if (R.k === 'cachette') return R.st === 1 ? 'Vite, derrière une étagère !' : R.b ? '' : n > 1 ? `Restez près des étagères, encore ${n} volées` : 'Restez près des étagères, encore une volée';
  if (R.k === 'lave') return alerte ? 'Vite, sur une dalle allumée !' : R.b ? '' : n > 1 ? `Surveillez le sol, encore ${n} coulées` : 'Surveillez le sol, encore une coulée';
  if (R.k === 'fils') return R.b ? alerte ? 'Ne touchez pas les fils' : '' : 'Passez entre les fils et coupez la pelote';
  if (R.k === 'aiguillages') { const pris = R.o.some((o) => o[1] === 'levier' && o[4] === 2); if (R.b) return !s.m.some((m) => m[1] === 'balourd' && m[5] & F.casq) ? 'Plus de casque : frappez !' : pris ? 'Un wagon arrive : quittez la voie' : 'Son casque le protège : allez au levier allumé'; return pris ? 'Le wagon arrive : quittez la voie' : n > 1 ? `Restez près du levier allumé, encore ${n} wagons` : 'Restez près du levier allumé, encore un wagon'; }
  if (R.k === 'dalles') return n > 1 ? `Restez sur les dalles, encore ${n}` : 'Restez sur la dalle'; if (R.k === 'totems') return n > 1 ? `Brisez les totems, encore ${n}` : 'Brisez le dernier totem'; return 'Coincez le gobelin qui a la clé';
}
function village(s: Snap): string {
  const [ph, , a, b, c] = s.vil!, sait = [a, b, c].every((x) => x >= 0); if (s.lieu) return s.lieu[0] === 'arene' && s.evt?.[0] === 'Procès' && s.evt[1] ? 'Restez deux secondes à côté de la personne accusée' : '';
  if (ph === 2) return ''; if (ph === 1) return s.c.some((q) => q[1] === 'maison' && q[4] === 1) ? 'Chassez l’Ombre qui gratte à la porte' : 'Tenez bon jusqu’au matin';
  if (sait) return 'Sonnez la cloche, au milieu du village'; const n = s.c.filter((q) => q[1] === 'trace').length; return n > 2 ? 'Trois traces à lire, une seule est vraie' : n > 1 ? 'Encore deux traces, une seule est vraie' : n ? 'La dernière trace est la bonne' : 'Attendez la nuit : l’Ombre laissera un indice';
}
function route(v: NonNullable<Snap['conv']>, moi: number): string {
  if (v.p === 1) return 'Choisissez la route : placez-vous près d’un panneau'; if (v.p === 2) return 'Tenez bon jusqu’à ce que Dame Coquille ressorte'; if (v.p) return '';
  return v.c ? 'Battez les percepteurs qui tiennent les chaînes' : v.n[moi] ? 'Apportez la salade à Dame Coquille' : v.f ? v.f < 20 ? 'Elle aura bientôt faim : trouvez une salade' : 'Escortez Dame Coquille jusqu’au péage' : 'Dame Coquille a faim : trouvez une salade';
}
function archives(v: NonNullable<Snap['arch']>, moi: number): string {
  if (v.p === 1) return 'Soignez-vous près du catalogue : l’Auteur arrive'; if (v.p) return ''; const st = (n: number) => v.c.filter((c) => c[0] === n);
  if (v.c.every((c) => !c[0])) return 'Restez près du catalogue pour avoir une fiche'; if (st(2).some((c) => c[2] === moi)) return 'Rapportez le chapitre au catalogue'; if (st(3).length) return 'Ramassez le chapitre tombé par terre';
  return st(1).length ? st(1).length > 1 ? 'Trouvez les étagères des fiches, et restez devant' : 'Trouvez l’étagère de la fiche, et restez devant' : st(2).length ? 'Protégez l’équipe qui porte le chapitre' : 'Le catalogue cherche la fiche suivante';
}
/** Au Bois, même pendant l'arène : c'est là qu'il faut penser aux bougies */
function bois(s: Snap, v: NonNullable<Snap['bois']>, moi: number): string {
  if (v.p === 1) return v.s > 8 ? 'L’Éteignoir finit sa ronde : battez les papillons' : 'Soignez-vous près d’une lanterne : l’Éteignoir descend'; if (v.p === 2) { const l = s.c.filter((c) => c[1] === 'bougie'), n = l.filter((c) => c[4] !== 2).length; return !l.length ? '' : s.m.some((m) => m[1] === 'eteignoir' && m[5] & F.chute) ? 'Il est ébloui : frappez !' : n > 1 ? `Restez à côté des bougies éteintes, encore ${n}` : n ? 'Restez à côté de la dernière bougie éteinte' : 'Il va souffler les bougies : rallumez-les vite'; }
  if (v.p || s.lieu) return ''; const n = 4 - v.n, feu = (v.t[moi] ?? 0) > 0; if (s.c.some((c) => c[1] === 'lanterne' && c[4] === 1)) return 'Restez là, la lanterne s’allume';
  return feu ? n > 1 ? `Torche allumée : trouvez une lanterne, encore ${n}` : 'Torche allumée : trouvez la dernière lanterne' : 'Ramassez une torche pour allumer une lanterne';
}

/** Ce qu'on sait de chacun au village. parti : sa porte est tombée, ou on l'a accusé à tort */
export interface Suspect { i: number; etat: 'suspect' | 'innocent' | 'parti' }
/** Les huit, dans l'ordre : les traits connus écartent ceux qui ne leur ressemblent pas */
export function suspects(s: Snap): Suspect[] {
  const su = s.vil!.slice(2, 5), la = new Set(s.c.filter((c) => c[1] === 'gens').map((c) => Number(c[6]))); return GENS.map((_, i) => ({ i, etat: !la.has(i) ? 'parti' : su.every((v, t) => v < 0 || (i >> t & 1) === v) ? 'suspect' : 'innocent' }));
}
