// Lire une amélioration d'un coup d'œil. Le fond et la forme disent ce que c'est, le signe dit quelle statistique, le coin en haut à gauche dit combien, le portrait dit pour qui.
// Trois marchés, toujours à la même place : sûr, plus tard (bleu-vert), cupide (or, avec son prix en rouge).
import { DELAI, MAX_SKILL_LVL, PASSIVES, PRIX, SKILLS, effetPour, type Card, type HeroId, type Mod, type PassiveId, type SkillId } from '@pw/engine';
import * as A from '../art/art';
import { signe } from '../art/signes';
import { signeMod, signeStat, type Signe } from '../art/stats';
import { brut, h, pret } from '../ui/dom';

/** Une attaque, un effet qui tourne autour du héros, une statistique, ou la forme ultime */
export type Famille = 'att' | 'aut' | 'sta' | 'ult';
/** `deja` : ce héros a déjà sa forme ultime, l'attaque redevient une carte comme les autres */
export const famille = (c: Card, deja = false): Famille => { if (c.k === 's') return c.lvl >= MAX_SKILL_LVL && !deja ? 'ult' : 'att'; const p = PASSIVES[c.id as PassiveId]; return p.slot === 'autour' || (p.slot === 'pieds' && !p.mods) ? 'aut' : 'sta'; };
export const FAMILLES: Record<Famille, string> = { att: 'Attaque', aut: 'Autour du héros', sta: 'Statistique', ult: 'Forme ultime !' };
/** Les couleurs de chaque famille, et celles des marchés : pour les éclats d'une carte choisie */
export const TEINTES: Record<Famille, string> = { att: '#E8735A', aut: '#BFE3A6', sta: '#A9CBF2', ult: '#FFB35C' };
/** Ce que gagne une statistique, le plus gros d'abord, une seule fois par signe */
export function gains(c: Card): { s: Signe; v: string }[] {
  const l = Object.entries(PASSIVES[c.id as PassiveId]?.mods ?? {}) as [Mod, number][], n = c.n ?? 1, out: { s: Signe; v: string }[] = [];
  for (const [m, v] of l.sort((a, b) => (b[0] === 'regen' ? 0 : b[1]) - (a[0] === 'regen' ? 0 : a[1]))) { const s = signeMod(m); if (s && !out.some((q) => q.s === s)) out.push({ s, v: m === 'armure' ? `+${v * n}` : `+${Math.round(v * n * 100)} %` }); }
  return out;
}
/** Ce que fait un effet qui tourne autour du héros : il soigne, il protège, ou il blesse */
const faitAutour = (id: PassiveId): Signe => { const e = PASSIVES[id].effet; return /Soigne/.test(e) ? 'soin' : /Bloquent/.test(e) ? 'armure' : 'force'; };
const petit = (s: Signe) => h('i', { html: signeStat(s) });

