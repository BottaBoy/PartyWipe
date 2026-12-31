// Les succès du jeu, prêts à recopier dans Steamworks : un tableau avec code, nom et description en français, anglais et allemand, et les deux images. Les codes ne changent plus jamais.
// Usage : npx tsx tools/succes.mts [dossier] (par défaut captures/succes, hors du dépôt). Les images demandent Google Chrome.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { SUCCES, SUCCES_IDS } from '@pw/engine';
import { pose, tr } from '../packages/client/src/i18n/tr';
import { coupe } from '../packages/client/src/art/coupe';
const out = path.resolve(process.argv[2] ?? 'captures/succes'), lit = (l: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, `../packages/client/src/i18n/${l}.json`), 'utf8')) as Record<string, string>; fs.mkdirSync(out, { recursive: true });
const en = (l: 'fr' | 'en' | 'de', s: string): string => { if (l === 'fr') pose(null); else pose(lit(l), l); const t = tr(s).replace(/\u00AD/g, ''); pose(null); return t; }, C = (s: string) => `"${s.replace(/"/g, '""')}"`;
const L = ['fr', 'en', 'de'] as const, lignes = SUCCES_IDS.map((k) => { const d = SUCCES[k]; return [k, 'cache' in d ? 'oui' : 'non', ...L.flatMap((l) => [en(l, d.nom), en(l, d.quoi)])]; });
fs.writeFileSync(path.join(out, 'succes-steam.csv'), `\uFEFF${[['code', 'cache', ...L.flatMap((l) => [`nom_${l}`, `description_${l}`])], ...lignes].map((l) => l.map(C).join(';')).join('\r\n')}\r\n`);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-su-'));
for (const [n, ok] of [['gagne', true], ['a-gagner', false]] as const) {
  fs.writeFileSync(`${tmp}/i.html`, `<body style="margin:0;background:${ok ? '#28509F' : '#6B5A45'}"><div style="width:256px;height:256px;display:grid;place-items:center">${coupe(ok).replace('<svg ', '<svg width="224" height="224" ')}</div>`);
  execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--window-size=256,256', `--screenshot=${path.join(out, `${n}.png`)}`, `file://${tmp}/i.html`], { stdio: 'ignore', timeout: 30000 });
}
fs.rmSync(tmp, { recursive: true }); console.log(`${lignes.length} succès dans ${out}`);
