// La musique qui suit le combat. Le luth se fabrique en direct et s'emballe ; un lieu superpose trois couches ; un boss entre sur un grand coup, gagne des tambours à mi-vie, puis accélère. Quand quelle musique, et l'intensité : airs.ts.
import { AVANT, BOSS, COUCHES, FICHIERS, couches, deBoss, estLieu, estMorceau, type Lieu, type Morceau } from './airs';
import { boite, pince, type Boite } from './timbres';
type Voix = 'menu' | 'combat' | Morceau;
/** Force de la musique à côté des bruitages. À la fin d'un boss : un demi-ton plus haut, donc 6 % plus vite. */
const T = .578, HATE = 2 ** (1 / 12), /** Les tambours arrivent sous cette vie, et la course sous celle-ci */ TAMBOURS = 65, COURSE = 30;
/** Même boss, à nouveau en vue : son entrée ne se rejoue pas avant ce temps, en millisecondes */
const REPOS = 45000;
/** Un petit téléphone garde la musique au fil de l'eau : les couches prennent 35 Mo de mémoire */
const LEGER = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2;
let ac: AudioContext | null = null, bruit: AudioBuffer, bus: GainNode, filtre: BiquadFilterNode, gestes: Boite, on = true, mode: Voix | null = null, horloge = 0, attente = 0, /** Un geste finit de sonner jusque-là */ libre = 0, entreeA = -1e9;
/** Ce que la partie en dit */
const etat = { niveau: .1, vie: 100, dernier: false, vu: 0 };

/** Le volume choisi pour la musique */ let volume: GainNode;
export function branche(c: AudioContext, ici: AudioNode, b: AudioBuffer, musique: boolean): void {
  const sortie = volume = c.createGain(); sortie.connect(ici); ac = c; bruit = b; on = musique; bus = c.createGain(); bus.gain.value = 1; filtre = c.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 20000; filtre.Q.value = .4; bus.connect(filtre); filtre.connect(sortie);
  const g = c.createGain(); g.gain.value = .8; g.connect(sortie); gestes = boite(c, g, b); if (mode && on) demarre(mode);
}
export function regle(musique: boolean, vol: number): void { if (ac) volume.gain.setTargetAtTime(vol, ac.currentTime, .05); if (on === musique) return; on = musique; if (!ac) return; if (!on) { clearTimeout(attente); coupe(.1); } else if (mode) demarre(mode); }
/** La page est cachée, ou de retour */
export function cache(v: boolean): void { if (v) el?.pause(); else if (flux) void el?.play().catch(() => { /* au prochain geste */ }); }

// ---------- les morceaux décodés : seulement ceux du moment
interface Garde { b: Promise<AudioBuffer[]>; pret: AudioBuffer[] | null; vu: number }
const garde = new Map<Morceau, Garde>();
/** 32 000 points par seconde suffisent à ces fichiers, et prennent un tiers de mémoire en moins */
async function decode(u: string): Promise<AudioBuffer> { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = await r.arrayBuffer(); try { return await new OfflineAudioContext(1, 1, 32000).decodeAudioData(b.slice(0)); } catch { return ac!.decodeAudioData(b); } }
function charge(k: Morceau): Garde {
  const n = performance.now(), la = garde.get(k); if (la) { la.vu = n; return la; } for (const [x, g] of garde) if (x !== mode && n - g.vu > 25000) garde.delete(x);
  const g: Garde = { b: Promise.all((estLieu(k) ? couches(k) : [FICHIERS[k]]).map(decode)), pret: null, vu: n }; garde.set(k, g); g.b.then((b) => { g.pret = b; }, () => { if (garde.get(k) === g) garde.delete(k); }); return g;
}
const vus = new Set<Morceau>();
/** Charge un morceau un peu avant d'en avoir besoin */
export function prepare(k: Morceau): void { if (!ac || !on) return; if (!LEGER) { void charge(k).b.catch(() => { /* il se jouera au fil de l'eau */ }); return; } if (vus.has(k)) return; vus.add(k); void fetch(FICHIERS[k]).then((r) => r.blob()).catch(() => vus.delete(k)); }

