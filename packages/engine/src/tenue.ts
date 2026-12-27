// La tenue du Maître du Donjon et de son paravent, choisie par celui qui le joue. Un chiffre par choix : court à garder, court à envoyer.
export interface ChoixTenue { nom: string; choix: readonly string[] }
/** Le premier de chaque ligne est la tenue de base */
export const TENUE: readonly ChoixTenue[] = [
  { nom: 'Barbe', choix: ['Courte', 'Longue', 'Tressée', 'Bouc', 'Moustache seule', 'Rasé'] },
  { nom: 'Poils', choix: ['Roux', 'Bruns', 'Blonds', 'Blancs', 'Noirs', 'Bleus'] },
  { nom: 'Yeux', choix: ['Sans rien', 'Lunettes rondes', 'Monocle', 'Bandeau de pirate'] },
  { nom: 'Tête', choix: ['Plume', 'Chapeau pointu', 'Couronne', 'Bonnet de nuit', 'Cornes', 'Rien'] },
  { nom: 'Robe', choix: ['Verte', 'Bleue', 'Rouge', 'Moutarde', 'Noire', 'Rose'] },
  { nom: 'Paravent', choix: ['Violet', 'Bleu nuit', 'Bordeaux', 'Sapin', 'Charbon', 'Crème'] },
  { nom: 'Motif', choix: ['Dé', 'Crâne', 'Étoile', 'Œil', 'Navet', 'Épées'] },
];
export const TENUE_BASE = '0'.repeat(TENUE.length);
/** Une tenue venue d'ailleurs : complète et connue, ou celle de base */
export const tenueSure = (t: unknown): string => typeof t === 'string' && t.length === TENUE.length && [...t].every((c, i) => /\d/.test(c) && Number(c) < TENUE[i].choix.length) ? t : TENUE_BASE;
