// Salons et parties à plusieurs. Le serveur calcule la partie et envoie 15 instantanés par seconde.
import fs from 'node:fs';
import type { WebSocket } from 'ws';
import zlib from 'node:zlib';
import { PARTIE_MIN, reprise, REGIONS, tenueSure, minuteParis, CLES, MAX_CRAN, HERO_IDS, MAL_IDS, REGION_IDS, graineDe, regionDe, MJ_REGIONS, type RegionId, type MalId, MAX_HEROES, MAX_SOLO, herosMax, tableMax, MAX_PLAYERS, MAX_SPECTATEURS, VERSION, type Ev, type Game, type HeroId, repriseB, essaie, type Bataille, type FinB, type NiveauB, EN_JEU, Moteur, demarre, relit, rythme, solde, type Depart, type EnJeu, type PlayerSetup, type Result, type Siege, type Solde } from '@pw/engine';
export { rythme };
import { token, type Store } from './db';
import { ROBOTS, ROBOT_MAITRE, equipeRobot, estRobot } from './robots';
import { soldeSur } from './bilan';
import { Moderation, jusqua, poli } from './moderation';
import { ajoute, camp, change, equipesB, habille, neufB, nomB, placesB, range, remplit, videB, type ReglageB } from './batailles';
interface Seat { uid: number; name: string; on: boolean; ready: boolean; team: HeroId[]; host: boolean; where: 'salon' | 'partie'; left: number; /** Il joue le Maître du Donjon, contre les autres */ mj?: boolean; /** Robot d'essai, assis par l'administrateur : numéro négatif, pas de compte */ bot?: boolean; /** Il regarde, sans jouer */ spec?: boolean; /** Il joue seul sur son appareil : le salon l'attend */ abs?: boolean }
interface Room { /** Son nom dans la liste des salons : le code, lui, ne se montre pas */ no?: string; /** Dans la liste, pour tout le monde ou avec un mot de passe. Rien : on n'entre qu'avec le code ou une invitation. */ porte?: 'ouvert' | 'mdp'; mdp?: string; /** Depuis la liste, on accepte aussi ceux qui n'ont pas débloqué la carte */ tous?: boolean; code: string; seats: Seat[]; chat: { /** Celui qui parle */ u?: number; n: string; m: string }[]; game: Game | null; runs: Record<string, string>; banned: number[]; clock: number; due: number; ev: Record<string, Ev[]>; born: number; /** Région choisie par l'hôte ; sans choix, la plaine */ region?: RegionId; /** L'hôte a coché la malédiction */ maudit?: boolean; /** Cran de difficulté choisi */ cran?: number; /** Invitations sans réponse : invité, puis qui l'a appelé et quand */ inv?: Record<string, { par: number; at: number }>; /** Partie en pause : le seul humain à table a ouvert le menu */ pause?: string; /** Niveau des robots de la bataille en cours */ niv?: NiveauB; /** La partie se calcule chez un joueur, pas ici */ loin?: Loin | null; /** Celui qu'un hôte a choisi pour l'héberger */ chez?: number; /** « Bataille de château » : le salon joue à ça, et voilà ses réglages */ bat?: ReglageB; /** La bataille en cours. `game` est alors la partie de son premier château. */ bt?: Bataille | null; /** Ce que chacun n'a pas encore vu, château par château */ evb?: Record<string, Ev[][]> }
type Msg = { t: string; [k: string]: unknown };
/** Une partie hébergée par un joueur. Ici, on sait seulement qui y joue, et on garde de quoi la reprendre ailleurs si son hôte s'en va. */
interface Loin { /** Quelqu'un est revenu dans une partie sans hôte : depuis quand on attend que son appareil dise ce qu'il sait faire */ retour?: number; p: string; /** Combien de fois elle a changé d'hôte : un message d'un ancien hôte ne compte plus */ n: number; hote: number; seed: number; bat?: boolean; /** Ceux qui y ont une équipe, et combien de héros */ la: Record<string, number>; mj?: string; depart: Depart; debut: number; /** Durée connue, et quand on l'a sue */ t: number; vu: number; /** La partie entière, comprimée, en base64 */ etat?: string; /** Son hôte ne répond plus depuis ce moment-là */ muet?: number; /** On lui a demandé s'il est là */ appel?: number }
/** Ce qu'un appareil sait faire : il peut héberger s'il a la même version que nous */
interface Machine { v: string; pc: boolean; c: number }
/** Un hôte absent garde sa partie ce temps-là quand d'autres joueurs attendent, puis elle change de maison. Une question sans réponse : pareil, plus vite. */
const ABSENT = 5000, SANS_REPONSE = 2500;
/** Une partie que plus personne ne joue se ferme. Une liaison coupée compte encore comme « là » ce temps-là : une minute si tout le monde a coupé, moins si quelqu'un attend au salon. */
const REVENIR = 60_000, REVENIR_ATTENDU = 15_000;
/** Un message ordinaire, et un message d'hôte : ses images, la partie entière */
const PETIT = 16 * 1024;
/** Une invitation sans réponse s'oublie au bout de dix minutes */
const INVITE = 600_000;
/** Une ligne de « Trouver un salon ». `non` : ce qui empêche ce joueur d'entrer. */
export interface Salon { no: string; hote: string; region: RegionId; cran: number; maudit: boolean; contre: boolean; /** Une « Bataille de château », et combien de joueurs elle prend */ bat?: number; n: number; spec: number; team: HeroId[]; t: number | null; cle: boolean; non?: 'zone' | 'plein' | 'exclu' }
/** Longueur d'un mot de passe de salon, essais ratés par minute, et salons montrés au plus */
const MDP_MAX = 20, RATES = 5, LISTE = 200;
const ABC = 'BCDFGHJKLMNPQRSTVWXZ23456789', num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : 0;

