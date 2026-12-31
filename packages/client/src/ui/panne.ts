// Quand le jeu casse chez quelqu'un, un petit rapport part tout seul : l'erreur, la ligne, la famille de l'appareil. Ni le compte, ni l'adresse, ni ce que le joueur faisait.
import { VERSION } from '@pw/engine';
import { appareil } from '../game/cadence';
/** Au plus, par ouverture de page : une panne qui se répète à chaque image n'en apprend pas plus */
const MAX = 5, dits = new Set<string>();
/** Pas chez nous, ou pas une panne : extensions du navigateur, scripts d'ailleurs, réseau coupé */
const RIEN = /^Script error|ResizeObserver loop|extension:\/\/|Failed to fetch|Load failed|NetworkError|dynamically imported module|AbortError|The play\(\) request|not allowed by the user agent/i;
/** « Chrome 131 », « Safari 18 » */
export function navigateur(ua = navigator.userAgent): string { for (const [k, n] of [['Edg', 'Edge'], ['OPR', 'Opera'], ['Firefox', 'Firefox'], ['FxiOS', 'Firefox'], ['CriOS', 'Chrome'], ['Chrome', 'Chrome']]) { const m = new RegExp(`${k}/(\\d+)`).exec(ua); if (m) return `${n} ${m[1]}`; } const s = /Version\/(\d+).*Safari/.exec(ua); return s ? `Safari ${s[1]}` : 'Autre'; }
/** L'écran où on était, sans les codes ni les noms */
const page = () => { const p = location.pathname.split('/')[1] ?? ''; return /^[a-z]{0,20}$/.test(p) ? p || 'accueil' : 'autre'; };
export function rapporte(e: unknown, ou = page()): void {
  const texte = (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).slice(0, 400), pile = (e instanceof Error ? e.stack ?? '' : '').slice(0, 3000); if (!texte || RIEN.test(texte) || RIEN.test(pile) || dits.size >= MAX || dits.has(texte)) return; dits.add(texte);
  void fetch('/api/plantage', { method: 'POST', keepalive: true, headers: { 'x-party-wipe': '1', 'content-type': 'application/json' }, body: JSON.stringify({ texte, pile, ou: ou.slice(0, 60), appareil: appareil(), nav: navigateur(), version: VERSION }) }).catch(() => null);
}
export function guettePannes(): void { addEventListener('error', (e) => { if (e.error || e.message) rapporte(e.error ?? e.message); }); addEventListener('unhandledrejection', (e) => rapporte(e.reason)); }