/** Le coin en haut à gauche : combien on gagne */
export function combien(c: Card, f: Famille): HTMLElement {
  if (f === 'ult') return h('span.rcn.ulti', null, brut('★')); const n = c.n ?? 1;
  if (f === 'att') return c.lvl - n <= 0 && n === 1 ? h('span.rcn.neuf', null, 'Neuf') : h('span.pas5', null, ...[1, 2, 3, 4, 5].map((i) => h(`i${i <= c.lvl - n ? '.a' : i <= c.lvl ? '.b' : ''}${i === MAX_SKILL_LVL ? '.u' : ''}`)));
  if (f === 'aut') return h('span.rcn.s', null, petit(faitAutour(c.id as PassiveId)), n > 1 ? `×${n}` : null);
  const g = gains(c)[0]; return h('span.rcn', null, g ? g.v : `+${n}`);
}
/** Le milieu : le dessin de l'attaque, l'objet qui tourne, ou le grand signe de la statistique */
export function coeur(c: Card, f: Famille): string {
  if (c.k === 's') return A.pic(c.id as SkillId); const objet = A.icon(A.passiveIcon(c.id)); if (f === 'aut') return objet;
  const g = gains(c); return g[0] ? signeStat(g[0].s) + (g[1] ? `<span class="rc2">${signeStat(g[1].s)}</span>` : '') : objet;
}
/** Le prix d'une carte cupide : en petit sous une case, et en toutes lettres sur une carte */
const PRIX_DIT: Record<keyof typeof PRIX, { s: Signe | 'costaud' | 'boss'; court: string; long: string }> = {
  costauds: { s: 'costaud', court: '+3', long: '3 costauds arrivent' }, vise: { s: 'cible', court: '60 s', long: 'Cible des monstres, 60 s' }, or: { s: 'or', court: '−50 %', long: 'La moitié de ton or' },
  boss: { s: 'boss', court: '−30 s', long: 'Le boss sort 30 s plus tôt' }, soin: { s: 'soin', court: '−25 %', long: 'Soins reçus −25 %' }, vie: { s: 'pv', court: '−10 %', long: 'Vie −10 %' },
};
/** Ce que dit le marché d'une carte, en toutes lettres ; vide pour une carte sûre */
export const marcheDit = (c: Card): string => c.m === 'tard' ? `Dans ${DELAI} s` : c.px ? PRIX_DIT[c.px].long : '';
const dessinPrix = (s: Signe | 'costaud' | 'boss') => s === 'costaud' ? A.mobFull('troll') : s === 'boss' ? signe('boss') : signeStat(s);
/** L'étiquette du marché. `long` : sur une carte, où il y a la place d'une phrase */
export function marche(c: Card, long = false): HTMLElement | null {
  if (c.m === 'tard') return h('span.rcd.d', null, h('i', { html: signeStat('attend') }), h('b', null, long ? marcheDit(c) : `${DELAI} s`)); if (!c.px) return null;
  const p = PRIX_DIT[c.px]; return h('span.rcd.p', null, h('i', { html: dessinPrix(p.s) }), h('b', null, long ? p.long : p.court));
}
/** Un effet écrit pour un niveau, quand la carte en donne deux : « Dégâts +14 % » devient « Dégâts +28 % ». Ce qui ne se compte pas reste tel quel. */
export const multiplie = (s: string, n: number): string => n < 2 ? s : s.replace(/(\+)?(\d+(?:[.,]\d+)?)(?=([\s\u00a0\u202f]*%|[\s\u00a0\u202f]s\b)?)/g, (t, plus: string | undefined, v: string, unite: string | undefined) => { if (!plus && !unite) return t; const virgule = v.includes(','), r = Math.round(Number(v.replace(',', '.')) * n * 100) / 100; return `${plus ?? ''}${virgule ? String(r).replace('.', ',') : r}`; });
/** L'effet d'un passif, pour ce héros et pour ce que la carte donne vraiment */
export const effetDe = (c: Card): Text => brut(multiplie(pret(effetPour(c.id as PassiveId, c.h)), c.n ?? 1));
/** À qui va la carte : un héros, ou toute l'équipe, trois têtes */
export const pourQui = (c: Card, f: Famille, equipe: HeroId[]): HTMLElement => c.h ? h('span.rcq', { html: A.portrait(c.h, f === 'ult' ? ['ult'] : []) }) : h('span.rcq.tous', null, ...equipe.slice(0, 3).map((x) => h('i', { html: A.portrait(x) })));
/** Le nom de la carte, sans sa traduction */
export const nomDe = (c: Card): string => c.k === 's' ? SKILLS[c.id as SkillId].nom : PASSIVES[c.id as PassiveId].nom;
/** Ce que dit la petite étiquette d'une carte ouverte, en plus de sa couleur */
export const typeDe = (c: Card, f: Famille): string => f === 'ult' ? FAMILLES.ult : f === 'att' ? (c.lvl === 1 ? 'Nouvelle attaque' : `Attaque, niv. ${c.lvl}`) : c.h ? c.lvl > 1 ? `${FAMILLES[f]}, niv. ${c.lvl}` : FAMILLES[f] : c.lvl > 1 ? `Toute l’équipe, niv. ${c.lvl}` : 'Toute l’équipe';
