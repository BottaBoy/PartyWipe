// « Bataille de château », essai brut : la bataille est calculée ici, robots compris, et l'écran ajoute les deux châteaux, la petite carte, le retour et le choix de la cible.
import { CHAMP, CHATEAUX, PATIENCE, abattuB, DT, ROUTES, SIZE, batSnap, choose, newBataille, pasBataille, placeTour, rappelle, rassemble, reroll, results, robotB, setInput, tap, trempe, viseHeros, type Bataille, type Ev, type NiveauB, type PartySnap, type PlayerSetup, type Result, type ScoreB, type Snap } from '@pw/engine';
import { ask, clock, ecrit, h, version } from '../ui/dom';
import { tr } from '../i18n/tr';
import { signeB } from '../art/chateaux';
import * as A from '../art/art';
import { music, play } from './audio';
import { Play } from './play';
import type { Source, View } from './source';

/** Mon camp, les joueurs du château du bas puis du haut, et la force des robots */
export interface ReglagesB { c: number; equipes: [PlayerSetup[], PlayerSetup[]]; niv: NiveauB; graine: number }
/** Ce que la page de fin raconte */
export interface FinB { c: number; gagne: boolean; arret: boolean; t: number; sc: [ScoreB, ScoreB]; vie: [number, number]; eux: Result[] }
const mele = (a: number, b: number, k: number) => a + (b - a) * k;

export class SourceB implements Source {
  solo = true; paused = false; /** Une vraie bataille ne s'arrête pas pour une carte */ dynamic = true; seed = CHAMP; onEvents: Source['onEvents'] = () => {}; onOver: Source['onOver'] = () => {}; readonly bataille = true;
  readonly b: Bataille; fin: FinB | null = null; private robots: (() => void)[] = []; private a: Snap; private z: Snap; private acc = 0; private fini = 0; /** Pour les essais : le temps va quatre fois plus vite ; un robot joue à ma place */ vite = false; moi: (() => void) | null = null;
  constructor(public me: string, private r: ReglagesB) {
    const b = this.b = newBataille(r.equipes, r.graine); this.robots = r.equipes.flatMap((l, c) => l.filter((p) => p.id !== me).map((p) => { trempe(b, c, p.id, r.niv); return robotB(b, c, p.id, r.niv); })); this.a = this.z = this.photo();
  }
  private get g() { return this.b.g[this.r.c]; }
  private photo(): Snap { const ev = this.b.g.map((g) => { const l = g.ev; g.ev = []; return l; }) as [Ev[], Ev[]]; return batSnap(this.b, this.r.c, this.me, ev); }
  view(dt: number): View {
    if (!this.paused && !this.fin) {
      this.acc = Math.min(this.acc + dt * (this.vite ? 4 : 1), this.vite ? .4 : .2); while (this.acc >= DT && !this.fin) { this.acc -= DT; for (const f of this.robots) f(); this.moi?.(); pasBataille(this.b); this.a = this.z; this.z = this.photo(); if (this.z.ev.length) this.onEvents(this.z.ev, this.z); if (this.b.fin) this.termine(false); }
    }
    const k = this.fin ? 1 : Math.min(1, this.acc / DT), p = this.a.pl[0], q = this.z.pl[0]; let x = mele(p.x, q.x, k), y = mele(p.y, q.y, k); if (Math.hypot(q.x - p.x, q.y - p.y) > 400) { x = q.x; y = q.y; }
    if (this.fin && this.b.fin) { this.fini = Math.min(1, this.fini + dt * 1.6); const o = CHATEAUX[1 - this.b.fin.c], u = 1 - (1 - this.fini) ** 3; x = mele(x, o.x, u); y = mele(y, o.y - 40, u); } // à la fin, on regarde tomber le château
    return { a: this.a, b: this.z, k, off: { x: 0, y: 0 }, cam: { x, y } };
  }
  private termine(arret: boolean): void {
    if (this.fin) return; const b = this.b, c = this.r.c, gagne = b.fin?.c === c, moi = results(b.g[c]); this.fin = { c, gagne, arret, t: b.t, sc: b.score, vie: b.ch.map((m) => Math.max(0, Math.round(m.hp / m.max * 100))) as [number, number], eux: results(b.g[1 - c]) };
    this.onOver([...moi.filter((r) => r.id === this.me), ...moi.filter((r) => r.id !== this.me)].map((r) => ({ ...r, killer: arret ? 'abandon' : gagne ? 'bravo' : 'b_heros' })));
  }
  essai = (k: string): void => {
    const b = this.b, c = this.r.c, tombe = (l: Bataille['ch'][number][], q: number) => { for (const m of l) if (m.hp > 0 && !b.fin) { m.hp = 0; abattuB(b.g[q], m, 0); } };
    if (k === 'robot') this.moi = this.moi ? null : robotB(b, c, this.me, this.r.niv); else if (k === 'vite') this.vite = !this.vite; else if (k === 'saute') { const f = this.moi ?? robotB(b, c, this.me, this.r.niv); for (let i = 0; i < 5400 && !b.fin; i++) { for (const r of this.robots) r(); f(); pasBataille(b); for (const g of b.g) g.ev = []; } this.a = this.z = this.photo(); } else if (k === 'maitres') b.t = Math.max(b.t, PATIENCE - 6); else if (k === 'route') tombe(b.tr[1 - c].filter((m) => m.b!.v === 0), c); else if (k === 'gagne') tombe([b.ch[1 - c]], c); else if (k === 'perd') tombe([b.ch[c]], 1 - c); if (b.fin) this.termine(false);
  };
  input(x: number, y: number): void { if (!this.moi) setInput(this.g, this.me, x, y); }
  tap(i: number, j: number, q: number): void { if (!this.paused) tap(this.g, this.me, i, j, q); }
  choose(i: number): void { choose(this.g, this.me, i); this.z = this.photo(); }
  reroll(): void { reroll(this.g, this.me); this.z = this.photo(); }
  rassemble(): void { if (!this.paused) rassemble(this.g, this.me); }
  rappel(): void { if (!this.paused) rappelle(this.b, this.r.c, this.me); }
  vise(): void { if (!this.paused) viseHeros(this.b, this.r.c, this.me); }
  vote(): void { /* pas de butin à partager */ }
  quit(): void { this.termine(true); }
  save(): void { /* un essai ne se garde pas */ }
  close(): void { /* idem */ }
}

