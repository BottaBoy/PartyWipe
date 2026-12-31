// La boîte à outils des sons fabriqués : une note, un souffle, une cloche, une corde, une voix, un choc. `K` règle le prochain son : son heure, sa force, sa hauteur, et de combien de demi-tons il monte.
type Vib = [vitesse: number, ampleur: number];
type Voyelle = 'a' | 'e' | 'i' | 'o' | 'u';
const VOYELLES: Record<Voyelle, number[]> = { a: [780, 1200, 2600], e: [430, 1900, 2600], i: [290, 2250, 3000], o: [440, 820, 2600], u: [310, 720, 2400] };
export type Boite = ReturnType<typeof boite>;
export function boite(ac: BaseAudioContext, sortie: AudioNode, bruit: AudioBuffer) {
  const K = { t: 0, fort: 1, haut: 1, ton: 0 }, cordes = new Map<number, AudioBuffer>(), hz = (n: number) => 440 * 2 ** ((n + K.ton - 69) / 12), R = (a: number, b: number) => a + Math.random() * (b - a);
  const env = (g: GainNode, t: number, a: number, d: number, v: number) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(d, a + .01)); };
  /** Une note qui glisse de `f` à `to`. `a` : attaque */
  const t = (f: number, to: number, d: number, v: number, w: OscillatorType = 'triangle', at = 0, o: { a?: number; vib?: Vib } = {}): void => {
    const T = K.t + at, q = ac.createOscillator(), g = ac.createGain(); q.type = w; q.frequency.setValueAtTime(f * K.haut, T); if (to && to !== f) q.frequency.exponentialRampToValueAtTime(to * K.haut, T + d);
    if (o.vib) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = o.vib[0]; a.gain.value = o.vib[1]; l.connect(a); a.connect(q.frequency); l.start(T); l.stop(T + d + .03); } env(g, T, o.a ?? .006, d, v * K.fort); q.connect(g); g.connect(sortie); q.start(T); q.stop(T + d + .03);
  };
  /** Un souffle : du bruit filtré qui glisse de `f` à `to`. `q` : sa finesse */
  const h = (f: number, to: number, d: number, v: number, q = 1, at = 0, a = .003): void => { const T = K.t + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bruit; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * K.haut, T); if (to && to !== f) b.frequency.exponentialRampToValueAtTime(to * K.haut, T + d); env(g, T, a, d, v * K.fort); s.connect(b); b.connect(g); g.connect(sortie); s.start(T, R(0, .9)); s.stop(T + d + .03); };
  /** Une cloche, une poêle : des partiels qui s'éteignent. `r` : leurs rapports */
  const b = (f: number, d: number, v: number, at = 0, r: readonly number[] = [1, 2.76, 5.4]): void => r.forEach((k, i) => t(f * k, f * k * .997, d / (1 + i * .55), v / (1 + i * .8), 'sine', at, { a: .002 }));
  /** Une corde pincée */
  const p = (n: number, v: number, at = 0, d = 1): void => { const c = cordes.get(n) ?? pince(ac, n, 1.3); cordes.set(n, c); const T = K.t + at, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = c; s.playbackRate.value = 2 ** (K.ton / 12) * K.haut; g.gain.setValueAtTime(v * K.fort, T); g.gain.setTargetAtTime(0, T + d * .6, d * .15); s.connect(g); g.connect(sortie); s.start(T); s.stop(T + d + .2); };
  /** Une voix : `f` vers `to`, d'une voyelle à l'autre */
  const x = (f: number, to: number, d: number, v: number, A: Voyelle = 'a', B: Voyelle = A, at = 0, o: { vib?: Vib } = {}): void => {
    const T = K.t + at, s = ac.createOscillator(), e = ac.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * K.haut, T); if (to !== f) s.frequency.exponentialRampToValueAtTime(to * K.haut, T + d); e.gain.setValueAtTime(0, T); e.gain.linearRampToValueAtTime(v * K.fort * 2.2, T + Math.min(.03, d * .2)); e.gain.setValueAtTime(v * K.fort * 2.2, T + d * .6); e.gain.exponentialRampToValueAtTime(.0008, T + d);
    if (o.vib) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = o.vib[0]; a.gain.value = o.vib[1]; l.connect(a); a.connect(s.frequency); l.start(T); l.stop(T + d); }
    VOYELLES[A].forEach((f1, i) => { const q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'bandpass'; q.Q.value = 7 + i * 2; q.frequency.setValueAtTime(f1, T); q.frequency.linearRampToValueAtTime(VOYELLES[B][i], T + d * .8); g.gain.value = [1, .7, .35][i]; s.connect(q); q.connect(g); g.connect(e); }); e.connect(sortie); s.start(T); s.stop(T + d + .02);
  };
  /** Un gros choc : un grave qui tombe, et un souffle */
  const m = (v = .5, at = 0, f = 120, d = .35): void => { t(f, f * .3, d, v, 'sine', at, { a: .003 }); h(260, 70, d * .9, v * 1.1, .7, at); };
  return { K, t, h, b, p, x, m, hz, R, fois: (k: number, f: (i: number) => void) => { for (let i = 0; i < k; i++) f(i); } };
}
/** Corde pincée (Karplus-Strong) : à calculer une fois par note */
export function pince(ac: BaseAudioContext, n: number, d: number): AudioBuffer {
  const sr = ac.sampleRate, N = Math.round(sr / (440 * 2 ** ((n - 69) / 12))), L = Math.round(sr * d), b = ac.createBuffer(1, L, sr), y = b.getChannelData(0); let p = 0;
  for (let i = 0; i < N; i++) { p = p * .45 + (Math.random() * 2 - 1) * .55; y[i] = p; } for (let i = N; i < L; i++) y[i] = (y[i - N] + y[i - N + 1 < i ? i - N + 1 : i - N]) * .4975; for (let i = 0; i < L; i++) y[i] *= Math.min(1, (L - i) / 4000); return b;
}
