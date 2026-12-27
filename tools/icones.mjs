// Icônes de l'application, tirées des dessins du jeu. Usage : npx tsx tools/icones.mjs
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import * as A from '../packages/client/src/art/art.ts';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-ic-')), out = 'packages/client/public';
for (const [n, s, pad] of [['icone-192', 192, 0], ['icone-512', 512, 0], ['icone-pleine-512', 512, 1]]) {
  const los = Array.from({ length: 130 }, (_, i) => { const x = (i % 12) * 48 + (Math.floor(i / 12) % 2) * 24 - 8, y = Math.floor(i / 12) * 48 + 6; return `<path d="M${x},${y}l9,12l-9,12l-9,-12Z"/>`; }).join('');
  const h = `<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 512 512"><defs><clipPath id="c"><rect x="${pad ? 0 : 10}" y="${pad ? 0 : 10}" width="${pad ? 512 : 492}" height="${pad ? 512 : 492}" rx="${pad ? 0 : 100}"/></clipPath></defs><g clip-path="url(#c)"><rect width="512" height="512" fill="${A.LA}"/><g fill="#F2C54B" opacity=".45">${los}</g></g>${pad ? '' : `<rect x="10" y="10" width="492" height="492" rx="100" fill="none" stroke="${A.K}" stroke-width="16"/>`}<g transform="translate(${pad ? 246 : 240} ${pad ? 376 : 420}) scale(${pad ? 2.7 : 3.7})">${A.border(A.heroBody('chevalier'), 'moi', .7)}</g></svg>`;
  fs.writeFileSync(`${tmp}/i.html`, h); execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--accept-lang=fr-FR', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', `--window-size=${s},${s}`, `--screenshot=${path.resolve(out, n + '.png')}`, `file://${tmp}/i.html`], { stdio: 'ignore', timeout: 30000 });
}
fs.rmSync(tmp, { recursive: true });
