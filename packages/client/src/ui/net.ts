// Liaison avec le serveur : requêtes et temps réel, avec reconnexion automatique.
import type { Livre } from './bestiaire';
import type { Cadeau } from './cadeaux';
import type { Vengeance } from './tombes';
import type { Porte } from './badges';
import type { Entree, Salon } from './salons';
import type { Tombe, EtatContrat, Faits, HeroId, MalId, PlayerSetup, RegionId, Result, Snap } from '@pw/engine';
export interface OwnItem { id: number; tpl: string; r: number; hero?: HeroId | null }
export interface Settings { side?: 'droite' | 'gauche'; mode?: 'pause' | 'dynamique'; move?: 'clavier' | 'souris'; music?: boolean; sfx?: boolean; volume?: number; calm?: boolean; bulles?: boolean; team?: HeroId[]; seen?: boolean; /** Sa tenue quand il joue le Maître, et celle de son paravent */ maitre?: string; /** Étape atteinte dans la première leçon, tenue par le serveur */ tuto?: number }
export interface Me { id: number; name: string; admin: boolean; /** Adresse e-mail, confirmée ou non, et celle qui attend de la remplacer */ mail?: string | null; mailOk?: boolean; mailNeuf?: string | null; gold: number; slots: number; nextSlot: number | null; settings: Settings; best: number; runs: number; kills: number; bosses: number; heroes: Partial<Record<HeroId, { pv: number; force: number; cadence: number; spent: number; /** Héros épique, et sa tenue si elle est portée */ epi?: boolean; tenue?: boolean; /** Sire Bêta : le numéro de ce testeur */ num?: number }>>; items: OwnItem[]; /** CV reçus, à embaucher à la taverne */ cv?: HeroId[]; trades: number; contrats?: EtatContrat[]; /** Cran de difficulté le plus haut ouvert, et victoires sur le Maître du Donjon */ cran?: number; maitres?: number; /** Travaux finis à la taverne, monstres vaincus et sceaux payés, tombes vengées à annoncer */ taverne?: number; betes?: Livre; vengeances?: Vengeance[]; /** Cadeaux à annoncer */ cadeaux?: Cadeau[]; /** Badges portés, et ceux qu'il n'a pas encore vus */ badges?: Porte[]; badgesNeufs?: Porte[]; /** Zones ouvertes, et compteurs gardés d'une partie à l'autre */ zones?: RegionId[]; faits?: Faits }
export interface Seat { id: number; name: string; on: boolean; ready: boolean; team: HeroId[]; /** Ceux qui portent leur tenue épique */ epi?: HeroId[]; host: boolean; /** Il joue le Maître du Donjon, dans cette tenue */ mj?: boolean; tenue?: string; /** Robot d'essai */ bot?: boolean; /** Il regarde, sans jouer */ spec?: boolean; where: 'salon' | 'partie'; /** Il joue seul sur son appareil, et reviendra */ abs?: boolean; badges?: Porte[]; /** Travaux finis à sa taverne */ taverne?: number }
export interface Room { code: string; /** Qui peut entrer. Le mot de passe n'est donné qu'aux hôtes. */ porte?: Entree; mdp?: string; /** Depuis la liste, on accepte ceux qui n'ont pas débloqué la carte */ tous?: boolean; play: boolean; region?: RegionId; /** Zones qu'un hôte peut choisir, et joueurs qui n'ont pas ouvert celle-ci */ zones?: RegionId[]; presse?: string[]; maudit?: boolean; /** Cran de difficulté choisi, et le plus haut ouvert dans ce salon */ cran?: number; cranMax?: number; inside: boolean; /** Joueurs invités, qui n'ont pas encore répondu */ inv?: number[]; chat: { n: string; m: string }[]; seats: Seat[] }
export type In = { t: 'salon'; room: Room } | { t: 'solo'; seed: number; run: string; setup: PlayerSetup; at: number; mal?: MalId | null; cran?: number; tombes?: Tombe[] } | { t: 'partie'; seed: number; mj?: 1; spec?: 1 } | { t: 's'; s: Snap } | { t: 'fin'; r: Result[]; spec?: 1 } | { t: 'liste'; l: Salon[] } | { t: 'entre' } | { t: 'refus'; m: string } | { t: 'info'; m: string } | { t: 'err'; m: string } | { t: 'amis' } | { t: 'profil'; note?: string } | { t: 'echange'; from: string } | { t: 'invitation'; from: string; code: string } | { t: 'exclu'; by: string } | { t: 'remplace' } | { t: 'salut'; v: string };
export class Fail extends Error { constructor(m: string, public code: number) { super(m); } }
export async function api<T = { me: Me }>(method: 'GET' | 'POST' | 'DELETE', url: string, body?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(url, { method, headers: { 'x-party-wipe': '1', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined }); } catch { throw new Fail('Pas de réseau. Le pigeon voyageur est en pause.', 0); }
  const j = await r.json().catch(() => ({})) as T & { error?: string }; if (!r.ok) throw new Fail(j.error ?? 'Le serveur a trébuché. Réessaie.', r.status); return j;
}
export class Live {
  private ws: WebSocket | null = null; private tries = 0; private stop = false; private timer = 0; up = false;
  constructor(private on: (m: In) => void, private state: (up: boolean) => void) { this.open(); addEventListener('online', this.kick); document.addEventListener('visibilitychange', this.kick); }
  private kick = () => { if (!document.hidden && !this.up && !this.stop) { clearTimeout(this.timer); this.tries = 0; this.open(); } };
  private open(): void {
    if (this.stop || (this.ws && this.ws.readyState <= 1)) return; const w = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    w.onopen = () => { this.up = true; this.tries = 0; this.state(true); }; w.onmessage = (e) => { const m = JSON.parse(e.data as string) as In; if (m.t === 'remplace') this.stop = true; this.on(m); };
    w.onclose = () => { if (this.ws !== w) return; this.ws = null; if (this.up) { this.up = false; this.state(false); } if (!this.stop) this.timer = window.setTimeout(() => this.open(), Math.min(8000, 400 * 1.7 ** this.tries++)); };
  }
  send = (m: unknown): void => { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); };
  close(): void { this.stop = true; clearTimeout(this.timer); removeEventListener('online', this.kick); document.removeEventListener('visibilitychange', this.kick); const w = this.ws; this.ws = null; w?.close(); }
}
