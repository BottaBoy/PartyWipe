// Sans réseau, on joue quand même : seul, avec l'équipe et la taverne de la dernière visite. Les résultats attendent sur l'appareil, et partent au retour du réseau.
import { MAL_IDS, REGION_IDS, equipeDe, graineDe, type HeroId, type MalId, type PlayerSetup, type RegionId, type Result } from '@pw/engine';
import type { Me, Room, Settings } from './net';
const MOI = 'pw.moi';
/** Ce que le compte était, la dernière fois que le serveur a répondu. Sans l'adresse e-mail. */
export function garde(me: Me, r?: Room | null): void { try { const { mail: _m, mailNeuf: _n, ...x } = me, s = r?.seats.length === 1 && !r.bat ? r.seats[0] : null; if (s) x.settings = { ...x.settings, team: s.team, region: r!.region, cran: r!.cran, maudit: r!.maudit } as Settings; localStorage.setItem(MOI, JSON.stringify(x)); } catch { /* mémoire pleine ou fermée */ } }
export const oublie = (): void => { try { localStorage.removeItem(MOI); } catch { /* rien */ } };
export function dernier(): Me | null { try { const m = JSON.parse(localStorage.getItem(MOI) ?? 'null') as Me | null; return m?.id && m.heroes ? m : null; } catch { return null; } }
type S = Settings & { region?: RegionId; cran?: number; maudit?: boolean };
/** Le salon d'un joueur seul, tenu par son appareil */
export function salonSeul(me: Me): Room {
  const s = me.settings as S, zones = me.zones ?? ['plaine'], team = (s.team ?? []).filter((h) => me.heroes[h]).slice(-me.slots); return { code: '', play: false, inside: false, porte: 'amis', region: s.region && zones.includes(s.region) ? s.region : 'plaine', zones, cran: Math.min(s.cran ?? 0, me.cran ?? 0), cranMax: me.cran ?? 0, maudit: !!s.maudit, chat: [], seats: [{ id: me.id, name: me.name, on: true, ready: false, host: true, where: 'salon', team: team.length ? team : Object.keys(me.heroes).slice(0, me.slots) as HeroId[] }] };
}
/** Un choix fait au salon sans serveur. Rend le salon changé, ou null si ce choix demande du réseau. */
export function regle(r: Room, me: Me, m: { t: string } & Record<string, unknown>): Room | null {
  if (m.t === 'team') { const t = [...new Set(m.team as HeroId[])].filter((h) => me.heroes[h]).slice(-me.slots); return t.length ? { ...r, seats: r.seats.map((s) => s.id === me.id ? { ...s, team: t } : s) } : r; }
  if (m.t === 'region') return REGION_IDS.includes(m.r as RegionId) && (me.zones ?? ['plaine']).includes(m.r as RegionId) ? { ...r, region: m.r as RegionId } : r;
  if (m.t === 'cran') return { ...r, cran: Math.max(0, Math.min(me.cran ?? 0, Number(m.v) || 0)) }; if (m.t === 'maudit') return { ...r, maudit: m.v === true }; return null;
}
export interface Depart { seed: number; run: string; setup: PlayerSetup; mal: MalId | null; cran: number }
/** Ce qu'on dira au serveur plus tard : où, à quel cran, et quand ça a commencé */
export interface Hors { region: RegionId; cran: number; at: number }
const DEPARTS = 'pw.hors', lis = (): Record<string, Hors> => { try { return JSON.parse(localStorage.getItem(DEPARTS) ?? '{}') as Record<string, Hors>; } catch { return {}; } };
export function depart(r: Room, me: Me): Depart {
  const region = r.region ?? 'plaine', cran = r.cran ?? 0, run = `h-${[...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(36).padStart(2, '0')).join('')}`, l = Object.entries(lis()).slice(-9); try { localStorage.setItem(DEPARTS, JSON.stringify(Object.fromEntries([...l, [run, { region, cran, at: Date.now() }]]))); } catch { /* le résultat sera perdu, pas la partie */ }
  return { seed: graineDe(region, Math.random() * 2 ** 31), run, setup: equipeDe(me, r.seats[0].team), mal: r.maudit ? MAL_IDS[Math.floor(Math.random() * MAL_IDS.length)] : null, cran };
}
/** Le corps de la requête pour ce résultat. L'heure part en durée écoulée : l'horloge d'un appareil peut être fausse. */
export function envoi(x: { run: string; r: Result }): [string, object] | null { if (!x.run.startsWith('h-')) return ['/api/run', x]; const h = lis()[x.run]; return h ? ['/api/run/hors', { ...x, region: h.region, cran: h.cran, il: Math.max(0, Date.now() - h.at) }] : null; }
export function rendu(run: string): void { const l = lis(); if (!(run in l)) return; delete l[run]; try { localStorage.setItem(DEPARTS, JSON.stringify(l)); } catch { /* rien */ } }
