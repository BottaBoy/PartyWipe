// Un ouvrier du banc : reçoit une fiche, joue la partie, rend le bilan, attend la suivante.
import { joue, type Fiche } from './partie.mts';
process.on('message', (f: Fiche) => { process.send!(joue(f)); });
process.on('disconnect', () => process.exit(0));
process.send!('pret');