// ---------- les percussions qu'on ajoute
const tambour = (t: number, v: number, f = 95, d = .22) => { const o = ac!.createOscillator(), g = ac!.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .02); };
const souffle = (t: number, v: number, f: number, d: number, q = .8, type: BiquadFilterType = 'highpass') => { const s = ac!.createBufferSource(), b = ac!.createBiquadFilter(), g = ac!.createGain(); s.buffer = bruit; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b); b.connect(g); g.connect(bus); s.loop = true; s.start(t, Math.random() * .5); s.stop(t + d + .02); };
const grelot = (t: number, v: number) => souffle(t, v, 7000, .07), caisse = (t: number, v: number) => { souffle(t, v, 1900, .13, .7, 'bandpass'); tambour(t, v * .5, 185, .09); }, cymbale = (t: number, v: number) => souffle(t, v, 5200, 1.1);

// ---------- le luth, fabriqué en direct : ré dorien, 6/8, quatre phrases jouées dans un ordre qui change. Au menu, ou sans réseau, il remplace ce qui manque.
const GAMME = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81], PHR = [[4, -1, 3, 4, -1, 5, 4, -1, 2, 0, -1, -1, 2, -1, 3, 4, -1, 2, 1, -1, 0, 1, -1, -1], [7, -1, 6, 5, -1, 4, 5, -1, 6, 4, -1, -1, 2, 3, 4, 3, -1, 1, 0, -1, -1, 0, -1, -1], [4, 5, 6, 7, -1, 4, 6, -1, 5, 4, -1, 2, 3, -1, 1, 2, -1, 0, 1, -1, 2, 0, -1, -1], [9, -1, 8, 7, -1, 6, 7, -1, 5, 4, -1, -1, 5, 6, 7, 4, -1, 2, 3, 2, 1, 0, -1, -1]];
const BASSE = [[50, 57], [48, 55], [50, 57], [45, 57], [53, 60], [48, 55], [50, 57], [50, 57]], cordes = new Map<number, AudioBuffer>(), luth = { la: false, next: 0, i: 0, ph: PHR[0], L: .1 }; let vives: AudioBufferSourceNode[] = [];
const corde = (n: number, t: number, v: number, r = 1) => { let b = cordes.get(n); if (!b) cordes.set(n, b = pince(ac!, n, 1.5)); const s = ac!.createBufferSource(), g = ac!.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v * .34; s.connect(g); g.connect(bus); s.start(t); vives.push(s); if (vives.length > 40) vives = vives.slice(-24); };
const vielle = (n: number, t: number, d: number, v: number) => [1, 1.004, 2].forEach((k, i) => { const o = ac!.createOscillator(), f = ac!.createBiquadFilter(), g = ac!.createGain(); o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((n - 69) / 12) * k; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v / (i + 1), t + .05); g.gain.setValueAtTime(v / (i + 1), t + d - .04); g.gain.linearRampToValueAtTime(0, t + d + .03); o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05); });
function pasLuth(): void {
  const now = ac!.currentTime; if (luth.next < now - .3) luth.next = now + .05;
  while (luth.next < now + .28) {
    const t = luth.next, k = luth.i % 24, s = k % 6; if (s === 0) luth.L = mode === 'menu' ? .1 : deBoss(mode) ? Math.max(.7, etat.niveau) : etat.niveau; if (k === 0) luth.ph = luth.i ? PHR[Math.floor(Math.random() * 4)] : PHR[0];
    const n = luth.ph[k], b = BASSE[Math.floor(luth.i / 6) % 8], L = luth.L, pas = mode === 'menu' ? .235 : .19 - .058 * L;
    if (n >= 0) { corde(GAMME[n], t, .42 + .2 * L + (k % 3 === 0 ? .14 : 0)); if (s === 0 && L > .12) corde(GAMME[Math.min(11, n + 2)], t + .012, .26); if (L >= .62) corde(GAMME[n] + 12, t + .006, .22 + .16 * L); if (L >= .82 && k % 2 === 0) corde(GAMME[n], t + pas / 2, .34); }
    if (s === 0) corde(b[0], t, .6); else if (s === 3) corde(b[1], t, .36 + .2 * L); else if (L >= .45) corde(s === 2 || s === 5 ? b[1] : b[0], t, .3 + .16 * L);
    if (L >= .15) { if (s === 0) tambour(t, .1 + .1 * L); else if (s === 4) tambour(t, .05 + .07 * L, 130); }
    if (L >= .3) { if (k % 3 === 2) grelot(t, .02 + .02 * L); if (L >= .45 && s === 3) caisse(t, .05 + .07 * L); }
    if (L >= .62 && s === 0) { vielle(b[0], t, pas * 6, .022 + .016 * L); vielle(b[0] + 7, t, pas * 6, .012 + .01 * L); }
    if (L >= .82) { if (s % 3 === 0) tambour(t, .26, 58, .3); else tambour(t, .1, 82, .14); grelot(t, .035); if (k === 0) cymbale(t, .07); if (k >= 21) caisse(t, .06 + .03 * (k - 20)); }
    luth.next += pas; luth.i++;
  }
}
const joueLuth = () => { Object.assign(luth, { la: true, next: ac!.currentTime + .08, i: 0, L: etat.niveau }); };