/** Octets en attente chez un joueur au-delà desquels on saute une image, à peu près trois images : la suivante sera plus fraîche, et rien ne se perd. Plus haut, la compression prend du retard quand il y a du monde, et les ordres des joueurs attendent dans la même file. */
export const RETARD = 32e3;
/** Temps de calcul d'affilée, en ms, avant de laisser passer les messages */
const TRANCHE = 8;
export class Hub {
  socks = new Map<number, WebSocket>(); rooms = new Map<string, Room>(); private at = new Map<number, string>(); private timer: NodeJS.Timeout; private sweep: NodeJS.Timeout; private load = 0; /** Le tour en cours n'est pas fini */ private reste = false; /** Quand chaque partie a été calculée pour la dernière fois */ private vus = new WeakMap<Game, number>(); private off = false; /** Résultats à remettre à ceux dont l'appareil dormait à la fin */ private rates = new Map<number, { n: number; at: number }>(); private demandes = new Map<number, number>(); private restes = new Map<number, { r: Result[]; bat?: FinB; at: number }>(); private machines = new Map<number, Machine>(); private garde: NodeJS.Timeout;
  private moteur = new Moteur({ envoie: (id, s) => this.tell(Number(id), { t: 's', s }), plein: (id) => { const w = this.socks.get(Number(id)); return !w || w.bufferedAmount > RETARD; }, charge: () => this.load });
  /** `chez` : les parties à plusieurs se calculent sur l'appareil d'un joueur. Sinon, ou si aucun appareil ne peut, c'est ici. */
  constructor(private store: Store, private log: (m: string) => void, private file: string | null, private chez = false, private mod = new Moderation(store)) { this.garde = setInterval(() => this.veille(), 1000); this.restore(); this.timer = setInterval(() => { if (!this.reste) this.tour([...this.rooms.values()].filter((r) => r.game)); }, 33); this.sweep = setInterval(() => this.clean(), 5000); }
  /** Un tour de toutes les parties. Au-delà de `TRANCHE`, la suite attend un instant : les messages des joueurs passent entre deux tranches, au lieu de s'empiler pendant tout le tour. */
  private tour(l: Room[], cout = 0): void {
    const t0 = performance.now(); let i = 0; this.reste = false;
    while (i < l.length && (!i || performance.now() - t0 < TRANCHE)) { const r = l[i++], g = r.game, n = performance.now(); if (!g) continue; const dt = Math.min(.25, (n - (this.vus.get(g) ?? n - 33)) / 1000); this.vus.set(g, n);
      try { this.play(r, dt); } catch (e) { this.log(`partie ${r.code} arrêtée : ${String(e)}`); r.game = null; r.bt = null; r.seats.forEach((s) => { s.where = 'salon'; }); this.send(r, { t: 'err', m: 'La partie a planté. Le moine a fait une tache.' }); this.push(r); } }
    cout += performance.now() - t0; if (i < l.length && !this.off) { this.reste = true; setImmediate(() => { if (!this.off) this.tour(l.slice(i), cout); }); } else this.load = this.load * .98 + cout * .02;
  }
  stop(): void { this.off = true; clearInterval(this.timer); clearInterval(this.sweep); clearInterval(this.garde); }
  online = (id: number) => this.socks.has(id);
  where = (id: number) => { const r = this.rooms.get(this.at.get(id) ?? ''); return r ? { code: r.code, n: r.seats.length, play: this.joue(r), plein: this.joueurs(r).length >= this.table(r) && r.seats.filter((s) => s.spec).length >= MAX_SPECTATEURS } : null; };
  stats = () => ({ online: this.socks.size, games: [...this.rooms.values()].filter((r) => this.joue(r)).length, /** dont hébergées par des joueurs */ chez: [...this.rooms.values()].filter((r) => r.loin).length, ms: Math.round(this.load * 100) / 100 });
  tell(id: number, m: Msg): void { const s = this.socks.get(id); if (s && s.readyState === 1) s.send(JSON.stringify(m)); }
  private send(r: Room, m: Msg): void { for (const s of r.seats) this.tell(s.uid, m); }
  private seat = (id: number): [Room, Seat] | null => { const r = this.rooms.get(this.at.get(id) ?? ''), s = r?.seats.find((x) => x.uid === id); return r && s ? [r, s] : null; };
  /** Ceux qui ont une place à table : tout le monde, sauf les spectateurs */
  private joueurs = (r: Room): Seat[] => r.seats.filter((s) => !s.spec);
  /** Ceux qui amènent des héros : les joueurs, sauf celui qui joue le Maître */
  private heros = (r: Room): Seat[] => r.seats.filter((s) => !s.mj && !s.spec);
  /** Places à table : une bataille n'en a pas toujours autant */
  private table = (r: Room): number => r.bat ? placesB(r.bat) : MAX_PLAYERS;
  private joue = (r: Room): boolean => !!r.game || !!r.loin;
  private sieges = (r: Room): Siege[] => r.seats.map((s) => ({ id: String(s.uid), la: s.where === 'partie', on: s.on, ...(s.bot ? { bot: true } : {}), ...(s.mj ? { mj: true } : {}) }));
  /** Il a une équipe dans la partie, ou il y tient l'encrier. Sinon, s'il est devant, il regarde. */
  private dedans = (r: Room, s: Seat): boolean => { const id = String(s.uid); return r.loin ? r.loin.la[id] !== undefined || r.loin.mj === id : this.moteur.dedans(r, id); };
  /** Depuis combien de temps on joue, en secondes */
  private duree = (r: Room): number | null => r.loin ? r.loin.t + (r.loin.muet ? 0 : (Date.now() - r.loin.vu) / 1000) : r.game ? r.game.t : null;
  /** Quelqu'un du salon guide les autres : l'administrateur accompagne ses testeurs, et personne ne paie d'être pressé */
  private guide = (r: Room): boolean => r.seats.some((s) => !s.bot && this.admin(s.uid));
  private admin = (uid: number): boolean => this.store.user(uid)?.role === 'admin';
  /** Comment il s'habille quand il joue le Maître */
  private tenue = (s: Seat): string => tenueSure(s.bot ? undefined : (this.store.profile(s.uid).settings as { maitre?: string }).maitre);
  private la(r: Room, id: string, on: boolean): void { if (r.loin) return; /* son hôte l'apprend par la liste des sièges */ this.moteur.la(r, id, on); }
  private entre(r: Room, uid: number): void {
    const id = String(uid), L = r.loin; if (L) { this.tell(uid, { t: 'partie', seed: L.seed, p: L.p, n: L.n, hote: L.hote, ...(this.direct(r, uid) ? { direct: 1 } : {}), ...(L.bat ? { bat: 1 } : {}), ...(L.mj === id ? { mj: 1 } : L.la[id] !== undefined ? {} : { spec: 1 }) }); return; }
    const g = this.moteur.jeu(r, id)!, moi = g.players.some((p) => p.id === id); this.tell(uid, { t: 'partie', seed: g.seed, ...(r.bt ? { bat: 1 } : {}), ...(g.mj?.id === id ? { mj: 1 } : moi ? {} : { spec: 1 }) });
  }
  /** On joue au cran choisi, si quelqu'un du salon l'a ouvert : un ami peut emmener les autres */
  private crans = (r: Room): { cran: number; cranMax: number } => { const cranMax = Math.max(0, ...this.joueurs(r).map((s) => this.store.cran(this.store.user(s.uid)))); return { cran: r.seats.some((s) => s.mj) ? 0 : Math.min(r.cran ?? 0, cranMax), cranMax }; };
  /** Régions ouvertes par un des hôtes : lui seul peut y emmener le salon. Et ceux qui n'y ont pas encore droit. */
  private acces = (r: Room): { region: RegionId; zones: RegionId[]; presse: string[] } => { const zs = new Map(r.seats.map((s) => [s.uid, this.store.zones(s.uid)])), mj = r.seats.some((s) => s.mj), zones = REGION_IDS.filter((k) => (!mj || MJ_REGIONS.includes(k)) && r.seats.some((s) => s.host && zs.get(s.uid)!.includes(k))), region = r.region && zones.includes(r.region) ? r.region : 'plaine'; return { region, zones, presse: this.guide(r) ? [] : this.heros(r).filter((s) => !s.bot && !zs.get(s.uid)!.includes(region)).map((s) => s.name) }; };
  private push(r: Room): void { const now = Date.now(), C = { ...this.crans(r), ...this.acces(r), inv: Object.entries(r.inv ?? {}).filter(([, i]) => now - i.at < INVITE).map(([k]) => Number(k)) }; for (const s of r.seats) this.tell(s.uid, { t: 'salon', room: { code: r.code, porte: r.porte ?? 'amis', mdp: s.host ? r.mdp ?? '' : '', tous: !!r.tous, play: this.joue(r), ...(this.joue(r) ? { place: this.placeLibre(r, s) > 0 } : {}), ...(this.chez ? { chez: r.loin?.hote ?? this.choisit(r) ?? 0, ...(r.chez ? { voulu: r.chez } : {}) } : {}), maudit: !!r.maudit && !r.bat && !r.seats.some((q) => q.mj), ...C, ...(r.bat ? { bat: { n: r.bat.n, niv: r.bat.niv, bots: r.bat.bots, camps: r.bat.camps } } : {}), inside: this.dedans(r, s), chat: r.chat.filter((c) => !c.u || !this.mod.bloque(s.uid, c.u)), seats: r.seats.map((q) => ({ id: q.uid, name: q.name, on: q.on, ready: q.ready, team: q.spec ? [] : q.team, ...(q.spec ? { spec: true } : {}), epi: this.store.heroes(q.uid).filter((h) => h.epi && h.tenue && q.team.includes(h.hero)).map((h) => h.hero), host: q.host, where: q.where, ...(this.chez && !q.bot && this.machines.get(q.uid)?.v === VERSION ? { machine: this.machines.get(q.uid)!.pc ? 2 : 1 } : {}), ...(q.mj ? { mj: true, tenue: this.tenue(q) } : {}), ...(q.bot ? { bot: true } : {}), ...(q.abs ? { abs: true } : {}), taverne: this.store.user(q.uid)?.taverne ?? 0, badges: q.bot ? [] : this.store.badges(q.uid) })) } }); if (r.loin) this.tell(r.loin.hote, { t: 'h-sieges', p: r.loin.p, n: r.loin.n, l: this.sieges(r) }); }
  /** Le compte a changé ailleurs (taverne) : le salon suit */
  refresh(id: number): void { const x = this.seat(id); if (x) { this.fit(x[0]); this.push(x[0]); } }

