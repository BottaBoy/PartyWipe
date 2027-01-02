// La grande série d'équilibrage : cartes, héros, crans, malédictions, Maître et Bataille de château, avec autant de parties par combinaison qu'on veut.
// Usage : npm run banc:equilibre -- [ce qu'on teste] PARTIES [options]. Sans rien : la liste des choix. « estime » dit combien de temps cela prendrait.
// Ctrl + C arrête sans rien perdre ; la même commande reprend. PART=2/10 : ne joue que la deuxième part sur dix, pour se partager le travail entre machines. OUVRIERS=2 : parties en même temps.
import fs from 'node:fs'; import path from 'node:path';
import { VERSION } from '../../packages/engine/src/index.ts';
import { ajoute, carnets, empreinte, fichier, lit, repare } from './carnet.mts'; import { joueTout, ouvriers } from './equipe.mts'; import type { Bilan, Fiche } from './partie.mts'; import { FORCES, MODES, MODE_IDS, cle, lis, plan, type Demande } from './plan.mts'; import { SUITE_B } from './champions.mts'; import { constats } from './statistiques.mts'; import { pageEquilibre } from './rapport-equilibre.mts'; import { part, prevision, surGitHub } from './previsions.mts';
const nb = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), duree = (s: number): string => s < 90 ? `${Math.max(1, Math.round(s))} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.round(s % 3600 / 60)).padStart(2, '0')}`;
const AIDE = `Équilibrage de Party Wipe ${VERSION}

  npm run banc:equilibre -- CE-QU'ON-TESTE PARTIES [options]

Ce qu'on teste (un ou plusieurs, ou « tout ») :
${MODE_IDS.map((m) => `  ${m.padEnd(13)} ${MODES[m].dit}\n${' '.repeat(16)}PARTIES = parties jouées pour chaque ${MODES[m].combi}`).join('\n')}

Options, dans n'importe quel ordre :
  estime                     seulement dire combien de parties, de temps, et quelle précision
  rapport                    refaire la page de résultats sans jouer ; suivi d'un dossier, y ajoute ses parties
  cartes=plaine,trone        seulement ces cartes
  heros=fee,mage             seulement ces héros (nom ou morceau du nom)
  forces=debutants,maximum   parmi ${FORCES.map((f) => f.id).join(', ')}
  joueurs=1,4-6              nombre de joueurs
  crans=0,5,10               crans de difficulté
  maledictions=aucune,…      malédictions
  formats=1c1,2c2,trois      formats de la Bataille de château
  tolerance=10               écart de victoires, en points, qui compte comme un déséquilibre
  minutes=60                 s'arrêter au bout d'une heure, et garder ce qui est joué

Exemples :
  npm run banc:equilibre -- heros cartes 20 estime
  npm run banc:equilibre -- heros 50
  npm run banc:equilibre -- cartes 100 cartes=sommet joueurs=1`;
let d: Demande; try { d = lis(process.argv.slice(2)); } catch (e) { console.log((e as Error).message); process.exit(2); }
if (!d.rapport && (!d.modes.length || !d.par)) { if (d.modes.length) console.log('Il manque le nombre de parties par combinaison, par exemple 20.\n'); else if (d.par) console.log('Il manque ce qu’on teste, par exemple « heros » ou « tout ».\n'); console.log(AIDE); process.exit(d.modes.length || d.par ? 2 : 0); }

