// Salons et parties à plusieurs. Le serveur calcule la partie et envoie 15 instantanés par seconde.
import fs from 'node:fs';
import type { WebSocket } from 'ws';
import { minuteParis, CLES, DT, MAX_CRAN, HERO_IDS, MAL_IDS, REGION_IDS, graineDe, regionDe, MJ_REGIONS, joueCarte, orMaitre, ouvreTable, type CarteId, type RegionId, type MalId, MAX_HEROES, MAX_PLAYERS, VERSION, abandon, choose, newGame, reroll, results, setInput, setOnline, snapshot, step, tap, vote, type Ev, type Game, type HeroId } from '@pw/engine';
import type { Store } from './db';
import { ROBOTS, ROBOT_MAITRE, equipeRobot, estRobot, robot } from './robots';
interface Seat { uid: number; name: string; on: boolean; ready: boolean; team: HeroId[]; host: boolean; where: 'salon' | 'partie'; left: number; /** Il joue le Maître du Donjon, contre les autres */ mj?: boolean; /** Robot d'essai, assis par l'administrateur : numéro négatif, pas de compte */ bot?: boolean }
interface Room { code: string; seats: Seat[]; chat: { n: string; m: string }[]; game: Game | null; runs: Record<string, string>; banned: number[]; clock: number; due: number; ev: Record<string, Ev[]>; born: number; /** Région choisie par l'hôte ; sans choix, la plaine */ region?: RegionId; /** L'hôte a coché la malédiction */ maudit?: boolean; /** Cran de difficulté choisi */ cran?: number }
type Msg = { t: string; [k: string]: unknown };
const ABC = 'BCDFGHJKLMNPQRSTVWXZ23456789', num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : 0;

export class Hub {
  socks = new Map<number, WebSocket>(); rooms = new Map<string, Room>(); private at = new Map<number, string>(); private timer: NodeJS.Timeout; private sweep: NodeJS.Timeout; private load = 0; private off = false; /** Résultats à remettre à ceux dont l'appareil dormait à la fin */ private restes = new Map<number, { r: ReturnType<typeof results>; at: number }>(); private pilotes = new WeakMap<Game, (() => void)[]>();
  constructor(private store: Store, private log: (m: string) => void, private file: string | null) { this.restore(); let last = performance.now(); this.timer = setInterval(() => { const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; for (const r of this.rooms.values()) if (r.game) try { this.play(r, dt); } catch (e) { this.log(`partie ${r.code} arrêtée : ${String(e)}`); r.game = null; r.seats.forEach((s) => { s.where = 'salon'; }); this.send(r, { t: 'err', m: 'La partie a planté. Le moine a fait une tache.' }); this.push(r); } this.load = this.load * .98 + (performance.now() - n) * .02; }, 33); this.sweep = setInterval(() => this.clean(), 5000); }
  stop(): void { this.off = true; clearInterval(this.timer); clearInterval(this.sweep); }
  online = (id: number) => this.socks.has(id);
  where = (id: number) => { const r = this.rooms.get(this.at.get(id) ?? ''); return r ? { code: r.code, n: r.seats.length, play: !!r.game } : null; };
  stats = () => ({ online: this.socks.size, games: [...this.rooms.values()].filter((r) => r.game).length, ms: Math.round(this.load * 100) / 100 });
  tell(id: number, m: Msg): void { const s = this.socks.get(id); if (s && s.readyState === 1) s.send(JSON.stringify(m)); }
  private send(r: Room, m: Msg): void { for (const s of r.seats) this.tell(s.uid, m); }
  private seat = (id: number): [Room, Seat] | null => { const r = this.rooms.get(this.at.get(id) ?? ''), s = r?.seats.find((x) => x.uid === id); return r && s ? [r, s] : null; };
  /** Ceux qui amènent des héros : tout le monde, sauf celui qui joue le Maître */
  private heros = (r: Room): Seat[] => r.seats.filter((s) => !s.mj);
  private admin = (uid: number): boolean => this.store.user(uid)?.role === 'admin';
  private la(g: Game, id: string, on: boolean): void { setOnline(g, id, on); if (g.mj?.id === id) { g.mj.on = on; g.mj.ix = g.mj.iy = 0; } }
  private entre(g: Game, uid: number): void { this.tell(uid, { t: 'partie', seed: g.seed, ...(g.mj?.id === String(uid) ? { mj: 1 } : {}) }); }
  /** On joue au cran choisi, si quelqu'un du salon l'a ouvert : un ami peut emmener les autres */
  private crans = (r: Room): { cran: number; cranMax: number } => { const cranMax = Math.max(0, ...r.seats.map((s) => this.store.cran(this.store.user(s.uid)))); return { cran: r.seats.some((s) => s.mj) ? 0 : Math.min(r.cran ?? 0, cranMax), cranMax }; };
  /** Régions ouvertes par un des hôtes : lui seul peut y emmener le salon. Et ceux qui n'y ont pas encore droit. */
  private acces = (r: Room): { region: RegionId; zones: RegionId[]; presse: string[] } => { const zs = new Map(r.seats.map((s) => [s.uid, this.store.zones(s.uid)])), mj = r.seats.some((s) => s.mj), zones = REGION_IDS.filter((k) => (!mj || MJ_REGIONS.includes(k)) && r.seats.some((s) => s.host && zs.get(s.uid)!.includes(k))), region = r.region && zones.includes(r.region) ? r.region : 'plaine'; return { region, zones, presse: this.heros(r).filter((s) => !s.bot && !zs.get(s.uid)!.includes(region)).map((s) => s.name) }; };
  private push(r: Room): void { const C = { ...this.crans(r), ...this.acces(r) }; for (const s of r.seats) this.tell(s.uid, { t: 'salon', room: { code: r.code, play: !!r.game, maudit: !!r.maudit && !r.seats.some((q) => q.mj), ...C, inside: !!r.game?.players.some((p) => p.id === String(s.uid)) || r.game?.mj?.id === String(s.uid), chat: r.chat, seats: r.seats.map((q) => ({ id: q.uid, name: q.name, on: q.on, ready: q.ready, team: q.team, epi: this.store.heroes(q.uid).filter((h) => h.epi && h.tenue && q.team.includes(h.hero)).map((h) => h.hero), host: q.host, where: q.where, ...(q.mj ? { mj: true } : {}), ...(q.bot ? { bot: true } : {}), taverne: this.store.user(q.uid)?.taverne ?? 0 })) } }); }
  /** Le compte a changé ailleurs (taverne) : le salon suit */
  refresh(id: number): void { const x = this.seat(id); if (x) { this.fit(x[0]); this.push(x[0]); } }

