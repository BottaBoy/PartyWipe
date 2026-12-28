// Une mise à jour pendant que la page est ouverte : l'ancienne page ne trouve plus ses fichiers, et ne parle plus la même langue que le serveur.
import { VERSION } from '@pw/engine';
const VU = 'pw.maj', RELANCE = 'pw.relance'; let vise = '';
const lis = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, ecris = (k: string, v: string | null) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* navigation privée */ } };
/** Le serveur annonce sa version. Vrai si cette page est en retard. */
export const nouvelle = (v?: string): boolean => { if (v !== undefined) vise = v === VERSION ? '' : v; return !!vise; };
/** Recharge la page. Une fois par minute au plus : si le navigateur garde l'ancienne page, on ne tourne pas en rond. `seul` : relance ensuite la partie demandée. */
export function recharge(seul = false): boolean { if (Date.now() - Number(lis(VU) ?? 0) < 60_000) return false; ecris(VU, String(Date.now())); if (seul) ecris(RELANCE, String(Date.now())); location.reload(); return true; }
/** Une partie attendait ce rechargement ? Ne répond oui qu'une fois. */
export function relancer(): boolean { const t = Number(lis(RELANCE) ?? 0); if (!t) return false; ecris(RELANCE, null); return Date.now() - t < 30_000; }
type Jeu = typeof import('../game/source') & typeof import('../game/play') & typeof import('../game/mj') & typeof import('../game/bataille'); let tout: Promise<Jeu> | null = null;
const charge = (): Promise<Jeu> => tout ??= Promise.all([import('../game/source'), import('../game/play'), import('../game/mj'), import('../game/bataille')]).then(([a, b, c, d]) => ({ ...a, ...b, ...c, ...d })).catch((e) => { tout = null; throw e; });
export const fichiers = {
  /** Les fichiers du combat. Une deuxième tentative, puis `rate`. */
  jeu: async (rate: () => void): Promise<Jeu | null> => { for (const ms of [0, 700]) { if (ms) await new Promise((r) => setTimeout(r, ms)); try { return await charge(); } catch (e) { console.error(e); } } rate(); return null; },
  /** Chargés dès les menus, quand rien ne presse : le combat s'ouvre plus vite, et une mise à jour ne les reprend pas */
  avance: (): void => { setTimeout(() => void charge().catch(() => null), 1500); },
};
