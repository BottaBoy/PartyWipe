// La tenue du Maître du Donjon et de son paravent, choisie par celui qui le joue. Un chiffre par choix : court à garder, court à envoyer.
export interface ChoixTenue { nom: string; choix: readonly string[]; /** Ce que devient cette ligne quand l'allure est féminine */ femme?: { nom: string; choix: readonly string[] } }
/** Le premier de chaque ligne est la tenue de base */
export const TENUE: readonly ChoixTenue[] = [
  { nom: 'Barbe', choix: ['Courte', 'Longue', 'Tressée', 'Bouc', 'Moustache seule', 'Rasé'], femme: { nom: 'Coiffure', choix: ['Longue', 'Deux tresses', 'Chignon', 'Carré', 'Queue de cheval', 'Boucles'] } },
  { nom: 'Poils', choix: ['Roux', 'Bruns', 'Blonds', 'Blancs', 'Noirs', 'Bleus'] },
  { nom: 'Yeux', choix: ['Sans rien', 'Lunettes rondes', 'Monocle', 'Bandeau de pirate'] },
  { nom: 'Tête', choix: ['Plume', 'Chapeau pointu', 'Couronne', 'Bonnet de nuit', 'Cornes', 'Rien'] },
  { nom: 'Robe', choix: ['Verte', 'Bleue', 'Rouge', 'Moutarde', 'Noire', 'Rose'] },
  { nom: 'Paravent', choix: ['Violet', 'Bleu nuit', 'Bordeaux', 'Sapin', 'Charbon', 'Crème'] },
  { nom: 'Motif', choix: ['Dé', 'Crâne', 'Étoile', 'Œil', 'Navet', 'Épées'] },
  // en dernier : les tenues gardées avant la 1.34 n'ont que les sept premiers chiffres
  { nom: 'Allure', choix: ['Masculine', 'Féminine'] },
];
const ALLURE_T = TENUE.length - 1;
/** L'ordre où l'on choisit : l'allure d'abord, elle change la première ligne */
export const ORDRE_TENUE: readonly number[] = [ALLURE_T, ...TENUE.keys()].slice(0, TENUE.length);
export const TENUE_BASE = '0'.repeat(TENUE.length);
/** Une tenue venue d'ailleurs : connue, ou celle de base. Une ancienne tenue, sans allure, reste masculine. */
export const tenueSure = (t: unknown): string => { if (typeof t !== 'string') return TENUE_BASE; const c = t.length === ALLURE_T ? `${t}0` : t; return c.length === TENUE.length && [...c].every((x, i) => /\d/.test(x) && Number(x) < TENUE[i].choix.length) ? c : TENUE_BASE; };
export const feminine = (t: unknown): boolean => tenueSure(t)[ALLURE_T] === '1';
