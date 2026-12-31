// « Bataille de château » : la bataille calculée ici quand on est le seul humain, et l'écran, le même en solo et à plusieurs. Il ajoute les châteaux, la petite carte, les nouvelles, le retour et le choix de la cible.
import { F, CHAMP, CHAMP3, DT, HEROES, NOM_LIEU, PATIENCE, PLANS, SIZE, SWEET, abattuB, batSnap, choose, coteB, finB, newBataille, pasBataille, placeTour, planB, rangB, rappelle, rassemble, reroll, robotB, setInput, tap, trempe, viseHeros, type Annonce, type Bataille, type Ev, type FinB, type LieuK, type Mob, type NiveauB, type PartySnap, type PlanB, type PlayerSetup, type Snap } from '@pw/engine';
import { ask, brut, clock, ecrit, h, version } from '../ui/dom';
import { tr } from '../i18n/tr';
import { signeB } from '../art/chateaux';
import { CADRE_LIEU, signeLieu } from '../art/lieux';
import * as A from '../art/art';
import { GAIN, TONS, secteur } from '../render/bataille';
import { LOUPE_BAT } from '../render/scene';
import { music, play } from './audio';
import { MARCHE, Play } from './play';
import { actionDe, type Action } from './touches';
import { axe, kbd, signeDe } from '../ui/manette';
import { bond, type Source, type View } from './source';

/** Mon camp, les joueurs de chaque château, la force des robots, et le numéro de la partie au serveur */
export interface ReglagesB { c: number; equipes: PlayerSetup[][]; niv: NiveauB; graine: number; run?: string }
const mele = (a: number, b: number, k: number) => a + (b - a) * k;

export class SourceB implements Source {
  solo = true; paused = false; /** Une vraie bataille ne s'arrête pas pour une carte */ dynamic = true; seed: number; onEvents: Source['onEvents'] = () => {}; onOver: Source['onOver'] = () => {};
  readonly b: Bataille; fin: FinB | null = null; private robots: (() => void)[] = []; private a: Snap; private z: Snap; private acc = 0; /** Pour les essais : le temps va quatre fois plus vite ; un robot joue à ma place */ vite = false; moi: (() => void) | null = null;
  constructor(public me: string, private r: ReglagesB) {
    const b = this.b = newBataille(r.equipes, r.graine); this.seed = b.n === 3 ? CHAMP3 : CHAMP; this.robots = r.equipes.flatMap((l, c) => l.filter((p) => p.id !== me).map((p) => { trempe(b, c, p.id, r.niv); return robotB(b, c, p.id, r.niv); })); this.a = this.z = this.photo();
  }
  private get g() { return this.b.g[this.r.c]; }
  private photo(): Snap { const ev = this.b.g.map((g): Ev[] => { const l = g.ev; g.ev = []; return l; }); return batSnap(this.b, this.r.c, this.me, ev); }
  view(dt: number): View {
    if (!this.paused && !this.fin) {
      this.acc = Math.min(this.acc + dt * (this.vite ? 4 : 1), this.vite ? .4 : .2); while (this.acc >= DT && !this.fin) { this.acc -= DT; for (const f of this.robots) f(); this.moi?.(); pasBataille(this.b); this.a = this.z; this.z = this.photo(); if (this.z.ev.length) this.onEvents(this.z.ev, this.z); if (this.b.fin) this.termine(); }
    }
    const k = this.fin ? 1 : Math.min(1, this.acc / DT), q = this.lui(this.z), p = this.lui(this.a), s = bond(p, q); return { a: this.a, b: this.z, k, off: { x: 0, y: 0 }, cam: { x: s ? q.x : mele(p.x, q.x, k), y: s ? q.y : mele(p.y, q.y, k) } };
  }
  private lui = (s: Snap): PartySnap => s.pl.find((p) => p.id === this.me)!;
  private termine(): void { if (this.fin) return; const f = this.fin = finB(this.b); this.onOver([...f.camps[this.r.c]].sort((a, z) => Number(z.id === this.me) - Number(a.id === this.me))); }
  essai = (k: string): void => {
    const b = this.b, c = this.r.c, tombe = (l: Mob[], q: number) => { for (const m of l) if (m.hp > 0 && !b.fin) { m.hp = 0; abattuB(b.g[q], m, 0); } };
    if (k === 'robot') this.moi = this.moi ? null : robotB(b, c, this.me, this.r.niv); else if (k === 'vite') this.vite = !this.vite; else if (k === 'saute') { const f = this.moi ?? robotB(b, c, this.me, this.r.niv); for (let i = 0; i < 5400 && !b.fin; i++) { for (const r of this.robots) r(); f(); pasBataille(b); for (const g of b.g) g.ev = []; } this.a = this.z = this.photo(); } else if (k === 'maitres') b.leveA = Math.min(b.leveA, b.t + 6); else if (k === 'route') b.g.forEach((_, e) => { if (e !== c) tombe(b.tr[e].filter((m) => planB(this.seed).routes[m.b!.v].a === c || planB(this.seed).routes[m.b!.v].b === c), c); }); else if (k === 'lieux') { for (const l of b.lieux) if (!l.st) l.t = 0; } else if (k === 'gagne') b.ch.forEach((m, e) => { if (e !== c) tombe([m], c); }); else if (k === 'tombe') tombe([b.ch[(c + 1) % b.n]], c); else if (k === 'perd') tombe([b.ch[c]], (c + 1) % b.n); if (b.fin) this.termine();
  };
  input(x: number, y: number): void { if (!this.moi) setInput(this.g, this.me, x, y); }
  tap(i: number, j: number, q: number): void { if (!this.paused) tap(this.g, this.me, i, j, q); }
  choose(i: number): void { choose(this.g, this.me, i); this.z = this.photo(); }
  reroll(): void { reroll(this.g, this.me); this.z = this.photo(); }
  rassemble(): void { if (!this.paused) rassemble(this.g, this.me); }
  rappel(): void { if (!this.paused) rappelle(this.b, this.r.c, this.me); }
  vise(): void { if (!this.paused) viseHeros(this.b, this.r.c, this.me); }
  
