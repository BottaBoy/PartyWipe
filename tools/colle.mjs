// Colle plusieurs captures côte à côte. Usage : node tools/colle.mjs SORTIE.png HAUTEUR a.png b.png …
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const [o, H, ...f] = process.argv.slice(2), size = (p) => { const b = fs.readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const W = f.reduce((a, p) => { const [w, h] = size(p); return a + Math.round(w * H / h) + 8; }, 0), t = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pw-colle-')), 'i.html');
fs.writeFileSync(t, `<body style="margin:0;display:flex;gap:8px;background:#fff">${f.map((p) => `<img src="file://${path.resolve(p)}" height="${H}">`).join('')}`);
execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--accept-lang=fr-FR', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--window-size=${W},${H}`, `--screenshot=${path.resolve(o)}`, `file://${t}`], { stdio: 'ignore', timeout: 30000 });
