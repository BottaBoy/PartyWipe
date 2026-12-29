// Fait jouer une liste de fiches par plusieurs ouvriers, sans jamais étouffer la machine : le vrai jeu tourne peut-être à côté.
import fs from 'node:fs'; import { fork, type ChildProcess } from 'node:child_process'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import type { Bilan, Fiche } from './partie.mts';
/** Une partie qui calcule plus longtemps que ça tourne en rond. En vrai, elle bloquerait tout le serveur. */
const BLOQUE = 150_000;
/** Temps de calcul vraiment reçu, en ms : sur une machine chargée, une partie peut attendre longtemps sans tourner en rond. Hors Linux, on compte le temps qui passe. */
const calcul = (pid?: number): number => { try { const l = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').pop()!.split(' '); return (Number(l[11]) + Number(l[12])) * 10; } catch { return Date.now(); } };
/** Ouvriers : les cœurs que la machine n'utilise pas déjà, au moins un, jamais le dernier. OUVRIERS=3 pour décider soi-même. */
export const ouvriers = (): number => Number(process.env.OUVRIERS) || Math.max(1, Math.min(os.cpus().length - 1, Math.round(os.cpus().length - os.loadavg()[0])));

export function joueTout(fiches: Fiche[], n: number, suit: (faits: number, b: Bilan) => void, fini: () => boolean = () => false): Promise<Bilan[]> {
  const file = [...fiches], out: Bilan[] = [];
  return new Promise((ok) => {
    let actifs = 0; const embauche = (): void => {
      actifs++; const p: ChildProcess = fork(fileURLToPath(new URL('./ouvrier.mts', import.meta.url)), [], { execArgv: ['--import', 'tsx'], stdio: ['ignore', 'inherit', 'pipe', 'ipc'] }); let f: Fiche | undefined, montre: NodeJS.Timeout | undefined, err = '', parti = false; try { os.setPriority(p.pid!, 12); } catch { /* tant pis */ }
      const pars = (): void => { if (parti) return; parti = true; clearInterval(montre); if (p.connected) p.disconnect(); if (!--actifs) ok(out); };
      const suivante = (): void => { f = fini() ? undefined : file.shift(); if (!f) return pars(); const c0 = calcul(p.pid); montre = setInterval(() => { if (calcul(p.pid) - c0 < BLOQUE) return; clearInterval(montre); err = `aucune réponse après ${BLOQUE / 1000} s de calcul : boucle sans fin`; p.kill('SIGKILL'); }, 5000); p.send(f); };
      p.stderr!.on('data', (d) => { err = (err + d).slice(-1500); }); p.on('message', (m: Bilan | 'pret') => { clearInterval(montre); if (m !== 'pret') { out.push(m); f = undefined; suit(out.length, m); } suivante(); });
      p.on('exit', () => { if (parti) return; parti = true; clearInterval(montre); if (f) { const b: Bilan = { fiche: f, fin: 'planté', t: 0, tueur: '', niveau: 0, or: 0, heros: [], fautes: [{ regle: 'le jeu se bloque', detail: err || 'le programme s’est arrêté', t: 0, n: 1 }], textes: [], ms: 0, pire: 0, photo: 0, pile: err }; out.push(b); suit(out.length, b); } actifs--; if (file.length && !fini()) embauche(); else if (!actifs) ok(out); });
    };
    for (let i = 0; i < Math.max(1, Math.min(n, fiches.length)); i++) embauche(); if (!fiches.length) ok(out);
  });
}
