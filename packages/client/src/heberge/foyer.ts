// La partie à plusieurs, de mon côté : soit elle tourne chez moi et j'envoie leurs images aux autres, soit elle tourne chez un autre joueur et je reçois les miennes. Le serveur ne fait que nous présenter, et il garde de quoi la reprendre ailleurs.
import { EN_JEU, type Depart, type Ordre, type PlayerSetup, type Siege, type Snap, type Solde } from '@pw/engine';
import { Decodeur } from './codec';
import type { Demande, Reponse } from './ouvrier';
import { Pair } from './pair';
/** Ce que le serveur dit d'une partie hébergée par un joueur */
export type DuFoyer = { t: 'heberge'; p: string; n: number; l: Siege[]; depart?: Depart; suite?: 1 } | { t: 'h-la'; p: string; n: number } | { t: 'h-sieges'; p: string; n: number; l: Siege[] } | { t: 'h-de'; p: string; de: string; m: Ordre } | { t: 'h-essai'; p: string; de: string; k: string } | { t: 'h-entre'; p: string; setup: PlayerSetup; c: number } | { t: 'h-ping'; p: string } | { t: 'h-stop'; p: string; n: number } | { t: 'h-recu'; p: string } | { t: 'h-neuf'; p: string; de: number } | { t: 'voie'; p: string; de: number } | { t: 'rtc'; p: string; de: number; d: unknown };
export interface Maison { moi: string; /** Un ordinateur garde sa partie en arrière-plan ; un téléphone, non */ pc: boolean; dis(m: unknown): void; octets(b: Uint8Array): void; /** Octets qui attendent de partir vers le serveur */ attente(): number; image(s: Snap): void; /** Les images arrivent sans passer par le serveur, ou de nouveau par lui */ voie(directe: boolean): void; panne(m: string): void }
/** Octets en attente au-delà desquels on saute une image */
const PLEIN_DIRECT = 48e3, PLEIN_RELAIS = 128e3;
/** Sans image directe pendant ce temps, on repasse par le serveur ; sans image du tout, on le lui dit */
const SILENCE = 1500, PERDU = 3000;
/** Un invité ne donne pas plus d'ordres que ça en une seconde, et ils sont courts */
const ORDRES = 120, LONG = 2000;
interface Chez { p: string; n: number; w: Worker; S: Siege[]; pairs: Map<string, { q: Pair; n: number; t: number }>; pleins: Set<string>; gardes: (() => void)[] }
interface Loin { p: string; n: number; hote: number; directe: boolean; q: Pair | null; relais: Decodeur; droit: Decodeur; vu: number; dit: number; essais: number }
export class Foyer {
  private chez: Chez | null = null; private loin: Loin | null = null; private solde: { p: string; n: number; solde: Solde } | null = null; private guet: number;
  constructor(private o: Maison) { this.guet = window.setInterval(() => this.veille(), 500); document.addEventListener('visibilitychange', this.cache); }
  /** Je fais tourner la partie des autres */
  get heberge(): boolean { return !!this.chez; }
  /** Partie en cours, et combien de fois elle a déménagé */
  la(p?: string, n?: number): boolean { const x = this.chez ?? this.loin; return !!x && x.p === p && (n === undefined || x.n === n); }
  get actif(): boolean { return !!this.chez || !!this.loin; }
  /** Images directes en ce moment */
  get direct(): boolean { return !!this.loin?.q?.ouvert; }

  // ---------- ce que dit le serveur
  /** Un message du serveur. Faux : il ne nous concerne pas. */
  recoit(m: DuFoyer): void {
    const C = this.chez;
    switch (m.t) {
      case 'heberge': if (C && C.p === m.p && C.n === m.n) return; this.sort(); this.suite = null; if (m.depart) this.ouvre(m.p, m.n, m.l, { k: 'depart', moi: this.o.moi, d: m.depart, S: m.l }); else this.suite = m; return;
      case 'h-la': if (C && C.p === m.p && C.n === m.n) { this.o.dis({ t: 'h-oui', p: m.p, n: m.n }); this.demande(C, { k: 'garde' }); } else if (this.solde?.p === m.p) this.o.dis({ t: 'h-fin', ...this.solde }); else this.o.dis({ t: 'h-non', p: m.p, n: m.n, vide: true }); return;
      case 'h-sieges': if (C && C.p === m.p) { C.S = m.l; for (const [id, x] of C.pairs) if (!m.l.some((s) => s.id === id && s.la)) { x.q.ferme(); C.pairs.delete(id); } this.sieges(C); } return;
      case 'h-de': if (C && C.p === m.p) this.demande(C, { k: 'ordre', de: m.de, m: m.m }); return;
      case 'h-essai': if (C && C.p === m.p) this.demande(C, { k: 'essai', de: m.de, quoi: m.k }); return; // le serveur a vérifié que c'est l'admin
      case 'h-entre': if (C && C.p === m.p) this.demande(C, { k: 'entre', setup: m.setup, c: m.c }); return;
      case 'h-ping': if (C && C.p === m.p) this.demande(C, { k: 'la' }); return;
      case 'h-stop': if (C && C.p === m.p) this.sort(); return;
      case 'h-recu': if (this.solde?.p === m.p) this.solde = null; return;
      case 'h-neuf': if (C && C.p === m.p) this.demande(C, { k: 'neuf', id: String(m.de) }); return;
      case 'voie': if (C && C.p === m.p) this.relaie(C, String(m.de)); else if (this.loin?.p === m.p) this.coupe(this.loin); return;
      case 'rtc': if (C && C.p === m.p) this.accueille(C, String(m.de), m.d); else if (this.loin?.p === m.p && m.de === this.loin.hote) void this.loin.q?.signal(m.d); return;
    }
  }
  private suite: { p: string; n: number; l: Siege[] } | null = null;
  /** Des octets du serveur : une image, ou la partie entière qu'on nous confie */
  binaire(b: Uint8Array): void {
    if (b[0] === 2) { const s = this.suite; this.suite = null; if (s) this.ouvre(s.p, s.n, s.l, { k: 'suite', moi: this.o.moi, b: b.slice(1), S: s.l }); return; }
    if (b[0] === 1 && this.loin) this.lit(this.loin, this.loin.relais, b.subarray(1));
  }
  /** La liaison avec le serveur est revenue : il n'a pas encore reçu le bilan */
  revenu(): void { if (this.solde) this.o.dis({ t: 'h-fin', ...this.solde }); }

