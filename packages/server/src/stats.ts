// Les statistiques de l'administrateur : ce que font les joueurs, où ils tombent, avec qui ils jouent, sur quoi.
import { HEROES, LECONS, type HeroId } from '@pw/engine';
import { jourParis, type Db } from './db';
export const APPAREILS = ['iPhone', 'iPad', 'Android', 'Windows', 'Mac', 'Linux', 'Autre'] as const;
/** Minutes montrées une à une ; au-delà, une seule barre « et plus » */
export const MINUTES = 15;
interface RunRow { user: number; start: number; done: number; solo: number; t: number; lvl: number; kills: number; cause: string | null; team: string | null; cran: number; region: string; killer: string | null; bosses: number | null; maitre: number | null; mal: string | null; bilan: string | null }
export interface Groupe { k: string; n: number; med: number }
export interface Stats {
  parties: number; joueurs: number; temps: number; med: number; multi: number; maitre: number; /** « Contre le Maître », depuis le début : parties gagnées par les héros, et par lui */ contre: { heros: number; maitre: number }; /** Parties lancées sans jamais de fin */ perdues: number;
  jours: { j: string; n: number; u: number }[]; minutes: number[]; tueurs: { k: string; n: number }[]; /** Parties sans responsable noté : avant cette mesure */ sansTueur: number;
  heros: { k: HeroId; n: number; med: number; /** Dégâts et soins par minute */ d: number; s: number; /** Combien de joueurs l'ont */ a: number }[]; regions: Groupe[]; crans: Groupe[]; mals: Groupe[];
  /** Comptes créés sur la période : combien vont jusqu'à chaque étape */ parcours: { comptes: number; /** Première leçon commencée, puis finie */ lecon: number; apprise: number; lance: number; fini: number; cinq: number; revenu: number };
  appareils: { k: string; n: number; u: number; ips: number; lent: number }[];
}
export const mediane = (l: number[]): number => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const groupe = <T, K>(l: T[], f: (x: T) => K): Map<K, T[]> => { const m = new Map<K, T[]>(); for (const x of l) { const k = f(x), g = m.get(k); if (g) g.push(x); else m.set(k, [x]); } return m; };
const jourDe = (t: number) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
/** `jours` : 0 pour tout. `admin` : compter aussi les parties de l'administrateur. */
export function stats(db: Db, jours: number, admin: boolean): Stats {
  const de = jours ? Date.now() - jours * 864e5 : 0, qui = admin ? '' : "AND user NOT IN (SELECT id FROM users WHERE role='admin')", nb = (sql: string, ...a: unknown[]) => (db.prepare(sql).get(...a) as { n: number }).n;
  const l = db.prepare(`SELECT user,start,done,solo,t,lvl,kills,cause,team,cran,region,killer,bosses,maitre,mal,bilan FROM runs WHERE done IS NOT NULL AND done>=? ${qui} ORDER BY done DESC LIMIT 20000`).all(de) as RunRow[];
  const parJour = groupe(l, (r) => jourDe(r.done)), debut = l.length ? Math.max(de, Math.min(...l.map((r) => r.done))) : Date.now(), n = Math.min(60, Math.max(1, Math.round((Date.parse(jourParis()) - Date.parse(jourDe(debut))) / 864e5) + 1));
  const minutes = Array.from({ length: MINUTES + 1 }, () => 0); for (const r of l) minutes[Math.min(MINUTES, Math.floor(r.t / 60))]++;
  const g = (f: (r: RunRow) => string | null): Groupe[] => [...groupe(l.filter((r) => f(r) !== null), f)].map(([k, x]) => ({ k: k!, n: x.length, med: mediane(x.map((r) => r.t)) })).sort((a, b) => b.n - a.n);
  const h = new Map<HeroId, { t: number[]; d: number; s: number; sec: number }>(); for (const r of l) { if (r.region === 'bataille') continue; /* frapper un château ne dit rien d'un héros en aventure */ const eq = (r.team ?? '').split(',').filter(Boolean); let b: number[][] = []; try { b = JSON.parse(r.bilan ?? '[]') as number[][]; } catch { /* bilan illisible : la partie compte sans lui */ } eq.forEach((k, i) => { if (!(k in HEROES)) return; const x = h.get(k as HeroId) ?? { t: [], d: 0, s: 0, sec: 0 }; h.set(k as HeroId, x); x.t.push(r.t); if (b[i]) { x.d += b[i][0]; x.s += b[i][1]; x.sec += r.t; } }); }
  const possede = new Map((db.prepare(`SELECT hero, count(*) n FROM heroes WHERE 1 ${qui} GROUP BY hero`).all() as { hero: HeroId; n: number }[]).map((x) => [x.hero, x.n])), tueurs = groupe(l.filter((r) => r.killer && !['abandon', 'victoire', 'bravo', 'chateau'].includes(r.killer)), (r) => r.killer!);
  const neufs = `FROM users u WHERE u.created>=? ${admin ? '' : "AND u.role<>'admin'"}`, m = db.prepare(`SELECT user,appareil,ips,lent,duree FROM mesures WHERE at>=? ${qui}`).all(de) as { user: number; appareil: string; ips: number; lent: number; duree: number }[];
  return {
    parties: l.length, joueurs: new Set(l.map((r) => r.user)).size, temps: l.reduce((a, r) => a + r.t, 0), med: mediane(l.map((r) => r.t)), multi: l.filter((r) => !r.solo).length, maitre: l.filter((r) => (r.maitre ?? 0) > 0).length, contre: { heros: nb(`SELECT coalesce(sum(n),0) n FROM faits WHERE k='mjd' ${qui}`), maitre: nb(`SELECT coalesce(sum(n),0) n FROM faits WHERE k='mjm' ${qui}`) }, perdues: nb(`SELECT count(*) n FROM runs WHERE done IS NULL AND start>=? AND start<? ${qui}`, de, Date.now() - 36e5),
    jours: Array.from({ length: n }, (_, i) => { const j = jourParis(i - n + 1), x = parJour.get(j) ?? []; return { j, n: x.length, u: new Set(x.map((r) => r.user)).size }; }), minutes, tueurs: [...tueurs].map(([k, x]) => ({ k, n: x.length })).sort((a, b) => b.n - a.n), sansTueur: l.filter((r) => !r.killer).length,
    heros: [...h].map(([k, x]) => ({ k, n: x.t.length, med: mediane(x.t), d: x.sec ? x.d / x.sec * 60 : 0, s: x.sec ? x.s / x.sec * 60 : 0, a: possede.get(k) ?? 0 })).sort((a, b) => b.n - a.n), regions: g((r) => r.region), crans: g((r) => String(r.cran)).sort((a, b) => Number(a.k) - Number(b.k)), mals: g((r) => r.mal),
    parcours: { comptes: nb(`SELECT count(*) n ${neufs}`, de), lecon: nb(`SELECT count(*) n ${neufs} AND json_extract(u.settings,'$.tuto') IS NOT NULL`, de), apprise: nb(`SELECT count(*) n ${neufs} AND json_extract(u.settings,'$.tuto')>=?`, de, LECONS.length), lance: nb(`SELECT count(*) n ${neufs} AND EXISTS(SELECT 1 FROM runs r WHERE r.user=u.id)`, de), fini: nb(`SELECT count(*) n ${neufs} AND u.runs>=1`, de), cinq: nb(`SELECT count(*) n ${neufs} AND u.runs>=5`, de), revenu: nb(`SELECT count(*) n ${neufs} AND (SELECT count(*) FROM visites v WHERE v.user=u.id)>=2`, de) },
    appareils: [...groupe(m, (x) => x.appareil)].map(([k, x]) => ({ k, n: x.length, u: new Set(x.map((y) => y.user)).size, ips: mediane(x.map((y) => y.ips)), lent: x.reduce((a, y) => a + y.lent * y.duree, 0) / x.reduce((a, y) => a + y.duree, 0) })).sort((a, b) => b.n - a.n),
  };
}
