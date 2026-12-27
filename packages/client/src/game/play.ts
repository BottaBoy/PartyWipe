// Une partie à l'écran : affichage, commandes (pouce, souris, clavier), panneau d'attaques, cartes de niveau.
import { CARTES, GENS, type CarteId, deNom, ULTIMES, MAX_SKILL_LVL, CRANS, gainCran, ABRI, DONJONS, DONJON_IDS, REGIONS, feuProche, regionDe, EVTS, EVT_NOM, F, HEROES, ITEM, MALEDICTIONS, MOBS, PASSIVES, RARITY, SKILLS, SIZE, SWEET, gainMal, itemMods, modsText, planDonjon, worldOf, CASES, DESSUS, GENRES, MARGE, PAS_A, RAYONS, quartier, type Card, type Ev, type HeroId, type MalId, type MobId, type PassiveId, type Result, type PartySnap, type SkillId, type Snap } from '@pw/engine';
import { cri, finEnJeu } from '../ui/legendes';
import * as A from '../art/art';
import { Scene } from '../render/scene';
import { signe } from '../art/signes';
import { ligne } from '../ui/contrats';
import { presseAnnonce, presseFiche, pressePuce } from '../ui/presse';
import { art, ask, clock, h, hasMouse, nb, version, brut, ecrit } from '../ui/dom';
import { tr } from '../i18n/tr';
import { depasse, ecourte } from './annonces';
import { consigne, suspects } from './consigne';
import { objectif, type Camp } from '../ui/objectif';
import { SKILL_SOUND, music, play, prepare, vent } from './audio';
import type { Source, View } from './source';
export interface PlayOpts { admin?: boolean; /** Répliques des héros */ bulles?: boolean; left: boolean; calm: boolean; mouse: boolean; settings: (back: () => void) => HTMLElement; onOver: (r: Result[]) => void; onQuit: () => void }
/** Rectangle occupé à l'écran */
interface Zone { x: number; y: number; w: number; h: number }
/** Étiquette du bord de l'écran */
interface Fleche { el: HTMLElement; n: HTMLElement; d: HTMLElement; i: HTMLElement; ic: HTMLElement; t: string; hw: number; hh: number; a: number; b: number }
export interface Annonce { /** Dessin à part, sinon celui de k */ dessin?: string; k: string; sur: string; titre: string; texte: string; gain?: string; ms: number; mal?: boolean }
interface Tile { el: HTMLButtonElement; rg: HTMLElement; q: number; at: number }
const TYPE = { tete: ['Passif, sur la tête', '#8A5208'], main: ['Passif, dans la main', '#27509F'], pieds: ['Passif, sous les pieds', '#8A4A2E'], autour: ['Passif, autour du héros', '#3F6B34'] } as const;
/** Mission dont le bandeau porte ce nom */
const SIGNE_DE: Record<string, string> = { ...Object.fromEntries(Object.entries(EVT_NOM).map(([k, n]) => [n, k])), ...Object.fromEntries(DONJON_IDS.map((k) => [DONJONS[k].nom, `porte:${k}`])) };
const MAITRE: Record<string, [string, string, number]> = { paravent: ['On vous observe', 'Un paravent violet', 5200], maitre: ['Il est là', 'Le Maître du Donjon', 5600], battu: ['Maître du Donjon', 'Battu ! Enfin…', 6200], venge: ['Les fantômes sont en paix', 'Vengés !', 5600], roivu: ['Il dort encore', 'Arthrose, le Roi Lichen', 5800], pilones: ['Ils gardent le roi', 'Trois pylônes', 6400], pilone: ['Un de moins', 'Pylône brisé', 4600], pilonefin: ['Le dernier est tombé', 'Le roi n’est plus gardé', 6600], roileve: ['Il s’étire', 'Le roi va se lever', 5200], roi: ['Il est debout. À peine.', 'Arthrose, le Roi Lichen', 3600], roibattu: ['Arthrose, le Roi Lichen', 'Battu ! Il se recouche', 6500], pics: ['Météo', 'Chute de pics', 4600],
  village: ['Un loup-garou se cache ici', 'Sainte-Méfiance', 8600], nuit: ['La nuit tombe', 'On gratte à une porte', 5200], parti: ['La porte a cédé', 'Une maison de moins', 5200], aube: ['Le jour se lève', 'Personne n’a dormi', 4400], proces: ['Le village est réuni', 'Le procès', 5000], demasque: ['Démasqué !', 'Jean-Loup Garou', 4600], tort: ['Erreur judiciaire', 'Ce n’était pas la bonne personne', 5600], garoubattu: ['Jean-Loup Garou', 'Battu ! Il est désolé', 6800] };
Object.assign(MAITRE, { convoi: ['Elle porte la taverne', 'Dame Coquille', 6800], carrefour: ['Un carrefour', 'Quelle route ?', 5800], embuscade: ['C’était trop calme', 'Embuscade !', 4800], coquille: ['Dame Coquille se cache', 'La taverne est fermée', 5600], peage: ['Fin de la route', 'Le péage', 5400], livree: ['Dame Barrière', 'Battue ! La voie est libre', 6800] });
Object.assign(MAITRE, { archives: ['Quatre chapitres mal rangés', 'Les Archives sans fin', 8600], complet: ['Quatre sur quatre', 'Le roman est complet', 5600], lecture: ['Silence dans la salle', 'L’Auteur', 4600], roman: ['L’Auteur', 'Battu ! Il prend des notes', 6800], 'livre:horreur': ['Mauvais livre', 'Un roman d’horreur', 4200], 'livre:fleuve': ['Mauvais livre', 'Un roman-fleuve', 4200], 'livre:cuisine': ['Mauvais livre', 'Un livre de cuisine', 4200] });
/** Le chapitre des fantômes, avec sa majuscule */
const CHAP = (k: number) => GENRES[k].le.replace(/^l/, 'L');
GENRES.forEach((_, k) => Object.assign(MAITRE, { [`fiche:${k}`]: ['Une fiche du catalogue', CHAP(k), 5200], [`chapitre:${k}`]: ['Trouvé !', CHAP(k), 5200], [`rendu:${k}`]: ['Rendu au catalogue', CHAP(k), 5200] }));
const PORTE_SVG = '<svg viewBox="-13 -24 26 27" aria-hidden="true"><path d="M-10,1V-13C-10,-24 10,-24 10,-13V1Z" fill="#A8643A" stroke="#3A2010" stroke-width="3" stroke-linejoin="round"/><path d="M-3,-19V0M4,-19V0" stroke="#3A2010" stroke-width="1.400" opacity=".6"/><circle cx="6" cy="-8" r="1.800" fill="#F2C54B"/></svg>';
const TRAIT = ['Chapeau', 'Barbe', 'Sabots'], NON = ['Pas de chapeau', 'Pas de barbe', 'Des bottes'];
const annonceDe = (k: string, texte: string): Annonce => { if (k.startsWith('stele:')) return { k: 'stele', texte, ms: 6200, sur: 'Une tombe d’ami', titre: `La tombe ${deNom(k.slice(6))}` }; if (k.startsWith('indice:')) { const [, t, v] = k.split(':').map(Number); return { k, texte, ms: 5600, sur: 'Un indice', titre: v ? TRAIT[t] : NON[t] }; } if (k.startsWith('mj:')) { const [, q, n] = k.split(':'); return { k, texte, ms: 3600, sur: q === 'de' ? 'Le Maître lance son dé' : 'Une idée du Maître', titre: q === 'de' ? `Il fait ${n}` : CARTES[q as CarteId].nom }; } if (MAITRE[k]) { const [sur, titre, ms] = MAITRE[k]; return { k, texte, ms, sur, titre, ...(k.startsWith('livre:') ? { mal: true } : {}) }; } const [a, b] = k.split(':'), d = DONJONS[b as keyof typeof DONJONS]; return { k, texte, ms: 4600, sur: a === 'porte' ? 'Donjon ouvert' : a === 'garde' ? 'Donjon gardé' : a === 'tempete' ? 'Météo' : a === 'zone' ? 'Nouvelle zone ouverte' : 'Mission secondaire', titre: d ? d.nom : a === 'zone' ? REGIONS[b as keyof typeof REGIONS].nom : a === 'tempete' ? 'Tempête en vue' : EVT_NOM[a as keyof typeof EVT_NOM] ?? '' }; };
/** Une teinte par rayon, la même qu'au sol */
const TON = ['#C9B6CC', '#A9D2C6', '#F0C48A', '#CFC7AE', '#F2C6BA', '#E8D388'];
/** Ces boss-là ont leur propre musique */
const GRAND = ['belze', 'moine', 'golem', 'aragne', 'balourd', 'maitre', 'lichen', 'garou', 'barriere', 'auteur'];
/** Bruits des effets de la montagne et de la mine */
const BRUIT: Record<string, string> = { fiche: 'ding', feuillette: 'pages', bonlivre: 'indice', 'm-horreur': 'sombre', 'm-fleuve': 'vague', 'm-cuisine': 'bouillon', 'm-emploi': 'grince', patatras: 'patatras', trouve: 'fanfare', tombechap: 'leurre', reprend: 'plop', ciseaux: 'lames', clac: 'clac', rendu: 'ding', tournepage: 'pages', gouttepoint: 'plop', pointfinal: 'toc', estoc: 'lame', moulinet: 'lames', larmes: 'soupir', soupira: 'soupir', ruine: 'chute', cueille: 'pousse', miam: 'croque', creux: 'ventre', rentre: 'gloups', ressort: 'plop', carrefour: 'indice', choisi: 'niveau', embuscade: 'leurre', accroche: 'grille', chainecasse: 'cling', barrieres: 'garde', sifflet: 'sifflet', charrette: 'roule', peage: 'or', impaye: 'aie', klaxon: 'pouet', bras: 'indice', balaie: 'souffle', verbalise: 'amende', tamponne: 'toc', renfort: 'sifflet', chaud: 'casque', loupe: 'indice', nuit: 'loup', portecasse: 'etagere', coq: 'coq', gratte: 'gratte', dong: 'bourdon', mue: 'mue', huees: 'huees', lance: 'souffle', machouille: 'croque', griffes: 'lames', bond: 'souffle', hurle: 'loup', puce: 'gratte', fantomes: 'sombre', venge: 'legende', givre: 'gel', canard: 'coin', genou: 'crac', pilonetire: 'gel', pilonecasse: 'etagere', anneau: 'gel', toupie: 'lames', libre2: 'gel', crochet: 'grille', chaine: 'grince', decoud: 'toile', secoue: 'toc', bourrasque: 'rafale', craque: 'etagere', leves: 'sombre', paravent: 'porte', de: 'toc', reglement: 'casque', crac: 'gel', bonk: 'casque', toc: 'toc', tchac: 'poele', riposte: 'epees', amende: 'amende', duelgagne: 'niveau', surprise: 'boom', surchauffe: 'fumee', gele: 'gel', brr: 'gel', atchoum: 'atchoum', barrit: 'trompe', fouet: 'fouet', trebuche: 'chute', tape: 'boom', casque: 'casque', releve: 'sombre', pschit: 'fumee', 'p-eboulis': 'chute', 'p-wagon': 'wagon', 'p-grisou': 'boom', laniere: 'laniere', lanieres: 'laniere', boit: 'glouglou', photo: 'flash', vachetombe: 'meuh', lache: 'boom', grandit: 'or', egratignure: 'casque', tenu: 'niveau', planifie: 'boom', reunion: 'boom', fumeerouge: 'fumee', chargenoire: 'feunoir', gardenoire: 'feunoir', fauche: 'lame', relique: 'pew', croc: 'slurp', 'u-barbare': 'cri', 'u-faucheuse': 'lame', midi: 'midi', pleine: 'lune', croissante: 'lune', pousse: 'pousse', croque: 'croque', navetchute: 'plop', sabots: 'sabot', portiere: 'toc', soupir: 'soupir', repart: 'soupir', rune: 'rune', debout: 'niveau', sac: 'bric', jette: 'bric', enclumetombe: 'enclume', bombetombe: 'boom', range: 'gloups', sort: 'grince', recrache: 'portes', sandale: 'claque', esquive: 'souffle', quille: 'toc', 'u-soleil': 'soleil', 'u-lune': 'baille', 'u-cavalier': 'hennit', 'u-paysan': 'foule', 'u-roi': 'lames', 'u-arcaniste': 'etincelles', 'u-fee': 'accord', 'u-porteur': 'piano', 'u-armoire': 'portes', 'u-tatane': 'claques' };
/** Un gros éveillé : ni spectateur, ni endormi */
const vif = (q: Snap['m'][number]) => !!MOBS[q[1] as MobId].boss && !(q[5] & (F.calme | F.dort));
/** Où l'on est : la carte, une arène, un donjon */
const ou = (s: Snap) => s.lieu?.[0] === 'donjon' ? `d${s.lieu[1]}` : '';
const SLOT_BG = ['#EBC765', '#9DB8DC', '#E5B39C', '#A9C6A0'];