  quit(): void { this.termine(); }
  save(): void { /* une bataille ne se reprend pas plus tard */ }
  close(): void { /* idem */ }
}

const RAP = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="M-17,18V-4H-10V-10H-4V-4H4V-10H10V-4H17V18Z" fill="#FFFBEF" stroke="#3A2010" stroke-width="3" stroke-linejoin="round"/><path d="M-5,18V9C-5,3 5,3 5,9V18Z" fill="#3A2010"/><path d="M0,-22V-9M-6,-14L0,-8L6,-14" fill="none" stroke="#F2C54B" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const VISE = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="13" fill="none" stroke="#FFFBEF" stroke-width="4.200"/><path d="M0,-21V-9M0,21V9M-21,0H-9M21,0H9" stroke="#FFFBEF" stroke-width="4.200" stroke-linecap="round"/><circle r="4" fill="#F2C54B"/></svg>';
/** Ce qui a mis un héros à terre, quand ce n'est pas un autre joueur */
const PAR = { tour: '<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="M-12,20L-9,-6H9L12,20Z" fill="#DCD3C0" stroke="#3A2010" stroke-width="3.200" stroke-linejoin="round"/><path d="M-15,-6V-19H-8V-14H-3.500V-19H3.500V-14H8V-19H15V-6Z" fill="#F2C54B" stroke="#3A2010" stroke-width="3.200" stroke-linejoin="round"/><path d="M-3.500,20V11C-3.500,6 3.500,6 3.500,11V20Z" fill="#3A2010"/></svg>', sbire: '<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="M-14,16L12,-14M14,16L-12,-14" stroke="#3A2010" stroke-width="9" stroke-linecap="round"/><path d="M-14,16L12,-14M14,16L-12,-14" stroke="#DCE6F2" stroke-width="4" stroke-linecap="round"/><path d="M-17,7L-7,17M17,7L7,17" stroke="#3A2010" stroke-width="5.500" stroke-linecap="round"/></svg>' };
const FIL = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="M-22,4H-11M22,4H11" stroke="#3A2010" stroke-width="5" stroke-linecap="round"/><path d="M-12,-5H-4V13H-12ZM12,-5H4V13H12Z" fill="#F2C54B" stroke="#3A2010" stroke-width="3" stroke-linejoin="round"/><path d="M-3,-12L-6,-19M3,-12L6,-19M0,-13V-21" stroke="#C5341F" stroke-width="3.600" stroke-linecap="round"/></svg>';
/** L'emblème d'un château, bien au milieu de son rond : la citrouille est posée sur ses pieds, les autres sont centrés */
const ecu = (k: PlanB['chateaux'][number]['id']): string => A.svgWrap(signeB(k, 1), k === 'minuit' ? '-46 -78 92 92' : '-34 -36 68 68');
const FIL2 = FIL.replace('M-22,4H-11M22,4H11', 'M-22,4H22').replace(/<path d="M-3,-12[^>]*>/, '');
const CRANE = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="M-16,-3C-16,-24 16,-24 16,-3C16,4 12,7 10,8V17H-10V8C-12,7 -16,4 -16,-3Z" fill="#FFFBEF" stroke="#3A2010" stroke-width="3.200" stroke-linejoin="round"/><circle cx="-6.500" cy="-3" r="4.200" fill="#3A2010"/><circle cx="6.500" cy="-3" r="4.200" fill="#3A2010"/><path d="M-3.500,17V11M3.500,17V11" stroke="#3A2010" stroke-width="2.600"/></svg>';
/** Mon camp, le premier adversaire, le deuxième : les mêmes couleurs partout */
const QUI = ['moi', 'eux', 'tiers'] as const, TEINTE = ['#2F6FD6', '#D0402A', '#8A45C4'] as const, HEROS_C = ['#8FBDF5', '#FF8A6E', '#CFA3F2'] as const;
const teinte = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
/** Le fond de la petite carte, dessiné une fois : la terre de chaque château, puis les routes */
function fondCarte(n: number, P: PlanB): HTMLCanvasElement {
  const e = document.createElement('canvas'); e.width = e.height = n; const g = e.getContext('2d')!, k = n / SIZE; g.lineCap = g.lineJoin = 'round';
  P.chateaux.forEach((q, c) => { const l = secteur(P, c); g.fillStyle = teinte(TONS[q.id].fond); g.beginPath(); for (let i = 0; i < l.length; i += 2) if (i) g.lineTo(l[i] * k, l[i + 1] * k); else g.moveTo(l[i] * k, l[i + 1] * k); g.fill(); });
  for (const [w, c] of [[300, '#8A6B3A'], [220, '#F3E6C4']] as const) { g.strokeStyle = g.fillStyle = c; g.lineWidth = w * k; for (const r of P.routes) { g.beginPath(); r.p.forEach((q, i) => { if (i) g.lineTo(q.x * k, q.y * k); else g.moveTo(q.x * k, q.y * k); }); g.stroke(); } for (const q of P.chateaux) { g.beginPath(); g.arc(q.x * k, q.y * k, (w + 110) * k, 0, 7); g.fill(); } } return e;
}
const image = (svg: string): HTMLImageElement => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" '))}`; return i; };
/** Un signe dans un rond, cerclé à la couleur de son camp */
const pastille = (svg: string, rang = -1, bas = false): HTMLElement => h(`span.pf.ic${rang < 0 ? '' : `.${QUI[rang]}`}${bas ? '.bas' : ''}`, { html: svg });
/** Les conseils du début s'affichent pendant les trois premières batailles, pas plus */
const debute = (): boolean => { try { const n = Number(localStorage.getItem('pw.batailles') ?? 0); localStorage.setItem('pw.batailles', String(n + 1)); return n < 3; } catch { return true; } };
/** Une nouvelle reste ce temps-là, en secondes : sur un grand écran, puis au téléphone */
const RESTE = [6.5, 4.6] as const, LIGNES = [5, 3] as const;

export class PlayB extends Play {
  /** Rempli par build(), que le constructeur de Play appelle : surtout pas de valeur de départ ici */
  declare private B: { P: PlanB; fond: HTMLCanvasElement; cv: HTMLCanvasElement; tic: number; avant: Map<string, number>; alerte: Map<string, number>; dit: number; signes: Record<LieuK, HTMLImageElement>; murs: { el: HTMLElement; vie: HTMLElement; n: HTMLElement; sc: HTMLElement }[]; fil: { el: HTMLElement; t: number }[]; fin: number; accueil: boolean; /** Ses premières batailles : on lui donne encore quelques conseils */ novice: boolean };
  /** « Rentrer » : l'équipe s'arrête, et ne bouge plus tant qu'on ne le demande pas */ private fige: { at: number; vu: boolean } | null = null;
  private get essaiB(): SourceB | null { return this.src instanceof SourceB ? this.src : null; }
  protected override get apres(): number { return 2700; }
  protected override readonly dejaDit = true;
  protected override get ouverture(): 'combat' { return 'combat'; }
  protected override build(): void {
    super.build(); const e = this.hud, P = planB(this.src.seed); this.root.classList.add('bat', `n${P.n}`); this.vueMode = LOUPE_BAT; this.regleVue();
    const cv = h<HTMLCanvasElement>('canvas.bmap', { width: 300, height: 300, role: 'img', 'aria-label': 'La petite carte' }), signe = (k: LieuK) => image(A.svgWrap(signeLieu[k](), CADRE_LIEU.join(' '))); this.B = { P, fond: fondCarte(300, P), cv, tic: 0, avant: new Map(), alerte: new Map(), dit: -99, signes: { interim: signe('interim'), fanfare: signe('fanfare'), contrat: signe('contrat') }, murs: [], fil: [], fin: 0, accueil: false, novice: debute() };
    e.top.firstElementChild!.after(e.bchs = h('div.bchs')); e.top.append(e.bcap = h('div.cap.bcap', { hidden: true }), e.bhp, e.bfil = h('div.bfil', { role: 'log', 'aria-live': 'polite', 'aria-label': 'Nouvelles de la bataille' })); e.time.after(e.bvag = h('span.bvag'), e.bfan = h('span.bfan', { hidden: true, role: 'img' }, h('i', { html: A.svgWrap(signeLieu.fanfare(), CADRE_LIEU.join(' ')) }), e.bfs = h('b')));
    e.brap = h('button.ral.brap', { 'aria-label': 'Rentrer au château', title: 'Rentrer au château : l’équipe s’arrête, et cinq secondes plus tard elle y est. Un coup reçu, et c’est raté.' }, h('span.rali', { html: RAP }), kbd('rentre')); e.bvis = h('button.ral.bvis', { 'aria-pressed': 'false', 'aria-label': 'Les héros d’abord', title: 'Allumé : tes héros visent d’abord les héros ennemis à leur portée. Éteint : ils visent le plus proche, sbire, tour ou héros.' }, h('span.rali', { html: VISE }), kbd('vise'));
    for (const [b, f] of [[e.brap, () => this.rentre()], [e.bvis, () => this.change()]] as const) { b.addEventListener('pointerdown', (v) => { v.preventDefault(); v.stopPropagation(); f(); }); b.addEventListener('click', (v) => { if (v.detail === 0) f(); }); }
    const rang = h('div.bact', { hidden: !!this.o.spec }); e.ral.before(rang); rang.append(e.brap, e.bvis, e.ral); this.root.append(cv);
    e.pad.addEventListener('pointerdown', () => this.degage()); // le joystick, ou un clic en mode souris : on repart
  }
  // ---------- rentrer au château
  private rentre(): void {
    if (this.over || this.menu || this.o.spec) return; const b = this.view?.b.bat; if (!b) return; if (this.fige) { this.fige = null; this.src.rappel?.(); return; } if (b.f) { this.note('Tu y es déjà.', 'bien'); return; } if (this.survol?.on) return;
    this.fige = { at: performance.now(), vu: false }; this.src.input(0, 0); this.src.rappel?.(); play('leurre'); this.hudAt = 0;
  }
  private degage(): void { if (!this.fige) return; this.fige = null; const [x, y] = this.suit ? this.toMouse() : [1, 0]; if (!x && !y) this.src.rappel?.(); }
  protected override axis(): [number, number] { if (this.fige && !this.menu && axe()) this.degage(); return this.fige && !this.menu ? [0, 0] : super.axis(); }
  /** Le retour est fini, ou un coup l'a coupé : on rend la main. À l'arrivée, en mode souris, l'équipe attend que la souris bouge. */
  private suitRappel(b: NonNullable<Snap['bat']>): void { const f = this.fige; if (!f) return; if (b.r > 0) { f.vu = true; return; } if (!f.vu && performance.now() - f.at < 1500) return; this.fige = null; if (b.f && this.suit) this.mouse = null; }
  // ---------- viser
  private change(): void { if (this.over || this.menu || this.o.spec) return; const on = !this.view?.b.bat?.vi; this.src.vise?.(); play('clic'); this.hudAt = 0; this.note(on ? 'Les héros d’abord : tes héros visent les héros ennemis à leur portée.' : 'Tes héros visent l’ennemi le plus proche.', on ? 'neuf' : 'bien'); }
  protected override touche(e: KeyboardEvent): void {
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !this.menu && !this.over && (e.target as HTMLElement)?.tagName !== 'INPUT') { if (MARCHE.has(actionDe(e.code)!)) this.degage(); } super.touche(e);
  }
  protected override fait(a: Action): boolean { if (a !== 'rentre' && a !== 'vise') return super.fait(a); if (this.over || this.menu) return false; if (a === 'rentre') this.rentre(); else this.change(); return true; }
  /** Ici rien ne part tout seul. Espace lance d'abord celle dont le cercle touche au but, sinon la plus ancienne des attaques prêtes. */
  protected override best(): void { let o: [number, number] | null = null, m = 0; this.rows.forEach((r, i) => r.tiles.forEach((t, j) => { const q = this.q(t), v = q >= SWEET[0] && q <= SWEET[1] ? 100 + q : t.pret ? 50 - (t.n || 20) : 0; if (v > m) { m = v; o = [i, j]; } })); if (o) this.hit(o[0], o[1]); }
  protected override allies(l: PartySnap[]): void { super.allies(this.o.spec ? l : l.filter((p) => !p.en)); }
  /** Ici, un boss ne compte que de près, et jamais celui qui marche avec moi */
  protected override gros(s: Snap): Snap['m'] { const p = s.pl.find((q) => q.id === this.src.me); return super.gros(s).filter((q) => (!(q[5] & F.ami) || !!(q[5] & F.tiers)) && !!p && Math.hypot(q[2] - p.x, q[3] - p.y) < 420); }
  protected override arrows(v: View): void { super.arrows({ ...v, b: { ...v.b, pl: v.b.pl.filter((p) => !p.en) } }); }
  /** Ici, une carte n'arrête jamais la bataille */
  override setDynamic(): void { /* rien à changer */ }
  /** À la fin, on regarde tomber le dernier château */
  protected override cadre(v: View, dt: number): void { const b = v.b.bat; if (!b) return; this.suitRappel(b); if (b.g < 0 || !b.ko.length) return; const B = this.B, o = B.P.chateaux[b.ko[b.ko.length - 1]]; B.fin = Math.min(1, B.fin + dt * 1.1); const u = 1 - (1 - B.fin) ** 3; v.cam = { x: mele(v.cam.x, o.x, u), y: mele(v.cam.y, o.y - 40, u) }; }
  /** Les châteaux en haut de l'écran, tous sur une ligne sous l'expérience : le mien d'abord. Chacun avec sa vie, et les héros qu'il a vaincus. */
  private monte(b: NonNullable<Snap['bat']>): void {
    const { P, murs } = this.B, e = this.hud; if (murs.length) return; const un = (c: number) => { const vie = h('i'), n = h('b'), sc = h('b', null, '0'), el = h(`div.bch.${QUI[rangB(b.c, c)]}`, { role: 'img' }, h('span.bsi', { html: ecu(P.chateaux[c].id) }), h('span.bvie', null, vie, n), h('span.bsk', null, h('i', { html: PAR.sbire }), sc)); murs[c] = { el, vie, n, sc }; return el; };
    e.bchs.append(un(b.c), ...P.chateaux.flatMap((_, c) => c === b.c ? [] : [un(c)]));
  }
  private nomC(c: number): string { return this.B.P.chateaux[c].nom; }
  protected override paint(s: Snap): void {
    super.paint(s); const e = this.hud, b = s.bat; if (!b) return; this.monte(b); if (!this.o.spec) e.cap.hidden = true; const moi = b.c, B = this.B, w = (o: HTMLElement, v: number) => { const q = `${v}%`; if (o.style.width !== q) o.style.width = q; }, dit = (o: HTMLElement, t: string) => { const q = tr(t); if (o.getAttribute('aria-label') !== q) o.setAttribute('aria-label', q); };
    ecrit(e.bvag, b.p ? b.p <= 60 ? `Les Maîtres se lèvent dans ${b.p} s` : `Vague dans ${b.v} s` : 'Les Maîtres sont debout !'); e.bvag.classList.toggle('vite', b.p <= 60); const fa = b.fa[moi]; e.bfan.hidden = !fa; if (fa) { ecrit(e.bfs, `${fa} s`); dit(e.bfan, `La Fanfare joue pour vous : encore ${fa} secondes`); }
    b.h.forEach(([p, , prot], c) => { const o = B.murs[c]; w(o.vie, p); ecrit(o.n, p ? `${p} %` : 'Tombé'); ecrit(o.sc, String(b.sc[c].k)); o.el.classList.toggle('prot', !!prot && p > 0); o.el.classList.toggle('ko', !p); dit(o.el, `${c === moi && !this.o.spec ? 'Ton château' : this.nomC(c)} : ${p} %${prot ? ', protégé par ses tours' : ''}. Héros vaincus : ${b.sc[c].k}`); });
    e.brap.classList.toggle('on', b.r > 0); e.brap.classList.toggle('off', !!b.f); if (b.r > 0) e.brap.style.setProperty('--v', `${Math.round(b.r * 360)}deg`); e.bvis.classList.toggle('mis', !!b.vi); e.bvis.setAttribute('aria-pressed', String(!!b.vi));
    const l = s.pl.find((p) => p.id === this.src.me)?.h.map((q) => q[3]), rap = b.r > 0 || !!this.fige, vu = b.a.some((a) => a[5]), t = this.over || !l ? '' : l.length && l.every((d) => d > 0) ? `Retour au combat dans ${Math.min(...l)} s` : rap ? this.suit ? 'Retour au château. Un clic, et tu repars.' : 'Retour au château. Bouge, et tu l’annules.' : vu ? 'La tour te vise : sors de son cercle !' : l.some((d) => d > 880) ? 'Un héros t’attend au château' : !B.novice ? '' : b.tr > .5 && s.t < 150 ? 'Personne autour : ton équipe trotte' : s.t < 40 ? 'Avance avec tes sbires : seul contre une tour, tu perds' : s.t < 75 ? 'Achève les sbires de près pour gagner des niveaux' : ''; e.bcap.hidden = !t; if (t) ecrit(e.bcap, t);
    e.bcap.classList.toggle('canal', rap); e.bcap.classList.toggle('visee', vu && !rap); if (rap) e.bcap.style.setProperty('--p', `${Math.round(b.r * 100)}%`);
    if (!B.accueil && !this.o.spec) { B.accueil = true; if (s.t < 12 && B.novice) this.note('', 'evt', { k: 'bataille', sur: 'Bataille de château', titre: 'Tes attaques t’attendent', texte: this.wide ? `Ici, elles ne partent jamais seules : appuie sur ${signeDe('attaque')}. Quand le cercle touche la case, le coup est parfait.` : 'Ici, elles ne partent jamais seules : touche-les. Quand le cercle touche la case, le coup est parfait.', ms: 6500 }); }
    this.vieillit(s); this.sonne(s); if (++B.tic % 2) this.carte(s);
  }
  // ---------- les nouvelles
  /** Une petite ligne de signes, sous la pause. Les mots restent pour la souris et les lecteurs d'écran. `cl` : à qui elle profite. */
  private ligne(cl: number, dit: string, t: number, ...k: HTMLElement[]): void { const el = h(`div.bnv.${QUI[cl]}`, { title: dit }, h('span.sr', null, dit), ...k), F = this.B.fil; this.hud.bfil.append(el); F.push({ el, t }); while (F.length > LIGNES[this.wide ? 0 : 1]) F.shift()!.el.remove(); }
  private blason(c: number): HTMLElement { return pastille(ecu(this.B.P.chateaux[c].id), rangB(this.view?.b.bat?.c ?? 0, c)); }
  /** Un héros tombe, une tour s'écroule, un camp est signé, un joueur s'en va : tout le monde le voit, et l'entend selon son camp */
  private nouvelle(a: Annonce, s: Snap): void {
    const moi = s.bat!.c, r = rangB(moi, a.c), tete = (id: string, c: number, bas = false) => h(`span.pf.${QUI[rangB(moi, c)]}${bas ? '.bas' : ''}`, { html: A.portrait(id as keyof typeof HEROES) }), va = (cl: number, dit: string, ...k: HTMLElement[]) => this.ligne(cl, dit, s.t, ...k), epees = () => h('span.bep', { html: PAR.sbire });
    if (a.k === 'mort' && a.h && a.n !== undefined) {
      if (a.de) { const [c, id, n] = a.de; va(rangB(moi, c), `${HEROES[id].nom}, à ${n}, a vaincu ${tr(HEROES[a.h].nom)}, à ${a.n}`, tete(id, c), epees(), tete(a.h, a.c, true)); }
      else va(r ? 0 : 1, `${HEROES[a.h].nom}, à ${a.n}, est au tapis`, pastille(PAR[a.par === 'tour' ? 'tour' : 'sbire']), tete(a.h, a.c, true));
      play(r ? 'vaincu' : 'allie');
    } else if (a.k === 'wipe') { va(r ? 0 : 1, `Plus personne debout : ${tr(this.nomC(a.c))}`, pastille(CRANE), this.blason(a.c)); play(r ? 'bon' : 'glas'); }
    else if (a.k === 'tour') { const c = a.vainc ?? moi; va(rangB(moi, c), `Tour tombée : ${tr(this.nomC(a.c))}`, this.blason(c), epees(), pastille(PAR.tour, r, true)); play(!r ? 'tourperdue' : c === moi ? 'tourprise' : 'crac'); }
    else if (a.k === 'camp' && a.l) { va(r, `Signé : ${tr(NOM_LIEU[a.l])}`, this.blason(a.c), pastille(A.svgWrap(signeLieu[a.l](), CADRE_LIEU.join(' ')))); play(r ? 'evt' : 'bon'); }
    else if (a.k === 'chateau') { va(r ? 0 : 1, `Château tombé : ${tr(this.nomC(a.c))}`, pastille(CRANE), this.blason(a.c)); play('glas'); }
    else if (a.n !== undefined) { const la = a.k === 'revient'; va(r, la ? `${a.n} est de retour` : `${a.n} a perdu la liaison`, pastille(la ? FIL2 : FIL), h('b', { 'aria-hidden': 'true' }, brut(a.n))); play(la ? 'bon' : 'clic'); }
  }
  private vieillit(s: Snap): void { const F = this.B.fil, m = RESTE[this.wide ? 0 : 1]; while (F.length && s.t - F[0].t > m) F.shift()!.el.remove(); if (F.length) F[0].el.classList.toggle('part', s.t - F[0].t > m - .5); }
  protected override events(ev: Ev[], s: Snap): void {
    if (this.gone) return; if (s.bat) { this.monte(s.bat); for (const e of ev) { if (e.e === 'bk') this.nouvelle(e, s); else if (e.e === 'x' && s.pl[e.p]?.id === this.src.me) { if (e.k === 'rapla') play('retour'); else if (e.k === 'rapnon') { play('aie'); this.note('Retour raté.', 'neuf'); } } } } super.events(ev, s);
  }
  /** On attaque une de mes tours, ou mon château : la petite carte clignote, et un mot le dit de temps en temps */
  private sonne(s: Snap): void {
    const b = s.bat!, B = this.B, voit = (k: string, v: number, t: string) => { const a = B.avant.get(k) ?? v; B.avant.set(k, v); if (v >= a || !v) return; B.alerte.set(k, s.t); if (s.t - B.dit > 24 && a < 97 && !this.o.spec) { B.dit = s.t; this.ligne(1, t, s.t, k === 'c' ? this.blason(b.c) : pastille(PAR.tour, 0), h('b.eux', null, '!')); } }; for (const [c, v, n, hp] of b.t) if (c === b.c) voit(`${v}${n}`, hp, `On attaque ta tour, ${coteB(B.P, c, v)} !`); voit('c', b.h[b.c][0], 'On attaque ton château !');
  }
  private carte(s: Snap): void {
    const b = s.bat!, B = this.B, P = B.P, g = B.cv.getContext('2d')!, n = B.cv.width, k = n / SIZE, col = (c: number) => TEINTE[rangB(b.c, c)], rond = (x: number, y: number, r: number, c: string, t = 0) => { g.beginPath(); g.arc(x * k, y * k, r, 0, 7); g.fillStyle = c; g.fill(); if (t) { g.lineWidth = t; g.strokeStyle = '#3A2010'; g.stroke(); } }, clig = (q: string) => s.t - (B.alerte.get(q) ?? -9) < 1.6 && Math.floor(s.t * 5) % 2 === 0; g.drawImage(B.fond, 0, 0);
    P.lieux.forEach((L, i) => { // les camps à signer : leur signe, éteint quand ils sont vides, et le temps qui reste
      const [st, t, pr, par] = b.l[i], x = L.x * k, y = L.y * k, r = L.k === 'contrat' ? 19 : 15; if (st === 2) { rond(L.x, L.y, r + 4 + Math.sin(s.t * 6) * 2, par >= 0 ? col(par) : '#F2C54B', 2.5); if (pr) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + pr / 100 * 6.2832); g.fillStyle = '#FFFBEF'; g.fill(); } } rond(L.x, L.y, r, st ? '#FFFBEF' : '#CDBF9E', 2.5);
      if (st || !this.wide || t < 0) { g.globalAlpha = st ? 1 : .45; const q = B.signes[L.k]; if (q.complete && q.naturalWidth) g.drawImage(q, x - r * .8, y - r * .8, r * 1.6, r * 1.6); g.globalAlpha = 1; } else { g.fillStyle = '#3A2010'; g.font = `700 ${t > 99 ? 15 : 18}px Alegreya, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(t), x, y + 1); }
    });
    for (const [x, y, c] of b.s) rond(x, y, 3, col(c));
    for (const [c, v, r, hp] of b.t) { const q = placeTour(P, c, v, r), x = q.x * k, y = q.y * k, d = 8; g.lineWidth = 3; g.strokeStyle = '#3A2010'; if (!hp) { g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); continue; } g.fillStyle = c === b.c && clig(`${v}${r}`) ? '#FFFBEF' : col(c); g.fillRect(x - d, y - d, 2 * d, 2 * d); g.strokeRect(x - d, y - d, 2 * d, 2 * d); }
    b.h.forEach((q, c) => { const o = P.chateaux[c]; rond(o.x, o.y, 17, !q[0] ? '#8F8672' : c === b.c && clig('c') ? '#FFFBEF' : col(c), 3.5); if (!q[0]) { g.lineWidth = 4; g.beginPath(); g.moveTo(o.x * k - 7, o.y * k - 7); g.lineTo(o.x * k + 7, o.y * k + 7); g.moveTo(o.x * k + 7, o.y * k - 7); g.lineTo(o.x * k - 7, o.y * k + 7); g.stroke(); } });
    for (const [x, y, c, bas, moi] of [...b.e].sort((p, q) => p[4] - q[4])) if (!bas) rond(x, y, moi ? 11 : 9, moi ? '#6FBF3C' : HEROS_C[rangB(b.c, c)], 3.5);
    const z = this.scene.zoom, vw = this.scene.w / z * k, vh = this.scene.h / z * k; g.strokeStyle = '#FFFBEF'; g.lineWidth = 2.5; this.efface(b); g.strokeRect(this.scene.cx * k - vw / 2, this.scene.cy * k - vh * this.scene.fy, vw, vh);
  }
  /** Un héros se bat sous la petite carte : elle s'efface pour le laisser voir */
  private efface(b: NonNullable<Snap['bat']>): void {
    const S = this.scene, { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = this.B.cv, M = 34 * S.zoom, sous = b.e.some(([x, y, , bas]) => { const X = (x - S.cx) * S.zoom + S.w / 2, Y = (y - 26 - S.cy) * S.zoom + S.h * S.fy; return !bas && X > l - M && X < l + w + M && Y > t - M && Y < t + h + M; }); this.B.cv.classList.toggle('dessous', sous);
  }
  override pause(): void {
    if (this.over) return; if (this.menu) { this.resume(); return; } play('clic'); const s = this.view?.b, L = this.essaiB, spec = !!this.o.spec, lieux: LieuK[] = ['interim', 'fanfare', 'contrat'];
    this.overlay(h('div.sheet', null, h('h2', null, spec ? 'Tu regardes la bataille' : 'Pause'), L || spec ? null : h('p', null, this.seul ? 'Tout s’arrête, la bataille t’attend.' : 'À plusieurs, la bataille continue.', this.o.chez?.() ? [' ', this.o.chez()] : null), h('p', null, this.B.P.n === 3 ? 'Trois châteaux, et le dernier debout gagne. Casse les tours d’une route dans l’ordre, puis le château au bout.' : 'Casse les tours d’une route dans l’ordre, la plus avancée d’abord, puis le château. Reste avec tes sbires : sans eux, une tour ne craint presque rien.'), h('p', null, 'Si tu frappes un héros sous sa tour, elle ne vise plus que ton équipe, jusqu’à ce que tu sortes de son cercle.'), h('p', null, `Tes attaques ne partent jamais seules : ${signeDe('attaque')}, ou un doigt dessus. Rentrer au château (${signeDe('rentre')}) soigne l’équipe et ramène les héros tombés.`),
      h('h3', null, 'Les camps à signer'), h('div.list', null, ...lieux.map((k) => h('div.li', null, h('span.gl', { html: A.svgWrap(signeLieu[k](), CADRE_LIEU.join(' ')) }), h('span', null, h('b', null, NOM_LIEU[k]), h('em', null, GAIN[k]))))), s ? h('p.hint', null, `Temps passé : ${clock(s.t)}`) : null,
      h('div.col', null, h('button.btn.go', { onclick: () => this.resume() }, 'Reprendre'), h('button.btn', { onclick: () => this.overlay(this.o.settings(() => { this.resume(); this.pause(); })) }, 'Réglages'), spec ? h('button.btn.red', { onclick: () => { this.resume(); this.o.onQuit(); } }, 'Retourner au salon') : h('button.btn.red', { onclick: async () => { if (await ask('Abandonner ?', L ? 'La bataille s’arrête ici, sans vainqueur. Tu gardes l’or gagné.' : 'Tu quittes la bataille. Un robot garde ta place, et ton or t’attend à la fin.', 'Abandonner', 'Continuer', true)) { this.resume(); if (L) L.quit(); else this.o.onQuit(); } } }, 'Abandonner')), version(),
      this.o.admin && L ? h('div.essais', null, h('h3', null, 'Essais (admin)'), h('div.egr', null, ...([['robot', L.moi ? 'Je reprends la main' : 'Un robot joue pour moi'], ['vite', L.vite ? 'Vitesse normale' : 'Quatre fois plus vite'], ['saute', 'Avancer de trois minutes'], ['route', 'Ouvrir mes routes'], ['lieux', 'Réveiller les camps'], ['maitres', 'Les Maîtres se lèvent'], ...(L.b.n === 3 ? [['tombe', 'Un château tombe']] : []), ['gagne', 'Gagner'], ['perd', 'Perdre']] as [string, string][]).map(([k, t]) => h('button.btn', { 'data-e': k, onclick: () => { L.essai(k); this.resume(); } }, t)))) : null));
  }
  override close(): void { super.close(); music(null); }
}