  /** Les dernières phrases d'un joueur dans le salon où ils sont tous les deux, pour celui qui lira le signalement */
  causette(qui: number, de: number): string | null { const x = this.seat(qui); if (!x) return null; const l = x[0].chat.filter((c) => c.u === de).slice(-8).map((c) => c.m); return l.length ? l.join('\n').slice(0, 1600) : null; }
  /** Ce compte n'a plus rien à faire ici : il quitte son salon, et sa liaison se ferme */
  chasse(uid: number): void { if (this.seat(uid)) this.leave(uid, false); const w = this.socks.get(uid); this.socks.delete(uid); this.machines.delete(uid); this.restes.delete(uid); try { w?.close(4000); } catch { /* déjà fermée */ } }

  open(uid: number, ws: WebSocket): void {
    const old = this.socks.get(uid); if (old && old !== ws) { try { old.send(JSON.stringify({ t: 'remplace' })); old.close(4001); } catch { /* déjà fermée */ } }
    this.socks.set(uid, ws); this.tell(uid, { t: 'salut', v: VERSION }); const x = this.seat(uid);
    if (x) { x[1].on = true; x[1].left = 0; x[1].abs = undefined; if (this.joue(x[0]) && x[1].where === 'partie') { if (x[0].pause === String(uid)) x[0].pause = undefined; const L = x[0].loin; if (L?.hote === uid) this.tell(uid, { t: 'h-la', p: L.p, n: L.n }); /* fait-il toujours tourner la partie ? */ else if (L?.hote !== 0) { this.la(x[0], String(uid), true); this.entre(x[0], uid); } /* elle attendait quelqu'un : `machine` la relance */ } this.push(x[0]); } else this.create(uid);
    const fin = this.restes.get(uid); if (fin) { this.restes.delete(uid); if (Date.now() - fin.at < 20 * 60_000) this.tell(uid, { t: 'fin', r: fin.r, ...(fin.bat ? { bat: fin.bat } : {}) }); }
    this.friends(uid);
    let n = 0, t0 = Date.now(), b = 0; // au plus 120 messages par seconde et par joueur, et 400 images pour celui qui héberge
    ws.on('message', (d, bin) => { const now = Date.now(), o = d as Buffer; if (now - t0 > 1000) { t0 = now; n = b = 0; } if (bin) { if (++b <= 400) this.paquet(uid, o); return; } if (++n > 120) return; if (o.length > PETIT && !this.heberge(uid)) { ws.close(1009); return; } try { const m = JSON.parse(String(d)) as Msg; if (m && typeof m.t === 'string') this.on(uid, m); } catch (e) { this.log(`message refusé : ${String(e)}`); } });
    ws.on('close', () => { if (this.off || this.socks.get(uid) !== ws) return; this.socks.delete(uid); this.machines.delete(uid); const y = this.seat(uid); if (y) { y[1].on = false; y[1].left = Date.now(); if (y[0].loin?.hote === uid) y[0].loin.muet ??= Date.now(); if (y[0].game) this.la(y[0], String(uid), false); this.push(y[0]); } this.friends(uid); });
  }
  private friends(uid: number): void { for (const f of this.store.db.prepare('SELECT CASE WHEN a=? THEN b ELSE a END f FROM friends WHERE ok=1 AND (a=? OR b=?)').all(uid, uid, uid) as { f: number }[]) this.tell(f.f, { t: 'amis' }); }
  private create(uid: number): Room { let code = ''; do code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); while (this.rooms.has(code)); const r: Room = { code, seats: [], chat: [], game: null, runs: {}, banned: [], clock: 0, due: 0, ev: {}, born: Date.now() }; this.rooms.set(code, r); this.enter(r, uid); return r; }
  private enter(r: Room, uid: number, spec = false): void {
    const u = this.store.user(uid)!, own = this.store.heroes(uid).map((h) => h.hero), want = (this.store.profile(uid).settings.team as HeroId[] | undefined ?? []).filter((h) => own.includes(h)), team = [...new Set([...want, ...HERO_IDS.filter((h) => own.includes(h))])].slice(0, Math.max(1, Math.min(want.length || 2, MAX_SOLO)));
    if (!r.seats.length) { const s = this.store.profile(uid).settings; r.region = REGION_IDS.find((k) => k === s.region); r.maudit = s.maudit === true; r.cran = Math.max(0, Math.min(MAX_CRAN, Math.floor(num(s.cran)))); } // le premier arrivé retrouve ses derniers choix
    r.seats.push({ uid, name: u.name, on: this.online(uid), ready: false, team, host: r.seats.length === 0, where: 'salon', left: 0, ...(spec ? { spec: true } : {}) }); if (r.inv) delete r.inv[uid]; this.at.set(uid, r.code); this.fit(r, spec ? undefined : uid); this.push(r); this.friends(uid);
  }
  /** Un robot de plus : une équipe, ou le Maître */
  private assieds(r: Room, mj: boolean): void { const nom = mj ? ROBOT_MAITRE : ROBOTS.find((q) => !r.seats.some((s) => s.bot && s.name === q.nom))!.nom; r.seats.push({ uid: Math.min(0, ...r.seats.map((s) => s.uid)) - 1, name: nom, on: true, ready: true, team: [], host: false, where: 'salon', left: 0, bot: true, ...(mj ? { mj: true } : {}) }); this.fit(r); }
  /** Seul : les places achetées. À plusieurs : les places sont offertes, tant par équipe et tant en tout, selon le nombre d'équipes. */
  private fit(r: Room, fresh?: number): void {
    const J = this.joueurs(r); if (r.bat) { range(r.bat, J.map((s) => s.uid)); const s = J.find((q) => q.uid === fresh); if (s && !s.team.length) s.team = this.store.heroes(s.uid).slice(0, 2).map((h) => h.hero); return; } /* les équipes gardent leur taille : la bataille ne prend que les premiers héros */ if (J.length === 1) { const s = J[0], u = this.store.user(s.uid), max = Math.min(MAX_SOLO, u?.slots ?? MAX_SOLO); if (fresh === s.uid) { const own = this.store.heroes(fresh).map((h) => h.hero); for (const h of own) if (!s.team.length) s.team.push(h); } if (s.team.length > max) s.team.length = max; return; } // les spectateurs n'offrent pas de places
    const l = this.heros(r).filter((s) => !s.bot), bots = this.heros(r).filter((s) => s.bot), n = l.length + bots.length, un = herosMax(n), max = tableMax(n) - bots.length, share = Math.max(1, Math.min(un, Math.floor(max / Math.max(1, l.length)))); for (const s of l) if (s.team.length > un) s.team.length = un; if (fresh) { const s = r.seats.find((x) => x.uid === fresh)!, own = this.store.heroes(fresh).map((h) => h.hero); for (const h of own) if (s.team.length < share && !s.team.includes(h)) s.team.push(h); s.team.length = Math.min(s.team.length, share); }
    for (let i = 0; i < 12 && l.reduce((a, s) => a + s.team.length, 0) > max; i++) { const big = [...l].sort((a, b) => b.team.length - a.team.length)[0]; if (big.team.length <= 1) break; big.team.pop(); }
    let reste = tableMax(n) - l.reduce((a, s) => a + s.team.length, 0); bots.forEach((s, i) => { const t = ROBOTS.find((q) => q.nom === s.name)!.team; s.team = t.slice(0, Math.max(1, Math.min(un, Math.floor(reste / (bots.length - i))))); reste -= s.team.length; }); // les robots se serrent
  }
  private leave(uid: number, again = true): void {
    const x = this.seat(uid); if (!x) { if (again) this.create(uid); return; } const [r, s] = x; if (r.game && s.where === 'partie') this.la(r, String(uid), false); const hebergeait = r.loin?.hote === uid;
    r.seats.splice(r.seats.indexOf(s), 1); this.at.delete(uid); if (r.seats.every((q) => q.bot)) r.seats.length = 0; /* les robots ne restent pas sans personne */ if (r.seats.length && this.vide(r)) this.ferme(r); else if (r.seats.length && hebergeait) this.demenage(r); if (r.seats.length && !this.joueurs(r).some((q) => !q.bot)) { const q = r.seats.find((y) => y.spec && y.on) ?? r.seats.find((y) => y.spec); if (q) q.spec = undefined; } /* plus personne à table : un spectateur s'assoit */ if (this.joueurs(r).length === 1 && !this.joue(r)) this.joueurs(r)[0].mj = undefined; if (!r.seats.length) { if (this.joue(r)) this.finish(r); this.rooms.delete(r.code); } else { if (!r.seats.some((q) => q.host)) (r.seats.find((q) => q.on && !q.bot && !q.spec) ?? r.seats.find((q) => q.on && !q.bot) ?? r.seats.find((q) => !q.bot)!).host = true; this.fit(r); this.push(r); } if (again) this.create(uid); this.friends(uid);
  }
  /** Plus personne pour jouer : les équipes sont parties ou ont coupé, ou le Maître n'a plus personne à embêter. Les spectateurs ne comptent pas, ni ceux qui sont revenus au salon : eux ne jouent plus. */
  private vide = (r: Room): boolean => { if (!this.joue(r)) return false; const now = Date.now(), delai = r.seats.some((q) => !q.bot && q.on && q.where === 'salon') ? REVENIR_ATTENDU : REVENIR, l = r.seats.filter((q) => q.where === 'partie' && this.dedans(r, q) && (q.on || now - q.left <= delai)); return !l.some((q) => !q.bot) || (!!(r.loin ? r.loin.mj : r.game!.mj) && !l.some((q) => !q.mj)); };
  /** On ferme une partie vide : chacun garde ce qu'il y a gagné, et les absents rendent leur place, sinon le salon les attendrait pour relancer */
  private ferme(r: Room): void { const salle = r.seats.filter((s) => s.where === 'salon' && s.on); this.finish(r); for (const s of salle) this.tell(s.uid, { t: 'info', m: 'Plus personne dans la partie : elle est terminée.' }); for (const s of [...r.seats]) if (!s.bot && !s.on) this.leave(s.uid, false); }
  join(uid: number, code: string): string | null {
    const r = this.rooms.get(code.toUpperCase()), cur = this.seat(uid); if (!r) return 'Ce salon n’existe plus.'; if (cur?.[0] === r) return null; if (r.banned.includes(uid)) return 'Tu as été exclu de ce salon. Il faut une nouvelle invitation.'; if (r.seats.some((s) => s.host && this.mod.fache(uid, s.uid))) return 'Ce salon ne te laisse pas entrer.'; const spec = this.joueurs(r).length >= this.table(r); if (spec && r.seats.filter((s) => s.spec).length >= MAX_SPECTATEURS) return `Ce salon est complet : ${this.table(r)} joueurs et ${MAX_SPECTATEURS} spectateurs.`; this.leave(uid, false); this.enter(r, uid, spec); if (spec) this.tell(uid, { t: 'info', m: 'Toutes les places sont prises : tu regardes. Si une place se libère avant la partie, tu pourras la prendre.' }); return null;
  }
  // ---------- « Trouver un salon »
  /** Les salons ouverts, vus par ce joueur : d'abord ceux où il peut entrer et qui attendent du monde */
  liste(uid: number): Salon[] {
    const zs = this.store.zones(uid), out: Salon[] = []; for (const r of this.rooms.values()) {
      if (!r.porte || r.seats.some((s) => s.uid === uid || (s.host && this.mod.fache(uid, s.uid)))) continue; const la = r.seats.filter((s) => !s.bot && s.on); if (!la.length || (!this.joue(r) && la.every((s) => s.abs))) continue; const J = this.joueurs(r), S = r.seats.length - J.length, { region } = this.acces(r);
      out.push({ no: r.no!, hote: (la.find((s) => s.host) ?? la[0]).name, region, cran: this.crans(r).cran, maudit: !!r.maudit && !J.some((s) => s.mj), contre: J.some((s) => s.mj), ...(r.bat ? { bat: this.table(r) } : {}), n: J.length, spec: S, team: this.heros(r).flatMap((s) => s.team), t: this.joue(r) ? Math.floor(this.duree(r)!) : null, cle: r.porte === 'mdp', ...(r.banned.includes(uid) ? { non: 'exclu' as const } : J.length >= this.table(r) && S >= MAX_SPECTATEURS ? { non: 'plein' as const } : !r.tous && !r.bat && !zs.includes(region) ? { non: 'zone' as const } : {}) });
    }
    const rang = (s: Salon) => (s.non ? 4 : 0) + (s.t !== null ? 2 : 0) + (s.n >= (s.bat ?? MAX_PLAYERS) ? 1 : 0); return out.sort((a, b) => rang(a) - rang(b) || b.n - a.n).slice(0, LISTE);
  }
  /** Entrer dans un salon de la liste. Rend la raison du refus, ou rien. */
  pousse(uid: number, no: string, mdp: string): string | null {
    const r = [...this.rooms.values()].find((q) => q.no === no && q.porte); if (!r) return 'Ce salon a fermé sa porte entre-temps.'; const { region } = this.acces(r); if (!r.banned.includes(uid) && !r.tous && !r.bat && !this.store.zones(uid).includes(region)) return `Ce salon attend des joueurs qui ont ouvert « ${REGIONS[region].nom} ».`;
    if (r.porte === 'mdp') { const now = Date.now(), e = this.rates.get(uid), n = e && now - e.at < 60_000 ? e.n : 0; if (n >= RATES) return 'Trop d’essais. Le portier fait une pause d’une minute.'; if (mdp.trim() !== r.mdp) { this.rates.set(uid, { n: n + 1, at: n ? e!.at : now }); return 'Ce n’est pas le mot de passe. Le portier a souri.'; } this.rates.delete(uid); }
    return this.join(uid, r.code);
  }
  private on(uid: number, m: Msg): void {
    if (m.t === 'ping') { this.tell(uid, { t: 'pong', c: m.c }); return; } const x = this.seat(uid); if (!x) { if (m.t === 'join') { const e = this.join(uid, String(m.code ?? '')); if (e) { this.tell(uid, { t: 'err', m: e }); this.create(uid); } } return; } const [r, s] = x, id = String(uid), g = this.joue(r), play = g && s.where === 'partie', B = r.bat, hoteB = !!B && s.host && !g;
    if (EN_JEU.has(m.t)) { if (!play) return; if (r.loin) this.tell(r.loin.hote, { t: 'h-de', p: r.loin.p, de: id, m }); else this.moteur.ordre(r, this.sieges(r), id, m); return; }
    switch (m.t) {
      case 'machine': this.machines.set(uid, { v: String(m.v).slice(0, 20), pc: m.pc === true, c: num(m.c) }); if (play && r.loin?.hote === 0) this.demenage(r, true); else if (r.seats.length > 1) this.push(r); return;
      case 'chez': { const q = r.seats.find((y) => y.uid === num(m.id)); if (!s.host || g || !this.chez || (num(m.id) && (!q || !this.apte(q)))) return; r.chez = q?.uid; break; }
      case 'h-oui': case 'h-non': case 'h-pong': case 'h-passe': case 'h-fin': this.hote(r, uid, m); return;
      case 'h-perdu': { const L = r.loin; if (play && L && !L.appel && L.hote !== uid) { L.appel = Date.now(); this.tell(L.hote, { t: 'h-ping', p: L.p }); } return; }
      case 'essai': if (!play || !this.admin(uid) || r.bt || r.loin?.bat) return; if (r.loin) this.tell(r.loin.hote, { t: 'h-essai', p: r.loin.p, de: id, k: String(m.k).slice(0, 40) }); else if (r.game) essaie(r.game, id, m.k); return; // pas dans EN_JEU : un invité ne peut pas l'envoyer droit à l'hôte, qui ne sait pas qui est admin
      case 'neuf': if (play && r.loin && r.loin.hote !== uid) this.tell(r.loin.hote, { t: 'h-neuf', p: r.loin.p, de: uid }); return; // il a raté une image, la suivante doit se lire toute seule
      case 'voie': case 'rtc': this.signal(r, uid, m); return;
      case 'quit': if (play) { this.la(r, id, false); s.where = 'salon'; if (r.pause === id) r.pause = undefined; if (this.vide(r)) this.ferme(r); else if (r.loin?.hote === uid) this.demenage(r); this.push(r); } return;
      case 'back': if (g && s.where === 'salon') { if (m.jouer === true && !this.dedans(r, s)) { const e = this.prendPlace(r, s, num(m.c)); if (e) { this.tell(uid, { t: 'err', m: e }); return; } } if (!this.dedans(r, s) && r.seats.filter((q) => q.where === 'partie' && !this.dedans(r, q)).length >= MAX_SPECTATEURS) { this.tell(uid, { t: 'err', m: 'Il y a déjà 4 spectateurs.' }); return; } s.where = 'partie'; this.la(r, id, true); r.ev[uid] = []; if (r.evb) delete r.evb[uid]; this.entre(r, uid); this.push(r); } return;
      case 'join': { const e = this.join(uid, String(m.code ?? '')); if (e) this.tell(uid, { t: 'err', m: e }); return; } case 'leave': this.leave(uid); return;
      case 'liste': { const now = Date.now(); if (now - (this.demandes.get(uid) ?? 0) < 600) return; this.demandes.set(uid, now); this.tell(uid, { t: 'liste', l: this.liste(uid) }); return; }
      case 'entre': { const e = play ? 'Finis d’abord ta partie.' : this.pousse(uid, String(m.no ?? ''), String(m.mdp ?? '')); this.tell(uid, e ? { t: 'refus', m: e } : { t: 'entre' }); return; }
      case 'porte': { if (!s.host) return; const v = m.v === 'ouvert' || m.v === 'mdp' ? m.v : undefined, mdp = String(m.mdp ?? '').trim().slice(0, MDP_MAX); if (v === 'mdp' && !mdp) { this.tell(uid, { t: 'err', m: 'Il faut un mot de passe. Même « patate ».' }); return; } r.porte = v; r.mdp = v === 'mdp' ? mdp : undefined; r.tous = m.tous === true; if (v) r.no ??= token().slice(0, 12); break; }
      case 'seul': s.abs = m.v === true ? true : undefined; if (r.seats.length > 1) this.push(r); return;
      case 'ready': s.ready = !!m.v && !s.spec; break;
      case 'spec': { if (g || !!m.v === !!s.spec) return; const non = m.v ? this.joueurs(r).filter((q) => !q.bot).length < 2 ? 'Il faut au moins un joueur à table.' : r.seats.filter((q) => q.spec).length >= MAX_SPECTATEURS ? 'Il y a déjà 4 spectateurs.' : '' : this.joueurs(r).length >= this.table(r) ? 'Toutes les places sont prises.' : ''; if (non) { this.tell(uid, { t: 'err', m: non }); return; } s.ready = false; s.mj = undefined; s.spec = m.v ? true : undefined; if (this.joueurs(r).length === 1) this.joueurs(r)[0].mj = undefined; /* le Maître n'a plus personne en face : il rend l'encrier */ this.fit(r, m.v ? undefined : uid); break; }
      case 'role': { if (g) return; if (!m.v) { s.mj = undefined; this.fit(r); break; } const non = !this.store.user(uid)?.maitres && !this.admin(uid) ? 'Bats d’abord le Maître du Donjon une fois. Il ne prête pas sa chaise aux inconnus.' : s.spec ? 'Prends d’abord une place de joueur.' : r.seats.some((q) => q.mj && q !== s) ? `${r.seats.find((q) => q.mj)!.name} tient déjà l’encrier.` : ''; if (non) { this.tell(uid, { t: 'err', m: non }); return; } if (B && !s.host) return; r.bat = undefined; s.mj = true; this.fit(r); break; }
      // ---------- « Bataille de château »
      case 'bat': { // l'hôte ouvre la bataille, en change les réglages, ou revient à l'aventure
        if (!s.host || g) return; if (m.v === false) { r.bat = undefined; this.fit(r); break; } const nB = m.n === 3 ? 3 : m.n === 2 ? 2 : B?.n ?? 2, neuf = B ?? neufB(), J = this.joueurs(r).filter((q) => !q.bot); if (J.length > placesB({ ...neuf, n: nB })) { this.tell(uid, { t: 'err', m: `Trois châteaux, ${placesB({ ...neuf, n: nB })} joueurs au plus.` }); return; }
        r.bat = neuf; neuf.n = nB; if ([0, 1, 2].includes(num(m.niv)) && m.niv !== undefined) neuf.niv = num(m.niv) as NiveauB; if (!B) { r.seats = r.seats.filter((q) => !q.bot); for (const q of r.seats) q.mj = undefined; } this.fit(r); if (!B) remplit(neuf); break;
      }
      case 'camp': { if (!B || g || s.spec) return; const non = change(B, uid, num(m.c)); if (non) { this.tell(uid, { t: 'err', m: non }); return; } break; }
      case 'botb': { if (!hoteB) return; if (m.c === undefined) remplit(B!); else { const non = ajoute(B!, num(m.c)); if (non) { this.tell(uid, { t: 'err', m: non }); return; } } break; }
      case 'botx': { if (!hoteB) return; B!.bots = B!.bots.filter((q) => q.id !== num(m.id)); this.fit(r); break; }
      case 'boteq': { if (!hoteB) return; habille(B!, num(m.id), m.team, this.store.heroes(uid).map((h) => h.hero)); break; }
      case 'team': { const own = this.store.heroes(uid).map((h) => h.hero), t = [...new Set(Array.isArray(m.team) ? m.team as HeroId[] : [])].filter((h) => own.includes(h)), others = r.seats.reduce((a, q) => a + (q === s || q.mj || s.mj || q.spec ? 0 : q.bot ? 1 : q.team.length), 0), n = Math.max(1, this.heros(r).length), max = B ? 3 : Math.max(1, this.joueurs(r).length === 1 ? Math.min(MAX_SOLO, this.store.user(uid)!.slots) : Math.min(herosMax(n), tableMax(n) - others)); if (s.spec || !t.length) { this.push(r); return; } if (t.length > max) t.splice(0, t.length - max); /* plus de place : le dernier choisi remplace le premier */ s.team = t; this.fit(r); const st = { ...this.store.profile(uid).settings, team: t }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'region': { const k = REGION_IDS.find((q) => q === m.r); if (!s.host || !k || g) return; if (!this.acces(r).zones.includes(k)) { this.tell(uid, { t: 'err', m: CLES[k]?.texte ?? 'Cette zone est encore fermée.' }); return; } r.region = k; const st = { ...this.store.profile(uid).settings, region: k }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'maudit': { if (!s.host || g) return; r.maudit = m.v === true; const st = { ...this.store.profile(uid).settings, maudit: r.maudit }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'cran': { const v = Math.floor(num(m.v)); if (!s.host || g || v < 0 || v > this.crans(r).cranMax) return; r.cran = v; const st = { ...this.store.profile(uid).settings, cran: v }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'bot': { if (!s.host || !this.admin(uid) || g || B) return; const mj = m.mj === true, non = this.joueurs(r).length >= MAX_PLAYERS ? 'Toutes les places sont prises.' : mj && r.seats.some((q) => q.mj) ? `${r.seats.find((q) => q.mj)!.name} tient déjà l’encrier.` : !mj && this.heros(r).filter((q) => q.bot).length >= ROBOTS.length ? 'Il n’y a plus de robot en réserve.' : ''; if (non) { this.tell(uid, { t: 'err', m: non }); return; } this.assieds(r, mj); break; }
      case 'kick': { const q = r.seats.find((y) => y.uid === num(m.id)); if (!s.host || !q || q === s) return; if (q.bot) { if (g) return; r.seats.splice(r.seats.indexOf(q), 1); if (this.joueurs(r).length === 1) this.joueurs(r)[0].mj = undefined; this.fit(r); break; } r.banned.push(q.uid); this.leave(q.uid, false); this.create(q.uid); this.tell(q.uid, { t: 'exclu', by: s.name }); return; }
      case 'host': { const q = r.seats.find((y) => y.uid === num(m.id)); if (!s.host || !q || q.bot) return; q.host = !q.host || q === s; break; }
      case 'chat': { const t = String(m.m ?? '').trim().slice(0, 200); if (!t) return; const mu = this.mod.muet(uid); if (mu) { this.tell(uid, { t: 'err', m: `Ta discussion est coupée ${jusqua(mu)}.` }); return; } r.chat.push({ u: uid, n: s.name, m: poli(t) }); if (r.chat.length > 40) r.chat.shift(); break; }
      case 'invite': { const to = num(m.id), ok = this.store.db.prepare('SELECT 1 FROM friends WHERE ok=1 AND ((a=? AND b=?) OR (a=? AND b=?))').get(uid, to, to, uid); if (!ok || this.mod.fache(uid, to) || r.seats.some((q) => q.uid === to)) return; r.banned = r.banned.filter((b) => b !== to); (r.inv ??= {})[to] = { par: uid, at: Date.now() }; this.tell(to, { t: 'invitation', from: s.name, code: r.code }); break; }
      case 'non': { const q = this.rooms.get(String(m.code ?? '')), i = q?.inv?.[uid]; if (!q || !i) return; delete q.inv![uid]; this.tell(i.par, { t: 'info', m: `${s.name} a répondu : plus tard.` }); this.push(q); return; }
      case 'start': this.start(r, s, num(m.at), String(m.mal ?? '')); return;
      default: return;
    }
    this.push(r);
  }
  private start(r: Room, s: Seat, at: number, mal = ''): void {
    const err = (m: string) => this.tell(s.uid, { t: 'err', m }); if (!s.host) return err('Seul un hôte peut lancer la partie.'); if (this.joue(r)) return err('Une partie est déjà en cours.'); if (r.bat) return this.bataille(r, s, r.bat, err);
    const M = r.seats.find((q) => q.mj), equipes = this.heros(r); if (M && !equipes.length) return err('Il faut au moins un ami en face.'); if (!M && r.seats.some((q) => q.bot)) return err('Les robots ne jouent que « Contre le Maître ». Prends l’encrier, ou confie-le à l’un d’eux.'); const region = this.acces(r).region, seed = graineDe(region, Math.random() * 2 ** 31), from = this.admin(s.uid) ? Math.max(0, Math.min(1500, at)) : 0;
    // une malédiction au hasard si l'hôte l'a demandée ; l'administrateur peut choisir laquelle
    const forcee = this.admin(s.uid) ? MAL_IDS.find((k) => k === mal) : undefined, sort: MalId | null = !r.maudit || M ? null : forcee ?? MAL_IDS[Math.floor(Math.random() * MAL_IDS.length)];
    const { cran } = this.crans(r); r.pause = undefined; if (r.seats.length === 1) { this.tell(s.uid, { t: 'solo', mal: sort, cran, seed, run: this.store.startRun(s.uid, true, cran, region), setup: this.store.setup(s.uid, s.team), at: from, tombes: this.store.tombes([s.uid], region) }); return; }
    const wait = this.joueurs(r).find((q) => q !== s && (!q.ready || !q.on)); if (wait) return err(`${wait.name} n’est pas prêt.`);
    const guide = this.guide(r);
    this.lance(r, { k: 'aventure', seed, setups: equipes.map((q) => q.bot ? equipeRobot(q.uid, q.name, q.team) : { ...this.store.setup(q.uid, q.team), ...(guide ? { guide } : {}) }), from, mal: sort, cran, amis: M ? [] : this.store.tombes(equipes.map((q) => q.uid), region), ...(M ? { mj: { id: String(M.uid), name: M.name, tenue: this.tenue(M), on: !M.bot } } : {}), mn: minuteParis(new Date()) }, (q) => q !== M && !q.bot && !q.spec ? this.store.startRun(q.uid, false, cran, region) : null);
  }
  /** La partie commence : chez un joueur si on peut, ici sinon. `run` : la ligne de compte de chacun. */
  private lance(r: Room, d: Depart, run: (s: Seat) => string | null): void {
    r.ev = {}; r.runs = {}; r.pause = undefined; r.game = null; r.bt = null; r.loin = null; for (const q of r.seats) { q.where = 'partie'; q.ready = !!q.bot; const id = run(q); if (id) r.runs[q.uid] = id; }
    const h = this.choisit(r); if (h) this.confie(r, d, h); else this.ici(r, demarre(d)); for (const q of r.seats) if (!q.bot) this.entre(r, q.uid); this.push(r);
  }
  private ici(r: Room, e: EnJeu): void { r.loin = null; Object.assign(r, { evb: undefined, niv: undefined, pause: undefined }, e); for (const s of r.seats) if (!s.bot && (!s.on || s.where !== 'partie')) this.la(r, String(s.uid), false); }

  // ---------- les parties hébergées par un joueur
  /** Cet appareil peut faire tourner la partie : il a notre version, et sa liaison tient */
  private apte = (s: Seat): boolean => !s.bot && s.on && this.machines.get(s.uid)?.v === VERSION;
  /** Chez qui jouer : celui qu'un hôte a choisi, puis un ordinateur plutôt qu'un téléphone, un joueur plutôt qu'un spectateur, l'hôte du salon plutôt qu'un autre */
  private choisit(r: Room, sauf?: number): number | undefined {
    if (!this.chez) return undefined; const note = (s: Seat) => { const m = this.machines.get(s.uid)!; return (r.chez === s.uid ? 1000 : 0) + (m.pc ? 100 : 0) + (s.spec ? 0 : 50) + (s.host ? 20 : 0) + Math.min(16, m.c); };
    return r.seats.filter((s) => s.uid !== sauf && this.apte(s) && (!this.joue(r) || s.where === 'partie')).sort((a, b) => note(b) - note(a))[0]?.uid;
  }
  private heberge = (uid: number): boolean => { const x = this.seat(uid); return x?.[0].loin?.hote === uid; };
  private confie(r: Room, d: Depart, h: number): void {
    const la: Record<string, number> = {}; for (const q of d.k === 'bataille' ? d.equipes.flat() : d.setups) la[q.id] = q.heroes.length;
    r.loin = { p: token().slice(0, 12), n: 1, hote: h, seed: d.k === 'bataille' ? d.graine : d.seed, ...(d.k === 'bataille' ? { bat: true } : {}), la, ...(d.k === 'aventure' && d.mj ? { mj: d.mj.id } : {}), depart: d, debut: Date.now(), t: d.k === 'aventure' ? d.from : 0, vu: Date.now() }; this.remet(r);
  }
  /** Donne la partie à son hôte : du début, ou là où elle en était */
  private remet(r: Room): void { const L = r.loin!; L.muet = L.appel = L.retour = undefined; L.vu = Date.now(); this.tell(L.hote, { t: 'heberge', p: L.p, n: L.n, l: this.sieges(r), ...(L.etat ? { suite: 1 } : { depart: L.depart }) }); if (L.etat) this.octets(L.hote, 2, Buffer.from(L.etat, 'base64')); }
  /** L'hôte est parti, ou il passe la main : la partie reprend chez quelqu'un d'autre, et ici s'il n'y a personne */
  private demenage(r: Room, reste = false): void {
    const L = r.loin; if (!L) return; const vieux = L.hote; if (!r.seats.some((s) => !s.bot && s.on && s.where === 'partie')) { this.tell(vieux, { t: 'h-stop', p: L.p, n: L.n }); L.n++; L.hote = 0; L.muet ??= Date.now(); return; } /* ceux qui restent sont tous absents : elle les attend, sans tourner */ const h = this.choisit(r, vieux) ?? (reste ? this.choisit(r) : undefined); if (h !== vieux && vieux) this.tell(vieux, { t: 'h-stop', p: L.p, n: L.n }); L.n++;
    if (h) { L.hote = h; this.remet(r); } else { const e = this.relis(L) ?? demarre(L.depart); this.log(`partie ${r.code} reprise par le serveur`); this.ici(r, e); }
    for (const s of r.seats) if (!s.bot && s.where === 'partie') this.entre(r, s.uid); this.push(r);
  }
  private relis = (L: Loin): EnJeu | null => { if (!L.etat) return null; try { return relit(zlib.inflateRawSync(Buffer.from(L.etat, 'base64'), { maxOutputLength: 16e6 }).toString('utf8')); } catch (e) { this.log(`partie illisible : ${String(e)}`); return null; } };
  /** Une fois par seconde : l'hôte d'une partie est-il toujours là ? Seul, il a une minute pour revenir ; attendu par d'autres, cinq secondes. */
  private veille(): void {
    const now = Date.now(); for (const r of this.rooms.values()) { const L = r.loin; if (!L) continue; const attendu = r.seats.some((s) => !s.bot && s.uid !== L.hote && s.on && s.where === 'partie');
      if (L.hote || !attendu) L.retour = undefined; else L.retour ??= now; // `machine` la relance tout de suite ; sans nouvelle de son appareil, c'est au serveur
      if ((L.muet && attendu && (L.hote ? now - L.muet > ABSENT : now - L.retour! > SANS_REPONSE)) || (L.appel && now - L.appel > SANS_REPONSE)) { try { this.demenage(r); } catch (e) { this.log(`partie ${r.code} perdue : ${String(e)}`); this.finish(r); } } }
  }
  /** Ce que dit l'appareil qui héberge. Un ancien hôte n'a plus la parole. */
  private hote(r: Room, uid: number, m: Msg): void {
    const L = r.loin; if (!L || L.hote !== uid || m.p !== L.p || (m.n !== undefined && m.n !== L.n)) { if (m.t === 'h-oui') { this.tell(uid, { t: 'h-stop', p: m.p, n: m.n }); const s = r.seats.find((q) => q.uid === uid); if (s && this.joue(r) && s.where === 'partie') this.entre(r, uid); } else if (m.t === 'h-fin') this.tell(uid, { t: 'h-recu', p: m.p }); return; }
    if (m.t === 'h-pong') { L.appel = undefined; return; }
    if (m.t === 'h-oui') { L.muet = L.appel = undefined; L.vu = Date.now(); this.push(r); return; }
    if (m.t === 'h-non') { this.demenage(r, m.vide === true); return; } // `vide` : la page s'est rechargée, il peut la reprendre lui-même
    if (m.t === 'h-passe') { if (this.choisit(r, uid)) this.demenage(r); return; }
    const S = soldeSur(m.solde, L, (id) => r.runs[id] ? this.store.run(r.runs[id]) : undefined); this.tell(uid, { t: 'h-recu', p: L.p }); if (!S) { this.log(`bilan illisible, partie ${r.code}`); this.finish(r); return; } this.conclut(r, S);
  }
  /** Des octets : 1, une image pour un joueur, qu'on passe sans l'ouvrir ; 2, la partie entière, qu'on garde */
  private paquet(uid: number, b: Buffer): void {
    const x = this.seat(uid), L = x?.[0].loin; if (!x || !L || L.hote !== uid || b.length < 6) return; const [r] = x; L.muet = undefined;
    if (b[0] === 1) { const a = b.readUInt32LE(1); if (r.seats.some((s) => s.uid === a && s.where === 'partie')) this.octets(a, 1, b.subarray(5), true); }
    else if (b[0] === 2 && b.length < 1.5e6) { L.t = Math.max(0, b.readUInt32LE(1) / 10); L.vu = Date.now(); L.etat = b.subarray(5).toString('base64'); }
  }
  private octets(uid: number, k: number, b: Buffer, saute = false): void { const w = this.socks.get(uid); if (!w || w.readyState !== 1 || (saute && w.bufferedAmount > RETARD * 4)) return; w.send(Buffer.concat([Buffer.from([k]), b]), { binary: true, compress: false }); }
  /** Une liaison directe entre deux joueurs montre à chacun l'adresse internet de l'autre : jamais dans un salon ouvert à tous, ni si l'un des deux l'a refusée */
  private direct(r: Room, uid: number): boolean { const L = r.loin, veut = (u: number) => (this.store.profile(u).settings as { direct?: boolean }).direct !== false; return !!L && L.hote !== uid && r.porte !== 'ouvert' && !this.mod.fache(uid, L.hote) && veut(uid) && veut(L.hote); }
  /** Les joueurs se mettent d'accord pour se parler directement. Rien d'autre ne passe par là. */
  private signal(r: Room, uid: number, m: Msg): void {
    const L = r.loin, a = num(m.a); if (!L || m.p !== L.p || (uid !== L.hote && a !== L.hote) || a === uid || !r.seats.some((q) => q.uid === a && q.where === 'partie')) return;
    if (m.t === 'voie') { this.tell(a, { t: 'voie', p: L.p, de: uid }); return; } // « repassons par le serveur »
    if (this.direct(r, uid === L.hote ? a : uid)) this.tell(a, { t: 'rtc', p: L.p, de: uid, d: m.d });
  }

  // ---------- rejoindre une partie en cours
  /** Combien de héros ce joueur peut amener maintenant. 0 : il ne peut que regarder. */
  private placeLibre(r: Room, s: Seat): number {
    if (!this.joue(r) || s.bot || s.mj || this.dedans(r, s)) return 0; const L = r.loin, B = r.bt;
    if (r.bat) return (L ? Object.keys(L.la) : B!.g.flatMap((g) => g.players.map((p) => p.id))).some(estRobot) ? 1 : 0;
    const l = L ? Object.values(L.la) : r.game!.players.map((p) => p.heroes.length); return l.length >= MAX_PLAYERS ? 0 : Math.max(0, Math.min(herosMax(l.length + 1), MAX_HEROES - l.reduce((a, n) => a + n, 0)));
  }
  /** Il s'assoit à la partie en cours. Rend la raison du refus, ou rien. */
  private prendPlace(r: Room, s: Seat, c: number): string | null {
    const n = this.placeLibre(r, s); if (!n) return r.bat ? 'Aucun robot ne veut céder sa place.' : 'Les huit héros sont déjà en route. Tu peux regarder.'; if (s.spec && this.joueurs(r).length >= this.table(r)) return 'Toutes les places sont prises.';
    const team = s.team.length ? s.team : this.store.heroes(s.uid).map((h) => h.hero), zones = this.acces(r), setup: PlayerSetup = { ...this.store.setup(s.uid, team.slice(0, r.bat ? 1 : n)), contrats: undefined, ...(this.guide(r) ? { guide: true } : {}) }, id = String(s.uid), L = r.loin;
    if (L) { if (L.bat) { const q = this.releve(L, r, c); if (!q) return 'Aucun robot ne veut céder sa place.'; L.la[id] = L.la[q]; delete L.la[q]; } else L.la[id] = setup.heroes.length; this.tell(L.hote, { t: 'h-entre', p: L.p, setup, c }); } else if (!this.moteur.rejoint(r, setup, c)) return 'La partie vient de finir.';
    s.spec = undefined; if (!s.team.length) s.team = setup.heroes.map((h) => h.id); const { cran } = this.crans(r); r.runs[s.uid] = this.store.startRun(s.uid, false, r.bat ? 0 : cran, r.bat ? 'bataille' : zones.region); return null;
  }
  /** Le robot qui cède sa place, dans ce château d'abord : le même choix que chez l'hôte */
  private releve(L: Loin, r: Room, c: number): string | null { const l = (r.bat?.bots ?? []).filter((q) => L.la[String(q.id)] !== undefined); return String((l.find((q) => q.c === c) ?? l[0])?.id ?? '') || null; }
  /** « Bataille de château » : seul, tout est calculé sur l'appareil du joueur ; à plusieurs, ici */
  private bataille(r: Room, s: Seat, B: ReglageB, err: (m: string) => void): void {
    this.fit(r); const J = this.joueurs(r), wait = J.find((q) => q !== s && (!q.ready || !q.on)), v = videB(B); if (wait) return err(`${wait.name} n’est pas prêt.`); if (v >= 0) return err(`${nomB(v)} n’a personne. Ajoute un robot.`);
    const equipes = equipesB(B, J.map((q) => ({ uid: q.uid, setup: (n) => this.store.setup(q.uid, q.team.slice(0, n)) }))), graine = Math.floor(Math.random() * 1e6);
    if (r.seats.length === 1) { this.tell(s.uid, { t: 'bat', run: this.store.startRun(s.uid, true, 0, 'bataille'), c: camp(B, s.uid), niv: B.niv, graine, equipes }); return; }
    this.lance(r, { k: 'bataille', equipes, niv: B.niv, graine, absents: J.filter((q) => !q.on).map((q) => String(q.uid)) }, (q) => q.spec ? null : this.store.startRun(q.uid, false, 0, 'bataille'));
  }
  private play(r: Room, dt: number): void { if (r.game && this.moteur.avance(r, this.sieges(r), dt)) this.finish(r); }
  /** La partie est finie, ou personne ne la joue plus. Hébergée ailleurs, on compte ce qu'on en a gardé. */
  private finish(r: Room): void { const L = r.loin; if (!L && !r.game) return; this.conclut(r, solde(L ? this.relis(L) ?? demarre(L.depart) : r)); if (L) this.tell(L.hote, { t: 'h-stop', p: L.p, n: L.n }); }
  /** Chacun reçoit son dû et sa page de fin. Dans une bataille : ni objets, ni record. Avec un robot en face, l'or et les objets restent, les victoires ne comptent pas. */
  private conclut(r: Room, S: Solde): void {
    const region = r.loin?.depart.k === 'aventure' ? regionDe(r.loin.seed) : r.game && !r.bt ? regionDe(r.game.seed) : 'plaine', { all, mj, bat } = S; r.game = null; r.bt = null; r.evb = undefined; r.pause = undefined; r.loin = null;
    const essai = [...all.map((p) => p.id), mj?.id ?? 0].some(estRobot), qui = all.map((x) => Number(x.id)), partie = r.runs[all[0]?.id] ?? '', venges = S.venges.length ? this.store.venge(S.venges, qui, all.map((x) => x.name).join(', ').replace(/, ([^,]*)$/, ' et $1'), S.t) : [];
    for (const x of all) { const u = Number(x.id); if (!r.runs[x.id]) continue; this.store.endRun(r.runs[x.id], u, x); if (bat) continue; if (!mj) this.store.enterre(u, partie, region, x); else if (mj.gagne === 'heros' && !essai) this.store.compte(u, 'mjh'); }
    if (mj && !estRobot(mj.id)) { const u = Number(mj.id); this.store.pourboire(u, mj.or); if (mj.gagne && !essai) this.store.compte(u, mj.gagne === 'maitre' ? 'mjm' : 'mjd'); if (!r.seats.some((s) => s.uid === u)) this.tell(u, { t: 'profil', note: `Partie finie : +${mj.or} or.` }); } for (const v of venges) this.tell(v.user, { t: 'profil' });
    for (const s of r.seats) {
      const id = String(s.uid), c = bat ? Math.max(0, bat.camps.findIndex((l) => l.some((x) => x.id === id))) : 0, l = bat ? [...bat.camps[c]].sort((a, z) => Number(z.id === id) - Number(a.id === id)) : all, la = l.some((x) => x.id === id) || mj?.id === id, m = { r: l, ...(bat ? { bat } : {}) };
      if (s.where !== 'partie') this.tell(s.uid, { t: 'profil' }); else if (!la) this.tell(s.uid, { t: 'fin', ...m, spec: 1 }); else if (s.on) this.tell(s.uid, { t: 'fin', ...m }); else { this.restes.set(s.uid, { ...m, at: Date.now() }); s.left = Date.now(); } s.where = 'salon'; s.ready = !!s.bot;
    }
    for (const x of all) if (r.runs[x.id] && !r.seats.some((s) => s.uid === Number(x.id))) this.tell(Number(x.id), { t: 'profil', note: `Partie finie : +${x.gold} or.` }); this.compteParties(S); this.fit(r); this.push(r);
  }
  /** Une partie de plus à plusieurs, ou autour du paravent : pour les badges. Il faut deux vraies personnes, et une minute. */
  private compteParties(S: Solde): void { const l = [...S.all.map((x) => x.id), ...(S.mj ? [S.mj.id] : [])].filter((k) => !estRobot(k)).map(Number); if (l.length > 1 && S.t >= PARTIE_MIN) for (const u of l) { this.store.compte(u, 'multi'); if (S.mj) this.store.compte(u, 'mjp'); this.store.decore(u); } }
  private clean(): void { const now = Date.now(); for (const [k, v] of this.restes) if (now - v.at > 20 * 60_000) this.restes.delete(k); for (const [k, v] of this.rates) if (now - v.at > 60_000) this.rates.delete(k); for (const [k, v] of this.demandes) if (now - v > 60_000) this.demandes.delete(k); for (const r of [...this.rooms.values()]) { if (this.vide(r)) this.ferme(r); if (this.joue(r)) continue; for (const s of [...r.seats]) if (!s.on && now - s.left > (r.seats.length > 1 ? 120_000 : 600_000)) this.leave(s.uid, false); } }
  /** Redémarrage du serveur : les parties en cours reprennent */
  save(): void { if (!this.file) return; fs.writeFileSync(this.file, JSON.stringify({ at: Date.now(), rooms: [...this.rooms.values()].filter((r) => r.seats.length > 1 || this.joue(r) || r.porte).map((r) => r.bt ? { ...r, game: null, evb: undefined } : r) }), { mode: 0o600 }); }
  private restore(): void { if (!this.file || !fs.existsSync(this.file)) return; try { const d = JSON.parse(fs.readFileSync(this.file, 'utf8')) as { at: number; rooms: Room[] }; if (Date.now() - d.at < 10 * 60_000) for (const r of d.rooms) { for (const s of r.seats) if (!s.bot) { s.on = false; s.left = Date.now(); this.at.set(s.uid, r.code); } if (r.bt && r.bt.v === 1) { repriseB(r.bt).g.forEach(reprise); r.game = r.bt.g[0]; } else r.bt = null; r.pause = undefined; r.niv ??= r.bat?.niv; if (r.loin) { r.loin.muet = Date.now(); r.loin.appel = undefined; } if (r.game && r.game.v !== 1) r.game = null; if (r.game) reprise(r.game); this.rooms.set(r.code, r); } } catch (e) { this.log(`reprise impossible : ${String(e)}`); } fs.rmSync(this.file, { force: true }); }
}