/** L'étiquette lue par un lecteur d'écran */
const dire = (e: HTMLElement, s: string): void => { const t = tr(s); if (e.getAttribute('aria-label') !== t) e.setAttribute('aria-label', t); };
/** Barre de vie avec ses chiffres, posée en bas d'un portrait */
const life = (chiffres: boolean) => h(`span.vie${chiffres ? '' : '.fine'}`, null, h('i'), chiffres ? h('b') : null);
function setLife(el: HTMLElement, hp: number, max: number): void { const k = Math.max(0, Math.min(1, hp / max)), key = `${hp}/${max}`; if (el.dataset.v === key) return; el.dataset.v = key; (el.firstElementChild as HTMLElement).style.width = `${k * 100}%`; el.classList.toggle('bas', k < .3); el.classList.toggle('moyen', k >= .3 && k < .6); const b = el.querySelector('b'); if (b) b.textContent = key; }

export class Play {
  scene: Scene; root: HTMLElement; protected raf = 0; protected prev = 0; protected view: View | null = null; protected hud!: Record<string, HTMLElement>; protected rows: { el: HTMLElement; face: HTMLElement; vis: string; tiles: Tile[]; dead: number; pips: HTMLElement; vie: HTMLElement }[] = []; protected amis = new Map<string, { el: HTMLElement; vie: HTMLElement; wait: HTMLElement; face: HTMLElement; vis: string }>(); protected amisKey = '¤';
  protected mouse: { x: number; y: number; ui: '' | 'garde' | 'stop'; el: HTMLElement | null } | null = null; protected dir: [number, number] = [0, 0]; protected suit = false; protected want = false;
  protected keys = new Set<string>(); protected stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null; protected hudAt = 0; protected cardsKey = '¤'; protected open = false; protected over = false; protected menu: HTMLElement | null = null; protected news: HTMLElement; protected lootKey = ''; protected ro: ResizeObserver; protected wide = false; protected gone = false; protected pris: Zone[] = []; protected fleches = new Map<string, Fleche>(); /** Bas de ce qui est affiché en haut de l'écran */ protected haut = 130; /** Bas des annonces : les bulles passent dessous */ protected bas = 100; protected mal = ''; protected cran = 0; /** Étiquettes des flèches posées à l'écran : centre, demi-largeur */ protected posees: [number, number, number][] = []; protected bulles: { el: HTMLElement; k: string; t: number; w: number; h: number }[] = []; protected notes: { t: string; c: string; a?: Annonce }[] = []; protected noteBusy = false; protected noteAt = 0; protected noteT = 0; protected noteNow: { t: string; c: string; a?: Annonce } | null = null; protected held = false; protected ici: string | null = null;
  constructor(host: HTMLElement, protected src: Source, protected o: PlayOpts) {
    this.root = h(`div.play${o.left ? '.gaucher' : ''}`); host.append(this.root); const cv = h('div.field'); this.root.append(cv);
    this.scene = new Scene(cv, src.seed, src.me); this.scene.reduced = o.calm; this.setBulles(o.bulles !== false); this.news = h('div.news', { role: 'status', 'aria-live': 'polite' }); this.build(); this.setMouse(o.mouse);
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(cv);
    src.onEvents = (ev, s) => this.events(ev, s);
    src.onOver = (r) => { if (this.over) return; this.over = true; play('wipe'); music(null); setTimeout(() => { if (!this.gone) o.onOver(r); }, r[0]?.killer === 'abandon' ? 150 : 1500); };
    addEventListener('keydown', this.down); addEventListener('keyup', this.up); addEventListener('blur', this.blur); document.addEventListener('visibilitychange', this.hide); addEventListener('pointermove', this.move); document.documentElement.addEventListener('mouseleave', this.leave);
  }
  async start(): Promise<void> {
    await this.scene.init(); if (this.gone) { this.scene.destroy(); return; }
    this.size(); music('combat'); this.prev = performance.now(); const loop = (n: number) => { if (this.gone) return; this.raf = requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.1, (n - this.prev) / 1000)); this.prev = n; this.frame(dt); }; this.raf = requestAnimationFrame(loop);
  }
  close(): void { if (this.gone) return; this.gone = true; cancelAnimationFrame(this.raf); vent(0); this.src.close(); removeEventListener('keydown', this.down); removeEventListener('keyup', this.up); removeEventListener('blur', this.blur); document.removeEventListener('visibilitychange', this.hide); removeEventListener('pointermove', this.move); document.documentElement.removeEventListener('mouseleave', this.leave); this.ro.disconnect(); this.vigie?.disconnect(); this.menu?.remove(); try { this.scene.destroy(); } catch { /* pas encore prêt */ } this.root.remove(); }
  protected size(): void { if (this.scene.app.renderer) this.scene.resize(); this.wide = this.root.clientWidth > 760; this.root.classList.toggle('wide', this.wide); }

  // ---------- interface
  protected build(): void {
    const e: Record<string, HTMLElement> = {}; this.hud = e;
    e.fill = h('i'); e.lvl = h('span'); e.gold = h('span', null, '0'); e.time = h('span.time', null, '0:00'); e.boss = h('span.bosst'); e.evt = h('div.evt', { hidden: true }, e.evi = h('span.evi'), e.evn = h('span'), e.evs = h('b')); e.vil = h('button.evt.vil', { hidden: true, onclick: () => this.lesSuspects() }, e.vii = h('span.evi'), e.vis = h('b'), e.vpo = h('span.vpo', { hidden: true }, h('span', { html: PORTE_SVG }), h('i', null, h('u'))), e.vtr = h('span.trs', null, h('i'), h('i'), h('i'))); e.con = h('div.evt.con', { hidden: true, role: 'img' }, e.coi = h('span.evi'), h('span.jau', null, h('i.jv', null, e.cov = h('u')), h('i.jf', null, e.cof = h('u'))), e.cot = h('b'), e.cos = h('span.pan', null, h('i'), h('i'), h('i')), h('span.rte', null, h('i'), h('i'), h('i'), e.cor = h('u'))); e.arc = h('button.evt.arc', { hidden: true, onclick: () => this.fiches() }, ...[0, 1, 2, 3].map(() => h('span.chp', null, h('span'), h('i'))), e.arv = h('b')); e.cap = h('p.cap', { hidden: true }); e.porte = h('div.evt.pte', { hidden: true }, e.poi = h('span.evi'), e.pon = h('span'), e.pos = h('b')); e.bhp = h('div.bosshp', { hidden: true }, e.bn = h('span'), h('div', null, e.bf = h('i'), e.bpv = h('b')));
    e.panel = h('div.panel', null, e.amis = h('div.amis', { 'aria-label': 'Santé des équipes alliées' }), e.rangs = h('div.rangs')); e.up = h('button.upbtn', { hidden: true, onclick: () => { this.open = !this.open; this.cardsKey = '?'; this.hudAt = 0; play('clic'); } }, e.upn = h('b', null, '+1'), h('span', null, 'Améliorer')); e.cards = h('div.cards'); e.arrows = h('div.arrows'); e.bulles = h('div.bulles', { 'aria-hidden': 'true' }); e.mal = h('button.chip.sq.malb', { hidden: true, onclick: () => this.malSheet() }); e.loot = h('div.loots');
    e.knob = h('i.knob', { html: '<svg viewBox="-28 -28 56 56" aria-hidden="true"><path d="M0,-20L5,-5L20,0L5,5L0,20L-5,5L-20,0L-5,-5Z" fill="#F2C54B"/></svg>' }); e.stick = h('div.stick', null, e.knob); e.pad = h('div.pad', { 'aria-hidden': 'true' }, e.stick);
    this.root.append(e.pad, e.top = h('div.top', null, h('div.xp', null, e.fill, e.lvl), h('div.bar', null, h('div.chip', { 'aria-label': 'Or' }, art('<svg viewBox="-14 -14 28 28"><circle r="11" fill="#F2C54B" stroke="#3A2010" stroke-width="3"/><path d="M0,-5V5" stroke="#3A2010" stroke-width="3" stroke-linecap="round"/></svg>', 'coin'), e.gold), h('div.mid', null, e.time, e.boss), h('div.droite', null, e.pres = h('button.chip.presb', { hidden: true, 'aria-label': `Équipe pressée : ${pressePuce}`, onclick: () => { if (!this.over && this.presse) this.overlay(presseFiche(this.presse, () => this.resume())); } }, pressePuce), e.mal, h('button.chip.sq.pausb', { 'aria-label': 'Pause et réglages', onclick: () => this.pause() }, art('<svg viewBox="0 0 16 18"><path d="M2,1h4v16h-4ZM10,1h4v16h-4Z" fill="currentColor"/></svg>', 'pz')))), e.bhp, e.vil, e.con, e.arc, e.cap, e.evt, e.porte), e.arrows, e.bulles, this.news, e.loot, e.up, e.panel, e.cards);
    const pad = e.pad, st = e.stick; const set = (x: number, y: number) => { const s = this.stick!, dx = x - s.x, dy = y - s.y, l = Math.hypot(dx, dy), k = l > 46 ? 46 / l : 1; s.dx = l < 7 ? 0 : dx * k / 46; s.dy = l < 7 ? 0 : dy * k / 46; if (l > 78) { s.x += dx / l * (l - 78); s.y += dy / l * (l - 78); place(); } e.knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; }, place = () => { const r = pad.getBoundingClientRect(); st.style.left = `${this.stick!.x - r.left}px`; st.style.top = `${this.stick!.y - r.top}px`; st.style.bottom = 'auto'; st.classList.add('held'); this.aPlacer = true; };
    const end = (v: PointerEvent) => { if (this.stick?.id !== v.pointerId) return; this.stick = null; e.knob.style.transform = ''; st.style.cssText = ''; st.classList.remove('held'); this.aPlacer = true; };
    pad.addEventListener('pointerdown', (v) => { if (this.stick || (this.suit && v.pointerType === 'mouse')) return; v.preventDefault(); pad.setPointerCapture(v.pointerId); this.stick = { id: v.pointerId, x: v.clientX, y: v.clientY, dx: 0, dy: 0 }; place(); }); pad.addEventListener('pointermove', (v) => { if (this.stick?.id === v.pointerId) set(v.clientX, v.clientY); }); pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('contextmenu', (v) => v.preventDefault());
  }
  protected axis(): [number, number] { if (this.menu) return [0, 0]; if (this.stick) return [this.stick.dx, this.stick.dy]; if (this.suit && !this.keys.size) return this.dir = this.toMouse(); const k = this.keys, x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0), l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
  /** Suivre la souris : l'équipe marche vers le curseur, et s'arrête quand il est sur elle. Au-dessus des attaques, elle garde son cap ; au-dessus des cartes, elle attend. */
  protected toMouse(): [number, number] {
    const m = this.mouse; if (m && m.ui === 'stop' && !m.el?.isConnected) m.ui = ''; if (!m || m.ui === 'stop') return [0, 0]; if (m.ui === 'garde') return this.dir; // une carte choisie disparaît sous le curseur : on repart
    const r = this.root.getBoundingClientRect(), dx = m.x - r.left - this.scene.w / 2, dy = m.y - r.top - this.scene.h * this.scene.fy, l = Math.hypot(dx, dy); if (l < 24) return [0, 0]; const k = Math.min(1, (l - 14) / 60) / l; return [dx * k, dy * k];
  }
  setMouse(on: boolean): void { this.want = on; this.suit = on && hasMouse(); this.root.classList.toggle('souris', this.suit); }
  protected move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; if (this.want && !this.suit) this.setMouse(true); const t = e.target as HTMLElement | null; this.mouse = { x: e.clientX, y: e.clientY, el: t, ui: t?.closest?.('.cards,.loots,.upbtn,.modal,.top') ? 'stop' : t?.closest?.('.panel') ? 'garde' : '' }; }; protected leave = () => { this.mouse = null; };
  protected blur = () => this.keys.clear(); protected up = (e: KeyboardEvent) => this.keys.delete(e.code);
  protected hide = () => { if (document.hidden && this.src.solo && !this.over && !this.menu) this.pause(); };
  protected down = (e: KeyboardEvent) => this.touche(e);
  protected touche(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || this.over || (e.target as HTMLElement)?.tagName === 'INPUT') return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); this.pause(); return; } if (this.menu) return;
    if (/^(Key[WASD]|Arrow)/.test(e.code)) { e.preventDefault(); this.keys.add(e.code); return; }
    if (e.repeat) return; const m = this.view?.b.me; if (e.code === 'Space') { e.preventDefault(); this.best(); } else if (m?.cards && /^Digit[123]$/.test(e.code)) this.pick(Number(e.code[5]) - 1); else if (m?.cards && e.code === 'KeyR') this.src.reroll(); else if (e.code === 'KeyE' && m?.cards) this.hud.up.click();
  }
  protected q = (t: Tile) => t.q > 0 ? t.q + (performance.now() - t.at) / 1700 : 0;
  /** Barre d'espace : lance l'attaque dont le cercle est le plus avancé */
  protected best(): void { let b: [number, number, number] | null = null; this.rows.forEach((r, i) => r.tiles.forEach((t, j) => { const q = this.q(t); if (q > 0 && q < 1 && (!b || q > b[2])) b = [i, j, q]; })); if (b) this.hit(b[0], b[1]); }
  protected hit(i: number, j: number): void { const t = this.rows[i]?.tiles[j]; if (!t) return; const q = this.q(t); if (q <= 0) return; this.src.tap(i, j, Math.min(1, q)); t.q = 0; t.el.classList.remove('ring', 'sweet'); if (navigator.vibrate) try { navigator.vibrate(q >= SWEET[0] && q <= SWEET[1] ? 18 : 6); } catch { /* rien */ } }
  protected pick(i: number): void { if (!this.view?.b.me.cards?.[i]) return; play('bon'); this.src.choose(i); this.hudAt = 0; this.cardsKey = '?'; if (this.view.b.me.pend <= 1) this.open = false; }

  protected frame(dt: number): void {
    if (this.src.solo) this.src.paused = !!this.menu; const [x, y] = this.over ? [0, 0] : this.axis(); this.src.input(x, y);
    const v = this.src.view(dt); if (!v) return; this.view = v; if (ou(v.a) !== ou(v.b)) { v.a = v.b; v.k = 1; } const l = ou(v.b); if (l !== this.ici) { if (this.ici !== null) this.voile(v.b); this.ici = l; } this.scene.frame(v.a, v.b, v.k, dt, v.off, v.cam);
    this.hudAt -= dt; if (this.hudAt <= 0) { this.hudAt = .07; this.paint(v.b); }
    for (const r of this.rows) for (const t of r.tiles) { const q = this.q(t); if (q > 0 && q < 1.05) { t.el.style.setProperty('--s', String(1 + Math.max(0, .81 - q) * .8)); t.el.classList.toggle('sweet', q >= SWEET[0] && q <= SWEET[1]); } }
    this.arrows(v); this.suitBulles(dt);
  }
  protected paint(s: Snap): void {
    const e = this.hud, m = s.me, set = ecrit, dessin = (n: HTMLElement, k: string) => { if (n.dataset.k !== k) { n.dataset.k = k; n.innerHTML = signe(k); n.hidden = !k; } };
    e.fill.style.width = `${m.xp * 100}%`; set(e.lvl, `Niveau ${m.lvl}`); set(e.gold, String(m.gold)); set(e.time, clock(s.t)); const boss = s.m.filter(vif), dj = s.lieu?.[0] === 'donjon'; const te = s.met; e.boss.classList.toggle('met', !!te); const TR = this.trone; set(e.boss, te ? te[0] === 1 ? `${TR ? 'Pics' : 'Tempête'} dans ${te[1]} s` : te[3] ? `À l’abri, ${te[1]} s` : `${TR ? 'Ça tombe' : 'Tempête'}, ${te[1]} s` : dj ? 'Donjon' : s.mj && (s.mj[1] === 2 || !boss.length) ? s.mj[1] === 2 ? 'Le duel !' : `Duel dans ${clock(s.mj[2])}` : s.lieu ? s.evt?.[0] === 'Procès' ? 'Procès' : s.conv?.p === 3 ? 'Péage' : s.arch?.p === 2 ? 'Lecture' : 'Arène' : boss.length ? 'Boss !' : s.ma !== undefined ? `Le Maître, ${clock(s.ma)}` : `Boss dans ${clock(s.bt)}`); vent(this.over || !te || TR ? 0 : te[0] === 1 ? .3 : te[3] ? .55 : 1); e.evt.hidden = !s.evt || (!!s.lieu && !dj) || (dj && !!boss.length); if (s.evt) { const n = s.evt[1]; set(e.evn, s.evt[0]); dessin(e.evi, SIGNE_DE[s.evt[0]] ?? ''); e.evt.classList.toggle('vite', !dj && n > 0 && n <= 10); set(e.evs, n < 0 ? `${-n} monstre${n < -1 ? 's' : ''}` : dj && !n ? '' : clock(n)); }
    this.enquete(s, !!boss.length || dj); this.escorte(s, !!boss.length || dj); this.catalogue(s, !!boss.length || dj); const cap = boss.length || dj || this.over ? '' : consigne(s, s.pl.findIndex((p) => p.id === this.src.me)); e.cap.hidden = !cap; if (cap) set(e.cap, cap);
    e.porte.hidden = !s.porte; if (s.porte) { const [nom, n, l, d] = s.porte; set(e.pon, nom); dessin(e.poi, SIGNE_DE[nom] ?? ''); e.porte.classList.toggle('vite', n <= 10); set(e.pos, d > 1 ? `${clock(n)}, ${l} sur ${d}` : clock(n)); } e.bhp.hidden = !boss.length; e.bhp.classList.toggle('roi', boss[0]?.[1] === 'lichen'); if (boss[0]) { set(e.bn, s.arch?.a && boss[0][1] === 'auteur' ? `${this.wide ? 'L’Auteur, chapitre' : 'Chapitre'} ${s.arch.a[1] + 1} : ${GENRES[s.arch.a[0]].nom}` : MOBS[boss[0][1] as MobId].nom); e.bf.style.width = `${boss[0][4]}%`; const [, , , , , , , , v, max] = boss[0]; set(e.bpv, v === undefined ? '' : `${nb(v)} / ${nb(max!)}`); }
    if (!this.over) { music(boss.some((q) => GRAND.includes(q[1])) ? 'grand' : boss.length ? 'boss' : 'combat'); if (s.bt < 25) prepare('boss'); if (s.ma !== undefined) prepare('grand'); if (s.c.some((c) => c[1] === 'autelm')) prepare('boss'); if (dj || s.porte || s.c.some((c) => c[1] === 'autelm')) prepare('grand'); }
    const pl = s.pl.find((p) => p.id === this.src.me)!;
    if (this.rows.length !== m.h.length) { e.rangs.replaceChildren(); this.rows = m.h.map((_, i) => { const face = h('span'), pips = h('span.pips'), vie = life(true), b = h('button.face', { 'aria-label': `Fiche de ${HEROES[pl.ids[i]].nom}`, onclick: () => this.sheet(i) }, face, pips, vie), el = h('div.hrow', null, b); e.rangs.append(el); return { el, face, vis: '?', tiles: [], dead: -1, pips, vie }; }); }
    m.h.forEach((q, i) => {
      const r = this.rows[i], vis = pl.v[i], dead = pl.h[i][3], id = pl.ids[i]; if (r.vis !== vis) { r.vis = vis; r.face.innerHTML = A.portrait(id, vis.split(',').map((x) => x.split(':')[0])); }
      setLife(r.vie, q.hp, q.max);
      if (r.pips.childElementCount !== Math.min(5, q.pa.length)) r.pips.replaceChildren(...q.pa.slice(0, 5).map(() => h('i')));
      if (dead > 0) { if (r.dead <= 0) { r.el.classList.add('dead'); r.tiles.forEach((t) => t.el.remove()); r.tiles = []; r.el.append(h('span.wait')); } r.dead = dead; const w = r.el.querySelector('.wait'); if (w) set(w as HTMLElement, clock(dead)); return; }
      if (r.dead !== 0) { r.dead = 0; r.el.classList.remove('dead'); r.el.querySelector('.wait')?.remove(); }
      q.sk.forEach((k, j) => { let t = r.tiles[j]; if (!t) { const rg = h('b.rg'), el = h<HTMLButtonElement>('button.tile', { 'aria-label': `${SKILLS[k.id as SkillId].nom}, ${HEROES[id].nom}`, html: A.pic(k.id) }); el.addEventListener('pointerdown', (v) => { v.preventDefault(); v.stopPropagation(); this.hit(i, j); }); el.addEventListener('click', (v) => { if (v.detail === 0) this.hit(i, j); }); el.append(rg); r.el.append(el); t = r.tiles[j] = { el, rg, q: 0, at: 0 }; }
        set(t.rg, k.n ? String(k.n) : '…'); t.rg.className = `rg${k.n === 1 ? ' un' : k.n === 2 || k.n === 3 ? ' tot' : k.n ? '' : ' att'}`;
        t.el.style.setProperty('--v', `${Math.round(k.cd * 360)}deg`); if (k.q > 0) { if (t.q <= 0 || Math.abs(this.q(t) - k.q) > .12) { t.q = k.q; t.at = performance.now(); } } else t.q = 0; t.el.classList.toggle('ring', t.q > 0); if (t.q <= 0) t.el.classList.remove('sweet'); });
    });
    this.allies(s.pl.filter((p) => p.id !== this.src.me)); this.cards(s); this.loots(s); this.malediction(s); if (s.mj) this.contre(s.mj, s.t); this.mesure();
  }
  /** « Contre le Maître » : qui tient l'encrier, et la bougie soufflée */
  protected contreDit = false; protected get camp(): Camp { return 'heros'; }
  protected contre(mj: NonNullable<Snap['mj']>, t: number): void { this.scene.nuit = mj[3] > 0; if (this.contreDit) return; this.contreDit = true; if (t < 25) this.note('', 'evt', { k: 'maitre', sur: 'Contre le Maître', titre: `${mj[0]} tient l’encrier`, texte: 'Tenez huit minutes. Ensuite, il faudra le battre en personne.', ms: 6200 }); }
  /** Sainte-Méfiance : le jour ou la nuit, combien de temps, et ce qu'on sait du coupable */
  protected enquete(s: Snap, cache: boolean): void {
    const e = this.hud, v = s.vil; e.vil.hidden = !v || v[0] === 2 || cache; if (!v || e.vil.hidden) return; const proces = s.lieu?.[0] === 'arene', n = proces ? s.evt?.[1] ?? 0 : v[1], k = proces ? 'proces' : v[0] ? 'lune' : 'jour'; if (e.vii.dataset.k !== k) { e.vii.dataset.k = k; e.vii.innerHTML = signe(k); }
    const t = clock(n); if (e.vis.textContent !== t) e.vis.textContent = t; const po = v[0] === 1 ? s.c.find((c) => c[1] === 'maison' && c[4] === 1) : null; e.vpo.hidden = !po; if (po) { (e.vpo.querySelector('u') as HTMLElement).style.width = `${po[5]}%`; e.vpo.classList.toggle('mal', po[5] < 35); } e.vis.hidden = proces && !n; e.vil.classList.toggle('vite', (!v[0] || proces) && n > 0 && n <= (proces ? 10 : 15)); const su = v.slice(2, 5) as number[]; su.forEach((q, i) => { const o = e.vtr.children[i] as HTMLElement, d = `${i}:${q}`; if (o.dataset.k === d) return; o.dataset.k = d; o.innerHTML = signe(`trait:${i}:${q}`); o.className = q < 0 ? 'su0' : 'su'; });
    const l = `${proces ? 'Procès' : v[0] ? 'Nuit' : 'Jour'}, encore ${t}.${po ? ` La porte attaquée tient à ${po[5]} %.` : ''} Le loup-garou : ${su.map((q, i) => q < 0 ? `${TRAIT[i].toLowerCase()} inconnu` : q ? TRAIT[i].toLowerCase() : NON[i].toLowerCase()).join(', ')}.`; dire(e.vil, l);
  }
  /** Un appui sur le bandeau du village : les huit, ceux que les indices écartent, et ce qu'il reste à faire */
  private lesSuspects(): void {
    const s = this.view?.b; if (!s?.vil || this.over) return; play('pages'); const l = suspects(s), su = s.vil.slice(2, 5), n = l.filter((q) => q.etat === 'suspect').length, dit = { suspect: 'Suspect', innocent: 'Innocent', parti: 'Parti, innocent' }, cap = consigne(s, 0);
    this.overlay(h('div.sheet.sus', null, h('div.shead', null, h('h2', null, n > 1 ? `Encore ${n} suspects` : 'Un seul suspect'), h('button.x', { 'aria-label': 'Fermer', onclick: () => this.resume() }, '✕')), cap ? h('div.but', null, h('p', null, h('b', null, 'Maintenant'), ' ', `${cap}.`)) : null,
      h('ul.gens', null, ...l.map(({ i, etat }) => h(`li${etat === 'suspect' ? '' : '.non'}`, null, h('span.gpic', { html: A.svgWrap(A.border(A.gensBody(i), 'neutre', .7), '-46 -118 92 126') }), h('b', null, brut(GENS[i].nom)), h('span.gtr', { role: 'img', 'aria-label': [0, 1, 2].map((t) => tr(i >> t & 1 ? TRAIT[t] : NON[t])).join(', ') }, ...[0, 1, 2].map((t) => { const v = i >> t & 1; return h(`i${su[t] < 0 ? '' : su[t] === v ? '.oui' : '.pas'}`, { html: signe(`trait:${t}:${v}`) }); })), h('em', null, dit[etat])))),
      h('p.hint', null, 'Le jour, une seule des trois traces est vraie. La nuit, l’Ombre chassée laisse un indice, et elle ne s’en prend jamais au coupable.'), h('p.hint', null, 'On peut sonner la cloche avant d’avoir trois indices. Mais une erreur rend le loup-garou plus fort.')));
  }
  /** Le Grand Déménagement : la vie de Dame Coquille, son ventre, les salades portées, et le chemin qui reste */
  protected escorte(s: Snap, cache: boolean): void {
    const e = this.hud, v = s.conv; e.con.hidden = !v || v.p > 2 || cache; if (!v || e.con.hidden) return; const k = v.p === 2 ? 'coquille' : 'dame'; if (e.coi.dataset.k !== k) { e.coi.dataset.k = k; e.coi.innerHTML = signe(k); for (const o of e.cos.children) if (!o.innerHTML) o.innerHTML = signe('salade'); }
    const n = v.n[s.pl.findIndex((p) => p.id === this.src.me)] ?? 0, t = v.p ? clock(v.t) : v.f ? '' : 'Faim !', w = (o: HTMLElement, x: number) => { const q = `${x}%`; if (o.style.width !== q) o.style.width = q; }; w(e.cov, v.v); w(e.cof, Math.min(100, Math.round(v.f / 60 * 100))); ecrit(e.cot, t); e.cot.hidden = !t;
    [...e.cos.children].forEach((o, i) => o.classList.toggle('la', i < n)); e.cor.style.left = `${v.r}%`; e.con.classList.toggle('vite', v.c > 0 || (!v.p && v.v < 35) || (v.p === 1 && v.t <= 8)); e.con.classList.toggle('mal', v.v < 35); e.con.classList.toggle('creux', v.f < 12 && !v.p);
    const l = `Dame Coquille : ${v.p === 2 ? `cachée, encore ${v.t} secondes` : v.p === 1 ? `à un carrefour, encore ${v.t} secondes` : v.c ? `retenue par ${v.c} chaîne${v.c > 1 ? 's' : ''}` : v.f ? 'en route' : 'elle a faim'}. Vie ${v.v} %. Chemin fait ${v.r} %. Salades portées : ${n} sur 3.`; dire(e.con, l);
  }
  /** Les Archives : pour chaque chapitre, ce qu'on cherche, qui le porte, ou son rang. Un appui rouvre les fiches. */
  private catalogue(s: Snap, cache: boolean): void {
    const e = this.hud, v = s.arch; e.arc.hidden = !v || v.p > 1 || cache || !!s.lieu; if (!v || e.arc.hidden) return; const moi = s.pl.findIndex((p) => p.id === this.src.me), E = worldOf(this.src.seed).arch!.et;
    v.c.forEach(([st, k, w], i) => { const o = e.arc.children[i] as HTMLElement, d = `${st}:${k}:${w === moi}`; if (o.dataset.k === d) return; o.dataset.k = d; const q = st === 1 ? E[k] : null; o.className = `chp c${st}${st === 2 && w !== moi ? ' lui' : ''}`; o.style.background = q ? TON[q.r] : ''; o.firstElementChild!.innerHTML = st ? signe(q ? `objet:${q.o}` : `chapitre:${i}`) : '?'; o.lastElementChild!.textContent = st === 4 ? String(w + 1) : ''; });
    const t = v.p === 1 ? 'L’Auteur descend' : v.g <= 4 ? 'Ça bouge !' : v.c.every((c) => !c[0]) ? 'Au catalogue' : v.c.some((c) => c[0] === 3) ? 'Par terre !' : v.f >= 0 ? `Fiche ${clock(v.f)}` : ''; ecrit(e.arv, t); e.arv.hidden = !t; e.arc.classList.toggle('vite', v.g <= 4 || v.c.some((c) => c[0] === 3));
    const l = `${tr('Les chapitres')} : ${v.c.map((c, i) => tr(`${GENRES[i].nom}, ${this.ou(s, c)}`)).join(' ; ')}. ${tr(t)}. ${tr('Ouvrir les fiches.')}`; if (e.arc.getAttribute('aria-label') !== l) e.arc.setAttribute('aria-label', l);
  }
  /** Où en est un chapitre, en quelques mots */
  private ou(s: Snap, [st, k, w]: NonNullable<Snap['arch']>['c'][number]): string {
    const q = k >= 0 ? worldOf(this.src.seed).arch!.et[k] : null; return st === 4 ? `rendu en ${['premier', 'deuxième', 'troisième', 'dernier'][w]}` : st === 3 ? 'tombé par terre' : st === 2 ? s.pl[w]?.id === this.src.me ? 'dans tes bras' : `porté par ${s.pl[w]?.n ?? 'un ami'}` : q ? `rayon ${RAYONS[q.r]}, ${DESSUS[q.o]} sur l’étagère` : 'pas encore de fiche';
  }
  private fiches(): void {
    const s = this.view?.b, v = s?.arch; if (!s || !v || this.over) return; play('pages'); const E = worldOf(this.src.seed).arch!.et;
    this.overlay(h('div.sheet', null, h('div.shead', null, h('h2', null, 'Les fiches'), h('button.x', { 'aria-label': 'Fermer', onclick: () => this.resume() }, '✕')), h('div.list', null, ...v.c.map((c, i) => { const q = c[0] === 1 ? E[c[1]] : null, t = tr(this.ou(s, c)); return h('div.li', null, h('span.fic', { style: q ? `background:${TON[q.r]}` : '', html: q ? signe(`objet:${q.o}`) : c[0] ? signe(`chapitre:${i}`) : '?' }), h('span', null, h('b', null, CHAP(i)), h('em', null, brut(t.charAt(0).toUpperCase() + t.slice(1))))); })), h('p.hint', null, 'L’Auteur jouera les chapitres dans l’ordre où on les rend. Le premier est court, le dernier est le plus dur.')));
  }
  // ---------- santé des équipes alliées, en petit à côté de la mienne
  protected allies(l: PartySnap[]): void {
    const key = l.map((p) => `${p.id}:${p.ids.join()}`).join('|'); if (key !== this.amisKey) {
      this.amisKey = key; this.amis.clear(); this.hud.amis.replaceChildren(...l.map((p) => h('div.ami', null, h('span.anom', null, brut(p.n)), h('div.agr', null, ...p.ids.map((id, i) => { const face = h('span'), vie = life(false), wait = h('span.await', { hidden: true }), el = h('div.aface', { role: 'img' }, face, vie, wait); this.amis.set(`${p.id}/${i}`, { el, vie, wait, face, vis: '?' }); void id; return el; })))));
    }
    for (const p of l) p.h.forEach((q, i) => {
      const a = this.amis.get(`${p.id}/${i}`); if (!a) return; const dead = q[3] > 0, nom = HEROES[p.ids[i]].nom; if (a.vis !== p.v[i]) { a.vis = p.v[i]; a.face.innerHTML = A.portrait(p.ids[i], p.v[i].split(',').map((x) => x.split(':')[0])); }
      setLife(a.vie, q[7], q[8]); a.el.classList.toggle('dead', dead); a.wait.hidden = !dead; const t = dead ? String(q[3]) : ''; if (a.wait.textContent !== t) a.wait.textContent = t; const lab = dead ? `${nom}, à ${p.n}, au tapis` : `${nom}, à ${p.n}, ${q[7]} points de vie sur ${q[8]}`; dire(a.el, lab); a.el.parentElement!.parentElement!.classList.toggle('absent', !p.on);
    });
  }
  // ---------- cartes de niveau
  protected card(c: Card, i: number, big: boolean, s: Snap): HTMLElement {
    const p = s.pl.find((q) => q.id === this.src.me), avant = c.k === 's' && !!c.h && !p?.v[p.ids.indexOf(c.h)]?.includes('ult:'), ult = avant && c.lvl >= MAX_SKILL_LVL, sk = c.k === 's' ? SKILLS[c.id as SkillId] : null, pa = sk ? null : PASSIVES[c.id as PassiveId], bg = c.h ? SLOT_BG[Object.keys(HEROES).indexOf(c.h) % 4] : '#DDAE9A', type = ult ? ['Forme ultime !', '#A32815'] : sk ? (c.lvl === 1 ? ['Nouvelle attaque', '#A32815'] : [big ? 'Attaque renforcée' : 'Renforcée', '#A32815']) : pa!.slot ? TYPE[pa!.slot] : pa!.equipe ? ['Toute l’équipe', '#3A2010'] : ['Passif', '#6B4A22'];
    const pic = c.h ? h('span.cpic', { style: `background:${bg}`, html: A.heroFull(c.h, ult ? ['ult'] : pa?.slot === 'tete' || pa?.slot === 'main' ? [c.id] : []) }, sk ? h('span.cglyph', { html: A.pic(c.id) }) : pa!.slot === 'tete' || pa!.slot === 'main' ? null : h('span.cglyph.clair', { html: A.icon(A.passiveIcon(c.id)) })) : h('span.cpic', { style: `background:${bg}`, html: A.icon(A.passiveIcon(c.id)) });
    return h(`button.card${big ? '' : '.mini'}${ult ? '.ulti' : ''}`, { onclick: () => this.pick(i) }, pic, h('span.ctxt', null, h('b', null, sk?.nom ?? pa!.nom), h('span.cwho', null, c.h ? HEROES[c.h].nom : 'Équipe'), h('span.ctype', { style: `--tc:${type[1]}` }, c.lvl > 1 && !ult ? `${type[0]}, niv. ${c.lvl}` : type[0]), h('span.ceff', null, ult ? ULTIMES[c.h!].effet : sk ? avant && c.lvl === MAX_SKILL_LVL - 1 ? 'Encore un niveau après, et c’est la forme ultime.' : sk.texte : pa!.effet), big ? h('em', null, sk?.blague ?? pa!.blague) : null));
  }
  protected cards(s: Snap): void {
    const m = s.me, full = this.src.solo && !this.src.dynamic, e = this.hud, show = !!m.cards && !this.over && (full || this.open || this.wide); e.up.hidden = !m.cards || full || this.wide || this.over; e.upn.textContent = `+${m.pend}`; e.up.classList.toggle('open', this.open); e.up.setAttribute('aria-expanded', String(this.open));
    this.hold(show && full); const key = show ? JSON.stringify([m.cards, m.re, full, this.wide, m.pend]) : ''; if (key === this.cardsKey) return; this.cardsKey = key; e.cards.replaceChildren(); e.cards.className = `cards${show ? full ? ' full' : ' side' : ''}`; this.root.classList.toggle('cote', show && !full); if (!show) return;
    e.cards.append(h('div.chead', null, h('h2', null, full ? `Niveau ${m.lvl - m.pend + 1} !` : 'Améliorer'), full ? h('p', null, m.pend > 1 ? `Choisis une carte, encore ${m.pend}` : 'Choisis une carte pour l’équipe') : null), ...m.cards!.map((c, i) => this.card(c, i, full, s)), h('button.btn.go', { disabled: m.re <= 0, onclick: () => { play('clic'); this.src.reroll(); this.hudAt = 0; } }, m.re > 0 ? 'Relancer, encore 1 fois' : m.re < 0 ? 'Pas de relance à ce cran' : 'Plus de relance'));
  }
  protected loots(s: Snap): void {
    const key = JSON.stringify(s.loot); if (key === this.lootKey) return; this.lootKey = key;
    this.hud.loot.replaceChildren(...s.loot.map((l) => { const d = ITEM[l.it.tpl]; return h('div.loot', null, art(A.icon(A.itemIcon(d.icone)), 'lic'), h('div', null, h('b', null, d.nom), h('small', null, `${RARITY[l.it.r].nom}. ${modsText(itemMods(l.it.tpl, l.it.r))}`), l.mine ? h('small', null, `Tu as choisi : ${{ b: 'Besoin', c: 'Cupidité', p: 'Passer' }[l.mine]}`) : h('div.lrow', null, ...([['b', 'Besoin'], ['c', 'Cupidité'], ['p', 'Passer']] as const).map(([v, t]) => h('button.btn', { onclick: () => { play('clic'); this.src.vote(l.id, v); } }, t)))), h('span.lt', null, String(l.t))); }));
  }
  // ---------- flèches au bord de l'écran
  /** Ce que les flèches doivent contourner : panneau d'attaques, cartes de côté, boutons, joystick. Mesuré à chaque rafraîchissement, pas à chaque image. */
  /** Mesurer la page coûte cher : tout de suite si un panneau a changé de taille, sinon deux fois par seconde */
  protected aPlacer = true; protected tour = 0; protected vigie: ResizeObserver | null = null;
  protected mesure(): void {
    if (!this.vigie) { this.vigie = new ResizeObserver(() => { this.aPlacer = true; }); for (const x of [this.root, this.hud.top, this.hud.loot, this.hud.cards, this.hud.rangs, this.hud.amis, this.hud.up, this.news]) this.vigie.observe(x); }
    if (!this.aPlacer && ++this.tour < 7) return; this.aPlacer = false; this.tour = 0; this.placeNews(); this.zonesPrises();
  }
  protected zonesPrises(): void {
    const o = this.root.getBoundingClientRect(), e = this.hud; this.pris = [...e.rangs.children as Iterable<HTMLElement>, ...e.amis.children as Iterable<HTMLElement>, ...(e.cards.classList.contains('side') ? [e.cards] : []), e.up, ...e.loot.children as Iterable<HTMLElement>, ...(this.wide ? this.news.childElementCount ? [this.news] : [] : this.news.querySelectorAll<HTMLElement>('.annonce,.note')), ...(this.suit || (this.wide && !this.stick) ? [] : [e.stick])].filter((x) => x.offsetWidth > 0).map((x) => { const r = x.getBoundingClientRect(); return { x: r.left - o.left - 5, y: r.top - o.top - 5, w: r.width + 10, h: r.height + 10 }; });
  }
  /** La place libre la plus proche pour une étiquette de demi-taille hw × hh : jamais sur un bouton, jamais sur une autre étiquette. Rien de libre : rien d'affiché. */
  protected libre(x: number, y: number, f: Fleche, T: number, B: number, w: number, zones: Zone[]): [number, number] | null {
    const { hw, hh } = f, pris = (a: number, b: number) => zones.some((q) => a + hw > q.x && a - hw < q.x + q.w && b + hh > q.y && b - hh < q.y + q.h); if (!pris(x, y)) return [x, y];
    const loin = (a: number, b: number) => Math.hypot(a - x, b - y) + (f.a ? .35 * Math.hypot(a - f.a, b - f.b) : 0); let o: [number, number] | null = null, d = 1e9;
    for (const r of zones) for (const [a, b] of [[x, r.y - hh - 1], [x, r.y + r.h + hh + 1], [r.x - hw - 1, y], [r.x + r.w + hw + 1, y]]) if (a >= hw && a <= w - hw && b >= T && b <= B && loin(a, b) < d && !pris(a, b)) { d = loin(a, b); o = [a, b]; }
    return o;
  }
  protected arrows(v: View): void {
    const s = v.b, z = this.scene.zoom, w = this.scene.w, H = this.scene.h, W = worldOf(this.src.seed), me = v.cam, fy = w < H ? .47 : .52, list: { k: string; x: number; y: number; t: string; c: string; s: string }[] = [], used = new Set(s.u), m = (x: number, y: number) => Math.hypot(x - me.x, y - me.y) / 12;
    // du plus important au moins important : quand la place manque, les derniers se taisent
    if (s.met && !s.met[3] && !s.lieu) { const f = feuProche(W, me); if (f && f.d > ABRI * .8) list.push({ k: 'feu', x: f.f.x, y: f.f.y, t: 'Feu', c: 'feu', s: 'feu' }); }
    if (!s.lieu) { // l'événement en cours : où aller
      for (const c of s.c) { if (['roi', 'pilone', 'cloche', 'gens', 'maison', 'trace', 'baton', 'coquille', 'salade', 'panneau', 'malle', 'catalogue', 'point'].includes(c[1])) continue; const t = c[1] === 'oeuf' ? c[4] ? '' : 'Œuf' : c[1] === 'nid' ? s.c.some((o) => o[1] === 'oeuf' && o[4]) ? 'Nid' : '' : c[1] === 'cage' ? 'Cage' : c[1] === 'porte' ? 'Donjon' : c[1] === 'paravent' ? 'Paravent' : c[1] === 'stele' ? c[4] === 2 ? '' : `Tombe ${deNom(c[6])}` : 'Autel'; if (t) list.push({ k: `c${c[0]}`, x: c[2], y: c[3], t, c: 'mis', s: c[1] === 'porte' ? `porte:${c[6]}` : c[1] === 'autelm' ? 'autel' : c[1] }); }
      const porte = s.c.find((c) => c[1] === 'maison' && c[4] === 1), bell = s.vil && !s.vil[0] && s.vil.slice(2, 5).every((x) => x >= 0) ? s.c.find((c) => c[1] === 'cloche') : null; if (porte) list.push({ k: 'porteV', x: porte[2], y: porte[3] + 40, t: 'La porte', c: 'foe', s: 'maisonv' }); if (bell) list.push({ k: 'cloche', x: bell[2], y: bell[3], t: 'Cloche', c: 'mis', s: 'proces' });
      if (s.conv && s.conv.p < 3) { // Dame Coquille d'abord, puis de quoi la nourrir
        const v = s.conv, elle = s.c.find((c) => c[1] === 'coquille'), n = v.n[s.pl.findIndex((p) => p.id === this.src.me)] ?? 0; for (const c of s.c) if (c[1] === 'panneau') list.push({ k: `c${c[0]}`, x: c[2], y: c[3], t: c[4] ? 'Coffres' : 'Tranquille', c: c[4] ? 'foe' : 'tea', s: `panneau${c[4]}` });
        if (elle) list.push({ k: 'elle', x: elle[2], y: elle[3] - 60, t: v.c ? 'Au secours' : 'Coquille', c: v.c ? 'foe' : 'mis', s: 'dame' }); if (n < 3 && !v.p) for (const c of s.c.filter((o) => o[1] === 'salade').sort((o, p) => m(o[2], o[3]) - m(p[2], p[3])).slice(0, v.f < 20 ? 2 : 1)) list.push({ k: `c${c[0]}`, x: c[2], y: c[3], t: 'Salade', c: 'tea', s: 'salade' });
      }
      if (s.arch && s.arch.p < 2) { // un chapitre par terre, le catalogue quand on a quelque chose à y faire, puis les rayons où chercher : le rayon, pas l'étagère
        const v = s.arch, moi = s.pl.findIndex((p) => p.id === this.src.me), i = Math.floor((me.x - MARGE) / PAS_A), j = Math.floor((me.y - MARGE) / PAS_A), la = i >= 0 && j >= 0 && i < CASES && j < CASES && Math.hypot(me.x - SIZE / 2, me.y - SIZE / 2) > PAS_A * 1.5 ? quartier(i, j) : -1, T = CASES * PAS_A; v.c.forEach(([st, , , x, y], k) => { if (st === 3) list.push({ k: `ch${k}`, x, y, t: 'Chapitre', c: 'foe', s: `chapitre:${k}` }); });
        if (v.c.every((c) => !c[0]) || v.c.some((c) => c[0] === 2 && c[2] === moi)) list.push({ k: 'cat', x: SIZE / 2, y: SIZE / 2, t: 'Catalogue', c: 'mis', s: 'archives' });
        v.c.forEach(([st, k], n) => { if (st !== 1) return; const q = W.arch!.et[k], z = W.arch!.ray.indexOf(q.r); if (z !== la) list.push({ k: `fi${n}`, x: MARGE + (z % 3 + .5) / 3 * T, y: MARGE + (z > 2 ? .77 : .23) * T, t: RAYONS[q.r], c: 'mis', s: `objet:${q.o}` }); });
      }
      for (const c of s.c.filter((o) => o[1] === 'trace').sort((o, p) => m(o[2], o[3]) - m(p[2], p[3])).slice(0, this.wide ? 3 : 2)) list.push({ k: `c${c[0]}`, x: c[2], y: c[3], t: 'Trace', c: 'mis', s: 'trace' });
      const q = s.m.find((o) => o[1] === 'pouledor' || o[1] === 'tombeau' || o[1] === 'tresorier'); if (q) list.push({ k: `v${q[1]}`, x: q[2], y: q[3], t: q[1] === 'pouledor' ? 'Poule' : q[1] === 'tombeau' ? 'Tombe' : 'Trésor', c: 'mis', s: q[1] === 'pouledor' ? 'poule' : q[1] === 'tombeau' ? 'tombes' : 'tresor' });
      for (const q of s.m) if (vif(q)) list.push({ k: `b${q[0]}`, x: q[2], y: q[3], t: 'Boss', c: 'foe', s: 'boss' });
      for (const p of s.pl) if (p.id !== this.src.me) list.push({ k: `p${p.id}`, x: p.x, y: p.y, t: p.n, c: 'ally', s: '' }); }
    if (s.lieu?.[0] === 'donjon' && s.lieu[4] < 2) { const r = planDonjon(s.lieu[1], s.lieu[2]).rects[s.lieu[3] * 2], x = r.x + r.w / 2, y = r.y + r.h / 2; if (me.y > r.y + r.h) list.push({ k: 'salle', x, y, t: s.lieu[3] > 3 ? 'Arène' : 'Par ici', c: 'mis', s: '' }); }
    const near = (k: string[]) => W.places.filter((p) => k.includes(p.k) && !used.has(p.id)).sort((a, b) => m(a.x, a.y) - m(b.x, b.y))[0], c = near(['coffre', 'mimique']), f = near(['source']), my = s.pl.find((p) => p.id === this.src.me); if (f && !s.lieu && my?.h.some((q) => q[2] < 45)) list.push({ k: 'source', x: f.x, y: f.y, t: 'Source', c: 'tea', s: 'source' }); if (c && !s.lieu) list.push({ k: 'coffre', x: c.x, y: c.y, t: 'Coffre', c: 'gold', s: 'coffre' }); const pil = s.lieu ? [] : s.c.filter((q) => q[1] === 'pilone' && !q[4]).sort((a, b) => m(a[2], a[3]) - m(b[2], b[3])); for (const q of pil.slice(0, this.wide ? 3 : 1)) list.push({ k: `c${q[0]}`, x: q[2], y: q[3], t: 'Pylône', c: 'foe', s: 'pilones' }); if (!s.lieu && !pil.length) for (const q of s.c) if (q[1] === 'roi') list.push({ k: 'roi', x: q[2], y: q[3], t: 'Le roi', c: 'foe', s: 'roivu' });
    const box = this.hud.arrows, vus = new Set<string>(), cx = w / 2, cy = H * fy, moi = this.wide ? 84 : 62, zones: Zone[] = [...this.pris, { x: cx - moi, y: cy - 88, w: moi * 2, h: 150 }], cote = this.wide ? 'g' : 'p'; this.posees = [];
    for (const q of list) {
      const x = (q.x - me.x) * z + cx, y = (q.y - me.y) * z + cy, avant = this.fleches.get(q.k), g = avant?.el.hidden === false ? 34 : 14, haut = this.haut; if (x > g && x < w - g && y > haut + g && y < H - 26 - g) continue; vus.add(q.k);
      let f = avant; if (!f) { const n = h('b'), d = h('span'), i = h('i'), ic = h('span.aic'), el = h('div.arrow', null, ic, n, d, i); box.append(el); f = { el, n, d, i, ic, t: '', hw: 0, hh: 0, a: 0, b: 0 }; this.fleches.set(q.k, f); }
      f.el.hidden = false; const dx = x - cx, dy = y - cy, gau = dx < 0, t = `${q.t}/${q.c}/${q.s}/${cote}`; f.el.classList.toggle('gau', gau); const dist = `${Math.max(5, Math.round(m(q.x, q.y) / 5) * 5)} m`; if (f.d.textContent !== dist) f.d.textContent = dist;
      if (f.t !== t) { f.t = t; f.n.textContent = q.c === 'ally' ? q.t : tr(q.t); f.ic.innerHTML = signe(q.s); f.ic.hidden = !q.s; f.n.hidden = !this.wide && !!q.s; f.el.className = `arrow ${q.c}${gau ? ' gau' : ''}`; f.hw = Math.ceil(f.el.offsetWidth / 2) + 6; f.hh = Math.ceil(f.el.offsetHeight / 2); }
      const L = f.hw, R = w - f.hw, T = Math.min(haut + f.hh + 6, cy - 20), B = H - f.hh - 8, k = Math.min(dx > 0 ? (R - cx) / dx : dx < 0 ? (L - cx) / dx : 9, dy > 0 ? (B - cy) / dy : dy < 0 ? (T - cy) / dy : 9, 1), p = this.libre(cx + dx * k, cy + dy * k, f, T, B, w, zones); if (!p) { f.el.hidden = true; continue; }
      [f.a, f.b] = p; zones.push({ x: p[0] - f.hw + 4, y: p[1] - f.hh - 2, w: 2 * f.hw - 8, h: 2 * f.hh + 4 }); this.posees.push([p[0], p[1], f.hw]);
      f.el.style.transform = `translate(${Math.round(p[0] - f.hw + 6)}px,${Math.round(p[1] - f.hh)}px)`; f.i.style.transform = `rotate(${Math.round(Math.atan2(dy, dx) * 57.3)}deg)`; // au pixel près : un texte posé entre deux pixels est flou et tremble
    }
    for (const [k, f] of this.fleches) if (!vus.has(k)) { f.el.remove(); this.fleches.delete(k); }
  }
  /** Passage d'une porte : le noir, le titre du donjon, puis la salle */
  protected voile(s: Snap): void {
    this.root.querySelector('.voile')?.remove(); const L = s.lieu?.[0] === 'donjon' ? s.lieu : null, e = h(`div.voile${L ? `.v-${L[2]}` : '.sortie'}`, { 'aria-hidden': 'true' }, L ? h('div', null, art(A.svgWrap(A.border(A.porteBody(L[2], true), 'neutre', .8), '-96 -176 192 194'), 'vp'), h('b', null, DONJONS[L[2]].nom)) : null);
    this.root.append(e); window.setTimeout(() => e.remove(), L ? 1900 : 650); play(L ? 'porte' : 'retour');
  }
  // ---------- malédiction de la partie
  protected presse: string[] | null = null; protected get trone(): boolean { return regionDe(this.src.seed) === 'trone'; }
  protected malediction(s: Snap): void {
    if (s.pr && !this.presse) { this.presse = s.pr; this.hud.pres.hidden = false; if (s.t <= 25) this.note('', 'evt', presseAnnonce(s.pr)); }
    if (s.cran && !this.cran) { this.cran = s.cran; if (s.t <= 25) { const c = CRANS[s.cran - 1]; this.note('', 'evt', { k: 'cran', sur: `Cran ${s.cran}`, titre: c.nom, texte: s.cran > 1 ? `${c.regle} Et les règles des crans d’avant.` : c.regle, gain: gainCran(s.cran).split(' à partir')[0], ms: 5600, mal: true }); } }
    const id = s.mal ?? '', b = this.hud.mal; if (id === this.mal) return; this.mal = id; b.hidden = !id; this.scene.nuit = id === 'nuit'; if (!id) return;
    const m = MALEDICTIONS[id as MalId]; b.replaceChildren(art(A.icon(A.malIcon(id)))); dire(b, `Malédiction : ${m.nom}. ${m.effet}`); if (s.t > 25) return;
    this.note('', 'evt', { k: `mal:${id}`, sur: 'Tu es maudit', titre: m.nom, texte: m.effet, gain: `Or +${Math.round(m.or * 100)} %, et ${m.objets === 1 ? 'un objet' : `${m.objets} objets`} de plus`, ms: 6500, mal: true }); // elle se présente, puis se range dans son coin
  }
  setBulles(v: boolean): void { this.o.bulles = v; this.scene.bulles = v; if (!v) { this.bulles.forEach((b) => b.el.remove()); this.bulles = []; } }
  protected malSheet(): void {
    if (this.over || !this.mal) return; const m = MALEDICTIONS[this.mal as MalId];
    this.overlay(h('div.sheet', null, h('div.shead', null, h('h2', null, m.nom), h('button.x', { 'aria-label': 'Fermer', onclick: () => this.resume() }, '✕')), h('div.malg', null, art(A.icon(A.malIcon(m.id)), 'mi')), h('p', null, m.effet), h('p', null, `${gainMal(m)}.`), h('p.hint', null, m.blague)));
  }
  // ---------- répliques des héros, en bulles
  protected bulle(e: Extract<Ev, { e: 'dit' }>): void {
    if (this.o.bulles === false || this.over) return; const k = e.c ? 'c' : e.m !== undefined ? `m${e.m}` : `${this.view?.b.pl[e.p!]?.id}/${e.h}`, i = this.bulles.findIndex((b) => b.k === k); if (i >= 0) this.bulles.splice(i, 1)[0].el.remove(); while (this.bulles.length > 2) this.bulles.shift()!.el.remove();
    const el = h(`div.bulle${e.c ? '.elle' : e.m !== undefined ? '.vil' : k.startsWith(`${this.src.me}/`) ? '' : '.lui'}`, null, e.t); this.hud.bulles.append(el); this.bulles.push({ el, k, t: 2.1 + e.t.length * .032, w: el.offsetWidth / 2, h: el.offsetHeight }); this.suitBulles(0);
  }
  /** Une bulle suit celui qui parle, sans jamais sortir de l'écran */
  protected suitBulles(dt: number): void {
    this.bulles = this.bulles.filter((b) => {
      b.t -= dt; const p = this.scene.ouEst(b.k); if (b.t <= 0 || !p) { b.el.remove(); return false; }
      const W = this.scene.w, x = Math.max(b.w + 6, Math.min(W - b.w - 6, p.x)), fl = this.posees.find(([ax, ay, aw]) => Math.abs(ax - x) < aw + b.w + 4 && ay + 18 > p.y - b.h - 8 && ay - 18 < p.y + 6), y = Math.max(b.h + this.bas + 10, fl && p.y - fl[1] < 64 ? fl[1] - 29 : p.y); b.el.hidden = p.x < -40 || p.x > W + 40 || p.y < 40 || p.y > this.scene.h + 60 || y > p.y + 46; b.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; b.el.style.setProperty('--q', `${Math.max(-b.w + 16, Math.min(b.w - 16, p.x - x))}px`); b.el.classList.toggle('part', b.t < .25); return true;
    });
  }
  // ---------- événements : effets, sons, annonces
  protected note(t: string, c: string, a?: Annonce): void {
    if (a) { // une grande annonce arrive : celles qu'elle rend fausses s'en vont, celle qui est à l'écran se presse
      this.notes = this.notes.filter((o) => !o.a || !depasse(o.a.k, a.k)); const o = this.noteBusy ? this.noteNow?.a : null;
      if (o) { const ms = ecourte(o.ms, depasse(o.k, a.k)), e = this.news.firstElementChild as HTMLElement | null; e?.style.setProperty('--ms', `${ms}ms`); clearTimeout(this.noteT); this.noteT = window.setTimeout(() => this.finNote(), Math.max(0, ms - (performance.now() - this.noteAt))); }
    }
    this.notes.push({ t, c, a }); if (!this.noteBusy && !this.held) this.nextNote();
  }
  private finNote(): void { this.news.replaceChildren(); this.nextNote(); }
  /** Pendant le choix d'une carte en pause, les annonces attendent : elles s'affichent après */
  protected hold(on: boolean): void {
    if (on === this.held) return; this.held = on; if (!on) { this.nextNote(); return; }
    clearTimeout(this.noteT); if (this.noteNow && performance.now() - this.noteAt < (this.noteNow.a ? 2600 : 1200)) this.notes.unshift(this.noteNow); this.noteNow = null; this.noteBusy = false; this.news.replaceChildren(); this.root.classList.remove('annoncee');
  }
  protected nextNote(): void {
    const n = this.notes.shift(); this.noteNow = n ?? null; this.root.classList.toggle('annoncee', !!n?.a); if (!n || this.gone) { this.noteBusy = false; return; } this.noteBusy = true; this.noteAt = performance.now();
    const ms = n.a ? this.notes.some((o) => o.a) ? ecourte(n.a.ms, false) : n.a.ms : this.notes.length > 2 ? 1300 : 2600; this.news.replaceChildren(n.a ? this.affiche({ ...n.a, ms }) : h(`div.note.${n.c}`, null, n.t)); this.placeNews(); this.noteT = window.setTimeout(() => this.finNote(), ms);
  }
  /** Grande annonce : une mission, un donjon, une tempête, une malédiction. Elle tombe, elle se lit, elle file se ranger sous le chrono. */
  protected affiche(a: Annonce): HTMLElement { play(a.mal ? 'sombre' : a.dessin ? 'legende' : 'evt'); return h(`div.annonce${a.mal ? '.mal' : a.dessin ? '.leg' : ''}`, { style: `--ms:${a.ms}ms` }, h('span.arond', null, art(a.dessin ?? signe(a.k), 'asig')), h('div.atxt', null, h('small', null, a.sur), h('b', null, a.titre), h('span', null, a.texte), a.gain ? h(`span.gain${a.k === 'presse' ? '.moins' : ''}`, null, a.gain) : null)); }
  /** Les annonces se posent sous tout ce qui est déjà en haut : chrono, bandeaux, vie du boss, cartes, butin à partager */
  protected placeNews(): void {
    const e = this.hud, o = this.root.getBoundingClientRect(); this.haut = e.top.getBoundingClientRect().bottom - o.top; let y = this.haut + 8; e.loot.style.top = `${y}px`; if (this.wide) { this.placeBord(o); return; } if (e.loot.childElementCount) y += e.loot.offsetHeight + 8;
    if (e.cards.classList.contains('side')) y = Math.max(y, e.cards.offsetTop + e.cards.offsetHeight + 8); const t = `${Math.round(y)}px`; if (this.news.style.top !== t) this.news.style.top = t; this.bas = this.news.childElementCount ? y + this.news.offsetHeight : this.haut;
  }
  /** Grand écran : elles se rangent sur le bord, sous la pause, du côté des attaques. Le milieu reste au combat. Elles descendent sous un bandeau trop large, et se poussent si les attaques montent jusque-là. */
  private placeBord(o: DOMRect): void {
    const e = this.hud, N = this.news, r = N.getBoundingClientRect(), P = e.panel.getBoundingClientRect(); let y = e.mal.parentElement!.getBoundingClientRect().bottom - o.top + 10;
    for (const q of [e.bhp, e.vil, e.con, e.arc, e.cap, e.evt, e.porte, ...e.loot.children as Iterable<HTMLElement>]) { if (!q.offsetWidth) continue; const b = q.getBoundingClientRect(); if (b.right > r.left - 6 && b.left < r.right + 6 && b.bottom - o.top + 8 > y) y = b.bottom - o.top + 8; }
    const t = `${Math.round(y)}px`, d = P.top > o.top + this.haut + 60 && y + N.offsetHeight + 6 > P.top - o.top ? `${Math.round(P.width) + 8}px` : '0px'; if (N.style.top !== t) N.style.top = t; if (N.style.getPropertyValue('--bord') !== d) N.style.setProperty('--bord', d); this.bas = this.haut;
  }
  protected events(ev: Ev[], s: Snap): void {
    if (this.gone || !this.scene.app.renderer) return; if (s.me.cards && this.src.solo && !this.src.dynamic) this.hold(true); const c = this.scene, near = (x: number, y: number) => Math.abs(x - c.cx) < 700 && Math.abs(y - c.cy) < 700;
    for (const e of ev) {
      if (document.hidden) continue; if (e.e === 'dit') { this.bulle(e); continue; } c.event(e, s);
      if (e.e === 'd' && near(e.x, e.y)) play(e.c ? 'crit' : 'coup'); else if (e.e === 'o' && near(e.x, e.y)) play('aie'); else if (e.e === 'k' && near(e.x, e.y)) play('plop'); else if (e.e === 'boom' && near(e.x, e.y)) play('boom'); else if (e.e === 's' && near(e.x, e.y)) { play(SKILL_SOUND[e.id]); if (e.ok && s.pl[e.p]?.id === this.src.me) play('parfait'); }
      else if (e.e === 'x') { const mine = s.pl[e.p]?.id === this.src.me; if (['xp', 'or', 'dinde'].includes(e.k)) { if (mine) play(e.k); } else if (['mort', 'retour'].includes(e.k)) play(e.k); else if (e.k === 'niveau' && mine) play('niveau'); else if (e.k === 'coffre') play('coffre'); else if (e.k === 'source' || e.k === 'autel') play('soin'); else if (e.k === 'meuh' && near(e.x, e.y)) play('belier'); else if (e.k === 'roucoule' && near(e.x, e.y)) play('cot'); else if (e.k === 'pose' && near(e.x, e.y)) play('leurre'); else if (e.k === 'crache' && near(e.x, e.y)) play('feu'); else if (e.k === 'charge' && near(e.x, e.y)) play('souffle'); else if (e.k === 'leve' && near(e.x, e.y)) play('sombre'); else if (e.k === 'apparait') play('cot'); else if (e.k === 'gagne' || e.k === 'libre') play('coffre'); else if (e.k === 'arene' || e.k === 'demon') play('demon'); else if (e.k === 'garde' || e.k === 'fache') play('leurre'); else if (e.k === 'tapette') play('boom'); else if (e.k === 'tempete') play('rafale'); else if (e.k === 'tremble' || e.k === 'glisse') play('rayonnage'); else if (e.k in BRUIT) { if (near(e.x, e.y)) play(BRUIT[e.k]); } else if (e.k === 'porte') play('porte'); else if (e.k === 'grille') play('grille'); else if (e.k === 'garde2') play('leurre'); else if (e.k === 'cafe2') play('cafe'); else if (e.k === 'toile') play('toile'); else if (e.k === 'tricot') play('sombre'); else if (near(e.x, e.y)) { if (e.k === 'p-jet') play('feu'); else if (e.k === 'p-etagere' || e.k === 'p-trappe') play('chute'); else if (e.k === 'p-boule' || e.k === 'ventre' || e.k === 'hallebarde') play('souffle'); else if (e.k === 'chut') play('chut'); } }
      else if (e.e === 'l') { if (near(e.x, e.y)) play('laser'); }
      else if (e.e === 'rayon') { if (near(e.x, e.y)) play('rayon'); }
      else if (e.e === 't') { this.note(e.t, e.s, e.k ? annonceDe(e.k, e.t) : undefined); if (e.s === 'boss') play('boss'); else if (e.s === 'evt' && !e.k) play('evt'); if (e.t.startsWith('Le coffre a')) play('leurre'); }
      else if (e.e === 'ult') { // un héros se transforme : grande annonce pour le mien, un mot pour ceux des autres
        const p = s.pl[e.p], id = p?.ids[e.h]; if (!id) continue; if (near(e.x, e.y)) play('ultime'); const U = ULTIMES[id];
        if (p.id === this.src.me) window.setTimeout(() => this.note('', 'evt', { k: `ult:${id}`, sur: 'Forme ultime', titre: U.nom, texte: U.effet, gain: cri(id), ms: 5200, dessin: A.heroFull(id, ['ult'], 'moi') }), 800); // d'abord on voit la transformation, puis l'annonce la nomme
        else this.note(`${HEROES[id].nom} de ${p.n} prend sa forme ultime !`, 'neuf');
      }
      else if (e.e === 'coffre' && e.it?.r === 3) { const d = ITEM[e.it.tpl]; this.note('', 'evt', { k: e.it.tpl, sur: 'Objet légendaire', titre: d.nom, texte: d.effet ?? '', gain: `Pour ${HEROES[d.pour!].nom}, à équiper à la taverne.`, ms: 6500, dessin: A.icon(A.itemIcon(d.icone)) }); play('coffre'); }
      else if (e.e === 'coffre') {
        const nom = e.hero ? HEROES[e.hero as HeroId].nom : ''; if (e.quoi === 'neuf') { this.note(`Nouveau héros : ${nom} !`, 'neuf'); play('niveau'); }
        else if (e.quoi === 'butin') { this.note(`Récompense : ${ITEM[e.it!.tpl].nom} (${RARITY[e.it!.r].nom.toLowerCase()})`, 'bien'); play('coffre'); }
        else this.note(e.quoi === 'doublon' ? `${nom} était dans le coffre. Encore. +${e.or} or` : e.quoi === 'or' ? `Une bourse bien remplie : +${e.or} or` : e.quoi === 'exp' ? 'Un grimoire presque lisible : un niveau de plus !' : e.quoi === 'festin' ? 'Un festin encore tiède : l’équipe est soignée' : `Dans le coffre : ${ITEM[e.it!.tpl].nom} (${RARITY[e.it!.r].nom.toLowerCase()})`, 'bien');
      }
      else if (e.e === 'loot') { const n = ITEM[e.it.tpl].nom; this.note(e.qui ? e.jets ? `${e.qui} gagne : ${n}. ${e.jets}` : `Butin : ${n} (${RARITY[e.it.r].nom.toLowerCase()})` : `${n} : personne n’en a voulu.`, 'bien'); play('coffre'); }
    }
  }
  // ---------- pause, réglages, fiche
  protected overlay(c: HTMLElement): void { this.menu?.remove(); this.menu = h('div.modal', { role: 'dialog', 'aria-modal': 'true' }, c); this.keys.clear(); this.root.append(this.menu); this.menu.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }); }
  setDynamic(v: boolean): void { if (this.src.solo) { this.src.dynamic = v; this.cardsKey = '?'; } }
  resume(): void { this.menu?.remove(); this.menu = null; }
  pause(): void {
    if (this.over) return; if (this.menu) { this.resume(); return; } play('clic'); this.src.save(); const s = this.view?.b;
    this.overlay(h('div.sheet', null, h('h2', null, 'Pause'), this.src.solo ? null : h('p', null, 'À plusieurs, la partie continue.'), this.root.classList.contains('tutoriel') ? null : objectif(regionDe(this.src.seed), s?.mj ? this.camp : ''), this.mal ? h('p.malp', null, art(A.icon(A.malIcon(this.mal)), 'mi'), h('span', null, h('b', null, MALEDICTIONS[this.mal as MalId].nom), ` : ${MALEDICTIONS[this.mal as MalId].effet} ${gainMal(MALEDICTIONS[this.mal as MalId])}.`)) : null, this.cran ? h('p.malp', null, art(signe('cran'), 'mi'), h('span', null, h('b', null, `Cran ${this.cran}`), ` : ${CRANS.slice(0, this.cran).map((c) => c.regle).join(' ')}`)) : null, h('div.col', null, h('button.btn.go', { onclick: () => this.resume() }, 'Reprendre'), h('button.btn', { onclick: () => this.overlay(this.o.settings(() => { this.resume(); this.pause(); })) }, 'Réglages'), s ? h('div.faces', { 'aria-label': 'Fiches des héros' }, ...(s.pl.find((p) => p.id === this.src.me)?.ids ?? []).map((id, i) => h('button.face', { 'aria-label': `Fiche de ${HEROES[id].nom}`, html: A.portrait(id), onclick: () => this.sheet(i) }))) : null,
      h('button.btn.red', { onclick: async () => { if (await ask('Abandonner ?', this.src.solo ? 'La partie s’arrête ici. Tu gardes tout l’or ramassé.' : 'Tu quittes la partie. Les autres continuent, et ton or t’attend à la fin.', 'Abandonner', 'Continuer', true)) { this.resume(); if (this.src.solo) this.src.quit(); else this.o.onQuit(); } } }, 'Abandonner')), version(),
      s?.me.ct?.length ? h('div.pct', null, h('h3', null, 'Contrats du tavernier'), ...s.me.ct.map(([id, n]) => ligne({ id, n }))) : null,
      this.o.admin && this.src.essai ? h('div.essais', null, h('h3', null, 'Essais (admin)'), h('div.egr', null, ...[...(this.trone ? [['roi', 'Roi Lichen'], ['pylones', 'Briser les pylônes'], ['tempete', 'Chute de pics'], ['ossidraga', 'Dame Ossidraga'], ...Object.keys(REGIONS.trone.mobs!).filter((k) => ['goule', 'banshee'].includes(k)).concat('recousu').map((k) => [`pose:${k}`, MOBS[k as MobId].nom])] : regionDe(this.src.seed) === 'village' ? [['v:indice', 'Un indice'], ['v:nuit', 'Jour ou nuit'], ['v:proces', 'Le procès'], ['v:garou', 'Jean-Loup Garou'], ...Object.keys(REGIONS.village.mobs!).filter((k) => ['citrouille', 'corbeau', 'cane'].includes(k)).concat('epouvantard').map((k) => [`pose:${k}`, MOBS[k as MobId].nom])] : regionDe(this.src.seed) === 'convoi' ? [['c:salade', 'Des salades'], ['c:carrefour', 'Au carrefour'], ['c:percepteur', 'Des percepteurs'], ['c:coquille', 'Elle se cache'], ['c:peage', 'Dame Barrière'], ...['carton', 'limace', 'douanier', 'demenageur'].map((k) => [`pose:${k}`, MOBS[k as MobId].nom])] : regionDe(this.src.seed) === 'archives' ? [['b:fiche', 'Une fiche'], ['b:chapitre', 'Un chapitre'], ['b:rendre', 'Rendre un chapitre'], ['b:glisse', 'Les étagères bougent'], ['b:horreur', 'Roman d’horreur'], ['b:fleuve', 'Roman-fleuve'], ['b:cuisine', 'Livre de cuisine'], ['b:emploi', 'Mode d’emploi'], ['b:auteur', 'L’Auteur'], ['b:point', 'Un point d’encre'], ...['rat', 'avion', 'chut', 'dico', 'censeur'].map((k) => [`pose:${k}`, MOBS[k as MobId].nom])] : regionDe(this.src.seed) === 'montagne' ? [['tempete', 'Tempête'], ['mammouth', 'Mammouth'], ['enrhume', 'Dragon enrhumé'], ...Object.keys(REGIONS.montagne.mobs!).filter((k) => !MOBS[k as MobId].boss).map((k) => [`pose:${k}`, MOBS[k as MobId].nom])] : []), ...EVTS.filter((k) => k !== 'autel').map((k) => [k, EVT_NOM[k]]), ['autel', 'Autel (au hasard)'], ['feufollet', 'Feu follet'], ['demonmoyen', 'Démon moyen'], ['belze', 'Belzé Ki Buth'], ...DONJON_IDS.map((k) => [`porte:${k}`, `Porte : ${{ biblio: 'bibliothèque', volcan: 'volcan', arachnides: 'arachnides', mine: 'mine' }[k]}`]), ['garde:', 'Porte gardée'], ['pose:lion', 'Lion pédant'], ['pose:dragonneau', 'Dragonneau'], ['pose:pigeon', 'Pigeon déterminé'], ['moine', 'Dom Robusta'], ['golem', 'Braséro'], ['aragne', 'Mamie Huit-Pattes'], ['balourd', 'Le Balourd'], ['maitre', 'Maître du Donjon'], ['tombe', 'Tombe d’ami'], ['ultimes', 'Formes ultimes'], ['legendes', 'Objets légendaires']].map(([k, n]) => h('button.btn', { onclick: () => { this.src.essai!(k); this.resume(); } }, n)))) : null));
  }
  sheet(i: number): void {
    const s = this.view?.b; if (!s || this.over) return; const p = s.pl.find((q) => q.id === this.src.me)!, id = p.ids[i], d = HEROES[id], m = s.me.h[i], vis = p.v[i].split(',').map((x) => x.split(':')[0]);
    this.overlay(h('div.sheet.hero', null, h('div.shead', null, h('h2', null, d.nom), h('button.x', { 'aria-label': 'Fermer', onclick: () => this.resume() }, '✕')), h('div.portraits', { html: A.heroFull(id, vis, 'moi') }), h('p', null, p.h[i][3] > 0 ? `${d.classe}, au tapis. Retour dans ${clock(p.h[i][3])}.` : `${d.classe}, ${m.hp} points de vie sur ${m.max}.`), ...finEnJeu(id, vis.includes('ult'), !!m.leg), h('h3', null, `Attaques, ${m.sk.length} sur 3`), h('div.list', null, ...m.sk.map((k) => h('div.li', null, art(A.pic(k.id), 'gl'), h('span', null, h('b', null, SKILLS[k.id as SkillId].nom), h('em', null, SKILLS[k.id as SkillId].texte)), h('b.nv', null, `Niv. ${k.l}`)))), h('h3', null, 'Passifs'), m.pa.length + s.me.team.length ? h('div.list', null, ...[...m.pa, ...s.me.team].map(([k, l]) => h('div.li', null, art(A.icon(A.passiveIcon(k)), 'gl'), h('span', null, h('b', null, PASSIVES[k as PassiveId].nom), h('em', null, PASSIVES[k as PassiveId].effet)), h('b.nv', null, `Niv. ${l}`)))) : h('p', null, 'Aucun pour l’instant.')));
  }
}
