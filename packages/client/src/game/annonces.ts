// La file des grandes annonces : elle ne doit jamais raconter ce qui n'est plus vrai.
const SUITE = ['fiche', 'chapitre', 'rendu'], BOIS = ['bois', 'lanterne', 'lanternes', 'bougies', 'lune'];
/** L'annonce `avant` n'a plus rien à dire quand `apres` arrive : la fiche d'un chapitre déjà trouvé, un mauvais livre alors que l'Auteur lit */
export function depasse(avant: string, apres: string): boolean {
  const [x, i] = avant.split(':'), [y, j] = apres.split(':'), p = SUITE.indexOf(x), q = SUITE.indexOf(y);
  const m = BOIS.indexOf(x), n = BOIS.indexOf(y); if (m >= 0 && n >= 0) return n > 1 ? n > m : m === 1 && n === 1 && Number(j) > Number(i);
  if (apres === 'complet' || apres === 'lecture') return p >= 0 || x === 'livre' || x === 'archives' || (x === 'complet' && apres === 'lecture');
  return p >= 0 && q > p && i === j;
}
/** Millisecondes à l'écran d'une annonce quand une autre attend derrière */
export const ecourte = (ms: number, finie: boolean): number => finie ? Math.min(ms, 1000) : Math.min(ms, Math.max(3400, ms * .65));
