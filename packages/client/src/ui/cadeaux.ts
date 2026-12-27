// Cadeaux de l'administrateur et codes secrets : la fenêtre qui les annonce, le choix du lot, et la page des codes.
import { HEROES, HERO_IDS, ITEM, ITEMS, LEGENDAIRES, RARITY, deNom, itemMods, modsText, type HeroId } from '@pw/engine';
import * as A from '../art/art';
import { art, h, nb, ecrit } from './dom';
export type Lot = { hero: HeroId } | { tpl: string; r: 0 | 1 | 2 | 3 };
export interface Cadeau { id: number; de: string; lot: Lot }
export interface Code { id: number; texte: string; lot: Lot; max: number | null; n: number; at: number; qui: string[] }
export const nomLot = (l: Lot): string => 'hero' in l ? HEROES[l.hero].nom : `${ITEM[l.tpl].nom} (${RARITY[l.r].nom.toLowerCase()})`;
/** Une ligne : le portrait ou l'objet, son nom, ce qu'il fait */
const ligne = (l: Lot): HTMLElement => 'hero' in l ? h('div.li', null, h('span.gl.lpt', { html: A.portrait(l.hero), 'aria-hidden': 'true' }), h('span', null, h('b', null, HEROES[l.hero].nom), h('em', null, HEROES[l.hero].classe)))
  : h(`div.li.r${l.r}`, null, art(A.icon(A.itemIcon(ITEM[l.tpl].icone)), 'gl'), h('span', null, h('b', null, ITEM[l.tpl].nom), h('em', null, ITEM[l.tpl].effet ?? modsText(itemMods(l.tpl, l.r)))), h('b.nv', null, RARITY[l.r].nom));
/** « Un cadeau ! », ou le contenu d'un code. Le premier héros s'affiche en grand. */
export function montreLots(titre: string, texte: string, l: Lot[], fini: () => void = () => {}): void {
  const grand = l.find((x) => 'hero' in x) as { hero: HeroId } | undefined, ferme = () => { d.remove(); fini(); }, reste = l.filter((x) => x !== grand);
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': titre }, h('div.sheet.prime', null, h('h2', null, titre), h('p', null, texte), grand ? h('div.epa', { html: A.heroFull(grand.hero, [], 'moi') }) : null, grand ? h('p', null, h('b', null, `${HEROES[grand.hero].nom}, ${HEROES[grand.hero].classe.toLowerCase()}. `), `${HEROES[grand.hero].mot}.`) : null,
    reste.length ? h('div.list', null, ...reste.map(ligne)) : null, h('p.hint', null, grand ? `${reste.length ? 'Tout est' : 'Ton nouveau héros t’attend'} à la taverne.` : 'À équiper à la taverne.'), h('button.btn.go', { onclick: ferme }, 'Merci !')));
  document.body.append(d); d.querySelector('button')!.focus();
}
export const montreCadeaux = (l: Cadeau[], fini: () => void): void => montreLots(l.length > 1 ? `${l.length} cadeaux !` : 'Un cadeau !', `De la part ${[...new Set(l.map((c) => c.de))].map(deNom).join(' et ')}. Sans ruban, mais c’est sincère.`, l.map((c) => c.lot), fini);