const v = empreinte(), dir = path.join(process.env.SORTIE ?? 'docs/prive/banc', 'equilibre', v), F = fichier(dir), html = path.join(dir, 'rapport.html'), tol = d.tolerance / 100; if (!d.estime) { fs.mkdirSync(dir, { recursive: true }); repare(F); }
const deja = lit(F, v).parties, ecris = (): void => { const l = [...deja.values()]; fs.writeFileSync(html, pageEquilibre(l, tol, v)); fs.writeFileSync(path.join(dir, 'pannes.json'), JSON.stringify(l.filter((b) => b.fautes.length).map((b) => b.fiche), null, 1)); }, resume = (): boolean => { const A = constats([...deja.values()], tol); console.log(`\n${nb(deja.size)} parties au carnet.`); console.log(A.length ? A.map((a) => `${a.grave ? 'CASSÉ ' : 'à voir'} ${a.quoi}`).join('\n') : 'Rien à signaler.'); console.log(`\nRapport : ${html}`); return A.some((a) => a.grave); };
if (d.rapport) {
  for (const o of d.rapport) { if (!fs.existsSync(o)) { console.log(`Dossier introuvable : ${o}`); process.exit(2); } for (const f of carnets(o)) { if (path.resolve(f) === path.resolve(F)) continue; const q = lit(f, v); let n = 0; for (const [c, b] of q.parties) if (!deja.has(c)) { deja.set(c, b); ajoute(dir, v, b); n++; } console.log(`${f} : ${nb(n)} parties ajoutées${q.autres ? `, ${nb(q.autres)} laissées de côté (autre version du jeu)` : ''}`); } }
  if (!deja.size) { console.log('Aucune partie de cette version du jeu au carnet.'); process.exit(2); } ecris(); process.exit(resume() ? 1 : 0);
}
const PART = /^(\d+)\/(\d+)$/.exec(process.env.PART ?? '1/1'); if (!PART || !Number(PART[2]) || Number(PART[1]) < 1 || Number(PART[1]) > Number(PART[2])) { console.log('PART s’écrit 2/10 : la deuxième part sur dix.'); process.exit(2); }
const tout = plan(d), miennes = part(tout, Number(PART[1]), Number(PART[2])), reste = miennes.filter((f) => !deja.has(cle(f))), n = ouvriers(), P = prevision(d, reste);
console.log(`Party Wipe ${v}\n${d.modes.map((m) => `  ${m} : ${nb(d.par)} parties par ${MODES[m].combi}`).join('\n')}\n${nb(tout.length)} parties en tout${miennes.length < tout.length ? `, dont ${nb(miennes.length)} pour cette part` : ''}${miennes.length > reste.length ? `, ${nb(miennes.length - reste.length)} déjà jouées` : ''}.\n${!reste.length ? 'Tout est déjà joué.' : `Il en reste ${nb(reste.length)} : environ ${duree(P.calcul / n)} ici, avec ${n} à la fois${miennes.length === tout.length && P.calcul > 600 ? `, ou ${duree(surGitHub(P.calcul, 10))} sur dix machines de GitHub` : ''}.`}\n${P.precision.map((x) => `  ${x}`).join('\n')}`);
if (d.estime) process.exit(0); if (!reste.length) { ecris(); process.exit(resume() ? 1 : 0); }
// la durée restante se corrige en route : la machine est peut-être plus lente que prévu
const t0 = Date.now(), total = P.calcul; let fait = 0, dit = t0, ecrit = t0; const fin = (): boolean => d.minutes > 0 && Date.now() - t0 > d.minutes * 60_000;
const suit = (k: number, b: Bilan): void => {
  ajoute(dir, v, b); deja.set(cle(b.fiche), b); fait += P.cout(b.fiche); if (b.fautes.length) console.log(`  ! ${b.fiche.suite === SUITE_B ? 'bataille' : b.fiche.carte}, ${b.fiche.nom} : ${b.fautes.map((f) => f.regle).join(' ; ')}`);
  const m = Date.now(); if (m - dit > 60_000 || k === reste.length) { dit = m; console.log(`  ${nb(k)} sur ${nb(reste.length)} (${Math.floor(fait / total * 100)} %)${k < reste.length ? `, encore ${duree((m - t0) / 1000 * (total - fait) / Math.max(.001, fait))}` : ''}`); } if (m - ecrit > 600_000) { ecrit = m; ecris(); }
};
await joueTout(reste as Fiche[], n, suit, fin); if (fin() && reste.some((f) => !deja.has(cle(f)))) console.log(`Arrêt au bout de ${d.minutes} minutes. La même commande reprendra ici.`); ecris(); process.exit(resume() ? 1 : 0);
