// Liaison avec le serveur : requêtes et temps réel, avec reconnexion automatique.
import type { Livre } from './bestiaire';
import type { Cadeau } from './cadeaux';
import type { Vengeance } from './tombes';
import type { Porte } from './badges';
import type { Entree, Salon } from './salons';
import type { SalonB } from './bataille';
import type { Tombe, EtatContrat, Faits, FinB, HeroId, MalId, NiveauB, PlayerSetup, RegionId, Result, Snap } from '@pw/engine';
export interface OwnItem { id: number; tpl: string; r: number; hero?: HeroId | null }
export interface Settings { side?: 'droite' | 'gauche'; mode?: 'pause' | 'dynamique'; move?: 'clavier' | 'souris'; music?: boolean; sfx?: boolean; volume?: number; calm?: boolean; bulles?: boolean; team?: HeroId[]; seen?: boolean; /** Sa tenue quand il joue le Maître, et celle de son paravent */ maitre?: string; /** Étape atteinte dans la première leçon, tenue par le serveur */ tuto?: number }
export interface Me { id: number; name: string; admin: boolean; /** Adresse e-mail, confirmée ou non, et celle qui attend de la remplacer */ mail?: string | null; mailOk?: boolean; mailNeuf?: string | null; gold: number; slots: number; nextSlot: number | null; settings: Settings; best: number; runs: number; kills: number; bosses: number; heroes: Partial<Record<HeroId, { pv: number; force: number; cadence: number; spent: number; /** Points d'expérience gagnés en jouant */ xp?: number; /** Héros épique, et sa tenue si elle est portée */ epi?: boolean; tenue?: boolean; /** Sire Bêta : le numéro de ce testeur */ num?: number }>>; items: OwnItem[]; /** CV reçus, à embaucher à la taverne */ cv?: HeroId[]; trades: number; contrats?: EtatContrat[]; /** Cran de difficulté le plus haut ouvert, et victoires sur le Maître du Donjon */ cran?: number; maitres?: number; /** Travaux finis à la taverne, monstres vaincus et sceaux payés, tombes vengées à annoncer */ taverne?: number; betes?: Livre; vengeances?: Vengeance[]; /** Cadeaux à annoncer */ cadeaux?: Cadeau[]; /** Badges portés, et ceux qu'il n'a pas encore vus */ badges?: Porte[]; badgesNeufs?: Porte[]; /** Zones ouvertes, et compteurs gardés d'une partie à l'autre */ zones?: RegionId[]; faits?: Faits }
export interface Seat { id: number; name: string; on: boolean; ready: boolean; team: HeroId[]; /** Ceux qui portent leur tenue épique */ epi?: HeroId[]; host: boolean; /** Il joue le Maître du Donjon, dans cette tenue */ mj?: boolean; tenue?: string; /** Robot d'essai */ bot?: boolean; /** Il regarde, sans jouer */ spec?: boolean; where: 'salon' | 'partie'; /** Il joue seul sur son appareil, et reviendra */ abs?: boolean; badges?: Porte[]; /** Travaux finis à sa taverne */ taverne?: number }
export interface Room { code: string; /** Qui peut entrer. Le mot de passe n'est donné qu'aux hôtes. */ porte?: Entree; mdp?: string; /** Depuis la liste, on accepte ceux qui n'ont pas débloqué la carte */ tous?: boolean; play: boolean; region?: RegionId; /** Zones qu'un hôte peut choisir, et joueurs qui n'ont pas ouvert celle-ci */ zones?: RegionId[]; presse?: string[]; maudit?: boolean; /** Cran de difficulté choisi, et le plus haut ouvert dans ce salon */ cran?: number; cranMax?: number; inside: boolean; /** Joueurs invités, qui n'ont pas encore répondu */ inv?: number[]; chat: { n: string; m: string }[]; /** « Bataille de château » : c'est le mode de ce salon */ bat?: SalonB; seats: Seat[] }
export type In = { t: 'salon'; room: Room } | { t: 'solo'; seed: number; run: string; setup: PlayerSetup; at: number; mal?: MalId | null; cran?: number; tombes?: Tombe[] } | { t: 'bat'; run: string; c: number; niv: NiveauB; graine: number; equipes: PlayerSetup[][] } | { t: 'partie'; seed: number; mj?: 1; spec?: 1; bat?: 1 } | { t: 's'; s: Snap } | { t: 'fin'; r: Result[]; spec?: 1; bat?: FinB } | { t: 'liste'; l: Salon[] } | { t: 'entre' } | { t: 'refus'; m: string } | { t: 'info'; m: string } | { t: 'err'; m: string } | { t: 'amis' } | { t: 'profil'; note?: string } | { t: 'echange'; from: string } | { t: 'invitation'; from: string; code: string } | { t: 'exclu'; by: string } | { t: 'remplace' } | { t: 'salut'; v: string };
export class Fail extends Error { constructor(m: string, public code: number) { super(m); } }
export async function api<T = { me: Me }>(method: 'GET' | 'POST' | 'DELETE', url: string, body?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(url, { method, headers: { 'x-party-wipe': '1', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined }); } catch { throw new Fail('Pas de réseau. Le pigeon voyageur est en pause.', 0); }
  const j = await r.json().catch(() => ({})) as T & { error?: string }; if (!r.ok) throw new Fail(j.error ?? 'Le serveur a trébuché. Réessaie.', r.status); return j;
}
/** Silence du serveur : on l'appelle, puis on prévient le joueur, puis la connexion est morte, même si personne ne l'a fermée (passage du Wi-Fi à la 4G). Un court tunnel ne coupe donc rien. En partie, il parle quinze fois par seconde : on s'inquiète plus vite. */
const SILENCE = { partie: [1500, 3000, 8000], salon: [8000, 11_000, 15_000] } as const, POULS = 500;
export class Live {
  private ws: WebSocket | null = null; private tries = 0; private stop = false; private timer = 0; private pouls = 0; private vu = 0; private battu = 0; private appel = false; private muet = false; private jeu = false; up = false;
  constructor(private on: (m: In) => void, private state: (up: boolean) => void) { this.open(); addEventListener('online', this.kick); document.addEventListener('visibilitychange', this.kick); this.pouls = window.setInterval(() => this.bat(), POULS); }
  private kick = () => { if (!document.hidden && !this.up && !this.stop) { clearTimeout(this.timer); this.tries = 0; this.open(); } };
  private bat(): void {
    const n = performance.now(), dormi = n - this.battu > 3000; this.battu = n; if (!this.ws || this.stop || document.hidden) return; const [appelle, previent, morte] = SILENCE[this.jeu ? 'partie' : 'salon'];
    if (dormi) { this.vu = n - appelle; this.appel = false; } // la page dormait : une chance de répondre avant de couper
    if (n - this.vu > morte) { const w = this.ws; this.ws = null; w.onopen = w.onmessage = w.onclose = null; w.close(); this.perdu(); clearTimeout(this.timer); this.open(); return; }
    if (this.up && !this.appel && n - this.vu >= appelle) { this.appel = true; this.send({ t: 'ping' }); } if (this.up && !this.muet && n - this.vu >= previent) { this.muet = true; this.state(false); }
  }
  /** La liaison est coupée. Le joueur a pu être prévenu avant : on ne le redit pas. */
  private perdu(): void { const dit = this.muet; this.muet = false; if (!this.up) return; this.up = false; if (!dit) this.state(false); }
  private open(): void {
    if (this.stop || (this.ws && this.ws.readyState <= 1)) return; const w = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); this.vu = performance.now(); this.appel = false;
    w.onopen = () => { this.up = true; this.tries = 0; this.vu = performance.now(); this.state(true); }; w.onmessage = (e) => { this.vu = performance.now(); this.appel = false; if (this.muet) { this.muet = false; this.state(true); } const m = JSON.parse(e.data as string) as In | { t: 'pong' }; if (m.t === 'pong') return; if (m.t === 's' || m.t === 'partie') this.jeu = true; else if (m.t === 'fin' || (m.t === 'salon' && !m.room.play)) this.jeu = false; if (m.t === 'remplace') this.stop = true; this.on(m); };
    w.onclose = () => { if (this.ws !== w) return; this.ws = null; this.perdu(); if (!this.stop) this.timer = window.setTimeout(() => this.open(), Math.min(this.tries < 20 ? 3000 : 8000, 400 * 1.7 ** this.tries++)); };
  }
  send = (m: unknown): void => { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); };
  close(): void { this.stop = true; clearTimeout(this.timer); clearInterval(this.pouls); removeEventListener('online', this.kick); document.removeEventListener('visibilitychange', this.kick); const w = this.ws; this.ws = null; w?.close(); }
}
