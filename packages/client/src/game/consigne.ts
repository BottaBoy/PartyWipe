// Ce qu'il faut faire maintenant, en une ligne sous le chrono. Seulement là où il y a une histoire : trône, village, route, archives, bois, montagne.
import { F, GENS, type Snap } from '@pw/engine';

/** Vide quand il n'y a rien à dire de plus que « tapez dessus ». moi : ma place dans la liste des équipes */
export function consigne(s: Snap, moi: number): string {
  if (s.vil) return village(s); if (s.bois) return bois(s, s.bois, moi); if (s.som) return sommet(s, s.som, moi); if (s.lieu) return ''; if (s.conv) return route(s.conv, moi); if (s.arch) return archives(s.arch, moi);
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
  return v.c ? 'Battez les percepteurs qui tiennent les chaînes' : v.j ? 'Battez le Jardinier : il sale Dame Coquille' : v.n[moi] ? 'Apportez la salade à Dame Coquille' : v.f ? v.f < 20 ? 'Elle aura bientôt faim : trouvez une salade' : 'Escortez Dame Coquille jusqu’au péage' : 'Dame Coquille a faim : trouvez une salade';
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

/** Sur la montagne : se cacher d'abord, puis l'épreuve de la terrasse. Et au sommet, ce que fait Papy. */
function sommet(s: Snap, v: NonNullable<Snap['som']>, moi: number): string {
  const de = (k: string) => s.c.filter((c) => c[1] === k); if (v.p === 3) return 'Ramassez l’or. Doucement.'; if (v.p === 1) return 'Papy Romane est réveillé : il vous attend au sommet';
  if (v.p === 2) {
    const m = s.m.find((q) => q[1] === 'papy'); if (!m) return ''; if (v.d) return v.d[0] === moi ? `Courez avec le dentier, encore ${v.d[1]} s` : 'Il court après son dentier : frappez-le dans le dos'; if (m[5] & F.chute) return 'Il est par terre : frappez !'; if (de('dentier').length) return 'Ramassez son dentier, et courez';
    return s.z.some((z) => z[1] === 'coulee') ? 'Courez là où le sol n’est pas orange' : v.f === 1 ? 'Évitez la bande rouge, et frappez quand il se pose' : v.f ? 'Tenez bon, il s’endort presque' : 'Il ne quitte pas son lit : tournez autour';
  }
  if (v.s[0] && !(v.s[0] === 2 && v.s[2] > 2400)) return v.a[moi] ? 'Bien cachés : ne bougez plus' : 'Il ronfle : vite, derrière un rocher !';
  if (v.n === 0) { const c = de('amas')[0]; return !c ? '' : c[4] < 3 ? c[4] ? `Encore ${3 - c[4]} ${3 - c[4] > 1 ? 'ronflements' : 'ronflement'} pour ramollir l’éboulement` : 'Tenez bon : ses ronflements ramolliront l’éboulement' : 'Restez à côté de l’éboulement pour le pousser'; }
  if (v.n === 1) { const l = de('brasero'), n = l.filter((c) => !c[4]).length, f = l.filter((c) => c[4] < 2).length; return n > 1 ? `Ôtez les couvercles des braseros, encore ${n}` : n ? 'Ôtez le dernier couvercle' : f > 1 ? `Laissez-le ronfler : encore ${f} braseros à allumer` : 'Laissez-le ronfler : un dernier brasero à allumer'; }
  if (v.n === 2) return s.m.some((m) => m[1] === 'dragobert') ? 'Battez Dragobert, devant l’escalier' : 'Quelqu’un monte derrière vous : tenez bon';
  return v.n === 3 ? v.q ? `Sa queue barre l’escalier : tenez bon, encore ${v.q} s` : 'Poussez le dernier éboulement : ça fait du bruit' : 'Montez au sommet';
}

/** Ce qu'on sait de chacun au village. parti : sa porte est tombée, ou on l'a accusé à tort */
export interface Suspect { i: number; etat: 'suspect' | 'innocent' | 'parti' }
/** Les huit, dans l'ordre : les traits connus écartent ceux qui ne leur ressemblent pas */
export function suspects(s: Snap): Suspect[] {
  const su = s.vil!.slice(2, 5), la = new Set(s.c.filter((c) => c[1] === 'gens').map((c) => Number(c[6]))); return GENS.map((_, i) => ({ i, etat: !la.has(i) ? 'parti' : su.every((v, t) => v < 0 || (i >> t & 1) === v) ? 'suspect' : 'innocent' }));
}
