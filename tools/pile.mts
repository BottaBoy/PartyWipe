// Remet une pile d'erreur dans le code d'origine. Coller le rapport copié depuis « Modération et pannes » dans un fichier, sur la même version que lui : git checkout, npm ci, npm run build, puis :
// npx tsx tools/pile.mts rapport.txt [dossier des fichiers construits]
import fs from 'node:fs'; import path from 'node:path'; import { SourceMap } from 'node:module';
const D = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, '../packages/client/dist'), 'assets'), cartes = new Map<string, SourceMap | null>();
const carte = (f: string): SourceMap | null => { if (!cartes.has(f)) { const p = path.join(D, `${f}.map`); cartes.set(f, fs.existsSync(p) ? new SourceMap(JSON.parse(fs.readFileSync(p, 'utf8'))) : null); } return cartes.get(f)!; };
let vus = 0, perdus = 0;
for (const l of fs.readFileSync(process.argv[2] ?? 0, 'utf8').split('\n')) console.log(l.replace(/(?:https?:\/\/[^\s/)]+|\(?lien)?\/?(?:assets\/)?([\w.-]+\.js):(\d+):(\d+)/g, (tout, f: string, li: string, co: string) => {
  const e = carte(f)?.findEntry(Number(li) - 1, Number(co) - 1) as { originalSource?: string; originalLine?: number; originalColumn?: number; name?: string } | undefined; if (!e?.originalSource) { perdus++; return tout; } vus++; return `${e.originalSource.replace(/^(\.\.\/)+/, '')}:${e.originalLine! + 1}:${e.originalColumn! + 1}${e.name ? ` (${e.name})` : ''}`;
}));
if (!vus) console.error(perdus ? 'Aucun fichier retrouvé : ce rapport vient d’une autre version.' : 'Pas de pile dans ce rapport.');