// ---------- au fil de l'eau : le menu, et tout morceau pas encore décodé. Un seul lecteur : les téléphones n'autorisent que celui qu'un geste a déjà lancé.
let el: HTMLAudioElement | null = null, elG: GainNode, charge1: Morceau | null = null, flux: Morceau | null = null, change = 0;
/** Où en était chaque lieu, en secondes : après un boss, sa musique reprend là */
const ou = new Map<Morceau, number>();
function joueFlux(k: Morceau): void {
  if (!el) { el = new Audio(); el.loop = true; Object.assign(el, { preservesPitch: false, webkitPreservesPitch: false, mozPreservesPitch: false }); elG = ac!.createGain(); elG.gain.value = 0; ac!.createMediaElementSource(el).connect(elG); elG.connect(bus); el.addEventListener('error', () => { charge1 = null; if (flux) { flux = null; if (mode && on) joueLuth(); } }); }
  clearTimeout(change); flux = k; el.playbackRate = 1; if (charge1 !== k) { charge1 = k; el.src = FICHIERS[k]; } const p = ou.get(k) ?? 0; if (Math.abs(el.currentTime - p) > .5) el.currentTime = p;
  elG.gain.cancelScheduledValues(ac!.currentTime); elG.gain.setTargetAtTime(T * (estLieu(k) ? 1.45 : 1), ac!.currentTime, .2); void el.play().catch((e: Error) => { if (e.name === 'NotAllowedError' && flux === k) { flux = null; joueLuth(); } });
}
function coupeFlux(d: number): void { if (!flux || !el) return; if (!deBoss(flux)) ou.set(flux, el.currentTime); flux = null; elG.gain.setTargetAtTime(0, ac!.currentTime, d); clearTimeout(change); change = window.setTimeout(() => el!.pause(), d * 5000); }

