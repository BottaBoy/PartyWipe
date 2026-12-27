// L'écran de celui qui joue le Maître du Donjon : il survole la carte, paie en encre, pose ses ennuis, puis descend jouer le duel.
import { CARTES, CARTE_IDS, ENCRE_MAX, MOBS, SIZE, type CarteId, type MobId, type Snap } from '@pw/engine';
import { GOUTTE, dessinCarte } from '../art/table';
import { signe } from '../art/signes';
import { art, brut, clock, ecrit, h, nb } from '../ui/dom';
import { tr } from '../i18n/tr';
import { music, play } from './audio';
import { Play, type Annonce } from './play';
import type { Net, View } from './source';
interface Carton { el: HTMLButtonElement; ic: HTMLElement; n: HTMLElement; rec: HTMLElement; m: string }
interface Etat { choix: CarteId | null; suit: string | null; but: { x: number; y: number }; cartes: Map<CarteId, Carton>; doigts: Map<number, { x: number; y: number; x0: number; y0: number }>; glisse: boolean; ecart: number; envoi: number; fl: Map<string, HTMLElement>; aide: number; duel: boolean; ecarte: number; tombes: number }
/** Au bas d'un téléphone, un seul mot par carte */
const COURT: Partial<Record<CarteId, string>> = { nuit: 'Bougie', zele: 'Potion' };
const LOUPES = [.42, .55, .72, 1], vif = (q: Snap['m'][number]) => !!MOBS[q[1] as MobId].boss;
const dit = (e: HTMLElement, s: string): void => { const t = tr(s); if (e.getAttribute('aria-label') !== t) e.setAttribute('aria-label', t); };