  // ---------- chez moi
  private demande = (C: Chez, m: Demande): void => C.w.postMessage(m);
  private ouvre(p: string, n: number, S: Siege[], m: Demande): void {
    const w = new Worker(new URL('./ouvrier.ts', import.meta.url), { type: 'module' }), C: Chez = this.chez = { p, n, w, S, pairs: new Map(), pleins: new Set(), gardes: [] }; w.onmessage = (e: MessageEvent<Reponse>) => { if (this.chez === C) this.repond(C, e.data); }; w.onerror = (e) => { if (this.chez !== C) return; this.o.panne(e.message || 'ouvrier'); this.rend(C); }; w.postMessage(m);
  }
  /** Je n'arrive pas à la faire tourner : qu'un autre la prenne */
  private rend(C: Chez): void { this.o.dis({ t: 'h-non', p: C.p, n: C.n }); this.sort(); }
  private repond(C: Chez, m: Reponse): void {
    switch (m.k) {
      case 'moi': this.o.image(m.s); break;
      case 'image': { const x = C.pairs.get(m.id); if (x?.q.ouvert) x.q.envoie(m.b); else { const b = new Uint8Array(m.b.length + 5); b[0] = 1; new DataView(b.buffer).setUint32(1, Number(m.id), true); b.set(m.b, 5); this.o.octets(b); } this.pese(C, m.id); break; }
      case 'garde': { const b = new Uint8Array(m.b.length + 5); b[0] = 2; new DataView(b.buffer).setUint32(1, Math.round(m.t * 10), true); b.set(m.b, 5); this.o.octets(b); for (const f of C.gardes.splice(0)) f(); break; }
      case 'fin': this.solde = { p: C.p, n: C.n, solde: m.solde }; this.o.dis({ t: 'h-fin', ...this.solde }); setTimeout(() => { if (this.chez === C) this.sort(); }, 1500); /* les dernières images partent encore */ break;
      case 'panne': this.o.panne(m.m); this.rend(C); break;
      case 'la': this.o.dis({ t: 'h-pong', p: C.p }); break;
      case 'tour': for (const id of C.pleins) this.pese(C, id); break;
    }
  }
  /** Trop d'octets attendent déjà vers ce joueur ? Il sautera des images. */
  private pese(C: Chez, id: string): void { const x = C.pairs.get(id), p = x?.q.ouvert ? x.q.attente > PLEIN_DIRECT : this.o.attente() > PLEIN_RELAIS; if (p === C.pleins.has(id)) return; if (p) C.pleins.add(id); else C.pleins.delete(id); this.demande(C, { k: 'pleins', l: [...C.pleins] }); }
  /** Un joueur relié directement est là, même quand le serveur le croit parti */
  private sieges(C: Chez): void { this.demande(C, { k: 'sieges', S: C.S.map((s) => s.on || !C.pairs.get(s.id)?.q.ouvert ? s : { ...s, on: true }) }); }
  private relaie(C: Chez, id: string): void { const x = C.pairs.get(id); if (!x) return; C.pairs.delete(id); x.q.ferme(); this.demande(C, { k: 'neuf', id }); this.sieges(C); }
  private accueille(C: Chez, id: string, d: unknown): void {
    if (d && typeof (d as { o?: unknown }).o === 'string') { C.pairs.get(id)?.q.ferme(); let q: Pair; try { q = new Pair({ signale: (s) => this.o.dis({ t: 'rtc', p: C.p, a: Number(id), d: s }), recu: (t) => this.ordreDe(C, id, t), ouvert: () => { this.demande(C, { k: 'neuf', id }); this.sieges(C); }, perdu: () => { if (C.pairs.get(id)?.q !== q) return; C.pairs.delete(id); this.demande(C, { k: 'neuf', id }); this.sieges(C); this.o.dis({ t: 'voie', p: C.p, a: Number(id) }); } }); } catch { return; } C.pairs.set(id, { q, n: 0, t: 0 }); }
    void C.pairs.get(id)?.q.signal(d);
  }
  private ordreDe(C: Chez, id: string, t: string | Uint8Array): void { const x = C.pairs.get(id), now = performance.now(); if (!x || typeof t !== 'string' || t.length > LONG) return; if (now - x.t > 1000) { x.t = now; x.n = 0; } if (++x.n > ORDRES) return; try { const m = JSON.parse(t) as Ordre; if (m && typeof m.t === 'string') this.demande(C, { k: 'ordre', de: id, m }); } catch { /* illisible */ } }
  /** La partie telle qu'elle est maintenant part au serveur, puis on passe à la suite. Un ouvrier muet ne nous retient pas. */
  private garde(C: Chez): Promise<void> { return new Promise((r) => { const t = window.setTimeout(r, 600); C.gardes.push(() => { clearTimeout(t); r(); }); this.demande(C, { k: 'garde' }); }); }
  /** Un téléphone qui passe derrière s'endort : la partie des autres continue ailleurs */
  private cache = (): void => { const C = this.chez; if (!document.hidden || !C || this.o.pc || !C.S.some((s) => !s.bot && s.id !== this.o.moi && s.la && s.on)) return; void this.garde(C).then(() => { if (this.chez === C && document.hidden) this.o.dis({ t: 'h-passe', p: C.p, n: C.n }); }); };

