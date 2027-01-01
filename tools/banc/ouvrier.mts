// Un ouvrier du banc : reçoit une fiche, joue la partie, rend le bilan, attend la suivante.
import { joue, type Fiche } from './partie.mts';
process.on('message', (f: Fiche) => { const a = process.cpuUsage(), b = joue(f), c = process.cpuUsage(a); process.send!({ ...b, cpu: Math.round((c.user + c.system) / 10_000) / 100 }); });
process.on('disconnect', () => process.exit(0));
process.send!('pret');
