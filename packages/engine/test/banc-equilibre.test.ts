// La grande série d'équilibrage. Presque aucune vraie partie ici : on invente des résultats dont on connaît la réponse, et le calcul doit la retrouver.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { HERO_IDS, MAX_CRAN, MAX_HEROES, ORDRE, herosMax, postes, type HeroId } from '../src/index';
import { FORCES, composition, cle, lis, plan } from '../../../tools/banc/plan.mts';
import { ajoute, carnets, fichier, lit, repare } from '../../../tools/banc/carnet.mts';
import { NET, alertesCartes, constats, heros, resultats, verdict } from '../../../tools/banc/statistiques.mts';
import { FLOU, cout, part, prevision } from '../../../tools/banc/previsions.mts'; import { pageEquilibre } from '../../../tools/banc/rapport-equilibre.mts'; import { forces } from '../../../tools/banc/champions.mts';
import { joue, type Bilan, type Fiche } from '../../../tools/banc/partie.mts';
const hasard = (n: number) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const de = (s: string): Fiche[] => plan(lis(s.split(' ')));
/** Des résultats inventés : `force` dit ce qu'une équipe vaut dans cette partie (0 : une chance sur deux) */
const invente = (l: Fiche[], force: (f: Fiche) => number, graine = 5): Bilan[] => { const r = hasard(graine); return l.map((fiche): Bilan => ({ fiche, fin: r() < 1 / (1 + Math.exp(-force(fiche))) ? 'gagné' : 'tombé', t: 500, tueur: 'troll', niveau: 9, or: 400, heros: fiche.equipes.flat().map((id) => ({ id, deg: 100, soin: 5, vaincus: 4, chutes: 1, debout: .8 })), fautes: [], textes: [], ms: 1, pire: 1, photo: 0 })); };
const somme = (F: Partial<Record<HeroId, number>>) => (f: Fiche): number => f.equipes.flat().reduce((a, h) => a + (F[h] ?? 0), 0);

