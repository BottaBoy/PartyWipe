// « Contre le Maître », hors du combat : l'encrier au salon, les règles, et ce que l'écran de fin en dit.
import { CARTES, CARTE_IDS, MAX_HEROES, MAX_PLAYERS, MJ_DUREE, TENUE_BASE, feminine, type Result } from '@pw/engine';
import * as A from '../art/art';
import { signe } from '../art/signes';
import { GOUTTE, dessinCarte } from '../art/table';
import { art, brut, h } from './dom';
import type { Me, Room } from './net';
export const leMaitre = (r: Room | null) => r?.seats.find((s) => s.mj);
/** Au salon : qui tient l'encrier, et le bouton pour le prendre ou le rendre */
export function salonContre(me: Me, r: Room | null, prend: (v: boolean) => void, robot: (mj: boolean) => void, habille: () => void): HTMLElement {
  const M = leMaitre(r), moi = M?.id === me.id, seul = (r?.seats.filter((s) => !s.spec).length ?? 1) < 2, spec = !!r?.seats.find((s) => s.id === me.id)?.spec, sait = (me.maitres ?? 0) > 0 || me.admin, f = me.faits ?? {}, gh = f.mjh ?? 0, gm = f.mjm ?? 0, S = (n: number) => `${n} victoire${n > 1 ? 's' : ''}`;
  const dit = moi ? 'Tu tiens l’encrier. Les autres amènent les héros, toi les ennuis.' : M ? [brut(M.name), ' tient l’encrier. Les autres amènent les héros.'] : 'Un joueur prend la place du Maître du Donjon. Les autres essaient de lui survivre, puis de le battre.';
  return h('div.contre', null, h('div.shead', null, h('h3', null, 'Qui tient l’encrier ?'), h('button.btn.sm', { onclick: regles, 'aria-haspopup': 'dialog' }, 'Les règles')),
    h('div.vctl', null, art(M ? A.maitreFull(M.tenue ?? TENUE_BASE) : signe('paravent'), 'vcti'), h('div.vctt', null, h('p', null, ...(Array.isArray(dit) ? dit : [dit])), gh + gm ? h('p.hint', null, `Avec les héros : ${S(gh)}. À la place du Maître : ${S(gm)}.`) : null)),
    h('div.vcta', null, r?.play || spec ? null : moi ? h('button.btn.vctq', { onclick: () => prend(false) }, 'Rendre l’encrier') : M ? null : h('button.btn.go.vctm', { disabled: !sait, onclick: () => prend(true) }, 'Devenir le Maître du Donjon'),
      sait ? h('button.btn.sm.vcth', { onclick: habille, 'aria-haspopup': 'dialog' }, 'Habiller mon Maître') : null,
      r?.play || spec || (M && !moi) ? null : !sait ? h('p.hint.vctf', null, 'Bats le Maître du Donjon une fois pour pouvoir prendre sa place. Un ami qui l’a battu peut déjà le faire contre toi.') : seul ? h('p.hint', null, 'Il faudra au moins un ami en face, avec ses héros : invite-le.') : null),
    me.admin && r && !r.play && r.seats.find((s) => s.id === me.id)?.host ? robots(r, robot) : null);
}
/** Pour l'administrateur : des robots, quand personne n'est là pour essayer */
function robots(r: Room, robot: (mj: boolean) => void): HTMLElement {
  const plein = r.seats.filter((s) => !s.spec).length >= MAX_PLAYERS; return h('div.vctb', null, h('b', null, 'Personne sous la main ? (admin)'), h('p.hint', null, 'Des robots prennent les places vides. Ils jouent honnêtement, sans plus. L’or reste, les victoires ne comptent pas.'),
    h('div.row', null, h('button.btn.sm', { disabled: plein || r.seats.filter((s) => s.bot && !s.mj).length >= 5, onclick: () => robot(false) }, 'Ajouter un robot avec des héros'), leMaitre(r) ? null : h('button.btn.sm', { disabled: plein, onclick: () => robot(true) }, 'Confier l’encrier à un robot')));
}
export function regles(): void {
  const ferme = () => d.remove(), P = (t: string, x: string) => h('p', null, h('b', null, t), ' ', x);
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Contre le Maître, les règles', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.vctr', null, h('div.shead', null, h('h2', null, 'Contre le Maître'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')),
    P('Un contre tous.', 'De un à cinq joueurs amènent leurs héros. Un seul prend la place du Maître du Donjon, s’il l’a déjà battu une fois.'),
    P('L’encre.', 'Le Maître survole la carte et pose ses ennuis où il veut. Tout se paie en encre. Elle revient seule, de plus en plus vite, et plus encore s’il y a beaucoup de héros.'),
    P('Le duel.', `À ${MJ_DUREE / 60} minutes, il quitte son paravent et vient jouer lui-même, dé en main. Les héros gagnent s’ils le battent. Lui gagne si toutes les équipes tombent.`),
    h('div.vctcs', null, ...CARTE_IDS.map((k) => { const c = CARTES[k], m = k === 'bande' ? 'escargot' : k === 'meute' ? 'lapin' : k === 'costaud' ? 'troll' : k === 'boss' ? 'dragon' : undefined; return h('div.vctc', null, art(dessinCarte(k, m), 'vctci'), h('span', null, h('b', null, c.nom), h('span', null, c.effet), c.ouvre ? h('span', null, `S’ouvre après ${c.ouvre / 60} minutes.`) : null, h('em', null, c.blague)), h('span.vctp', null, art(GOUTTE), h('b', null, c.cout ? String(c.cout) : '0'))); })),
    h('p.hint', null, 'Les crans, les malédictions et les records restent au vestiaire. L’or et les objets, non.')));
  document.body.append(d); d.querySelector<HTMLButtonElement>('.x')!.focus({ preventScroll: true });
}
/** Le Maître au tapis, les héros debout devant */
export function dessinVictoire(all: Result[]): string {
  const P = [[70, 238], [280, 238], [122, 262], [228, 262], [28, 270], [322, 270], [175, 284], [76, 288]], l = all.flatMap((r) => r.team.map((id) => ({ id, epi: !!r.epi?.includes(id) }))).slice(0, MAX_HEROES);
  const hill = `<path d="M-130,190C-90,176 -60,186 -20,170C40,142 90,154 140,142C200,130 270,152 370,138C410,133 440,146 490,150V330H-130Z" fill="#B9C27C" stroke="${A.K}" stroke-width="3.200"/>`;
  return `<svg viewBox="0 0 350 300">${hill}<g transform="translate(175 196) scale(.82)">${A.border(A.maitreChute(all.find((r) => r.mj)?.mj?.tenue), 'ennemi', .8)}</g>${l.map((x, i) => `<g class="bob" style="animation-delay:${i * -.17}s"><g transform="translate(${P[i][0]} ${P[i][1]}) scale(.62)">${A.border(A.heroBody(x.id, x.epi ? ['epi'] : []), 'moi')}</g></g>`).join('')}</svg>`;
}
/** Écran de fin des héros : ce qu'a donné la partie contre le Maître */
export function finContre(r: Result): HTMLElement | null {
  const m = r.mj; if (!m) return null; const g = m.gagne === 'heros', elle = feminine(m.tenue);
  return h('div.wmal.wcr', null, art(signe(g ? 'battu' : 'maitre'), 'mi'), h('span', null, h('small', null, 'Contre le Maître'), h('b', null, brut(m.nom)), h('span', null, g ? elle ? 'Battue en personne. Elle demande une revanche, et un autre dé.' : 'Battu en personne. Il demande une revanche, et un autre dé.' : m.gagne ? elle ? 'Elle a gagné, et elle le dira longtemps.' : 'Il a gagné, et il le dira longtemps.' : 'La partie s’est arrêtée avant la fin.', ' ', bilanMaitre(m))));
}
export const bilanMaitre = (m: NonNullable<Result['mj']>): string => `${m.n} carte${m.n > 1 ? 's' : ''} jouée${m.n > 1 ? 's' : ''}, ${m.chutes} héros au tapis.`;
