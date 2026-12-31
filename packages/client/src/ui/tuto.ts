// La première leçon, côté écran : la bulle de Dom Robusta en haut de la partie, ce qu'il faut faire, et la page de fin.
import { BUT, HEROES, LECONS, OR_TUTO, butTuto, leconDe, type Game, type Lecon, type Result } from '@pw/engine';
import * as A from '../art/art';
import { ask, brut, clock, h, hasMouse } from './dom';
import { nomDe } from '../game/touches';
import { nomBouton, signeDe, surManette } from './manette';
import { dessinFin } from './wipe';
/** Comment ce joueur commande : au doigt, au clavier, ou l'équipe suit la souris */
export type Main = 'doigt' | 'clavier' | 'souris';
export const mainDe = (suit: boolean): Main => !hasMouse() ? 'doigt' : suit ? 'souris' : 'clavier';
/** Ce que dit le moine, puis ce qu'il faut faire */
export function dit(g: Game, m: Main): [string, string] {
  const T = g.tuto!, k: Lecon = leconDe(g)!, reste = BUT[k] - T.n, un = HEROES[g.players[0].heroes[0].id].nom;
  switch (k) {
    case 'marche': return T.n ? ['Tu marches mieux que mon âne. Encore un.', 'Rejoins l’autre rond de lumière.'] : ['Bienvenue ! Je suis Dom Robusta. On commence par marcher.', m === 'doigt' ? 'Pose un pouce sur le cercle du bas et fais-le glisser jusqu’au rond de lumière.' : m === 'souris' ? 'L’équipe suit ta souris. Emmène-la dans le rond de lumière.' : 'Va dans le rond de lumière avec les flèches ou les touches :'];
    case 'frappe': return ['Des escargots ! Tes héros frappent tout seuls. Toi, tu choisis où ils vont.', 'Approche l’équipe des escargots.'];
    case 'cercle': return T.gel ? ['Le temps s’est arrêté rien que pour toi.', m === 'doigt' ? 'Touche l’attaque qui brille, maintenant !' : surManette() ? `Appuie sur ${signeDe('attaque')} !` : `Appuie sur ${signeDe('attaque')}, ou clique sur l’attaque qui brille !`] : !T.n ? [`${un} prépare une attaque. Un cercle va se refermer dessus.`, 'Reste près des gelées, et attends mon signal.'] : T.mot === -1 ? ['Raté. L’attaque part quand même, mais moins fort.', m === 'doigt' ? 'Touche l’attaque quand elle devient claire.' : 'Appuie quand l’attaque devient claire.'] : ['Parfait ! Un coup bien visé fait beaucoup plus mal.', `Encore ${reste === 1 ? 'un, sans' : 'deux, sans'} arrêter le temps.`];
    case 'niveau': return ['Les monstres laissent de l’expérience. Quand la barre du haut est pleine, l’équipe apprend.', 'Choisis une carte.'];
    case 'coffre': return ['Il y a un coffre par là. Les coffres cachent de l’or, des objets, parfois un héros.', 'Suis la flèche jusqu’au coffre.'];
    case 'rouge': return [T.mot === -1 ? 'Voilà. Ça fait mal. On recommence.' : T.n ? 'Très bien. Encore.' : 'Quand le sol devient rouge, quelqu’un va avoir mal. Essaie que ce ne soit pas toi.', 'Sors du rond rouge avant qu’il soit plein.'];
    case 'fete': return ['Cadeau : la forme ultime ! D’habitude, il faut monter une attaque au niveau 5.', `Défoule-toi : ${BUT.fete} monstres.`];
    default: return g.zones.some((z) => z.k === 'alerte' && z.r > 300) ? ['Celui-là, personne n’en est jamais sorti.', 'Dernière leçon : on perd toujours. On essaie de perdre tard.'] : ['Ah. Le Roi Escargot. J’ai oublié de le prévenir que c’était une leçon.', 'Hum. Bonne chance.'];
  }
}
const TOUCHES = () => h('span.tuk', { 'aria-hidden': 'true' }, ...(surManette() ? [nomBouton('croixG'), nomBouton('croixH'), nomBouton('croixD')] : (['haut', 'gauche', 'bas', 'droite'] as const).map(nomDe)).map((c) => h('kbd', null, brut(c))));
/** La bulle se glisse dans le bandeau du haut : les annonces se posent dessous toutes seules */
export class Guide {
  private box: HTMLElement; private mot = h('p.tumot', { 'aria-live': 'polite' }); private faire = h('p.tufaire'); private points = h('span.tupts'); private cap = h('span.tucap', { 'aria-hidden': 'true', html: '<svg viewBox="-14 -14 28 28"><path d="M-10,-5H1V-11L12,0L1,11V5H-10Z" fill="#F2C54B" stroke="#3A2010" stroke-width="2.600" stroke-linejoin="round"/></svg>' }); private key = ''; private e = -1; private t: number;
  constructor(private root: HTMLElement, private g: Game, private m: Main, private o: { etape: (e: number) => void; passer: () => void }) {
    this.box = h('section.tuto', { 'aria-label': 'La première leçon' }, h('span.tum', { html: A.mobFull('moine'), 'aria-hidden': 'true' }), h('div.tut', null, this.mot, h('div.tuf', null, this.cap, this.faire, this.points)), h('button.tup', { onclick: async () => { if (await ask('Passer la leçon ?', 'Tu pourras la reprendre dans les réglages.', 'Passer', 'Continuer')) o.passer(); } }, 'Passer'));
    root.classList.add('tutoriel'); root.querySelector('.top')!.append(this.box); if (m === 'doigt') root.querySelector('.stick')?.append(h('i.tudoigt', { 'aria-hidden': 'true' })); this.suit(); this.t = window.setInterval(() => this.suit(), 90);
  }
  private suit(): void {
    if (!this.root.isConnected) { clearInterval(this.t); return; } const g = this.g, T = g.tuto!, k = leconDe(g)!, [a, b] = dit(g, this.m), key = `${a}|${b}|${T.n}`; this.root.classList.toggle('t-gel', !!T.gel);
    if (T.e !== this.e) { this.e = T.e; for (const l of LECONS) this.root.classList.toggle(`t-${l}`, l === k); this.o.etape(T.e); this.box.classList.remove('neuf'); void this.box.offsetWidth; this.box.classList.add('neuf'); }
    const v = butTuto(g), l = v ? Math.hypot(...v) : 0; this.cap.hidden = !v || l < 50; this.box.dataset.cap = v ? v.map(Math.round).join(',') : ''; if (v) this.cap.style.transform = `rotate(${Math.atan2(v[1], v[0]).toFixed(2)}rad)`;
    if (key === this.key) return; this.key = key; this.mot.replaceChildren(h('span', null, a)); this.faire.replaceChildren(h('b', null, b), ...(k === 'marche' && !T.n && this.m === 'clavier' ? [TOUCHES()] : []));
    this.points.replaceChildren(...(k === 'fete' ? [h('b', null, `${T.n} / ${BUT.fete}`)] : BUT[k] > 1 ? Array.from({ length: BUT[k] }, (_, i) => h(`i${i < T.n ? '.on' : ''}`)) : []));
  }
}
/** Avant la toute première partie */
export function propose(o: { oui: () => void; non: () => void }): void {
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'La première leçon', onclick: (e: Event) => { if (e.target === d) d.remove(); } }, h('div.sheet.tupro', null, h('h2', null, 'Première fois ?'), h('div.tudes', { html: A.mobFull('moine'), 'aria-hidden': 'true' }), h('p', null, `Dom Robusta te montre tout en deux minutes, en jouant. Il a même caché ${OR_TUTO} pièces d’or dans un coffre.`), h('div.col', null, h('button.btn.go', { onclick: () => { d.remove(); o.oui(); } }, 'Suivre la leçon'), h('button.btn', { onclick: () => { d.remove(); o.non(); } }, 'Je sais jouer, lancer la partie'))));
  document.body.append(d); d.querySelector<HTMLButtonElement>('.go')!.focus();
}
/** Après la défaite prévue */
export function pageLecon(r: Result, or: number, o: { taverne: () => void; jouer: () => void }): HTMLElement {
  const p = r.bilan?.reduce((a, b) => a + b.p, 0) ?? 0, su = (t: string, d: string) => h('li', null, h('b', null, t), ' ', d);
  return h('main.wipe', null, h('div.vignes', { 'aria-hidden': 'true' }), h('div.wbody', null, h('h1.wtitle', { 'aria-label': 'Party Wipe !' }, h('span', null, 'Party'), h('span.r', null, 'Wipe !')), h('div.wscene', { 'aria-hidden': 'true', html: dessinFin(r) }),
    h('section.wcard', null, h('p.cause', null, `Cause du décès : ${r.cause}`), h('p', null, `${clock(r.t)} de leçon, ${r.kills} monstres vaincus, ${p} coup${p > 1 ? 's' : ''} parfait${p > 1 ? 's' : ''}. Dom Robusta est fier de toi. Il ne le dira pas deux fois.`), or ? h('p.tuor', null, h('b', null, `+${or} or`), ' Trouvé dans le coffre, gardé pour de vrai.') : null),
    h('section.wcard', null, h('h2', null, 'À retenir'), h('ul.tusu', null, su('On perd toujours.', 'Le but est de tenir plus longtemps que la dernière fois.'), su('L’or reste.', 'Il ouvre des places et renforce tes héros, à la taverne.'), su('Les boss arrivent.', 'Un toutes les trois minutes et demie. Celui-là ne prévient pas.'), su('Les amis aident.', 'Partage le lien du salon : vous jouez ensemble.'))),
    h('div.wbtns', null, h('button.btn', { onclick: o.taverne }, 'Taverne'), h('button.btn.go', { onclick: o.jouer }, 'Une vraie partie'))));
}
