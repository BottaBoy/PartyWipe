// Le banc d'essai : des robots jouent des centaines de parties en accéléré, on vérifie les règles à chaque seconde, et un rapport dit ce qui casse et ce qui est déséquilibré.
// Usage : npm run banc -- [suites] [rapide|normal|complet]. Exemples : « npm run banc » (toutes les suites, environ deux minutes), « npm run banc -- heros normal ».
// REJOUE=dossier/pannes.json rejoue exactement les parties fautives. OUVRIERS=2 pour décider du nombre de parties en même temps. Sort en erreur si le jeu casse ; un déséquilibre est signalé sans bloquer.
import fs from 'node:fs'; import path from 'node:path';
import { VERSION } from '../../packages/engine/src/index.ts';
import { alertes, pannes } from './analyse.mts'; import { joueTout, ouvriers } from './equipe.mts'; import { SUITES, fiches, type Taille } from './suites.mts'; import type { Bilan, Fiche } from './partie.mts'; import { page } from './rapport.mts'; import { garde as gardeOr, mesureOr, texteOr } from './or.mts';
const args = process.argv.slice(2), taille = (args.find((a) => ['rapide', 'normal', 'complet'].includes(a)) ?? 'rapide') as Taille, quoi = args.filter((a) => a !== taille).flatMap((a) => a.split(',')), faux = quoi.filter((q) => !SUITES[q]);
if (faux.length) { console.log(`Suite inconnue : ${faux.join()}. Possibles :\n${Object.entries(SUITES).map(([k, v]) => `  ${k.padEnd(13)} ${v}`).join('\n')}`); process.exit(2); }
const out = process.env.SORTIE ?? 'docs/prive/banc', l: Fiche[] = process.env.REJOUE ? (JSON.parse(fs.readFileSync(process.env.REJOUE, 'utf8')) as Fiche[]) : fiches(quoi, taille), n = ouvriers(), t0 = Date.now(); fs.mkdirSync(out, { recursive: true });
console.log(`Party Wipe ${VERSION} : ${l.length} parties, ${n} à la fois.`); let vu = 0;
// une suite rejouée remplace son ancien résultat, les autres restent ; on écrit à chaque dixième, pour ne rien perdre en cas d'arrêt
const f = path.join(out, 'bilans.json'), suites = new Set(l.map((x) => x.suite)), avant = !process.env.REJOUE && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) as { version: string; bilans: Bilan[] } : null, anciens = avant?.version === VERSION ? avant.bilans.filter((b) => !suites.has(b.fiche.suite)) : [], vus: Bilan[] = [];
const garde = (r: Bilan[]): void => { if (process.env.REJOUE) return; const bilans = [...anciens, ...r]; fs.writeFileSync(f, JSON.stringify({ version: VERSION, date: new Date().toISOString(), bilans })); fs.writeFileSync(path.join(out, 'pannes.json'), JSON.stringify(bilans.filter((b) => b.fautes.length).map((b) => b.fiche), null, 1)); fs.writeFileSync(path.join(out, 'rapport.html'), page(bilans)); };
const tout = await joueTout(l, n, (k, b) => { vus.push(b); if (b.fautes.length) console.log(`  ! ${b.fiche.suite}, ${b.fiche.carte}, ${b.fiche.nom} : ${b.fautes.map((f) => f.regle).join(' ; ')}`); const p = Math.floor(k / l.length * 10); if (p > vu) { vu = p; console.log(`  ${p * 10} % (${Math.round((Date.now() - t0) / 1000)} s)`); garde(vus); } });
garde(tout);
const O = mesureOr(tout), orAvant = O && !process.env.REJOUE ? gardeOr(out, O) : undefined; if (O) console.log(texteOr(O));
const A = alertes(tout, orAvant), P = pannes(tout); console.log(`\n${tout.length} parties, ${Math.round(tout.reduce((a, b) => a + b.t, 0) / 3600)} h de jeu, en ${Math.round((Date.now() - t0) / 1000)} s.`);
console.log(A.length ? A.map((a) => `${a.grave ? 'CASSÉ ' : 'à voir'} ${a.quoi}`).join('\n') : 'Rien à signaler.'); for (const p of P) if (p.exemples[0].pile) console.log(p.exemples[0].pile);
if (!process.env.REJOUE) console.log(`Rapport : ${path.join(out, 'rapport.html')}`); process.exit(A.some((a) => a.grave) ? 1 : 0);
