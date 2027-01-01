// L'écran de celui qui joue le Maître du Donjon : il survole la carte, paie en encre, pose ses ennuis, puis descend jouer le duel.
import { CARTES, CARTE_IDS, ENCRE_MAX, F, MOBS, SIZE, effetDe, type CarteId, type Ev, type MobId, type Snap } from '@pw/engine';
import { GOUTTE, dessinCarte } from '../art/table';
import { signe } from '../art/signes';
import { art, brut, clock, ecrit, h, nb } from '../ui/dom';
import { tr } from '../i18n/tr';
import { airDe } from './airs'; import { music, play, prepare } from './audio';
import { MARCHE, Play, type Annonce } from './play';
import { actionDe } from './touches';
import { axe, kbd, signeDe, surManette, tenu, type Bouton } from '../ui/manette';
import type { Net, View } from './source';
import { borne, gestes } from './survol';
interface Carton { el: HTMLButtonElement; ic: HTMLElement; n: HTMLElement; rec: HTMLElement; m: string }
interface Etat { choix: CarteId | null; suit: string | null; but: { x: number; y: number }; cartes: Map<CarteId, Carton>; envoi: number; fl: Map<string, HTMLElement>; aide: number; duel: boolean; tombes: number; /** Dernier endroit montré par la souris, sur le terrain */ vise: { x: number; y: number } | null; ouvertes: Set<CarteId>; pv: number; fde: number; /** Le dé demandé trop tôt part avant cette heure-là */ redonne: number }
/** Au bas d'un téléphone, un seul mot par carte */
const COURT: Partial<Record<CarteId, string>> = { nuit: 'Bougie', zele: 'Potion', confiture: 'Confiture' };
/** Dix cartes, dix touches : le dé est sur le zéro */
const touche = (i: number): string => String((i + 1) % 10);
const LOUPES = [.42, .55, .72, 1], vif = (q: Snap['m'][number]) => !!MOBS[q[1] as MobId].boss;
const dit = (e: HTMLElement, s: string): void => { const t = tr(s); if (e.getAttribute('aria-label') !== t) e.setAttribute('aria-label', t); };