// ---------- les morceaux décodés, calés au point près : un lieu et ses trois couches, ou un boss
let bandes: [AudioBufferSourceNode, GainNode][] = []; const tr = { lieu: null as Lieu | null, t0: 0, L: 0, prevu: 0 }, bo = { k: null as keyof typeof BOSS | null, ref: 0, pos: 0, rate: 1, temps: 0, fin: 1 };
const doux = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** La force de chaque couche, selon l'intensité */
export const parts = (L: number): [number, number, number] => [1.45 * (1 - .22 * doux(.6, 1, L)), 1.4 * doux(.12, .5, L), 1.45 * doux(.55, .88, L)];
function bande(b: AudioBuffer, v: number, t: number, p: number, boucle?: [number, number]): void { const s = ac!.createBufferSource(), g = ac!.createGain(); s.buffer = b; s.loop = true; if (boucle) [s.loopStart, s.loopEnd] = boucle; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); s.connect(g); g.connect(bus); s.start(t, p); bandes.push([s, g]); }
function joueBandes(k: Morceau, b: AudioBuffer[], t: number, p: number): void {
  if (estLieu(k)) { const C = COUCHES[k]; p = p < AVANT || p >= C.fin ? AVANT : p; Object.assign(tr, { lieu: k, t0: t - (p - AVANT), L: etat.niveau, prevu: t }); parts(tr.L).forEach((v, i) => bande(b[i], v * T, t, p, [AVANT, C.fin])); }
  else if (deBoss(k)) { bande(b[0], T, t, p); Object.assign(bo, { k, ref: t, pos: p, rate: 1, temps: Math.max(0, Math.ceil((p - BOSS[k].off) / (30 / BOSS[k].bpm))), fin: b[0].duration }); }
}
function pasLieu(): void {
  const now = ac!.currentTime, N = etat.niveau; if (Math.abs(tr.L - N) < .02 || tr.prevu > now) return; const monte = N > tr.L, m = COUCHES[tr.lieu!].pas * (monte ? 1 : 2), t = tr.t0 + Math.ceil((now + .03 - tr.t0) / m) * m; if (t - now > .13) return;
  tr.prevu = t; tr.L = N; parts(N).forEach((v, i) => bandes[i][1].gain.setTargetAtTime(v * T, t, monte ? .07 : .5));
}
function pasBoss(): void {
  const M = BOSS[bo.k!], per = 30 / M.bpm, V = etat.vie, now = ac!.currentTime, fort = M.mes === 8 ? 4 : 6;
  for (;;) {
    const p = M.off + bo.temps * per; if (p >= bo.fin - .02) { bo.pos -= bo.fin; bo.temps = 0; continue; } const t = bo.ref + (p - bo.pos) / bo.rate; if (t > now + .25) return; const s = bo.temps++ % M.mes; if (t < now) continue;
    const r = V <= COURSE ? HATE : 1; if (s % 2 === 0 && r !== bo.rate) { bandes[0][0].playbackRate.setValueAtTime(r, t); Object.assign(bo, { ref: t, pos: p, rate: r }); if (r > 1) cymbale(t, .12); }
    if (V <= TAMBOURS) { if (s % 2 === 0) tambour(t, s % fort ? .24 : .34, M.grave * .8, .3); if (s % 4 === 2) caisse(t, .13); if (s === M.mes - 1) tambour(t, .2, M.grave, .2); }
    if (V <= COURSE) { if (s % 2) tambour(t, .2, M.grave * 1.5, .16); caisse(t + per / bo.rate / 2, .055); grelot(t, .05); if (s === 0) cymbale(t, .08); }
  }
}
/** Le dernier héros : tout s'étouffe, et un cœur bat */
const coeur = { next: 0 };
function pasCoeur(): void { const now = ac!.currentTime; if (coeur.next < now - .2) coeur.next = now + .05; while (coeur.next < now + .25) { gestes.K.t = coeur.next; gestes.K.fort = gestes.K.haut = 1; for (const [a, v] of [[0, .9], [.2, .58]]) gestes.t(92, 44, .2, v, 'sine', a, { a: .008 }); coeur.next += .72; } }
function etouffe(): void { const t = ac!.currentTime; filtre.frequency.cancelScheduledValues(t); filtre.frequency.setTargetAtTime(etat.dernier ? 620 : 20000, t, etat.dernier ? .12 : .06); if (etat.dernier) coeur.next = t + .15; }
function tic(): void {
  if (!ac || ac.state !== 'running') return; if (luth.la) pasLuth(); else if (tr.lieu) pasLieu(); else if (bo.k) pasBoss(); if (etat.dernier) pasCoeur();
  if (flux && el) { const k = flux; if (estLieu(k)) { if (el.currentTime >= COUCHES[k].fin - .03) el.currentTime = AVANT; } else if (deBoss(k)) { const r = etat.vie <= COURSE ? HATE : 1; if (el.playbackRate !== r) el.playbackRate = r; } }
}

