// Ce qu'il faut faire maintenant, en une ligne sous le chrono. Seulement là où il y a une histoire : trône, village, route, archives.
import { GENS, type Snap } from '@pw/engine';

/** Vide quand il n'y a rien à dire de plus que « tapez dessus ». moi : ma place dans la liste des équipes */
export function consigne(s: Snap, moi: number): string {
  if (s.vil) return village(s); if (s.lieu) return ''; if (s.conv) return route(s.conv, moi); if (s.arch) return archives(s.arch, moi);
  const roi = s.c.some((c) => c[1] === 'roi'), n = s.c.filter((c) => c[1] === 'pilone' && !c[4]).length; return !roi ? '' : n > 1 ? `Brisez les pylônes, encore ${n}` : n ? 'Brisez le dernier pylône' : 'Restez à côté du roi pour le réveiller';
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

/** Ce qu'on sait de chacun au village. parti : sa porte est tombée, ou on l'a accusé à tort */
export interface Suspect { i: number; etat: 'suspect' | 'innocent' | 'parti' }
/** Les huit, dans l'ordre : les traits connus écartent ceux qui ne leur ressemblent pas */
export function suspects(s: Snap): Suspect[] {
  const su = s.vil!.slice(2, 5), la = new Set(s.c.filter((c) => c[1] === 'gens').map((c) => Number(c[6]))); return GENS.map((_, i) => ({ i, etat: !la.has(i) ? 'parti' : su.every((v, t) => v < 0 || (i >> t & 1) === v) ? 'suspect' : 'innocent' }));
}