const RAP = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="M-17,18V-4H-10V-10H-4V-4H4V-10H10V-4H17V18Z" fill="#FFFBEF" stroke="#3A2010" stroke-width="3" stroke-linejoin="round"/><path d="M-5,18V9C-5,3 5,3 5,9V18Z" fill="#3A2010"/><path d="M0,-22V-9M-6,-14L0,-8L6,-14" fill="none" stroke="#F2C54B" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const VISE = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="13" fill="none" stroke="#FFFBEF" stroke-width="4.200"/><path d="M0,-21V-9M0,21V9M-21,0H-9M21,0H9" stroke="#FFFBEF" stroke-width="4.200" stroke-linecap="round"/><circle r="4" fill="#F2C54B"/></svg>';
const BLEU = '#2F6FD6', ROUGE = '#D0402A';
/** Le fond de la petite carte, dessiné une fois */
function fondCarte(n: number): HTMLCanvasElement {
  const e = document.createElement('canvas'); e.width = e.height = n; const g = e.getContext('2d')!, k = n / SIZE; g.fillStyle = '#E3B08C'; g.fillRect(0, 0, n, n / 2); g.fillStyle = '#BFCA6E'; g.fillRect(0, n / 2, n, n / 2); g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [[300, '#8A6B3A'], [220, '#F3E6C4']] as const) { g.strokeStyle = g.fillStyle = c; g.lineWidth = w * k; for (const r of ROUTES) { g.beginPath(); r.p.forEach((q, i) => { if (i) g.lineTo(q.x * k, q.y * k); else g.moveTo(q.x * k, q.y * k); }); g.stroke(); } for (const q of CHATEAUX) { g.beginPath(); g.arc(q.x * k, q.y * k, (w + 110) * k, 0, 7); g.fill(); } } return e;
}
export class PlayB extends Play {
  /** Rempli par build(), que le constructeur de Play appelle : surtout pas de valeur de départ ici */
  declare private B: { fond: HTMLCanvasElement; cv: HTMLCanvasElement; tic: number; avant: Map<string, number>; alerte: Map<string, number>; dit: number };
  private get sb(): SourceB { return this.src as SourceB; }
  protected override build(): void {
    super.build(); const e = this.hud, c = this.sb.b ? (this.sb as unknown as { r: ReglagesB }).r.c : 0; this.root.classList.add('bat'); this.scene.loupe = .8;
    const cv = h<HTMLCanvasElement>('canvas.bmap', { width: 300, height: 300, role: 'img', 'aria-label': 'La petite carte' }); this.B = { fond: fondCarte(300), cv, tic: 0, avant: new Map(), alerte: new Map(), dit: -99 };
    const camp = (k: number, cl: string) => { const vie = h('i'), n = h('b'), el = h(`div.bch.${cl}`, { role: 'img' }, h('span.bsi', { html: A.svgWrap(signeB(CHATEAUX[k].id, 1), '-34 -36 68 68') }), h('span.bvie', null, vie, n)); return { el, vie, n }; }, m = camp(c, 'moi'), f = camp(1 - c, 'eux');
    e.bmoi = m.el; e.bmv = m.vie; e.bmn = m.n; e.beux = f.el; e.bev = f.vie; e.ben = f.n; e.bsc = h('b.bsc', { role: 'img' }, '0 – 0'); e.top.append(h('div.bchs', null, m.el, e.bsc, f.el), e.bcap = h('div.cap.bcap', { hidden: true })); e.time.after(e.bvag = h('span.bvag'));
    e.brap = h('button.ral.brap', { 'aria-label': 'Rentrer au château', title: 'Rentrer au château : cinq secondes sans bouger et sans prendre de coup.' }, h('span.rali', { html: RAP }), h('span.ralt', null, 'Rentrer'), h('kbd', { 'aria-hidden': 'true' }, 'B')); e.bvis = h('button.ral.bvis', { 'aria-pressed': 'false', title: 'Viser d’abord les héros d’en face, ou le plus proche.' }, h('span.rali', { html: VISE }), h('span.ralt', null, 'Les héros d’abord'), h('kbd', { 'aria-hidden': 'true' }, 'V'));
    for (const [b, f2] of [[e.brap, () => this.rentre()], [e.bvis, () => this.change()]] as const) { b.addEventListener('pointerdown', (v) => { v.preventDefault(); v.stopPropagation(); f2(); }); b.addEventListener('click', (v) => { if (v.detail === 0) f2(); }); }
    const rang = h('div.bact'); e.ral.before(rang); rang.append(e.brap, e.bvis, e.ral); this.root.append(cv);
  }
  private rentre(): void { if (this.over || this.menu) return; const s = this.view?.b.bat; if (s?.f) { this.note('Tu y es déjà.', 'bien'); return; } this.sb.rappel(); play('leurre'); this.hudAt = 0; }
  private change(): void { if (this.over || this.menu) return; this.sb.vise(); play('clic'); this.hudAt = 0; }
  protected override touche(e: KeyboardEvent): void { if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !this.menu && !this.over && (e.code === 'KeyB' || e.code === 'KeyV')) { e.preventDefault(); if (e.code === 'KeyB') this.rentre(); else this.change(); return; } super.touche(e); }
  protected override allies(l: PartySnap[]): void { super.allies(l.filter((p) => !p.en)); }
  protected override arrows(v: View): void { super.arrows({ ...v, b: { ...v.b, pl: v.b.pl.filter((p) => !p.en) } }); }
  /** Ici, une carte n'arrête jamais la bataille */
  override setDynamic(): void { /* rien à changer */ }
  protected override paint(s: Snap): void {
    super.paint(s); const e = this.hud, b = s.bat; if (!b) return; const moi = b.c, eux = 1 - moi, w = (o: HTMLElement, v: number) => { const q = `${v}%`; if (o.style.width !== q) o.style.width = q; }, dit = (o: HTMLElement, t: string) => { const q = tr(t); if (o.getAttribute('aria-label') !== q) o.setAttribute('aria-label', q); };
    ecrit(e.bvag, b.p ? b.p <= 60 ? `Les Maîtres se lèvent dans ${b.p} s` : `Vague dans ${b.v} s` : 'Les Maîtres sont debout !'); e.bvag.classList.toggle('vite', b.p <= 60);
    for (const [k, el, v, n] of [[moi, e.bmoi, e.bmv, e.bmn], [eux, e.beux, e.bev, e.ben]] as const) { const [p, , prot] = b.h[k]; w(v, p); ecrit(n, `${p} %`); el.classList.toggle('prot', !!prot); dit(el, `${k === moi ? 'Ton château' : 'Le château d’en face'} : ${p} %${prot ? ', protégé par ses tours' : ''}`); }
    const sc = `${b.sc[moi].k} – ${b.sc[eux].k}`; if (e.bsc.textContent !== sc) e.bsc.textContent = sc; dit(e.bsc, `Héros mis à terre : ${b.sc[moi].k} par ton camp, ${b.sc[eux].k} par l’autre`);
    e.brap.classList.toggle('on', b.r > 0); e.brap.classList.toggle('off', !!b.f); if (b.r > 0) e.brap.style.setProperty('--v', `${Math.round(b.r * 360)}deg`); e.bvis.classList.toggle('mis', !!b.vi); e.bvis.setAttribute('aria-pressed', String(!!b.vi));
    const l = s.pl[0].h.map((q) => q[3]), t = this.over ? '' : l.every((d) => d > 0) ? `Retour au combat dans ${Math.min(...l)} s` : b.r > 0 ? 'Retour au château : ne bouge plus' : l.some((d) => d > 880) ? 'Un héros t’attend au château' : b.tr > .5 && s.t < 150 ? 'Personne autour : ton équipe trotte' : s.t < 40 ? 'Avance avec tes sbires : seul contre une tour, tu perds' : s.t < 75 ? 'Achève les sbires de près pour gagner des niveaux' : ''; e.bcap.hidden = !t; if (t) ecrit(e.bcap, t);
    this.sonne(s); if (++this.B.tic % 2) this.carte(s);
  }
  /** On attaque une de mes tours, ou mon château : la petite carte clignote, et un mot le dit de temps en temps */
  private sonne(s: Snap): void {
    const b = s.bat!, B = this.B, voit = (k: string, v: number, t: string) => { const a = B.avant.get(k) ?? v; B.avant.set(k, v); if (v >= a || !v) return; B.alerte.set(k, s.t); if (s.t - B.dit > 24 && a < 97) { B.dit = s.t; this.note(t, 'neuf'); } }; for (const [c, v, n, hp] of b.t) if (c === b.c) voit(`${v}${n}`, hp, `On attaque ta tour, ${v ? 'à droite' : 'à gauche'} !`); voit('c', b.h[b.c][0], 'On attaque ton château !');
  }
  private carte(s: Snap): void {
    const b = s.bat!, B = this.B, g = B.cv.getContext('2d')!, n = B.cv.width, k = n / SIZE, rond = (x: number, y: number, r: number, c: string, t = 0) => { g.beginPath(); g.arc(x * k, y * k, r, 0, 7); g.fillStyle = c; g.fill(); if (t) { g.lineWidth = t; g.strokeStyle = '#3A2010'; g.stroke(); } }, clig = (q: string) => s.t - (B.alerte.get(q) ?? -9) < 1.6 && Math.floor(s.t * 5) % 2 === 0; g.drawImage(B.fond, 0, 0);
    for (const [x, y, c] of b.s) rond(x, y, 3, c === b.c ? BLEU : ROUGE);
    for (const [c, v, r, hp] of b.t) { const q = placeTour(c, v, r), x = q.x * k, y = q.y * k, d = 8; g.lineWidth = 3; g.strokeStyle = '#3A2010'; if (!hp) { g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); continue; } g.fillStyle = c === b.c ? clig(`${v}${r}`) ? '#FFFBEF' : BLEU : ROUGE; g.fillRect(x - d, y - d, 2 * d, 2 * d); g.strokeRect(x - d, y - d, 2 * d, 2 * d); }
    b.h.forEach((q, c) => rond(CHATEAUX[c].x, CHATEAUX[c].y, 17, c === b.c ? clig('c') ? '#FFFBEF' : BLEU : ROUGE, 3.5));
    for (const [x, y, c, bas, moi] of [...b.e].sort((p, q) => p[4] - q[4])) if (!bas) rond(x, y, moi ? 11 : 9, moi ? '#6FBF3C' : c === b.c ? '#8FBDF5' : '#FF8A6E', 3.5);
    const z = this.scene.zoom, vw = this.scene.w / z * k, vh = this.scene.h / z * k; g.strokeStyle = '#FFFBEF'; g.lineWidth = 2.5; this.efface(b); g.strokeRect(this.scene.cx * k - vw / 2, this.scene.cy * k - vh * this.scene.fy, vw, vh);
  }
  /** Un héros se bat sous la petite carte : elle s'efface pour le laisser voir */
  private efface(b: NonNullable<Snap['bat']>): void {
    const S = this.scene, { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = this.B.cv, M = 34 * S.zoom, sous = b.e.some(([x, y, , bas]) => { const X = (x - S.cx) * S.zoom + S.w / 2, Y = (y - 26 - S.cy) * S.zoom + S.h * S.fy; return !bas && X > l - M && X < l + w + M && Y > t - M && Y < t + h + M; }); this.B.cv.classList.toggle('voile', sous);
  }
  override pause(): void {
    if (this.over) return; if (this.menu) { this.resume(); return; } play('clic'); const s = this.view?.b;
    this.overlay(h('div.sheet', null, h('h2', null, 'Pause'), h('p', null, 'Casse les tours d’une route, puis le château. Les tours tombent dans l’ordre, la plus avancée d’abord. Reste avec tes sbires : sans eux, une tour ne craint presque rien.'), h('p', null, 'Rentrer au château soigne l’équipe, et ramène les héros tombés.'), s ? h('p.hint', null, `Temps passé : ${clock(s.t)}`) : null,
      h('div.col', null, h('button.btn.go', { onclick: () => this.resume() }, 'Reprendre'), h('button.btn', { onclick: () => this.overlay(this.o.settings(() => { this.resume(); this.pause(); })) }, 'Réglages'), h('button.btn.red', { onclick: async () => { if (await ask('Abandonner ?', 'L’essai s’arrête ici.', 'Abandonner', 'Continuer', true)) { this.resume(); this.src.quit(); } } }, 'Abandonner')), version(),
      this.o.admin ? h('div.essais', null, h('h3', null, 'Essais (admin)'), h('div.egr', null, ...([['robot', this.sb.moi ? 'Je reprends la main' : 'Un robot joue pour moi'], ['vite', this.sb.vite ? 'Vitesse normale' : 'Quatre fois plus vite'], ['saute', 'Avancer de trois minutes'], ['route', 'Ouvrir une route'], ['maitres', 'Les Maîtres se lèvent'], ['gagne', 'Gagner'], ['perd', 'Perdre']] as const).map(([k, t]) => h('button.btn', { 'data-e': k, onclick: () => { this.sb.essai(k); this.resume(); } }, t)))) : null));
  }
  override close(): void { super.close(); music(null); }
}
