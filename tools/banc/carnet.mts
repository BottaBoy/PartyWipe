// Le carnet d'une grande série : une ligne par partie jouée, écrite aussitôt. On peut arrêter, reprendre, ajouter des parties ou réunir le travail de plusieurs machines.
// Un carnet ne vaut que pour une version précise du jeu : changer une règle du moteur en ouvre un nouveau, l'ancien reste à sa place.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { VERSION } from '../../packages/engine/src/index.ts'; import type { Bilan } from './partie.mts'; import { ADRESSE_H, FORCES, REGLAGE, cle } from './plan.mts';
const ICI = path.dirname(fileURLToPath(import.meta.url)), MOTEUR = path.join(ICI, '../../packages/engine/src');
/** Empreinte de ce qui décide d'une partie : le moteur, le robot qui joue, la façon de jouer du banc et la force donnée aux équipes */
export const empreinte = (): string => { const h = createHash('sha1').update(JSON.stringify([FORCES, REGLAGE, ADRESSE_H])); for (const f of [...fs.readdirSync(MOTEUR).filter((x) => x.endsWith('.ts')).sort().map((x) => path.join(MOTEUR, x)), path.join(ICI, '../pilote.mts'), path.join(ICI, 'partie.mts'), path.join(ICI, 'bataille.mts')]) h.update(path.basename(f)).update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')); return `${VERSION}-${h.digest('hex').slice(0, 8)}`; };
interface Ligne { v: string; c: string; b: Bilan }
const NOM = 'parties.jsonl';
/** Sans ce que le rapport n'utilise pas : une partie tient dans un kilo-octet */
const maigre = (b: Bilan): Bilan => { const { gains: _g, ...r } = b; return { ...r, textes: [], ms: Math.round(b.ms * 1000) / 1000, pire: Math.round(b.pire), heros: b.heros.map((h) => ({ ...h, debout: Math.round(h.debout * 1000) / 1000 })) }; };
export const ajoute = (dir: string, v: string, b: Bilan): void => fs.appendFileSync(path.join(dir, NOM), `${JSON.stringify({ v, c: cle(b.fiche), b: maigre(b) } satisfies Ligne)}\n`);
/** Les parties déjà jouées, par identifiant. Une ligne coupée par un arrêt brutal est sautée : la partie sera rejouée. */
export function lit(fichier: string, v: string): { parties: Map<string, Bilan>; autres: number } {
  const parties = new Map<string, Bilan>(); let autres = 0; if (!fs.existsSync(fichier)) return { parties, autres };
  for (const l of fs.readFileSync(fichier, 'utf8').split('\n')) { if (!l) continue; try { const q = JSON.parse(l) as Ligne; if (q.v === v) parties.set(q.c, q.b); else autres++; } catch { /* ligne coupée */ } } return { parties, autres };
}
/** Tous les carnets rangés dans un dossier, à n'importe quelle profondeur */
export const carnets = (dir: string): string[] => fs.statSync(dir).isFile() ? [dir] : fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? carnets(path.join(dir, e.name)) : e.name === NOM ? [path.join(dir, e.name)] : []);
export const fichier = (dir: string): string => path.join(dir, NOM);
/** Un arrêt brutal peut laisser une ligne sans fin : la suivante s'y collerait */
export const repare = (f: string): void => { if (!fs.existsSync(f)) return; const s = fs.statSync(f).size; if (!s) return; const d = fs.openSync(f, 'r'), b = Buffer.alloc(1); fs.readSync(d, b, 0, 1, s - 1); fs.closeSync(d); if (b[0] !== 10) fs.appendFileSync(f, '\n'); };