describe('la demande', () => {
  it('se lit dans n’importe quel ordre, avec ou sans accents', () => {
    const d = lis(['40', 'heros=Fée Néante,cabosse', 'cartes', 'cartes=dragon,Trône', 'joueurs=1,4-6', 'heros', 'forces=Débutants', 'tolerance=8']); expect(d).toMatchObject({ par: 40, modes: ['cartes', 'heros'], cartes: ['trone', 'sommet'], heros: ['chevalier', 'fee'], joueurs: [1, 4, 5, 6], forces: ['debutants'], tolerance: 8 });
    expect(lis(['tout', '5']).modes).toHaveLength(6); expect(lis(['rapport', 'un/dossier']).rapport).toEqual(['un/dossier']); expect(lis(['maledictions', '5', 'maledictions=aucune']).mals).toEqual([null]);
  });
  it('une faute de frappe est dite, et rien ne part', () => { for (const a of ['bidule', 'heros=zorg', 'heros=sire', 'joueurs=9', 'crans=12', 'cartes=', 'vitesse=3', '0']) expect(() => lis([a]), a).toThrow(); });
});
describe('le plan', () => {
  it('chaque combinaison a exactement le nombre de parties demandé', () => {
    const H = new Map<string, number>(); for (const f of de('heros 20')) { expect(new Set(f.equipes[0]).size).toBe(4); for (const h of f.equipes[0]) H.set(`${h}|${f.carte}`, (H.get(`${h}|${f.carte}`) ?? 0) + 1); } expect(H.size).toBe(HERO_IDS.length * ORDRE.length); expect(new Set(H.values())).toEqual(new Set([20]));
    const C = new Map<string, number>(); for (const f of de('cartes 7')) { const k = `${f.carte}|${f.nom}|${f.equipes.length}`; C.set(k, (C.get(k) ?? 0) + 1); } expect(C.size).toBe(8 * 4 * 4); expect(new Set(C.values())).toEqual(new Set([7])); expect(de('crans 3')).toHaveLength(8 * (MAX_CRAN + 1) * 3);
    const B = new Map<string, number>(); for (const f of de('bataille 24')) { const l = f.camps!.equipes.flat(2); expect(new Set(l).size).toBe(l.length); for (const h of l) B.set(`${h}|${f.nom}`, (B.get(`${h}|${f.nom}`) ?? 0) + 1); } expect(B.size).toBe(HERO_IDS.length * 3); expect(Math.min(...B.values())).toBeGreaterThanOrEqual(23);
  });
  it('demander plus de parties garde celles déjà jouées, et aucune ne se répète', () => { for (const m of ['heros', 'cartes', 'maitre', 'bataille', 'heros heros=fee,mage', 'bataille heros=fee']) { const a = de(`${m} 6`).map(cle), b = new Set(de(`${m} 10`).map(cle)); expect(new Set(a).size, m).toBe(a.length); expect(a.every((c) => b.has(c)), m).toBe(true); } });
  it('partagée entre sept machines : tout est joué, une seule fois, et elles finissent ensemble', () => { const l = de('tout 4'), P = [1, 2, 3, 4, 5, 6, 7].map((k) => part(l, k, 7)), c = P.map((q) => q.reduce((a, f) => a + cout(f), 0)); expect(P.flat().map(cle).sort()).toEqual(l.map(cle).sort()); expect(Math.max(...c) / Math.min(...c)).toBeLessThan(1.02); });
  it('une série arrêtée à la moitié reste équilibrée', () => { const l = de('cartes heros 20'), n = new Map<string, number>(); for (const f of l.slice(0, l.length / 2)) if (f.suite === 'eq-heros') for (const h of f.equipes[0]) n.set(`${h}|${f.carte}`, (n.get(`${h}|${f.carte}`) ?? 0) + 1); expect(Math.max(...n.values()) - Math.min(...n.values())).toBeLessThanOrEqual(2); });
  it('des équipes que le jeu accepte, avec un tank et un soigneur', () => { for (const F of FORCES) for (let n = 1; n <= 8; n++) for (let i = 0; i < 30; i++) { const e = composition(F, n, i), l = e.flat(); expect(new Set(l).size).toBe(l.length); expect(l.length).toBeLessThanOrEqual(MAX_HEROES); expect(e).toHaveLength(n); for (const q of e) { expect(q.length).toBeGreaterThan(0); expect(q.length).toBeLessThanOrEqual(herosMax(n)); } if (l.length > 2) for (const r of ['tank', 'soin']) expect(l.some((h) => postes(h)[0] === r)).toBe(true); } });
  it('quelques héros seulement : mêmes voisins pour tous, et des équipes témoins', () => { const l = de('heros 4 heros=fee,mage cartes=bois'); expect(l).toHaveLength(4 * 3); const sans = (h: HeroId, i: number) => l.find((f) => f.graine === 300_000 + i * 100 && f.equipes[0].includes(h))!.equipes[0].filter((x) => x !== h); for (let i = 0; i < 4; i++) expect(sans('fee', i)).toEqual(sans('mage', i)); expect(l.filter((f) => !f.equipes[0].some((h) => h === 'fee' || h === 'mage'))).toHaveLength(4); });
  it('chaque suite joue vraiment', () => { for (const m of ['heros', 'cartes forces=maximum', 'maitre', 'maledictions', 'bataille']) { const b = joue({ ...de(`${m} 1`)[0], jusqua: 12 }); expect(b.pile, m).toBeUndefined(); expect(b.fautes.filter((f) => f.regle !== 'bataille sans fin'), m).toEqual([]); } }, 20_000);
});
describe('le calcul', () => {
  it('un héros trop fort et un trop faible se retrouvent, à rôle égal, et eux seuls', () => {
    const soin = Object.fromEntries(HERO_IDS.filter((h) => postes(h)[0] === 'soin').map((h) => [h, .3])), H = heros(invente(de('heros 50'), somme({ ...soin, fee: 1.1, chevalier: -.8 })))!; expect(H.lignes[0].id).toBe('fee'); expect(H.lignes.at(-1)!.id).toBe('chevalier');
    const V = H.lignes.map((h) => [h.id, verdict(h.role_, .1)]); expect(V.filter(([, v]) => v === 'trop fort' || v === 'trop faible').map(([h]) => h)).toEqual(['fee', 'chevalier']); expect(H.roles.find((r) => r.role === 'soin')!.v).toBeGreaterThan(.03); expect(V.filter(([, v]) => v === 'équilibré').length).toBeGreaterThan(30);
  });
  it('sans déséquilibre, personne n’est accusé, et la fourchette annoncée est la bonne', () => { for (const g of [1, 2, 3]) { const d = lis(['heros', '20']), H = heros(invente(plan(d), () => 0, g * 77))!; expect(H.lignes.filter((h) => Math.abs(h.role_.z) >= 3.5)).toEqual([]); expect(H.lignes.reduce((a, h) => a + h.role_.z ** 2, 0) / H.lignes.length).toBeLessThan(1.6); expect(H.flou * 100).toBeCloseTo(FLOU.heros / Math.sqrt(20 * 8), 0); } });
  it('trop peu de parties : on dit qu’on ne sait pas', () => { const H = heros(invente(de('heros 4'), () => 0))!; expect(H.lignes.filter((h) => verdict(h.role_, .1) === 'équilibré')).toEqual([]); });
  it('un héros bon sur une seule carte est vu sur cette carte', () => { const H = heros(invente(de('heros 100'), (f) => f.carte === 'trone' && f.equipes[0].includes('mage') ? 1.6 : 0))!, forts = H.lignes.flatMap((h) => Object.entries(h.cartes).filter(([, c]) => c!.z >= NET).map(([c]) => `${h.id} ${c}`)); expect(forts).toEqual(['mage trone']); });
  it('trois héros testés à part : les équipes témoins suffisent à juger', () => { const H = heros(invente(de('heros 80 heros=fee,mage,mime'), somme({ fee: .9 })))!, v = (id: HeroId) => H.lignes.find((h) => h.id === id)!.tous; expect(v('fee').z).toBeGreaterThan(4); expect(Math.abs(v('mime').z)).toBeLessThan(3); });
  it('à la Bataille, plus de parties donnent une réponse plus sûre', () => { const f = (n: number) => { const r = hasard(3), F = forces(de(`bataille ${n}`).map((x) => ({ ...invente([x], () => 0)[0], camp: Math.floor(r() * x.camps!.equipes.length) }))); return F.reduce((a, q) => a + (q.max - q.min) / 2, 0) / F.length * 100; }; expect(f(20)).toBeCloseTo(FLOU.bataille / Math.sqrt(20), -1); expect(f(80)).toBeLessThan(f(20) * .6); });
  it('les cartes : trop facile, trop dure, plus facile à plusieurs, cran à l’envers', () => {
    const A = alertesCartes(resultats([...invente(de('cartes 40'), (f) => f.carte === 'village' ? 3 : f.carte === 'trone' ? -3 : f.carte === 'bois' ? (f.equipes.length > 2 ? 2 : -1) : 0), ...invente(de('crans 60 cartes=plaine'), (f) => f.cran === 5 ? 3 : 1 - (f.cran ?? 0) * .3, 9)])), dit = (r: RegExp) => A.some((a) => r.test(a));
    expect(dit(/Sainte-Méfiance : des débutants seuls la gagnent/)).toBe(true); expect(dit(/Le Bois Éteint : des débutants seuls/)).toBe(false); expect(dit(/Le trône givré : même au maximum/)).toBe(true); expect(dit(/Le Bois Éteint : bien plus facile à 4 joueurs .*, à 8 joueurs/)).toBe(true); expect(dit(/plaine.*cran 5 est plus facile que le 4/)).toBe(true); expect(A.filter((a) => /Grand Déménagement|Archives|cimes/.test(a))).toEqual([]);
  });
});
describe('le carnet et la page', () => {
  it('reprend après un arrêt brutal, et ne mélange pas deux versions du jeu', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-carnet-')); try {
      const l = invente(de('heros 2 cartes=bois'), () => 0); for (const b of l.slice(0, 3)) ajoute(dir, 'a', b); ajoute(dir, 'b', l[3]); const f = fichier(dir); fs.appendFileSync(f, '{"v":"a","c":"coup'); repare(f); ajoute(dir, 'a', l[4]);
      const r = lit(f, 'a'); expect([...r.parties.keys()].sort()).toEqual([...l.slice(0, 3), l[4]].map((b) => cle(b.fiche)).sort()); expect(r.autres).toBe(1); expect(carnets(dir)).toEqual([f]);
    } finally { fs.rmSync(dir, { recursive: true }); }
  });
  it('la page s’écrit, même presque vide, sans rien d’indéfini', () => {
    const l = [...invente(de('cartes heros crans maledictions maitre 4'), () => 0), ...de('bataille 4').map((x) => ({ ...invente([x], () => 0)[0], camp: 0 }))]; for (const t of [[], l.slice(0, 1), l]) expect(pageEquilibre(t, .1, '1.2.3-abc')).not.toMatch(/undefined|NaN|Infinity/);
    expect(constats([{ ...l[0], fautes: [{ regle: 'or négatif', detail: 'équipe 0 : -4', t: 3, n: 1 }] }])[0]).toMatchObject({ grave: true }); const d = lis(['heros', '20']); expect(prevision(d, plan(d)).calcul).toBeGreaterThan(1000);
  });
});
