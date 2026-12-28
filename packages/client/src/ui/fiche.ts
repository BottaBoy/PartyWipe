// Fiche d'un héros, ouverte depuis le choix de l'équipe : son rôle, ses chiffres, ses points forts et faibles, ses attaques.
import { HEROES, HERO_IDS, INDICES, SKILLS, type HeroDef, type HeroId } from '@pw/engine';
import * as A from '../art/art';
import { lignePostes } from './compo';
import { art, h } from './dom';

const parSeconde = (d: HeroDef) => d.force / d.cadence, tous = HERO_IDS.map((k) => HEROES[k]);
/** Chaque chiffre, et la place de ce héros entre le plus faible et le plus fort de tous */
const MESURES: [string, (d: HeroDef) => number, (d: HeroDef) => string][] = [
  ['Vie', (d) => d.pv, (d) => String(d.pv)], ['Dégâts', parSeconde, (d) => `${Math.round(parSeconde(d))} par seconde`], ['Rapidité', (d) => 1 / d.cadence, (d) => `1 coup en ${String(Math.round(d.cadence * 10) / 10).replace('.', ',')} s`],
  ['Portée', (d) => d.portee, (d) => d.portee < 100 ? 'au contact' : d.portee < 150 ? 'moyenne' : 'de loin'], ['Armure', (d) => d.armure, (d) => d.armure ? `${d.armure} de moins par coup` : 'aucune'],
];
const part = (f: (d: HeroDef) => number, d: HeroDef): number => { const l = tous.map(f), a = Math.min(...l), b = Math.max(...l); return Math.max(.06, Math.min(1, (f(d) - a) / (b - a) * .94 + .06)); };
/** Soigne-t-il les autres ? C'est écrit dans ses attaques. */
const soigne = (d: HeroDef) => d.role === 'soutien' && /oign/.test(d.roleNom) || d.skills.some((s) => SKILLS[s].besoin === 'blesse' || /[Ss]oigne (toute|les|l’équipe|tout)/.test(SKILLS[s].texte));
/** Ce que disent ses chiffres, en clair */
export function points(d: HeroDef): { forts: string[]; faibles: string[] } {
  const forts: string[] = [], faibles: string[] = [], v = parSeconde(d);
  if (d.pv >= 200) forts.push('Beaucoup de vie'); if (d.armure >= 3) forts.push('Une armure épaisse'); if (v >= 21) forts.push('Frappe très fort'); if (d.cadence <= .66) forts.push('Attaque très vite'); if (d.portee >= 150) forts.push('Reste loin du danger'); if (soigne(d)) forts.push('Soigne les autres'); if (d.esquive) forts.push('Esquive des coups'); if (d.attire >= 1.8) forts.push('Attire les monstres et protège les autres'); else if (d.attire <= .8) forts.push('Peu visé par les monstres');
  if (d.pv <= 112) faibles.push('Peu de vie'); if (d.portee < 100) faibles.push('Doit aller au contact'); if (v < 12) faibles.push('Frappe doucement'); if (d.cadence >= 1.25) faibles.push('Attaque lentement'); if (!d.armure) faibles.push('Aucune armure'); if (d.attire >= 1.8 && !faibles.length) faibles.push('Prend les coups des autres');
  return { forts: forts.slice(0, 4), faibles: faibles.slice(0, 3) };
}
/** Les chiffres et les points forts et faibles : dans la fiche du salon, et à la taverne */
export function chiffres(id: HeroId): HTMLElement[] {
  const d = HEROES[id], p = points(d), liste = (t: string, moins: boolean, l: string[]) => l.length ? h(`div.fpt${moins ? '.moins' : ''}`, null, h('b', null, t), h('ul', null, ...l.map((x) => h('li', null, x)))) : null;
  return [lignePostes(id), h('dl.fch', null, ...MESURES.map(([n, f, dit]) => h('div', null, h('dt', null, n), h('dd', null, h('span.fjg', { 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(part(f, d) * 100)}%` })), h('span', null, dit(d)))))), h('div.fpts', null, liste('Points forts', false, p.forts), liste('Points faibles', true, p.faibles))];
}
/** `connu` : ce joueur a déjà ce héros. Sinon, on ne raconte que ce que la taverne en dit. */
export function ficheHeros(id: HeroId, connu: boolean, o: { fond: string; tenue: string[]; indice: string; choisir?: { texte: string; fait: () => void } }): void {
  const d = HEROES[id], ferme = () => { removeEventListener('keydown', touche, true); e.remove(); }, touche = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); ferme(); } };
  const e = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': connu ? d.nom : d.classe, onclick: (ev: Event) => { if (ev.target === e) ferme(); } }, h('div.sheet.fhr', null, h('div.shead', null, h('h2', null, connu ? d.nom : d.classe), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')),
    h('div.fht', null, h(`div.hp${connu ? '' : '.no'}`, { style: `background:${o.fond}`, html: A.heroFull(id, o.tenue) }), h('div', null, h('b', null, connu ? `${d.classe}. ${d.roleNom}.` : `${d.roleNom}.`), connu ? h('p', null, d.mot) : h('p', null, h('b', null, INDICES[id] ? 'On raconte à la taverne : ' : 'Pas encore dans ta taverne. '), o.indice), connu && d.don ? h('p.don', null, h('b', null, 'Son don : '), d.don[0].toLowerCase() + d.don.slice(1)) : null)),
    ...(connu ? [...chiffres(id), h('div.fsk', null, h('b', null, 'Ses attaques'), ...d.skills.map((s, i) => h('div', null, art(A.pic(s), 'gl'), h('span', null, h('b', null, SKILLS[s].nom), i ? null : h('em', null, ' (dès le départ)'), h('span', null, SKILLS[s].texte)))))] : [lignePostes(id)]),
    o.choisir ? h('button.btn.go', { onclick: () => { ferme(); o.choisir!.fait(); } }, o.choisir.texte) : null));
  document.body.append(e); addEventListener('keydown', touche, true); e.querySelector<HTMLButtonElement>('.x')!.focus({ preventScroll: true });
}