// ---------- passer d'une musique à l'autre
function coupe(d: number): void {
  const t = ac!.currentTime; if (tr.lieu) { const C = COUCHES[tr.lieu], l = C.fin - AVANT; ou.set(tr.lieu, AVANT + (((t - tr.t0) % l) + l) % l); }
  for (const [s, g] of bandes) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, d); try { s.stop(t + d * 6); } catch { /* déjà arrêtée */ } } bandes = []; tr.lieu = null; bo.k = null; luth.la = false; coupeFlux(d); clearInterval(horloge); horloge = 0;
}
function demarre(m: Voix): void {
  clearTimeout(attente); const reste = libre - performance.now(); if (reste > 0) { attente = window.setTimeout(() => { if (mode === m && on) demarre(m); }, reste); return; }
  coupe(.07); if (m === 'menu') { for (const k of [...ou.keys()]) if (k !== 'menu') ou.delete(k); garde.clear(); etat.dernier = false; } etouffe(); horloge = window.setInterval(tic, 50);
  if (!estMorceau(m)) joueLuth(); else if (m === 'menu' || LEGER) joueFlux(m);
  else { const g = charge(m), p = () => deBoss(m) ? 0 : ou.get(m) ?? AVANT; if (g.pret) { joueBandes(m, g.pret, ac!.currentTime + .06, p()); tic(); return; } // pas encore décodé : au fil de l'eau, puis on passe le relais au même endroit
    joueFlux(m); void g.b.then((b) => { if (mode !== m || flux !== m || !el || el.paused) return; const q = el.currentTime; coupeFlux(.06); joueBandes(m, b, ac!.currentTime + .05, q + .05); }).catch(() => { /* le fil de l'eau continue */ }); }
  tic();
}
const annonce = (): boolean => performance.now() - entreeA > REPOS && performance.now() > libre;
/** Un boss s'éveille : la musique va-t-elle l'annoncer elle-même ? */
export const entreeProche = (boss: number): boolean => !!ac && ac.state === 'running' && on && boss > 0 && !deBoss(mode) && annonce();
export function music(m: Voix | null): void {
  if (m === mode) return; const avant = mode; mode = m; if (!ac) return; clearTimeout(attente); if (!m) { coupe(.1); return; } if (!on) return;
  if (!deBoss(m) || deBoss(avant) || !avant || !annonce() || ac.state !== 'running') { demarre(m); return; }
  // l'entrée du boss : un silence d'un souffle, un coup, et son morceau part dessus
  entreeA = performance.now(); etat.vie = 100; coupe(.03); const { K, m: choc, t, h, hz } = gestes, D = .55; K.t = ac.currentTime + D; K.fort = K.haut = 1; K.ton = 0; choc(1, 0, 118, .9); for (const k of [38, 45, 50]) t(hz(k), hz(k) * .985, 1.3, .2, 'sawtooth', 0, { a: .02 }); h(5200, 3000, 1.2, .22, .8);
  const g = LEGER ? null : charge(m); if (g?.pret) { horloge = window.setInterval(tic, 50); etouffe(); joueBandes(m, g.pret, K.t, 0); } else { libre = performance.now() + D * 1000 - 60; demarre(m); }
}
/** La partie dit où elle en est, plusieurs fois par seconde : l'intensité monte vite et retombe doucement */
export function action(niveau: number, vie: number, dernier: boolean): void {
  const n = performance.now(), dt = Math.min(.5, (n - etat.vu) / 1000); etat.vu = n; etat.niveau += (niveau - etat.niveau) * (1 - Math.exp(-dt / (niveau > etat.niveau ? .8 : 3.5))); etat.vie = vie; if (dernier !== etat.dernier && mode) { etat.dernier = dernier; if (ac && on) etouffe(); }
}
/** Une nouvelle partie commence au calme */
export function repos(): void { etat.niveau = .1; etat.vie = 100; etat.dernier = false; entreeA = -1e9; ou.clear(); if (ac) etouffe(); }
/** Le boss tombe : tout s'arrête net, puis une fanfare. La musique du lieu revient après. */
export function victoire(): void {
  if (!ac || !on || !deBoss(mode) || ac.state !== 'running') return; coupe(.04); mode = null; libre = performance.now() + 2700; const { K, t, h, b, m, hz } = gestes; K.t = ac.currentTime + .12; K.fort = K.haut = 1; K.ton = 0; m(.9, 0, 120, .7); h(5200, 7000, 1.6, .2);
  for (const [k, a, d] of [[62, .32, .13], [62, .47, .13], [62, .62, .13], [69, .77, .42], [67, 1.2, .16], [69, 1.36, .16], [74, 1.52, 1.5]]) { t(hz(k), 0, d, .2, 'sawtooth', a, { a: .015 }); t(hz(k - 12), 0, d, .16, 'square', a, { a: .015 }); t(hz(k + (k === 74 ? 4 : 5)), 0, d, .1, 'sawtooth', a, { a: .015 }); }
  [74, 78, 81, 86, 90, 93].forEach((k, i) => b(hz(k), .9, .09, 1.56 + i * .07, [1, 2])); m(.7, 1.52, 110, .5);
}
/** Party wipe : la musique ralentit comme un disque qu'on arrête, puis la fausse note. Faux si rien ne jouait. */
export function partyWipe(): boolean {
  if (!ac || !on || !mode || ac.state !== 'running') return false; clearTimeout(attente); const t = ac.currentTime, D = 1.5; mode = null; clearInterval(horloge); horloge = 0; libre = performance.now() + D * 1000 + 1500; filtre.frequency.cancelScheduledValues(t); filtre.frequency.setTargetAtTime(etat.dernier ? 900 : 2600, t, .3); etat.dernier = false;
  if (luth.la) { for (const s of vives) try { s.playbackRate.linearRampToValueAtTime(.4, t + 1.2); } catch { /* finie */ } for (let i = 1, q = t; i < 8; i++) { const n = luth.ph[(luth.i + i) % 24], r = .84 ** i; if (n >= 0) corde(GAMME[n], q, .5, r); if (i % 3 === 1) { corde(BASSE[0][0], q, .6, r); tambour(q, .16, 95 * r); } q += .1 * 1.24 ** i; } luth.la = false; }
  for (const [s, g] of bandes) { s.playbackRate.cancelScheduledValues(t); s.playbackRate.setValueAtTime(bo.k ? bo.rate : 1, t); s.playbackRate.linearRampToValueAtTime(.12, t + D); g.gain.setTargetAtTime(0, t + D - .25, .09); s.stop(t + D + .4); } bandes = []; tr.lieu = null; bo.k = null;
  if (flux && el) { const e = el; flux = null; elG.gain.setTargetAtTime(0, t + D - .35, .1); let r = 1; const pas = window.setInterval(() => { r -= .06; if (r > .2 && !flux) e.playbackRate = r; else { clearInterval(pas); if (!flux) { e.pause(); e.playbackRate = 1; } } }, 100); }
  filtre.frequency.setValueAtTime(20000, t + D + .05); const { K, p, t: note, h, hz } = gestes; K.t = t + D + .12; K.fort = K.haut = 1; K.ton = 0; [50, 57, 61, 62].forEach((k, i) => p(k, .5, i * .03, 1.2)); note(hz(61), hz(61) * .8, 1, .16, 'triangle', .1); h(1500, 0, .05, .5, 2, 1.15); note(190, 120, .1, .4, 'triangle', 1.15); return true;
}
/** De combien de demi-tons monter un bruitage pour qu'il tombe juste avec la musique en cours */
export const ton = (): number => mode === 'trone' ? -2 : mode === 'grand' ? 2 : 0;