/** Choix d'un héros ou d'un objet. `deja` : les héros que le joueur a déjà. */
export function choixLot(deja: HeroId[], dit: (l: Lot | null) => void): HTMLElement {
  let quoi: 'hero' | 'objet' = 'hero', hero: HeroId | null = null, tpl: string | null = null, r: 0 | 1 | 2 | 3 = 0; const e = h('div.chx');
  const dis = () => dit(quoi === 'hero' ? hero && { hero } : tpl ? { tpl, r } : null), onglet = (k: typeof quoi, n: string) => h(`button.btn${quoi === k ? '.on' : ''}`, { 'aria-pressed': String(quoi === k), onclick: () => { quoi = k; peint(); dis(); } }, n);
  const peint = () => { const y = e.querySelector('.chl')?.scrollTop ?? 0; e.replaceChildren(h('div.seg', null, onglet('hero', 'Un héros'), onglet('objet', 'Un objet')),
    ...(quoi === 'hero' ? [h('div.picks.chl', null, ...HERO_IDS.map((k) => { const a = deja.includes(k); return h('div.pk', null, h(`button.pick${hero === k ? '.on' : ''}`, { disabled: a, 'aria-pressed': String(hero === k), 'aria-label': `${HEROES[k].nom}${a ? ', déjà là' : ''}`, html: A.portrait(k), onclick: () => { hero = k; peint(); dis(); } }), a ? 'Déjà là' : HEROES[k].nom); }))]
      : [h('div.seg.chr', { role: 'group', 'aria-label': 'Rareté' }, ...RARITY.map((q, i) => h(`button.btn.sm${r === i ? '.on' : ''}`, { 'aria-pressed': String(r === i), onclick: () => { if ((r === 3) !== (i === 3)) tpl = null; r = i as 0; peint(); dis(); } }, q.nom))),
        h('div.inv.chl', null, ...(r === 3 ? LEGENDAIRES : ITEMS).map((d) => h(`button.slot.r${r}${tpl === d.id ? '.on' : ''}`, { 'aria-pressed': String(tpl === d.id), onclick: () => { tpl = d.id; peint(); dis(); } }, art(A.icon(A.itemIcon(d.icone)), 'gl'), h('b', null, d.nom), h('em', null, r === 3 ? `Pour ${HEROES[d.pour!].nom}` : modsText(itemMods(d.id, r))))))])); e.querySelector('.chl')!.scrollTop = y; };
  peint(); return e;
}
/** Fenêtre « Offrir à… » */
export function offrir(nom: string, deja: HeroId[], envoie: (l: Lot) => Promise<boolean>): void {
  let lot: Lot | null = null; const ferme = () => { removeEventListener('keydown', key, true); d.remove(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ferme(); } };
  const go = h<HTMLButtonElement>('button.btn.go', { disabled: true, onclick: async () => { if (!lot) return; go.disabled = true; if (await envoie(lot)) ferme(); else go.disabled = false; } }, 'Offrir');
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Offrir à ${nom}`, onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.offre', null, h('div.shead', null, h('h2', null, `Offrir à ${nom}`), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), choixLot(deja, (l) => { lot = l; go.disabled = !l; ecrit(go, l ? `Offrir ${nomLot(l)}` : 'Offrir'); }), go));
  document.body.append(d); addEventListener('keydown', key, true); d.querySelector<HTMLButtonElement>('.seg button')!.focus();
}
const MOTS = ['TARTINE', 'ESCARGOT', 'MARMITE', 'PANTOUFLE', 'DONJON', 'GOBELIN', 'TISANE', 'BOUCLIER', 'CHAUSSETTE', 'PIGEON'], SURS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Un mot du jeu et cinq signes, sans ceux qui se confondent */
export const codeAuHasard = (): string => { const a = crypto.getRandomValues(new Uint32Array(6)); return `${MOTS[a[0] % MOTS.length]}-${[...a.slice(1)].map((n) => SURS[n % SURS.length]).join('')}`; };
const PARTS: [string, number | null][] = [['Une seule fois', 1], ['10 fois', 10], ['50 fois', 50], ['Sans limite', null]];
/** Formulaire d'un nouveau code. Il garde ce qu'on y a choisi : la page peut se redessiner autour. */
export function nouveauCode(cree: (code: string, lot: Lot, max: number | null) => Promise<boolean>): HTMLElement {
  let lot: Lot | null = null, max: number | null = 1; const nom = h<HTMLInputElement>('input', { id: 'cn', 'aria-label': 'Code', maxlength: 30, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: codeAuHasard() }), parts = h('div.seg.chr', { role: 'group', 'aria-label': 'Combien de fois' });
  const peint = () => parts.replaceChildren(...PARTS.map(([n, v]) => h(`button.btn.sm${max === v ? '.on' : ''}`, { 'aria-pressed': String(max === v), onclick: () => { max = v; peint(); } }, n))); peint();
  const go = h<HTMLButtonElement>('button.btn.go', { disabled: true, onclick: async () => { if (!lot) return; go.disabled = true; if (!await cree(nom.value, lot, max)) go.disabled = false; } }, 'Créer le code');
  return h('section.sheet', null, h('h2', null, 'Nouveau code'), h('p.hint', null, 'Chaque compte ne peut l’utiliser qu’une fois. Il se saisit dans « Réglages », sans se soucier des majuscules ni des tirets.'), h('div.row', null, nom, h('button.btn', { onclick: () => { nom.value = codeAuHasard(); } }, 'Un autre')), h('h3', null, 'Ce qu’il débloque'), choixLot([], (x) => { lot = x; go.disabled = !x; }), h('h3', null, 'Combien de joueurs peuvent l’utiliser'), parts, go);
}
/** Les codes qui existent, et qui les a utilisés */
export const listeCodes = (l: Code[] | null, o: { copie: (t: string) => void; retire: (c: Code) => void }): HTMLElement =>
  h('section.sheet', null, h('h2', null, 'Codes existants'), !l ? h('p', null, 'Le moine cherche son carnet…') : l.length ? h('ul.joueurs.codes', null, ...l.map((c) => h(`li${c.max === null || c.n < c.max ? '.on' : ''}`, null, h('div.jn', null, h('b', null, c.texte), h('span.jo', null, c.max === null ? `${nb(c.n)} fois` : c.n >= c.max ? 'Épuisé' : `${nb(c.n)} sur ${nb(c.max)}`)), ligne(c.lot), h('p.hint', null, c.qui.length ? `Utilisé par ${c.qui.join(', ')}${c.n > c.qui.length ? '…' : '.'}` : 'Personne ne l’a encore utilisé.'), h('div.row', null, h('button.btn.sm', { onclick: () => o.copie(c.texte) }, 'Copier'), h('button.btn.sm', { onclick: () => o.retire(c) }, 'Supprimer'))))) : h('p', null, 'Aucun code pour l’instant.'));
