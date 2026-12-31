import '@fontsource/alegreya/latin-700.css';
import '@fontsource/alegreya/latin-700-italic.css';
import '@fontsource/grenze-gotisch/latin-800.css';
import '@fontsource/uncial-antiqua/latin-400.css';
import './style.css';
import * as A from './art/art';
import { App } from './ui/app';
import { chargeLangue } from './i18n/tr';
import { guettePannes } from './ui/panne';
guettePannes();
// ornements des menus, peints une fois et posés en fond
const uri = (w: number, h: number, s: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${s}</svg>`)}")`;
const css = document.documentElement.style; css.setProperty('--bande', uri(64, 16, A.band(64, 16))); css.setProperty('--vigne', uri(38, 264, A.vine(264)));
css.setProperty('--parchemin', uri(700, 700, `<rect width="700" height="700" fill="#F1E0B8"/>${[[120, 140, 120, 70], [470, 90, 150, 60], [330, 330, 170, 90], [610, 420, 90, 110], [90, 520, 110, 70], [420, 620, 140, 60]].flatMap(([x, y, a, b]) => [-700, 0, 700].flatMap((i) => [-700, 0, 700].map((j) => [x + i, y + j, a, b]))).filter(([x, y, a, b]) => x + a > 0 && x - a < 700 && y + b > 0 && y - b < 700).map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#D9BC84" opacity=".22"/>`).join('')}`));
if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then((r) => { if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) setTimeout(() => r.active?.postMessage('garde'), 4000); }).catch(() => null);
void chargeLangue().then(() => new App().start());
