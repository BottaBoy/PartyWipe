// Bruitages et musique de combat fabriqués par le navigateur : luth, tambourin, foire médiévale. Menus et boss : deux morceaux de Kevin MacLeod (voir README).
export interface Sound { music: boolean; sfx: boolean; volume: number }
let ac: AudioContext | null = null, master: GainNode, mus: GainNode, sfx: GainNode, noise: AudioBuffer, timer = 0, mode: 'menu' | 'combat' | Filed | null = null, conf: Sound = { music: true, sfx: true, volume: .7 };
const plucks = new Map<number, AudioBuffer>(), last = new Map<string, number>();
export function unlock(): void {
  if (ac) { if (ac.state === 'suspended' && !document.hidden) void ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); mus = ac.createGain(); sfx = ac.createGain(); const c = ac.createDynamicsCompressor(); mus.connect(master); sfx.connect(master); master.connect(c); c.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setSound(conf); if (mode) { const m = mode; mode = null; music(m); }
}
export function setSound(s: Sound): void { conf = s; if (!ac) return; const t = ac.currentTime; master.gain.setTargetAtTime(s.volume, t, .05); mus.gain.setTargetAtTime(s.music ? .34 : 0, t, .1); if (filed(mode)) { if (!s.music) { clearInterval(timer); stopTune(); } else if (!el || el.paused || loaded !== mode) startTune(mode); } sfx.gain.setTargetAtTime(s.sfx ? .8 : 0, t, .02); }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { el?.pause(); void ac.suspend(); } else { void ac.resume(); if (filed(mode) && conf.music) startTune(mode); } });
// ---------- morceaux enregistrés : lus au fil de l'eau, en boucle. S'ils manquent (hors ligne), le luth prend le relais.
type Filed = 'menu' | 'boss' | 'grand';
const FILES: Record<Filed, string> = { menu: '/musique/thatched-villagers.mp3', boss: '/musique/crunk-knight.mp3', grand: '/musique/unholy-knight.mp3' }, filed = (m: string | null): m is Filed => m === 'menu' || m === 'boss' || m === 'grand';
/** Force des morceaux par rapport au luth */
const TUNE = 1.7;
// un seul lecteur pour tous les morceaux : les téléphones n'autorisent que celui qu'un geste a déjà lancé
let el: HTMLAudioElement | null = null, tuneG: GainNode, loaded: Filed | null = null, swap = 0, menuAt = 0; const warm = new Set<Filed>();
/** Charge un morceau un peu avant d'en avoir besoin */
export function prepare(k: Filed): void { if (!ac || !conf.music || warm.has(k)) return; warm.add(k); void fetch(FILES[k]).then((r) => r.blob()).catch(() => warm.delete(k)); }
function startTune(k: Filed): void {
  if (!ac) return; clearInterval(timer); clearTimeout(swap);
  if (!el) { el = new Audio(); el.loop = true; tuneG = ac.createGain(); tuneG.gain.value = 0; ac.createMediaElementSource(el).connect(tuneG); tuneG.connect(mus); el.addEventListener('error', () => { loaded = null; if (filed(mode) && conf.music) synth(mode); }); }
  const go = () => {
    if (!ac || !el || mode !== k || !conf.music) return; if (loaded !== k) { if (loaded === 'menu') menuAt = el.currentTime; loaded = k; el.src = FILES[k]; el.currentTime = k === 'menu' ? menuAt : 0; }
    tuneG.gain.cancelScheduledValues(ac.currentTime); tuneG.gain.setTargetAtTime(TUNE, ac.currentTime, .3); void el.play().catch((e: Error) => { if (e.name === 'NotAllowedError' && mode === k && conf.music) synth(k); });
  };
  if (loaded && loaded !== k && !el.paused) { tuneG.gain.setTargetAtTime(0, ac.currentTime, .12); swap = window.setTimeout(go, 420); } else go();
}
function stopTune(): void { if (!ac || !el || el.paused) return; clearTimeout(swap); tuneG.gain.setTargetAtTime(0, ac.currentTime, .22); swap = window.setTimeout(() => { el!.pause(); if (loaded !== 'menu') loaded = null; }, 1100); }
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Corde pincée (Karplus-Strong), calculée une fois par note */
function pluck(n: number): AudioBuffer {
  let b = plucks.get(n); if (b) return b; const sr = ac!.sampleRate, N = Math.round(sr / hz(n)), len = Math.round(sr * 1.5); b = ac!.createBuffer(1, len, sr); const d = b.getChannelData(0); let p = 0;
  for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; p = p * .45 + r * .55; d[i] = p; } for (let i = N; i < len; i++) d[i] = (d[i - N] + d[i - N + 1 < i ? i - N + 1 : i - N]) * .4975; for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / 4000);
  plucks.set(n, b); return b;
}
function lute(n: number, t: number, v: number): void { const s = ac!.createBufferSource(), g = ac!.createGain(); s.buffer = pluck(n); g.gain.value = v; s.connect(g); g.connect(mus); s.start(t); }
function drum(t: number, v: number, f = 95): void { const o = ac!.createOscillator(), g = ac!.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(mus); o.start(t); o.stop(t + .24); }
function jingle(t: number, v: number, to: AudioNode = mus): void { const s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .07); s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * .8, .08); }
// ré dorien, 6/8 : quatre phrases de huit mesures jouées dans un ordre qui change
const SCALE = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81];
const PHR = [[4, -1, 3, 4, -1, 5, 4, -1, 2, 0, -1, -1, 2, -1, 3, 4, -1, 2, 1, -1, 0, 1, -1, -1], [7, -1, 6, 5, -1, 4, 5, -1, 6, 4, -1, -1, 2, 3, 4, 3, -1, 1, 0, -1, -1, 0, -1, -1], [4, 5, 6, 7, -1, 4, 6, -1, 5, 4, -1, 2, 3, -1, 1, 2, -1, 0, 1, -1, 2, 0, -1, -1], [9, -1, 8, 7, -1, 6, 7, -1, 5, 4, -1, -1, 5, 6, 7, 4, -1, 2, 3, 2, 1, 0, -1, -1]];
const BASS = [[50, 57], [48, 55], [50, 57], [45, 57], [53, 60], [48, 55], [50, 57], [50, 57]];
export function music(m: 'menu' | 'combat' | Filed | null): void {
  if (m === mode) return; mode = m; clearInterval(timer); if (!ac) return; if (!filed(m)) stopTune(); if (!m) return;
  if (!filed(m)) synth(m); else if (conf.music) startTune(m);
}
function synth(m: 'menu' | 'combat' | Filed): void {
  if (m === 'grand') m = 'boss';
  clearInterval(timer); if (!ac) return;
  let next = ac.currentTime + .08, i = 0, ph = PHR[0]; const beat = m === 'menu' ? .235 : m === 'combat' ? .175 : .145, tr = m === 'boss' ? -2 : 0;
  timer = window.setInterval(() => {
    if (!ac || !conf.music || ac.state !== 'running') { next = Math.max(next, (ac?.currentTime ?? 0) + .05); return; }
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .35) {
      const k = i % 24; if (k === 0) ph = PHR[i === 0 ? 0 : Math.floor(Math.random() * 4)]; const n = ph[k], b = BASS[Math.floor(i / 6) % 8];
      if (n >= 0) { lute(SCALE[n] + tr, next, .5 + (k % 3 === 0 ? .14 : 0)); if (m !== 'menu' && k % 6 === 0) lute(SCALE[Math.min(11, n + 2)] + tr, next + .012, .26); }
      if (k % 6 === 0) lute(b[0] + tr, next, .6); else if (k % 6 === 3) lute(b[1] + tr, next, .36); if (m !== 'menu') { if (k % 6 === 0) drum(next, .5); else if (k % 6 === 4) drum(next, .26, 130); if (k % 3 === 2) jingle(next, .08); if (m === 'boss' && k % 3 === 0) drum(next, .45, 60); } else if (k % 12 === 0) jingle(next, .05);
      next += beat; i++;
    }
  }, 90);
}
interface Tone { f: number; to?: number; d: number; v: number; w?: OscillatorType; at?: number }
function tone({ f, to, d, v, w = 'triangle', at = 0 }: Tone): void { const t = ac!.currentTime + at, o = ac!.createOscillator(), g = ac!.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + d + .02); }
function hiss(f: number, d: number, v: number, q = 1, at = 0, to?: number): void { const t = ac!.currentTime + at, s = ac!.createBufferSource(), b = ac!.createBiquadFilter(), g = ac!.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b); b.connect(g); g.connect(sfx); s.start(t, Math.random() * .5, d + .05); }
const S: Record<string, [number, () => void]> = {
  coup: [70, () => hiss(900 + Math.random() * 500, .07, .22, 1.2)], crit: [90, () => { hiss(1500, .1, .35); tone({ f: 620, to: 300, d: .1, v: .12, w: 'square' }); }], aie: [160, () => tone({ f: 210, to: 120, d: .13, v: .28, w: 'sawtooth' })], plop: [55, () => tone({ f: 300 + Math.random() * 120, to: 90, d: .1, v: .2 })],
  xp: [45, () => tone({ f: 900 + Math.random() * 160, d: .05, v: .06 })], or: [60, () => { tone({ f: 1320, d: .06, v: .1, w: 'square' }); tone({ f: 1760, d: .12, v: .09, w: 'square', at: .05 }); }], dinde: [100, () => { hiss(500, .1, .3, 2); hiss(420, .1, .3, 2, .13); }], parfait: [80, () => [0, 4, 7, 12].forEach((n, i) => tone({ f: hz(74 + n), d: .22, v: .14, at: i * .045 }))],
  ultime: [600, () => { hiss(180, .9, .4, 2, 0, 2600); [50, 57, 62, 66, 69, 74, 81].forEach((n, i) => tone({ f: hz(n), d: .5, v: .17, w: i < 3 ? 'sawtooth' : 'square', at: .12 + i * .07 })); }], legende: [600, () => [62, 69, 74, 78, 81, 86].forEach((n, i) => tone({ f: hz(n), d: i > 4 ? .8 : .28, v: .15, w: 'square', at: i * .09 }))],
  niveau: [400, () => [62, 66, 69, 74, 78].forEach((n, i) => tone({ f: hz(n), d: .3, v: .16, w: 'square', at: i * .07 }))], coffre: [400, () => { hiss(300, .22, .4, 3, 0, 900); [69, 73, 76, 81].forEach((n, i) => tone({ f: hz(n), d: .3, v: .14, at: .2 + i * .08 })); }], mort: [200, () => { tone({ f: 330, to: 82, d: .6, v: .3, w: 'sawtooth' }); }], retour: [200, () => [57, 64, 69].forEach((n, i) => tone({ f: hz(n), d: .25, v: .16, at: i * .08 }))],
  boss: [900, () => { [38, 38, 45].forEach((n, i) => { tone({ f: hz(n), d: .75, v: .3, w: 'sawtooth', at: i * .42 }); tone({ f: hz(n + 12), d: .75, v: .13, w: 'square', at: i * .42 }); }); }], boom: [80, () => { hiss(240, .4, .7, .7, 0, 60); tone({ f: 110, to: 38, d: .35, v: .5, w: 'sine' }); }], feu: [90, () => hiss(500, .35, .35, .8, 0, 1800)], gel: [90, () => [0, 5, 11, 16].forEach((n, i) => tone({ f: hz(86 + n), d: .25, v: .07, w: 'sine', at: i * .035 }))], foudre: [90, () => { hiss(3200, .22, .5, .6, 0, 400); tone({ f: 90, to: 40, d: .3, v: .4, w: 'square' }); }], cloche: [90, () => [1, 2.76, 5.4].forEach((k, i) => tone({ f: 330 * k, d: 1.1 / (i + 1), v: .22 / (i + 1), w: 'sine' }))], garde: [90, () => { tone({ f: 520, d: .3, v: .2, w: 'square' }); hiss(2600, .16, .24, 3); }], soin: [90, () => [72, 76, 79, 84].forEach((n, i) => tone({ f: hz(n), d: .35, v: .1, w: 'sine', at: i * .06 }))], cri: [90, () => { tone({ f: 170, to: 260, d: .45, v: .35, w: 'sawtooth' }); hiss(700, .45, .3, 1.5); }], sombre: [90, () => { tone({ f: 146, to: 98, d: .6, v: .26, w: 'square' }); tone({ f: 155, to: 104, d: .6, v: .2, w: 'sawtooth' }); }], tir: [90, () => hiss(1800, .14, .3, 1, 0, 600)], clic: [40, () => tone({ f: 520, to: 700, d: .05, v: .09 })], bon: [120, () => [69, 76].forEach((n, i) => tone({ f: hz(n), d: .16, v: .12, at: i * .07 }))],
  belier: [250, () => { tone({ f: 190, to: 165, d: .5, v: .22, w: 'sawtooth' }); tone({ f: 196, to: 158, d: .5, v: .16, w: 'square', at: .03 }); }], souffle: [300, () => { hiss(300, 1.2, .22, 4, 0, 2600); tone({ f: 180, to: 720, d: 1.25, v: .07, w: 'sine' }); }], rayon: [120, () => { hiss(2600, .3, .4, .8, 0, 500); tone({ f: 980, to: 160, d: .32, v: .22, w: 'sawtooth' }); }],
  evt: [600, () => { [62, 69, 74, 77, 81].forEach((n, i) => tone({ f: hz(n), d: .28, v: .15, at: i * .075 })); jingle(ac!.currentTime + .3, .2, sfx); }], cot: [260, () => { tone({ f: 720, to: 460, d: .09, v: .16, w: 'square' }); tone({ f: 980, to: 520, d: .13, v: .16, w: 'square', at: .11 }); }], demon: [500, () => { tone({ f: 70, to: 210, d: .9, v: .34, w: 'sawtooth' }); hiss(200, .9, .4, 2, 0, 1400); }],
  porte: [600, () => { tone({ f: 95, to: 62, d: .9, v: .3, w: 'sawtooth' }); hiss(320, .8, .35, 5, 0, 140); [50, 57, 62].forEach((n, i) => tone({ f: hz(n), d: .8, v: .18, w: 'square', at: .45 + i * .16 })); }], grille: [300, () => { for (let i = 0; i < 5; i++) hiss(2300 - i * 180, .07, .3, 5, i * .09); tone({ f: 160, to: 300, d: .5, v: .16, w: 'square' }); }], chute: [120, () => { hiss(260, .3, .6, .8, 0, 90); tone({ f: 130, to: 48, d: .25, v: .4, w: 'square' }); }], chut: [500, () => hiss(4200, .5, .3, 1.4, 0, 5200)],
  cafe: [400, () => { hiss(500, .35, .3, 6, 0, 1900); tone({ f: 300, to: 980, d: .5, v: .16, w: 'square', at: .3 }); }], toile: [200, () => { tone({ f: 640, to: 130, d: .22, v: .25, w: 'triangle' }); hiss(900, .16, .3, 3, .04, 300); }],
  lame: [90, () => { hiss(3200, .12, .3, 3, 0, 900); tone({ f: 1500, to: 700, d: .12, v: .12, w: 'square', at: .05 }); }], lames: [120, () => { for (let i = 0; i < 5; i++) hiss(2600 + i * 260, .09, .22, 4, i * .045, 1200); }], fumee: [150, () => hiss(700, .6, .4, .7, 0, 180)], clac: [120, () => { hiss(1800, .05, .35, 4); tone({ f: 420, d: .06, v: .2, w: 'square', at: .07 }); hiss(1100, .06, .35, 4, .13); }],
  aspire: [200, () => { hiss(200, .7, .3, 3, 0, 1500); tone({ f: 90, to: 260, d: .7, v: .2, w: 'sine' }); }], saint: [250, () => { hiss(200, .2, .5, .8, 0, 60); [62, 69, 74, 78, 81].forEach((n, i) => tone({ f: hz(n), d: 1, v: .1, w: 'sine', at: .06 + i * .05 })); }], ours: [250, () => { tone({ f: 130, to: 62, d: .6, v: .3, w: 'sawtooth' }); tone({ f: 137, to: 66, d: .6, v: .22, w: 'square', at: .02 }); hiss(260, .5, .35, 1.5, 0, 120); }],
  racine: [150, () => { for (let i = 0; i < 5; i++) hiss(260 + i * 90, .08, .4, 5, i * .06); tone({ f: 80, to: 150, d: .35, v: .25 }); }], accord: [150, () => [62, 66, 69, 74].forEach((n, i) => { tone({ f: hz(n), d: .5, v: .16, at: i * .045 }); tone({ f: hz(n + 12), d: .3, v: .04, w: 'square', at: i * .045 }); })], berceuse: [300, () => [76, 72, 74, 69].forEach((n, i) => tone({ f: hz(n), d: .5, v: .14, w: 'sine', at: i * .17 }))],
  rafale: [900, () => { hiss(300, 1.6, .5, 1.6, 0, 1500); hiss(900, 1.4, .25, 3, .35, 260); }], atchoum: [500, () => { tone({ f: 260, to: 560, d: .42, v: .2, w: 'sawtooth' }); hiss(1700, .4, .6, .8, .44, 300); tone({ f: 420, to: 90, d: .34, v: .3, w: 'sawtooth', at: .44 }); }], trompe: [600, () => { tone({ f: 175, to: 395, d: .3, v: .24, w: 'sawtooth' }); tone({ f: 395, to: 350, d: .5, v: .22, w: 'sawtooth', at: .28 }); tone({ f: 399, to: 344, d: .5, v: .16, w: 'square', at: .3 }); }],
  fouet: [300, () => { hiss(900, .16, .2, 3, 0, 4200); hiss(3800, .06, .7, .9, .16); }], casque: [500, () => { [45, 45, 44].forEach((n, i) => tone({ f: hz(n), d: i === 2 ? .7 : .22, v: .28, w: 'sawtooth', at: i * .26 })); }], wagon: [350, () => { [0, .16].forEach((at) => { tone({ f: 1570, d: .3, v: .14, w: 'sine', at }); tone({ f: 2360, d: .2, v: .06, w: 'sine', at }); }); hiss(420, .6, .25, 4, .1); }],
  aboie: [200, () => { for (const at of [0, .17]) { tone({ f: 420, to: 190, d: .12, v: .3, w: 'sawtooth', at }); hiss(900, .09, .25, 2, at, 400); } }], bouillon: [250, () => { for (let i = 0; i < 6; i++) tone({ f: 190 + (i * 83) % 170, to: 420, d: .09, v: .18, w: 'sine', at: i * .075 }); }], poele: [150, () => { tone({ f: 520, to: 480, d: .9, v: .26 }); tone({ f: 1310, to: 1270, d: .6, v: .1, w: 'sine' }); hiss(1400, .06, .5, 1); }],
  grince: [300, () => { tone({ f: 170, to: 250, d: .34, v: .16, w: 'sawtooth' }); tone({ f: 236, to: 150, d: .3, v: .1, w: 'sawtooth', at: .06 }); }], etagere: [200, () => { hiss(230, .45, .8, .7, 0, 60); tone({ f: 95, to: 36, d: .4, v: .5, w: 'sine' }); for (let i = 0; i < 5; i++) hiss(700 + i * 120, .06, .35, 3, .1 + i * .06); }], pages: [250, () => { for (let i = 0; i < 4; i++) hiss(2200 + i * 200, .11, .22, 1.4, i * .09, 5200); }],
  epees: [150, () => { for (const at of [0, .13]) { tone({ f: 1900, to: 1500, d: .22, v: .11, w: 'square', at }); hiss(4200, .07, .3, 3, at); } }], toc: [120, () => { for (const at of [0, .11]) tone({ f: 240, to: 170, d: .07, v: .3, w: 'sine', at }); }], laser: [85, () => tone({ f: 760, to: 540, d: .08, v: .035, w: 'sawtooth' })], amende: [250, () => { tone({ f: 1560, d: .07, v: .14, w: 'square' }); tone({ f: 2090, d: .3, v: .13, w: 'square', at: .08 }); }],
  coin: [300, () => { for (const at of [0, .15]) { tone({ f: 470, to: 300, d: .13, v: .3, w: 'sawtooth', at }); tone({ f: 940, to: 610, d: .11, v: .12, w: 'square', at }); } hiss(2400, .3, .3, 2, 0, 700); }], crac: [300, () => { for (const [at, f] of [[0, 1900], [.05, 1300], [.13, 2300]]) hiss(f, .05, .7, 1.2, at); tone({ f: 190, to: 70, d: .3, v: .3, w: 'square', at: .04 }); }],
  wipe: [2000, () => { [58, 57, 56, 55].forEach((n, i) => tone({ f: hz(n), to: i === 3 ? hz(n) * .82 : undefined, d: i === 3 ? 1.3 : .34, v: .3, w: 'sawtooth', at: i * .36 })); }], leurre: [200, () => { tone({ f: 140, to: 420, d: .22, v: .3, w: 'sawtooth' }); hiss(900, .2, .3, 2, .1); }],
};
/** Le vent de la montagne : un souffle continu, plus ou moins fort (0 : silence) */
let bise: { g: GainNode; v: number } | null = null;
export function vent(v: number): void {
  if (!ac || (!bise && !v)) return; if (bise && bise.v === v) return;
  if (!bise) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), q = ac.createGain(), o2 = ac.createOscillator(), q2 = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 2.6; g.gain.value = 0;
    o.frequency.value = .19; q.gain.value = 230; o.connect(q); q.connect(f.frequency); o2.frequency.value = .47; q2.gain.value = 90; o2.connect(q2); q2.connect(f.frequency); s.connect(f); f.connect(g); g.connect(sfx); s.start(); o.start(); o2.start(); bise = { g, v: 0 };
  }
  bise.v = v; bise.g.gain.setTargetAtTime(v * .3, ac.currentTime, v ? .7 : .9);
}
export function play(k: string): void { if (!ac || !conf.sfx || ac.state !== 'running') return; const s = S[k]; if (!s) return; const n = performance.now(); if (n - (last.get(k) ?? 0) < s[0]) return; last.set(k, n); s[1](); }
export const SKILL_SOUND: Record<string, string> = { garde: 'garde', charge: 'boom', cloche: 'cloche', tir: 'tir', pluie: 'tir', filet: 'tir', feu: 'feu', gel: 'gel', foudre: 'foudre', rage: 'tir', saut: 'boom', cri: 'cri', the: 'soin', benediction: 'soin', ebouillante: 'feu', releve: 'sombre', malediction: 'sombre', drain: 'sombre', diablotin: 'feu', portail: 'aspire', demon: 'demon', dos: 'lame', danse: 'lames', fumigene: 'fumee', tourelle: 'clac', mines: 'clac', baril: 'clac', terresainte: 'saint', hardi: 'garde', jugement: 'cloche', ours: 'ours', seve: 'soin', racines: 'racine', ritournelle: 'accord', bis: 'accord', berceuse: 'berceuse', correction: 'aboie', rapporte: 'aboie', citation: 'aboie', marmite: 'bouillon', poele: 'poele', platdujour: 'bouillon', grandrayon: 'rayon', miroirs: 'clac', purge: 'fumee', ikoa: 'grince', lecture: 'pages', retard: 'cri', duel: 'epees', botte: 'lames', riposte: 'epees', mur: 'toc', imitation: 'toc', faitlemort: 'plop' };
