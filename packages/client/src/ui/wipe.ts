// Écran de fin : « Party Wipe ! », le coupable, l'équipe en tas, la cause du décès.
import { HEROES, ITEM, MOBS, RARITY, itemMods, modsText, type MobId, type Result } from '@pw/engine';
import * as A from '../art/art';
import { art, clock, h } from './dom';
const POS = [[84, 196, -82], [268, 192, 84], [176, 214, -88], [104, 262, -93], [262, 258, 97], [182, 278, 86]];
export function wipePage(all: Result[], me: string, best: number, o: { tavern: () => void; again: () => void; more: string }): HTMLElement {
  const r = all.find((x) => x.id === me) ?? all[0], k = (r.killer in MOBS ? r.killer : r.killer === 'zone' ? 'dragon' : 'escargot') as MobId, big = { dragon: .92, roiescargot: 1.5, roilapin: 1.25, escargot: 1.5, gelee: 1.7, lapin: 1.3, squelette: 1.4, gobelin: 1.5, coffre: 1.25, poule: 1.5, belier: 1.4, gargouille: 1.4, troll: 1.3, geleeroyale: 1.6, noir: 1.45, belze: .82, demonmoyen: 1.25, dragonne: .9 }[k as string] ?? 1.4;
  const heap = r.team.map((id, i) => { const [x, y, a] = POS[i]; return `<g transform="translate(${x} ${y}) rotate(${a}) scale(.66)">${A.border(A.heroBody(id), 'moi')}</g>`; }).join('');
  const hill = `<path d="M-20,170C40,142 90,154 140,142C200,130 270,152 370,138V330H-20Z" fill="#B9C27C" stroke="${A.K}" stroke-width="3.200"/>`;
  const scene = h('div.wscene', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 350 300"><g>${hill}</g><g class="bob" ><g transform="translate(175 158) scale(${big})">${A.border(A.mobBody(k), 'ennemi', .8)}</g></g>${heap}</svg>` });
  const st = (a: string, b: string) => h('div', null, h('b', null, a), h('span', null, b)), rec = r.t > best && r.t > 30;
  return h('main.wipe', null, h('div.vignes', { 'aria-hidden': 'true' }), h('div.wbody', null, h('h1.wtitle', { 'aria-label': 'Party Wipe !' }, h('span', null, 'Party'), h('span.r', null, 'Wipe !')), scene, h('section.wcard', null, h('p.cause', null, `Cause du décès : ${r.cause}`), h('div.wstats', null, st(clock(r.t), rec ? 'survie, record !' : 'survie'), st(`Niv. ${r.lvl}`, 'équipe'), st(`+${r.gold}`, 'or gagné')), h('p.wsmall', null, `${r.kills} ennemis vaincus${r.bosses ? `, ${r.bosses} boss` : ''}${r.best ? `. Le plus motivé : ${HEROES[r.best].nom}` : ''}.`)),
    r.fresh.length || r.items.length ? h('section.wcard.loot', null, h('h2', null, 'Butin'), ...r.fresh.map((id) => h('div.li.neuf', null, h('span.gl', { html: A.portrait(id) }), h('span', null, h('b', null, `${HEROES[id].nom} rejoint la taverne`), h('em', null, HEROES[id].mot)))), ...r.items.map((it) => h(`div.li.r${it.r}`, null, art(A.icon(A.itemIcon(ITEM[it.tpl].icone)), 'gl'), h('span', null, h('b', null, ITEM[it.tpl].nom), h('em', null, modsText(itemMods(it.tpl, it.r)))), h('b.nv', null, RARITY[it.r].nom)))) : null,
    all.length > 1 ? h('section.wcard', null, h('h2', null, 'Les équipes'), h('table', null, h('tbody', null, ...all.map((x) => h('tr', null, h('th', { scope: 'row' }, x.name), h('td', null, `Niv. ${x.lvl}`), h('td', null, `${x.kills} vaincus`)))))) : null,
    h('div.wbtns', null, h('button.btn', { onclick: o.tavern }, 'Taverne'), h('button.btn.go', { onclick: o.again }, o.more))));
}