export class PlayMaitre extends Play {
  /** Rempli par build(), que le constructeur de Play appelle : surtout pas de valeur de départ ici */
  declare private T: Etat; declare private zoomI: number;
  private get net(): Net { return this.src as Net; }
  protected override get camp(): 'maitre' { return 'maitre'; }
  protected build(): void {
    super.build(); const e = this.hud; this.zoomI = 1; this.scene.loupe = LOUPES[1]; this.net.oeil = { x: SIZE / 2, y: SIZE / 2 }; this.root.classList.add('mj');
    this.T = { choix: null, suit: '', but: { x: SIZE / 2, y: SIZE / 2 }, cartes: new Map(), doigts: new Map(), glisse: false, ecart: 0, envoi: 0, fl: new Map(), aide: 0, duel: false, ecarte: 0, tombes: -1 };
    e.gold.parentElement!.replaceChildren(art(signe('stele'), 'coin'), e.tapis = h('span', null, '0')); e.gold = h('span');
    const cartes = CARTE_IDS.map((k, i) => { const ic = h('span.mjic'), n = h('b.mjn'), rec = h('span.mjrec'), c = CARTES[k], el = h<HTMLButtonElement>(`button.mjc.mjc-${k}`, { onclick: () => this.touche2(k) }, ic, n, rec, h('span.mjcout', null, art(GOUTTE), h('b', null, c.cout ? String(c.cout) : 'Offert')), h('span.mjnom', null, COURT[k] ?? c.nom), h('kbd', { 'aria-hidden': 'true' }, String(i + 1))); this.T.cartes.set(k, { el, ic, n, rec, m: '' }); return el; });
    e.mjpad = h('div.mjpad', { 'aria-hidden': 'true' }); e.pad.after(e.mjpad); e.mjde = h('button.btn.go.mjde', { hidden: true, onclick: () => this.lancer() }, art(dessinCarte('de')), h('span'));
    e.main = h('div.mjmain', null, e.aide = h('p.mjaide', { role: 'status' }), h('div.mjenc', { role: 'img' }, e.enc = h('i'), art(GOUTTE), e.encn = h('b')), h('div.mjcs', { role: 'group', 'aria-label': 'Tes cartes' }, ...cartes)); this.root.append(e.main, e.mjde, h('div.mjz', null, h('button.chip.sq', { 'aria-label': 'Voir de plus près', onclick: () => this.loupe(1) }, '+'), h('button.chip.sq', { 'aria-label': 'Voir de plus haut', onclick: () => this.loupe(-1) }, '−')));
    e.amis.addEventListener('click', (v) => { const a = (v.target as HTMLElement).closest('.ami'), i = a ? [...e.amis.children].indexOf(a) : -1, p = this.view?.b.pl[i]; if (p) { this.T.suit = p.id; play('clic'); } }); this.ecoute(e.mjpad); this.aide('Touche une carte, puis l’endroit où la poser. Glisse pour te promener.', 9);
  }
  /** Une phrase au-dessus des cartes */
  private aide(t: string, s = 4): void { ecrit(this.hud.aide, t); this.hud.aide.hidden = !t; this.T.aide = s; }
  private loupe(d: number): void { this.zoomI = Math.max(0, Math.min(LOUPES.length - 1, this.zoomI + d)); this.scene.loupe = LOUPES[this.zoomI]; if (this.scene.app.renderer) this.scene.resize(); }
  /** Un doigt promène la carte ou pose, deux doigts changent la hauteur */
  private ecoute(p: HTMLElement): void {
    const T = this.T, fin = (v: PointerEvent) => { const d = T.doigts.get(v.pointerId); T.doigts.delete(v.pointerId); if (d && !T.glisse && v.type === 'pointerup' && !T.doigts.size) this.pose(v.clientX, v.clientY); if (!T.doigts.size) T.glisse = false; };
    p.addEventListener('pointerdown', (v) => { v.preventDefault(); p.setPointerCapture(v.pointerId); T.doigts.set(v.pointerId, { x: v.clientX, y: v.clientY, x0: v.clientX, y0: v.clientY }); if (T.doigts.size > 1) { T.glisse = true; T.ecart = 0; } });
    p.addEventListener('pointermove', (v) => {
      const d = T.doigts.get(v.pointerId); if (!d) return; const dx = v.clientX - d.x, dy = v.clientY - d.y; if (!T.glisse && Math.hypot(v.clientX - d.x0, v.clientY - d.y0) < 10) return; if (!T.glisse) { T.glisse = true; T.suit = null; } d.x = v.clientX; d.y = v.clientY;
      if (T.doigts.size > 1) { const [a, b] = [...T.doigts.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (!T.ecart) T.ecart = l; else if (l > T.ecart * 1.28) { this.loupe(1); T.ecart = l; } else if (l < T.ecart / 1.28) { this.loupe(-1); T.ecart = l; } return; }
      T.suit = null; const z = this.scene.zoom, o = this.net.oeil!; o.x = this.borne(o.x - dx / z); o.y = this.borne(o.y - dy / z);
    });
    p.addEventListener('pointerup', fin); p.addEventListener('pointercancel', fin); p.addEventListener('contextmenu', (v) => v.preventDefault()); this.root.addEventListener('wheel', (v) => { if (this.menu || performance.now() - T.ecarte < 160) return; T.ecarte = performance.now(); this.loupe(v.deltaY < 0 ? 1 : -1); }, { passive: true });
  }
  private borne = (v: number): number => Math.max(60, Math.min(SIZE - 60, v));
  /** Pourquoi une carte ne part pas */
  private non(k: CarteId, s: Snap): string { const m = s.mm!, c = CARTES[k]; if (m.c[k][1]) return ''; return m.c[k][0] > 0 ? `${c.nom} : encore ${m.c[k][0]} s.` : m.e < c.cout ? `Il manque ${c.cout - m.e} d’encre.` : k === 'boss' ? 'Un seul boss à la fois.' : 'La table est pleine de monstres.'; }
  private touche2(k: CarteId): void {
    const s = this.view?.b, m = s?.mm; if (!s || !m || this.over) return; const c = CARTES[k], non = this.non(k, s);
    if (c.pose === undefined) { if (non) { this.aide(non); play('coin'); return; } this.net.carte(k); this.aide(c.effet); return; }
    if (this.T.duel) { if (non) { this.aide(non); play('coin'); return; } const o = this.net.oeil!, l = s.pl.filter((p) => p.h.some((q) => !q[3])).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0]; if (l) this.net.carte(k, l.x, l.y); return; } // en plein duel, pas le temps de viser : droit sur l'équipe la plus proche
    this.T.choix = this.T.choix === k ? null : k; this.aide(this.T.choix ? `${c.nom} : ${c.effet} ${non || 'Touche l’endroit.'}` : '', 6); this.hudAt = 0;
  }
  private pose(px: number, py: number): void {
    const s = this.view?.b, k = this.T.choix; if (!s?.mm || this.over || this.T.duel) return; if (!k) { this.aide('Choisis d’abord une carte, en bas.'); return; } const non = this.non(k, s), r = this.root.getBoundingClientRect(), c = this.scene; if (non) { this.aide(non); play('coin'); return; }
    this.net.carte(k, c.cx + (px - r.left - c.w / 2) / c.zoom, c.cy + (py - r.top - c.h * c.fy) / c.zoom); play('leurre'); this.aide(''); if (k === 'boss' || k === 'costaud') this.T.choix = null; const o = h('i.mjpose', { style: `left:${px - r.left}px;top:${py - r.top}px` }); this.root.append(o); setTimeout(() => o.remove(), 500); if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* rien */ }
  }
  private lancer(): void { const d = this.view?.b.mm?.d; if (d === 1) { this.net.carte('jet'); play('toc'); } else if (d === 2) this.aide('Trop loin des héros. Approche-toi.'); }
  protected touche(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || this.over || (e.target as HTMLElement)?.tagName === 'INPUT') return; if (e.code === 'Escape') { if (this.T.choix && !this.menu) { e.preventDefault(); e.stopPropagation(); this.touche2(this.T.choix); return; } super.touche(e); return; } if (this.menu) return;
    if (/^(Key[WASD]|Arrow)/.test(e.code)) { e.preventDefault(); this.keys.add(e.code); return; } if (e.repeat) return; const n = /^(?:Digit|Numpad)([1-7])$/.exec(e.code); if (n) { this.touche2(CARTE_IDS[Number(n[1]) - 1]); return; }
    if (e.code === 'Space') { e.preventDefault(); if (this.T.duel) this.lancer(); else this.touche2('de'); } else if (e.code === 'NumpadAdd' || e.key === '+') this.loupe(1); else if (e.code === 'NumpadSubtract' || e.key === '-') this.loupe(-1); else if (e.code === 'Tab' || e.code === 'KeyE') { e.preventDefault(); const l = this.view?.b.pl ?? [], i = l.findIndex((p) => p.id === this.T.suit); if (l.length) this.T.suit = l[(i + 1) % l.length].id; }
  }
  protected frame(dt: number): void {
    const T = this.T, v = this.view, o = this.net.oeil!; if (T.aide > 0 && (T.aide -= dt) <= 0) this.aide('');
    if (v && !T.duel) {
      const k = this.keys, x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0); if ((x || y) && !this.menu) { T.suit = null; o.x = this.borne(o.x + x * 820 * dt); o.y = this.borne(o.y + y * 820 * dt); }
      if (T.suit === '') T.suit = v.b.pl[0]?.id ?? null; const p = T.suit ? v.b.pl.find((q) => q.id === T.suit) : null; if (p) { const d = Math.hypot(p.x - o.x, p.y - o.y), q = d > 1500 ? 1 : 1 - Math.exp(-6 * dt); o.x += (p.x - o.x) * q; o.y += (p.y - o.y) * q; }
      T.envoi -= dt; if (T.envoi <= 0) { T.envoi = .16; this.net.regarde(o.x, o.y); }
    }
    super.frame(dt);
  }
  protected paint(s: Snap): void {
    const e = this.hud, m = s.mm, j = s.mj, T = this.T; if (!m || !j) return; const boss = s.m.filter(vif), duel = j[1] === 2;
    ecrit(e.time, clock(s.t)); ecrit(e.boss, duel ? 'Le duel !' : `Duel dans ${clock(j[2])}`); ecrit(e.tapis, String(m.ch)); dit(e.tapis.parentElement!, `Héros tombés : ${m.ch}`); if (T.tombes >= 0 && m.ch > T.tombes) super.note(m.ch - T.tombes > 1 ? 'Plusieurs d’un coup !' : 'Un héros au tapis !', 'bien'); T.tombes = m.ch;
    e.bhp.hidden = !boss.length; if (boss[0]) { ecrit(e.bn, MOBS[boss[0][1] as MobId].nom); e.bf.style.width = `${boss[0][4]}%`; const [, , , , , , , , x, max] = boss[0]; ecrit(e.bpv, x === undefined ? '' : `${nb(x)} / ${nb(max!)}`); }
    if (!this.over) music(duel ? 'grand' : boss.length ? 'boss' : 'combat');
    e.enc.style.width = `${m.e / ENCRE_MAX * 100}%`; ecrit(e.encn, `Encre ${m.e} sur ${ENCRE_MAX}`); dit(e.enc.parentElement!, `Encre ${m.e} sur ${ENCRE_MAX}`);
    if (duel && !T.duel) { T.duel = true; T.choix = null; this.root.classList.add('duel'); this.scene.loupe = LOUPES[3] * .86; this.scene.resize(); e.mjde.hidden = false; this.aide(''); super.note('', 'evt', { k: 'maitre', sur: 'Le duel', titre: 'À toi de jouer !', texte: 'Marche, et lance le dé près des héros.', ms: 4200 }); }
    for (const [k, c] of T.cartes) {
      const [r, ok] = m.c[k], b = k === 'bande' ? m.su[0] : k === 'costaud' ? m.su[1] : k === 'boss' ? m.su[2] : undefined, cle = b ?? k; if (c.m !== cle) { c.m = cle; c.ic.innerHTML = dessinCarte(k, b); }
      ecrit(c.n, k === 'bande' ? `×${m.su[3]}` : ''); c.n.hidden = k !== 'bande'; ecrit(c.rec, r > 1 ? String(r) : ''); c.rec.style.setProperty('--r', `${Math.min(1, r / Math.max(1, CARTES[k].rec)) * 360}deg`); c.rec.hidden = r <= 0; c.el.classList.toggle('non', !ok); c.el.classList.toggle('on', T.choix === k); c.el.setAttribute('aria-pressed', String(T.choix === k)); c.el.hidden = duel && (k === 'boss' || k === 'de');
      dit(c.el, `${CARTES[k].nom}${b ? `, ${MOBS[b].nom}` : ''}, ${CARTES[k].cout ? `${CARTES[k].cout} d’encre` : 'gratuit'}${r > 0 ? `, prête dans ${r} s` : ''}`);
    }
    if (duel) { ecrit(e.mjde.lastElementChild as HTMLElement, m.d === 1 ? 'Lancer le dé' : m.d === 2 ? 'Trop loin' : 'Un instant…'); e.mjde.classList.toggle('non', m.d !== 1); }
    this.allies(s.pl); [...e.amis.children].forEach((a, i) => a.classList.toggle('vu', !duel && s.pl[i]?.id === T.suit)); this.mesure();
  }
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