export class PlayMaitre extends Play {
  /** Rempli par build(), que le constructeur de Play appelle : surtout pas de valeur de départ ici */
  declare private T: Etat; declare private zoomI: number;
  private get net(): Net { return this.src as Net; }
  protected override get camp(): 'maitre' { return 'maitre'; }
  protected build(): void {
    super.build(); const e = this.hud; this.zoomI = 1; this.scene.loupe = LOUPES[1]; this.net.oeil = { x: SIZE / 2, y: SIZE / 2 }; this.root.classList.add('mj');
    this.T = { choix: null, suit: '', but: { x: SIZE / 2, y: SIZE / 2 }, cartes: new Map(), envoi: 0, fl: new Map(), aide: 0, duel: false, tombes: -1, vise: null, ouvertes: new Set(CARTE_IDS.filter((k) => !CARTES[k].ouvre)), pv: 100, fde: 0, redonne: 0 };
    e.gold.parentElement!.replaceChildren(art(signe('stele'), 'coin'), e.tapis = h('span', null, '0')); e.gold = h('span');
    const cartes = CARTE_IDS.map((k, i) => { const ic = h('span.mjic'), n = h('b.mjn'), rec = h('span.mjrec'), c = CARTES[k], el = h<HTMLButtonElement>(`button.mjc.mjc-${k}`, { onclick: () => this.touche2(k) }, ic, n, rec, h('span.mjcout', null, art(GOUTTE), h('b', null, c.cout ? String(c.cout) : 'Offert')), h('span.mjnom', null, COURT[k] ?? c.nom), h('kbd', { 'aria-hidden': 'true' }, touche(i))); this.T.cartes.set(k, { el, ic, n, rec, m: '' }); return el; });
    e.mjpad = h('div.mjpad', { 'aria-hidden': 'true' }); e.pad.after(e.mjpad); e.mjde = h('button.btn.go.mjde', { hidden: true, onclick: () => this.lancer() }, art(dessinCarte('de')), h('span'), kbd('attaque'));
    e.main = h('div.mjmain', null, e.aide = h('p.mjaide', { role: 'status' }), e.vie = h('div.mjvie', { role: 'img', hidden: true }, e.vief = h('i'), h('span', null, 'Ta vie'), e.vien = h('b')), h('div.mjenc', { role: 'img' }, e.enc = h('i'), art(GOUTTE), e.encn = h('b')), h('div.mjcs', { role: 'group', 'aria-label': 'Tes cartes' }, ...cartes)); e.res = h('div.mjres', { role: 'status', hidden: true }); this.root.addEventListener('pointermove', (v) => { if (v.pointerType === 'mouse') this.T.vise = (v.target as HTMLElement).closest('.mjmain,.mjde,.mjz,.top,.amis,.modal') ? this.T.vise : { x: v.clientX, y: v.clientY }; }); this.root.append(e.main, e.res, e.mjde, h('div.mjz', null, h('button.chip.sq', { 'aria-label': 'Voir de plus près', onclick: () => this.loupe(1) }, '+'), h('button.chip.sq', { 'aria-label': 'Voir de plus haut', onclick: () => this.loupe(-1) }, '−')));
    e.amis.addEventListener('click', (v) => { const a = (v.target as HTMLElement).closest('.ami'), i = a ? [...e.amis.children].indexOf(a) : -1, p = this.view?.b.pl[i]; if (p) { this.T.suit = p.id; play('clic'); } }); gestes(e.mjpad, this.root, { actif: () => !this.menu, glisse: (dx, dy) => { const z = this.scene.zoom, o = this.net.oeil!; this.T.suit = null; o.x = borne(o.x - dx / z); o.y = borne(o.y - dy / z); }, loupe: (d) => this.loupe(d), tape: (x, y) => this.pose(x, y) }); this.aide('Touche une carte, puis l’endroit où la poser. Glisse pour te promener.', 9);
  }
  /** Une phrase au-dessus des cartes */
  private aide(t: string, s = 4): void { ecrit(this.hud.aide, t); this.hud.aide.hidden = !t; this.T.aide = s; }
  protected regleVue(): void { /* il a ses propres boutons, plus et moins */ }
  private loupe(d: number): void { this.zoomI = Math.max(0, Math.min(LOUPES.length - 1, this.zoomI + d)); this.scene.loupe = LOUPES[this.zoomI]; if (this.scene.app.renderer) this.scene.resize(); }
  /** Pourquoi une carte ne part pas */
  private non(k: CarteId, s: Snap): string { const m = s.mm!, c = CARTES[k]; if (m.c[k][1]) return ''; return s.t < (c.ouvre ?? 0) ? `${c.nom} : cette carte s’ouvre à ${clock(c.ouvre!)}.` : m.c[k][0] > 0 ? `${c.nom} : encore ${m.c[k][0]} s.` : m.e < c.cout ? `Il manque ${c.cout - m.e} d’encre.` : k === 'boss' ? m.su[2] === 'petiteombre' ? 'Il reste des petites ombres. Une seule bande à la fois.' : 'Un seul boss à la fois.' : 'La table est pleine de monstres.'; }
  private touche2(k: CarteId): void {
    const s = this.view?.b, m = s?.mm; if (!s || !m || this.over) return; const c = CARTES[k], non = this.non(k, s);
    if (c.pose === undefined) { if (non) { this.aide(non); play('coin'); return; } this.net.carte(k); this.aide(c.effet); return; }
    if (this.T.duel) { if (non) { this.aide(non); play('coin'); return; } if (this.T.vise && !surManette() && !matchMedia('(pointer:coarse)').matches) { const { x, y } = this.T.vise, q = this.lieu(x, y); this.net.carte(k, q.x, q.y); this.marque(x, y); return; } const o = this.net.oeil!, l = s.pl.filter((p) => p.h.some((q) => !q[3])).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0]; if (l) this.net.carte(k, l.x, l.y); return; } // en plein duel, le sort part tout de suite : là où pointe la souris, ou au doigt sur l'équipe la plus proche
    this.T.choix = this.T.choix === k ? null : k; this.aide(this.T.choix ? `${k === 'boss' && m.su[2] === 'petiteombre' ? 'Ombres : Une bande de petites ombres. Une seule à la fois.' : `${c.nom} : ${c.effet}`} ${non || 'Touche l’endroit.'}` : '', 6); this.hudAt = 0;
  }
  /** Un point de l'écran, sur la carte */
  private lieu(px: number, py: number): { x: number; y: number } { const r = this.root.getBoundingClientRect(), c = this.scene; return { x: c.cx + (px - r.left - c.w / 2) / c.zoom, y: c.cy + (py - r.top - c.h * c.fy) / c.zoom }; }
  private marque(px: number, py: number): void { const r = this.root.getBoundingClientRect(), o = h('i.mjpose', { style: `left:${px - r.left}px;top:${py - r.top}px` }); this.root.append(o); setTimeout(() => o.remove(), 500); play('leurre'); }
  private pose(px: number, py: number): void {
    const s = this.view?.b, k = this.T.choix; if (!s?.mm || this.over || this.T.duel) return; if (!k) { this.aide('Choisis d’abord une carte, en bas.'); return; } const non = this.non(k, s), q = this.lieu(px, py); if (non) { this.aide(non); play('coin'); return; }
    this.net.carte(k, q.x, q.y); this.marque(px, py); this.aide(''); if (k === 'boss' || k === 'costaud') this.T.choix = null; if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* rien */ }
  }
  /** Bouton, ou barre d'espace : si le dé roule encore, il repart dès qu'il est prêt */
  private lancer(): void { const d = this.view?.b.mm?.d; this.T.redonne = d === 0 ? performance.now() + 1500 : 0; if (d === 1) { this.net.carte('jet'); play('toc'); } else if (d === 2) this.aide('Trop loin des héros. Approche-toi.'); }
  protected touche(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || this.over || (e.target as HTMLElement)?.tagName === 'INPUT') return; if (e.code === 'Escape') { if (this.T.choix && !this.menu) { e.preventDefault(); e.stopPropagation(); this.touche2(this.T.choix); return; } super.touche(e); return; } if (this.menu) return;
    const A = actionDe(e.code); if (A && MARCHE.has(A)) { e.preventDefault(); this.keys.add(e.code); return; } if (e.repeat) return; const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (n) { const k = CARTE_IDS[(Number(n[1]) + 9) % 10]; if (k && !this.T.cartes.get(k)!.el.hidden) this.touche2(k); return; }
    if (A === 'attaque') { e.preventDefault(); if (this.T.duel) { this.espace = true; this.lancer(); } else this.touche2('de'); } else if (e.code === 'NumpadAdd' || e.key === '+') this.loupe(1); else if (e.code === 'NumpadSubtract' || e.key === '-') this.loupe(-1); else if (e.code === 'Tab' || A === 'ameliore') { e.preventDefault(); this.suivante(); }
  }
  private suivante(): void { const l = this.view?.b.pl ?? [], i = l.findIndex((p) => p.id === this.T.suit); if (l.length) this.T.suit = l[(i + 1) % l.length].id; }
  /** À la manette : les gâchettes passent d'une carte à l'autre, le bouton du bas la pose au milieu de l'écran */
  protected override bouton(b: Bouton): void {
    if (this.over) return; if (b === 'start' || b === 'select') { this.pause(); return; } if (this.menu) return; const T = this.T, k = T.choix, joue = () => { if (!k) { this.aide('Choisis d’abord une carte, en bas.'); return; } if (CARTES[k].pose === undefined || T.duel) { T.choix = null; this.touche2(k); T.choix = k; } else { const r = this.root.getBoundingClientRect(), c = this.scene; this.pose(r.left + c.w / 2, r.top + c.h * c.fy); } this.hudAt = 0; };
    if (b === 'lb' || b === 'rb' || b === 'croixG' || b === 'croixD') { const l = CARTE_IDS.filter((q) => q !== 'de' && T.ouvertes.has(q) && !T.cartes.get(q)!.el.hidden), i = k ? l.indexOf(k) : -1, n = l[(i + (b === 'rb' || b === 'croixD' ? 1 : i < 0 ? 0 : -1) + l.length) % l.length]; if (!n) return; T.choix = n; this.aide(`${CARTES[n].nom} : ${CARTES[n].effet}`, 6); play('clic'); this.hudAt = 0; }
    else if (b === 'bas' || b === 'rt') { if (T.duel) this.lancer(); else joue(); } else if (b === 'gauche') { if (T.duel) joue(); else this.touche2('de'); } else if (b === 'droite') { T.choix = null; this.aide(''); this.hudAt = 0; } else if (b === 'haut') this.suivante(); else if (b === 'croixH') this.loupe(1); else if (b === 'croixB') this.loupe(-1);
  }
  protected frame(dt: number): void {
    const T = this.T, v = this.view, o = this.net.oeil!; if (T.aide > 0 && (T.aide -= dt) <= 0) this.aide('');
    if (v && !T.duel) {
      const [x, y] = axe() ?? this.croix(); this.root.classList.toggle('visee', surManette() && !!T.choix); if ((x || y) && !this.menu) { T.suit = null; o.x = borne(o.x + x * 820 * dt); o.y = borne(o.y + y * 820 * dt); }
      if (T.suit === '') T.suit = v.b.pl[0]?.id ?? null; const p = T.suit ? v.b.pl.find((q) => q.id === T.suit) : null; if (p) { const d = Math.hypot(p.x - o.x, p.y - o.y), q = d > 1500 ? 1 : 1 - Math.exp(-6 * dt); o.x += (p.x - o.x) * q; o.y += (p.y - o.y) * q; }
      T.envoi -= dt; if (T.envoi <= 0) { T.envoi = .16; this.net.regarde(o.x, o.y); }
    }
    super.frame(dt);
  }
  protected paint(s: Snap): void {
    const e = this.hud, m = s.mm, j = s.mj, T = this.T; if (!m || !j) return; const boss = s.m.filter(vif), duel = j[1] === 2;
    ecrit(e.time, clock(s.t)); e.boss.hidden = duel; ecrit(e.bot, clock(j[2])); dit(e.boss, `Duel dans ${clock(j[2])}`); if (!e.bos.innerHTML) e.bos.innerHTML = signe('maitre'); ecrit(e.tapis, String(m.ch)); dit(e.tapis.parentElement!, `Héros tombés : ${m.ch}`); if (T.tombes >= 0 && m.ch > T.tombes) super.note(m.ch - T.tombes > 1 ? 'Plusieurs d’un coup !' : 'Un héros au tapis !', 'bien'); T.tombes = m.ch;
    e.bhp.hidden = !boss.length; if (boss[0]) { ecrit(e.bn, MOBS[boss[0][1] as MobId].nom); e.bf.style.width = `${boss[0][4]}%`; const [, , , , , , , , x, max] = boss[0]; ecrit(e.bpv, x === undefined ? '' : this.wide ? `${nb(x)} / ${nb(max!)}` : nb(x)); }
    if (!this.over && !duel && +j[2] < 25) prepare('grand'); if (!this.over) this.chauffe(s, boss); if (!this.over) music(duel ? 'grand' : airDe(s, this.src.seed, boss.map((q) => q[1])));
    e.enc.style.width = `${m.e / ENCRE_MAX * 100}%`; ecrit(e.encn, `Encre ${m.e} sur ${ENCRE_MAX}, +${String(m.s).replace('.', ',')} par seconde`); dit(e.enc.parentElement!, `Encre ${m.e} sur ${ENCRE_MAX}`);
    if (duel && !T.duel) { T.duel = true; T.choix = null; this.root.classList.add('duel'); this.root.classList.remove('visee'); this.scene.loupe = LOUPES[3] * .86; this.scene.resize(); e.mjde.hidden = false; this.aide(''); super.note('', 'evt', { k: 'maitre', sur: 'Le duel', titre: 'À toi de jouer !', texte: this.wide ? `Marche, et lance le dé près des héros, avec ${signeDe('attaque')}.` : 'Marche, et lance le dé près des héros.', ms: 5200 }); }
    const moi = duel ? boss.find((q) => q[1] === 'maitre') : undefined; e.vie.hidden = !moi; if (moi) { if (boss[0] === moi) e.bhp.hidden = true; const v = moi[4], bas = !!(moi[5] & F.chute); e.vief.style.width = `${v}%`; ecrit(e.vien, bas ? 'À terre !' : `${nb(moi[8] ?? 0)} / ${nb(moi[9] ?? 0)}`); e.vie.classList.toggle('bas', v < 30); if (v < T.pv) { e.vie.classList.remove('aie'); void e.vie.offsetWidth; e.vie.classList.add('aie'); } T.pv = v; dit(e.vie, `Ta vie : ${v} %`); }
    for (const k of CARTE_IDS) if (!T.ouvertes.has(k) && s.t >= CARTES[k].ouvre!) { T.ouvertes.add(k); if (s.t < CARTES[k].ouvre! + 4) { super.note(`Nouveau piège : ${CARTES[k].nom} !`, 'bien'); play('niveau'); T.cartes.get(k)!.el.classList.add('neuve'); } }
    for (const [k, c] of T.cartes) {
      const [r, ok] = m.c[k], b = k === 'bande' ? m.su[0] : k === 'costaud' ? m.su[1] : k === 'boss' ? m.su[2] : k === 'meute' ? m.su[4] : undefined, cle = b ?? k; if (c.m !== cle) { c.m = cle; c.ic.innerHTML = dessinCarte(k, b); if (k === 'boss') (c.el.querySelector('.mjnom') as HTMLElement).textContent = tr(b === 'petiteombre' ? 'Ombres' : 'Boss'); }
      ecrit(c.n, k === 'bande' ? `×${m.su[3]}` : ''); c.n.hidden = k !== 'bande'; const ferme = s.t < (CARTES[k].ouvre ?? 0); c.el.classList.toggle('ferme', ferme); ecrit(c.rec, ferme ? clock(r) : r > 1 ? String(r) : ''); c.rec.style.setProperty('--r', `${ferme ? 0 : Math.min(1, r / Math.max(1, CARTES[k].rec)) * 360}deg`); c.rec.hidden = r <= 0; c.el.classList.toggle('non', !ok); c.el.classList.toggle('on', T.choix === k); c.el.setAttribute('aria-pressed', String(T.choix === k)); c.el.hidden = duel && (k === 'boss' || k === 'de');
      dit(c.el, `${CARTES[k].nom}${b ? `, ${MOBS[b].nom}` : ''}, ${CARTES[k].cout ? `${CARTES[k].cout} d’encre` : 'gratuit'}${r > 0 ? `, prête dans ${r} s` : ''}`);
    }
    if (duel && m.d === 1 && !this.menu && !this.over && (this.espace || tenu('bas') || T.redonne > performance.now())) this.lancer(); // la barre d'espace reste enfoncée : un dé après l'autre
    if (duel) { ecrit(e.mjde.children[1] as HTMLElement, m.d === 1 ? 'Lancer le dé' : m.d === 2 ? 'Trop loin' : 'Un instant…'); e.mjde.classList.toggle('non', m.d !== 1); }
    this.allies(s.pl); [...e.amis.children].forEach((a, i) => a.classList.toggle('vu', !duel && s.pl[i]?.id === T.suit)); this.mesure();
  }
  /** Son dé roule, puis dit ce qu'il fait : un gros chiffre, un nom, une phrase, au-dessus de ses cartes */
  private resultat(n: number): void {
    const T = this.T, e = this.hud.res, q = effetDe(n, T.duel), D = h('span.mjdn', null, art(dessinCarte('de')), h('b', null, '?')); clearTimeout(T.fde); e.className = 'mjres'; e.hidden = false; e.replaceChildren(D, h('div', null, h('b', null, 'Le dé roule…')));
    T.fde = window.setTimeout(() => { e.className = `mjres fait${q.bon ? ' rate' : n >= 20 ? ' vingt' : ''}`; e.replaceChildren(h('span.mjdn', null, art(dessinCarte('de')), h('b', null, String(n))), h('div', null, h('small', null, `Tu fais ${n}`), h('b', null, q.nom), h('span', null, q.effet))); play(q.bon ? 'coin' : n >= 20 ? 'fanfare' : 'bon'); T.fde = window.setTimeout(() => { e.hidden = true; }, 5200); }, 950);
  }
  protected events(ev: Ev[], s: Snap): void { for (const e of ev) if (e.e === 'x' && e.k === 'de') this.resultat(e.p); super.events(ev, s); }
  /** Il connaît les missions et le butin par cœur : on ne lui dit que ce qui le regarde */
  protected note(t: string, c: string, a?: Annonce): void { if (a ? a.k === 'paravent' : c === 'boss' || c === 'mort') super.note(t, c, a); }
  /** Où sont les équipes qu'on ne voit pas */
  protected arrows(v: View): void {
    const T = this.T, c = this.scene, w = c.w, H = c.h, vus = new Set<string>(), bas = H - this.hud.main.offsetHeight - (T.duel ? 160 : 26), haut = this.haut + 22; this.posees = [];
    for (const p of v.b.pl) {
      if (!p.h.some((q) => !q[3])) continue; const x = w / 2 + (p.x - c.cx) * c.zoom, y = H * c.fy + (p.y - c.cy) * c.zoom; if (x > 10 && x < w - 10 && y > haut - 20 && y < bas + 20) continue; vus.add(p.id); let f = T.fl.get(p.id); if (!f) { f = h('div.arrow.ally', null, h('b', null, brut(p.n)), h('i')); T.fl.set(p.id, f); this.hud.arrows.append(f); }
      const L = f.offsetWidth / 2 + 6, X = Math.max(L, Math.min(w - L, x)), Y = Math.max(haut, Math.min(bas, y)); f.style.transform = `translate(${Math.round(X - L + 6)}px,${Math.round(Y - 17)}px)`; (f.lastElementChild as HTMLElement).style.transform = `rotate(${Math.round(Math.atan2(y - H * c.fy, x - w / 2) * 57.3)}deg)`;
    }
    for (const [k, f] of T.fl) if (!vus.has(k)) { f.remove(); T.fl.delete(k); }
  }
}