  open(uid: number, ws: WebSocket): void {
    const old = this.socks.get(uid); if (old && old !== ws) { try { old.send(JSON.stringify({ t: 'remplace' })); old.close(4001); } catch { /* déjà fermée */ } }
    this.socks.set(uid, ws); this.tell(uid, { t: 'salut', v: VERSION }); const x = this.seat(uid);
    if (x) { x[1].on = true; x[1].left = 0; if (x[0].game && x[1].where === 'partie') { this.la(x[0].game, String(uid), true); this.entre(x[0].game, uid); } this.push(x[0]); } else this.create(uid);
    const fin = this.restes.get(uid); if (fin) { this.restes.delete(uid); if (Date.now() - fin.at < 20 * 60_000) this.tell(uid, { t: 'fin', r: fin.r }); }
    this.friends(uid);
    let n = 0, t0 = Date.now(); // au plus 120 messages par seconde et par joueur
    ws.on('message', (d) => { const now = Date.now(); if (now - t0 > 1000) { t0 = now; n = 0; } if (++n > 120) return; try { const m = JSON.parse(String(d)) as Msg; if (m && typeof m.t === 'string') this.on(uid, m); } catch (e) { this.log(`message refusé : ${String(e)}`); } });
    ws.on('close', () => { if (this.off || this.socks.get(uid) !== ws) return; this.socks.delete(uid); const y = this.seat(uid); if (y) { y[1].on = false; y[1].left = Date.now(); if (y[0].game) this.la(y[0].game, String(uid), false); this.push(y[0]); } this.friends(uid); });
  }
  private friends(uid: number): void { for (const f of this.store.db.prepare('SELECT CASE WHEN a=? THEN b ELSE a END f FROM friends WHERE ok=1 AND (a=? OR b=?)').all(uid, uid, uid) as { f: number }[]) this.tell(f.f, { t: 'amis' }); }
  private create(uid: number): Room { let code = ''; do code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); while (this.rooms.has(code)); const r: Room = { code, seats: [], chat: [], game: null, runs: {}, banned: [], clock: 0, due: 0, ev: {}, born: Date.now() }; this.rooms.set(code, r); this.enter(r, uid); return r; }
  private enter(r: Room, uid: number): void {
    const u = this.store.user(uid)!, own = this.store.heroes(uid).map((h) => h.hero), want = (this.store.profile(uid).settings.team as HeroId[] | undefined ?? []).filter((h) => own.includes(h)), team = [...new Set([...want, ...HERO_IDS.filter((h) => own.includes(h))])].slice(0, Math.max(1, Math.min(want.length || 2, 6)));
    if (!r.seats.length) { const s = this.store.profile(uid).settings; r.region = REGION_IDS.find((k) => k === s.region); r.maudit = s.maudit === true; r.cran = Math.max(0, Math.min(MAX_CRAN, Math.floor(num(s.cran)))); } // le premier arrivé retrouve ses derniers choix
    r.seats.push({ uid, name: u.name, on: this.online(uid), ready: false, team, host: r.seats.length === 0, where: 'salon', left: 0 }); this.at.set(uid, r.code); this.fit(r, uid); this.push(r); this.friends(uid);
  }
  /** Un robot de plus : une équipe, ou le Maître */
  private assieds(r: Room, mj: boolean): void { const nom = mj ? ROBOT_MAITRE : ROBOTS.find((q) => !r.seats.some((s) => s.bot && s.name === q.nom))!.nom; r.seats.push({ uid: Math.min(0, ...r.seats.map((s) => s.uid)) - 1, name: nom, on: true, ready: true, team: [], host: false, where: 'salon', left: 0, bot: true, ...(mj ? { mj: true } : {}) }); this.fit(r); }
  /** Six héros au plus en tout. Seul : les places achetées. À plusieurs : les places sont offertes. */
  private fit(r: Room, fresh?: number): void {
    if (r.seats.length === 1) { const s = r.seats[0], u = this.store.user(s.uid); if (u && s.team.length > u.slots) s.team.length = u.slots; return; }
    const l = this.heros(r).filter((s) => !s.bot), bots = this.heros(r).filter((s) => s.bot), max = MAX_HEROES - bots.length, share = Math.max(1, Math.floor(max / Math.max(1, l.length))); if (fresh) { const s = r.seats.find((x) => x.uid === fresh)!, own = this.store.heroes(fresh).map((h) => h.hero); for (const h of own) if (s.team.length < share && !s.team.includes(h)) s.team.push(h); s.team.length = Math.min(s.team.length, share); }
    for (let i = 0; i < 12 && l.reduce((a, s) => a + s.team.length, 0) > max; i++) { const big = [...l].sort((a, b) => b.team.length - a.team.length)[0]; if (big.team.length <= 1) break; big.team.pop(); }
    let reste = MAX_HEROES - l.reduce((a, s) => a + s.team.length, 0); bots.forEach((s, i) => { const t = ROBOTS.find((q) => q.nom === s.name)!.team; s.team = t.slice(0, Math.max(1, Math.floor(reste / (bots.length - i)))); reste -= s.team.length; }); // les robots se serrent
  }
  private leave(uid: number, again = true): void {
    const x = this.seat(uid); if (!x) { if (again) this.create(uid); return; } const [r, s] = x; if (r.game && s.where === 'partie') this.la(r.game, String(uid), false);
    r.seats.splice(r.seats.indexOf(s), 1); this.at.delete(uid); if (r.seats.every((q) => q.bot)) r.seats.length = 0; /* les robots ne restent pas sans personne */ if (r.seats.length && this.vide(r)) this.finish(r); if (r.seats.length === 1 && !r.game) r.seats[0].mj = undefined; if (!r.seats.length) { if (r.game) this.finish(r); this.rooms.delete(r.code); } else { if (!r.seats.some((q) => q.host)) (r.seats.find((q) => q.on && !q.bot) ?? r.seats.find((q) => !q.bot)!).host = true; this.fit(r); this.push(r); } if (again) this.create(uid); this.friends(uid);
  }
  /** Le Maître reste seul à table : plus personne à embêter */
  private vide = (r: Room): boolean => !!r.game?.mj && !this.heros(r).some((q) => q.where === 'partie');
  join(uid: number, code: string): string | null {
    const r = this.rooms.get(code.toUpperCase()), cur = this.seat(uid); if (!r) return 'Ce salon n’existe plus.'; if (cur?.[0] === r) return null; if (r.banned.includes(uid)) return 'Tu as été exclu de ce salon. Il faut une nouvelle invitation.'; if (r.seats.length >= MAX_PLAYERS) return 'Ce salon est complet (6 joueurs).'; this.leave(uid, false); this.enter(r, uid); return null;
  }
  private on(uid: number, m: Msg): void {
    if (m.t === 'ping') { this.tell(uid, { t: 'pong', c: m.c }); return; } const x = this.seat(uid); if (!x) { if (m.t === 'join') { const e = this.join(uid, String(m.code ?? '')); if (e) { this.tell(uid, { t: 'err', m: e }); this.create(uid); } } return; } const [r, s] = x, g = r.game, id = String(uid), play = g && s.where === 'partie';
    switch (m.t) {
      case 'in': if (play) { if (g.mj?.id === id) { const x = num(m.x), y = num(m.y), l = Math.max(1, Math.hypot(x, y)); g.mj.ix = x / l; g.mj.iy = y / l; } else setInput(g, id, num(m.x), num(m.y)); } return;
      case 'mcam': if (play && g.mj?.id === id && g.mj.ph < 2) { g.mj.x = num(m.x); g.mj.y = num(m.y); } return; case 'carte': if (play && g.mj?.id === id && typeof m.k === 'string') { if (m.k === 'jet') g.mj.jet = true; else joueCarte(g, m.k as CarteId, num(m.x), num(m.y)); } return; case 'tap': if (play) tap(g, id, num(m.h), num(m.s), num(m.q)); return; case 'pick': if (play) choose(g, id, num(m.i)); return; case 'reroll': if (play) reroll(g, id); return; case 'vote': if (play && ['b', 'c', 'p'].includes(String(m.v))) vote(g, id, num(m.id), m.v as 'b'); return;
      case 'quit': if (play) { this.la(g, id, false); s.where = 'salon'; if (this.vide(r) || r.seats.every((q) => q.bot || q.where === 'salon')) this.finish(r); this.push(r); } return;
      case 'back': if (g && s.where === 'salon' && (g.players.some((q) => q.id === id) || g.mj?.id === id)) { s.where = 'partie'; this.la(g, id, true); r.ev[uid] = []; this.entre(g, uid); this.push(r); } return;
      case 'join': { const e = this.join(uid, String(m.code ?? '')); if (e) this.tell(uid, { t: 'err', m: e }); return; } case 'leave': this.leave(uid); return;
      case 'ready': s.ready = !!m.v; break;
      case 'role': { if (g) return; if (!m.v) { s.mj = undefined; this.fit(r); break; } const non = !this.store.user(uid)?.maitres && !this.admin(uid) ? 'Bats d’abord le Maître du Donjon une fois. Il ne prête pas sa chaise aux inconnus.' : r.seats.length < 2 ? 'Il faut au moins un ami en face.' : r.seats.some((q) => q.mj && q !== s) ? `${r.seats.find((q) => q.mj)!.name} tient déjà l’encrier.` : ''; if (non) { this.tell(uid, { t: 'err', m: non }); return; } s.mj = true; this.fit(r); break; }
      case 'team': { const own = this.store.heroes(uid).map((h) => h.hero), t = [...new Set(Array.isArray(m.team) ? m.team as HeroId[] : [])].filter((h) => own.includes(h)), others = r.seats.reduce((a, q) => a + (q === s || q.mj || s.mj ? 0 : q.bot ? 1 : q.team.length), 0), max = r.seats.length === 1 ? this.store.user(uid)!.slots : MAX_HEROES - others; if (!t.length || t.length > max) { this.tell(uid, { t: 'err', m: r.seats.length === 1 ? 'Toutes tes places sont prises. Retire un héros, ou ouvre une place à la taverne.' : 'Six héros au plus pour tout le salon.' }); this.push(r); return; } s.team = t; this.fit(r); const st = { ...this.store.profile(uid).settings, team: t }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'region': { const k = REGION_IDS.find((q) => q === m.r); if (!s.host || !k || g) return; if (!this.acces(r).zones.includes(k)) { this.tell(uid, { t: 'err', m: CLES[k]?.texte ?? 'Cette zone est encore fermée.' }); return; } r.region = k; const st = { ...this.store.profile(uid).settings, region: k }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'maudit': { if (!s.host || g) return; r.maudit = m.v === true; const st = { ...this.store.profile(uid).settings, maudit: r.maudit }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'cran': { const v = Math.floor(num(m.v)); if (!s.host || g || v < 0 || v > this.crans(r).cranMax) return; r.cran = v; const st = { ...this.store.profile(uid).settings, cran: v }; this.store.db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify(st), uid); break; }
      case 'bot': { if (!s.host || !this.admin(uid) || g) return; const mj = m.mj === true, non = r.seats.length >= MAX_PLAYERS ? 'Ce salon est complet (6 joueurs).' : mj && r.seats.some((q) => q.mj) ? `${r.seats.find((q) => q.mj)!.name} tient déjà l’encrier.` : !mj && this.heros(r).filter((q) => q.bot).length >= ROBOTS.length ? 'Il n’y a plus de robot en réserve.' : ''; if (non) { this.tell(uid, { t: 'err', m: non }); return; } this.assieds(r, mj); break; }
      case 'kick': { const q = r.seats.find((y) => y.uid === num(m.id)); if (!s.host || !q || q === s) return; if (q.bot) { if (g) return; r.seats.splice(r.seats.indexOf(q), 1); if (r.seats.length === 1) s.mj = undefined; this.fit(r); break; } r.banned.push(q.uid); this.leave(q.uid, false); this.create(q.uid); this.tell(q.uid, { t: 'exclu', by: s.name }); return; }
      case 'host': { const q = r.seats.find((y) => y.uid === num(m.id)); if (!s.host || !q || q.bot) return; q.host = !q.host || q === s; break; }
      case 'chat': { const t = String(m.m ?? '').trim().slice(0, 200); if (!t) return; r.chat.push({ n: s.name, m: t }); if (r.chat.length > 40) r.chat.shift(); break; }
      case 'invite': { const to = num(m.id), ok = this.store.db.prepare('SELECT 1 FROM friends WHERE ok=1 AND ((a=? AND b=?) OR (a=? AND b=?))').get(uid, to, to, uid); if (!ok) return; r.banned = r.banned.filter((b) => b !== to); this.tell(to, { t: 'invitation', from: s.name, code: r.code }); return; }
      case 'start': this.start(r, s, num(m.at), String(m.mal ?? '')); return;
      default: return;
    }
    this.push(r);
  }
  private start(r: Room, s: Seat, at: number, mal = ''): void {
    const err = (m: string) => this.tell(s.uid, { t: 'err', m }); if (!s.host) return err('Seul un hôte peut lancer la partie.'); if (r.game) return err('Une partie est déjà en cours.');
    const M = r.seats.find((q) => q.mj), equipes = this.heros(r); if (M && !equipes.length) return err('Il faut au moins un ami en face.'); if (!M && r.seats.some((q) => q.bot)) return err('Les robots ne jouent que « Contre le Maître ». Prends l’encrier, ou confie-le à l’un d’eux.'); const region = this.acces(r).region, seed = graineDe(region, Math.random() * 2 ** 31), from = this.admin(s.uid) ? Math.max(0, Math.min(1500, at)) : 0;
    // une malédiction au hasard si l'hôte l'a demandée ; l'administrateur peut choisir laquelle
    const forcee = this.admin(s.uid) ? MAL_IDS.find((k) => k === mal) : undefined, sort: MalId | null = !r.maudit || M ? null : forcee ?? MAL_IDS[Math.floor(Math.random() * MAL_IDS.length)];
    const { cran } = this.crans(r); if (r.seats.length === 1) { this.tell(s.uid, { t: 'solo', mal: sort, cran, seed, run: this.store.startRun(s.uid, true, cran, region), setup: this.store.setup(s.uid, s.team), at: from, tombes: this.store.tombes([s.uid], region) }); return; }
    const wait = r.seats.find((q) => q !== s && (!q.ready || !q.on)); if (wait) return err(`${wait.name} n’est pas prêt.`);
    r.game = newGame(seed, equipes.map((q) => q.bot ? equipeRobot(q.uid, q.name, q.team) : this.store.setup(q.uid, q.team)), from, sort, cran, M ? [] : this.store.tombes(r.seats.map((q) => q.uid), region)); if (M) ouvreTable(r.game, String(M.uid), M.name).on = !M.bot; r.game.mn = minuteParis(new Date()); r.clock = 0; r.ev = {}; r.runs = {}; for (const q of r.seats) { q.where = 'partie'; q.ready = !!q.bot; if (q !== M && !q.bot) r.runs[q.uid] = this.store.startRun(q.uid, false, cran, region); this.entre(r.game, q.uid); } this.push(r);
  }
  private play(r: Room, dt: number): void {
    const g = r.game!; let R = this.pilotes.get(g); if (!R) this.pilotes.set(g, R = r.seats.filter((s) => s.bot && !s.mj).map((s) => robot(g, String(s.uid)))); r.clock = Math.min(.3, r.clock + dt); let n = 0; while (r.clock >= DT && !g.over) { r.clock -= DT; for (const f of R) f(); step(g); n++; } if (!n && !g.over) return;
    for (const s of r.seats) if (s.where === 'partie' && !s.bot) (r.ev[s.uid] ??= []).push(...g.ev); g.ev = []; r.due += n;
    if (r.due >= 2 || g.over) { r.due = 0; for (const s of r.seats) { if (s.bot) continue; if (s.where !== 'partie' || !s.on) { r.ev[s.uid] = []; continue; } const w = this.socks.get(s.uid); if (!w || w.bufferedAmount > 256e3) continue; this.tell(s.uid, { t: 's', s: snapshot(g, String(s.uid), r.ev[s.uid]) }); r.ev[s.uid] = []; } }
    if (g.over) this.finish(r);
  }
  private finish(r: Room): void {
    const g = r.game; if (!g) return; if (!g.over) abandon(g); r.game = null; const essai = [...g.players.map((p) => p.id), g.mj?.id ?? 0].some(estRobot); // avec un robot, l'or et les objets restent, les victoires ne comptent pas
    const all = results(g), qui = all.map((x) => Number(x.id)), partie = r.runs[all[0]?.id] ?? '', venges = g.venges?.length ? this.store.venge(g.venges, qui, all.map((x) => x.name).join(', ').replace(/, ([^,]*)$/, ' et $1'), g.t) : [];
    for (const x of all) { const u = Number(x.id); if (!r.runs[x.id]) continue; this.store.endRun(r.runs[x.id], u, x); if (!g.mj) this.store.enterre(u, partie, regionDe(g.seed), x); else if (g.mj.gagne === 'heros' && !essai) this.store.compte(u, 'mjh'); } if (g.mj && !estRobot(g.mj.id)) { const u = Number(g.mj.id); this.store.pourboire(u, orMaitre(g)); if (g.mj.gagne && !essai) this.store.compte(u, g.mj.gagne === 'maitre' ? 'mjm' : 'mjd'); if (!r.seats.some((s) => s.uid === u)) this.tell(u, { t: 'profil', note: `Partie finie : +${orMaitre(g)} or.` }); } for (const v of venges) this.tell(v.user, { t: 'profil' }); for (const s of r.seats) { if (s.where !== 'partie') this.tell(s.uid, { t: 'profil' }); else if (s.on) this.tell(s.uid, { t: 'fin', r: all }); else { this.restes.set(s.uid, { r: all, at: Date.now() }); s.left = Date.now(); } s.where = 'salon'; s.ready = !!s.bot; } for (const x of all) if (!r.seats.some((s) => s.uid === Number(x.id))) this.tell(Number(x.id), { t: 'profil', note: `Partie finie : +${x.gold} or.` }); this.fit(r); this.push(r);
  }
  private clean(): void { const now = Date.now(); for (const [k, v] of this.restes) if (now - v.at > 20 * 60_000) this.restes.delete(k); for (const r of [...this.rooms.values()]) { if (r.game) { const la = (s: Seat) => s.on || now - s.left <= 60_000; if (!r.seats.some((s) => !s.bot && la(s)) || (r.game.mj && !this.heros(r).some(la))) { this.finish(r); } else continue; } for (const s of [...r.seats]) if (!s.on && now - s.left > (r.seats.length > 1 ? 120_000 : 600_000)) this.leave(s.uid, false); } }
  /** Redémarrage du serveur : les parties en cours reprennent */
  save(): void { if (!this.file) return; fs.writeFileSync(this.file, JSON.stringify({ at: Date.now(), rooms: [...this.rooms.values()].filter((r) => r.seats.length > 1 || r.game) }), { mode: 0o600 }); }
  private restore(): void { if (!this.file || !fs.existsSync(this.file)) return; try { const d = JSON.parse(fs.readFileSync(this.file, 'utf8')) as { at: number; rooms: Room[] }; if (Date.now() - d.at < 10 * 60_000) for (const r of d.rooms) { for (const s of r.seats) if (!s.bot) { s.on = false; s.left = Date.now(); this.at.set(s.uid, r.code); } if (r.game && r.game.v !== 1) r.game = null; this.rooms.set(r.code, r); } } catch (e) { this.log(`reprise impossible : ${String(e)}`); } fs.rmSync(this.file, { force: true }); }
}