  // ---------- chez un autre
  /** La partie tourne là-bas : on écoute, et on tente de se parler directement */
  ecoute(p: string, n: number, hote: number, directe: boolean): void {
    if (this.chez?.p === p && this.chez.n < n) this.sort(); if (String(hote) === this.o.moi) return; this.loin?.q?.ferme(); this.loin = { p, n, hote, directe, q: null, relais: new Decodeur(), droit: new Decodeur(), vu: performance.now(), dit: 0, essais: 0 }; this.o.voie(false); this.tend(this.loin);
  }
  private tend(L: Loin): void {
    if (!L.directe || L.q || typeof RTCPeerConnection === 'undefined') return; L.essais++; let q: Pair;
    try { q = new Pair({ signale: (d) => this.o.dis({ t: 'rtc', p: L.p, a: L.hote, d }), recu: (b) => { if (this.loin === L && L.q === q && typeof b !== 'string') { this.o.voie(true); this.lit(L, L.droit, b); } }, ouvert: () => { L.droit = new Decodeur(); }, perdu: () => { if (this.loin === L && L.q === q) { this.o.dis({ t: 'voie', p: L.p, a: L.hote }); this.coupe(L); } } }); } catch { return; } L.q = q; void q.appelle();
  }
  private coupe(L: Loin): void { L.q?.ferme(); L.q = null; this.o.voie(false); L.relais = new Decodeur(); /* une seule autre tentative, plus tard : un réseau qui refuse refusera encore */ if (L.essais < 2) setTimeout(() => { if (this.loin === L) this.tend(L); }, 20_000); }
  private lit(L: Loin, d: Decodeur, b: Uint8Array): void { L.vu = performance.now(); const s = d.lit(b) as Snap | null; if (s && Array.isArray(s.pl) && typeof s.t === 'number') { this.o.image(s); return; } if (L.vu - L.dit > 400) { L.dit = L.vu; this.o.dis({ t: 'neuf', p: L.p }); } }
  private veille(): void { const L = this.loin; if (!L || document.hidden) { if (L) L.vu = performance.now(); return; } const n = performance.now(), mu = n - L.vu; if (mu > SILENCE && L.q?.ouvert) { this.o.dis({ t: 'voie', p: L.p, a: L.hote }); this.coupe(L); } if (mu > PERDU && n - L.dit > 2000) { L.dit = n; this.o.dis({ t: 'h-perdu' }); } }

  // ---------- mes ordres
  /** Un ordre donné en jouant. Faux : il part au serveur. */
  ordre(m: Ordre): boolean {
    if (!EN_JEU.has(m.t)) return false; const C = this.chez, L = this.loin; if (C) { this.demande(C, { k: 'ordre', de: this.o.moi, m }); return true; } if (L?.q?.ouvert) { L.q.envoie(JSON.stringify(m)); return true; } return false;
  }
  /** Je quitte la partie. Si elle tourne chez moi, elle part au complet chez un autre. */
  async quitte(): Promise<void> { const C = this.chez; if (C) await this.garde(C); this.loin?.q?.ferme(); this.loin = null; }
  /** La partie n'est plus chez moi */
  private sort(): void { const C = this.chez; this.chez = null; if (!C) return; for (const x of C.pairs.values()) x.q.ferme(); C.w.terminate(); for (const f of C.gardes) f(); }
  /** Partie finie, vue de l'invité */
  fini(): void { this.loin?.q?.ferme(); this.loin = null; }
  ferme(): void { this.sort(); this.fini(); clearInterval(this.guet); document.removeEventListener('visibilitychange', this.cache); }
}
