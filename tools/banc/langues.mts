// Tout ce qui s'est dit pendant les parties a-t-il son anglais et son allemand ? Des phrases rares n'apparaissent que dans une partie sur cent.
import fs from 'node:fs'; import { manque, pose, tr } from '../../packages/client/src/i18n/tr.ts'; import type { Bilan } from './partie.mts';
const lit = (l: string): Record<string, string> => JSON.parse(fs.readFileSync(new URL(`../../packages/client/src/i18n/${l}.json`, import.meta.url), 'utf8'));
export interface Manque { langue: string; texte: string; carte: string }
export function sansTraduction(tout: Bilan[]): Manque[] {
  const ou = new Map<string, string>(), out: Manque[] = []; for (const b of tout) for (const t of b.textes) if (!ou.has(t)) ou.set(t, `${b.fiche.suite}, ${b.fiche.carte}, ${b.fiche.nom}`);
  for (const [l, nom] of [['en', 'anglais'], ['de', 'allemand']] as const) { pose(lit(l), l); const vus = new Set<string>(); for (const [t, carte] of ou) { manque.clear(); tr(t); for (const m of manque) if (!vus.has(m)) { vus.add(m); out.push({ langue: nom, texte: m, carte }); } } } pose(null); manque.clear(); return out;
}
