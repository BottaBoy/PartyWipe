// La coupe d'un succès, dans le jeu et chez Steam
const K = '#3A2010', COUPE = 'M-13,-18H13C13,-2 9,7 0,7C-9,7 -13,-2 -13,-18Z M-4,7H4V14H9V19H-9V14H-4Z';
/** Une coupe : dorée quand elle est gagnée */
export const coupe = (ok: boolean): string => `<svg viewBox="-30 -30 60 60" aria-hidden="true"><circle r="27" fill="${ok ? '#F2C54B' : '#D9C9A3'}" stroke="${K}" stroke-width="3"/><path d="M-13,-13C-24,-14 -21,1 -10,0M13,-13C24,-14 21,1 10,0" fill="none" stroke="${K}" stroke-width="3.5"/><path d="${COUPE}" fill="${ok ? '#FFFBEF' : '#B9A677'}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/></svg>`;
