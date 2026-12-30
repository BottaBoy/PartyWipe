// Écran de fin : « Party Wipe ! », le coupable, l'équipe en tas, la cause du décès.
import { HEROES, ITEM, MAX_HEROES, MALEDICTIONS, MOBS, MAL_TEMPS, RARITY, type Bilan, type MobId, type RegionId, type Result } from '@pw/engine';
import * as A from '../art/art';
import { finCran } from './crans';
import { detail } from './legendes';
import { finZones } from './presse';
import { ligne, rempli } from './contrats';
import { finLivre, type Livre } from './bestiaire';
import { finTombes } from './tombes';
import { bilanMaitre, dessinVictoire, finContre } from './contre';
import { CADRAGE, partage } from './partage';
import { finCV } from './cv';
import { finExp, type Exps } from './experience';
import { dessinBravo, suiteBravo, titreBravo } from './bravo';
import { finies, reste } from './reste';
import { art, clock, h, nb, version, brut } from './dom';
/** 940, 12,4 k, 1,2 M : court, pour tenir sur un téléphone */
const court = (n: number) => n < 1e4 ? nb(n) : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace('.', ',')}\u00a0k` : `${(n / 1e6).toFixed(1).replace('.', ',')}\u00a0M`;
const somme = (l: Bilan[]): Bilan => l.reduce((a, b) => ({ d: a.d + b.d, s: a.s + b.s, p: a.p + b.p, k: (a.k ?? 0) + (b.k ?? 0) }), { d: 0, s: 0, p: 0, k: 0 });
/** Dégâts, soins et parfaits de chaque héros, de toutes les équipes : la sienne d'abord. Le meilleur de chaque colonne en évidence. */
function bilan(all: Result[], me: string): HTMLElement | null {
  const l = [...all].sort((a, b) => Number(b.id === me) - Number(a.id === me)).flatMap((r) => (r.bilan ?? []).map((x, i) => ({ r, x, id: r.team[i] }))); if (!l.length) return null; const t = somme(l.map((q) => q.x)), multi = all.length > 1, K = l.some((q) => q.x.k !== undefined), C: [keyof Bilan, string][] = [['d', 'Dégâts'], ['s', 'Soins'], ['p', 'Parfaits'], ...(K ? [['k', 'Vaincus'] as [keyof Bilan, string]] : [])];
  const top = (k: keyof Bilan) => Math.max(...l.map((q) => q.x[k] ?? 0)), td = (x: Bilan, k: keyof Bilan, best = true) => h(`td${best && l.length > 1 && (x[k] ?? 0) > 0 && x[k] === top(k) ? '.mieux' : ''}`, null, court(x[k] ?? 0));
  return h('section.wcard.bil', null, h('h2', null, 'Bilan des héros'), h('table', null, h('thead', null, h('tr', null, h('th'), ...C.map(([, n]) => h('th', { scope: 'col' }, n)))), h('tbody', null, ...l.map(({ r, x, id }) => h(`tr${multi && r.id === me ? '.moi' : ''}`, null, h('th', { scope: 'row' }, h('span.pf', { html: A.portrait(id, r.epi?.includes(id) ? ['epi'] : []) }), h('span', null, HEROES[id].nom, multi ? h('small', null, brut(r.name)) : null)), ...C.map(([k]) => td(x, k))))), l.length > 1 ? h('tfoot', null, h('tr', null, h('th', { scope: 'row' }, multi ? 'Tous' : 'Équipe'), ...C.map(([k]) => td(t, k, false)))) : null));
}
const POS = [[84, 196, -82], [268, 192, 84], [176, 214, -88], [104, 262, -93], [262, 258, 97], [182, 278, 86], [38, 236, -80], [320, 240, 82]];
/** La scène de fin : le coupable en haut de la colline, l'équipe en tas dessous */
export function dessinFin(r: Result, vue = '0 0 350 300', taille = ''): string {
  const k = (r.killer in MOBS ? r.killer : r.killer === 'zone' ? 'dragon' : r.killer === 'froid' ? 'bonhomme' : 'escargot') as MobId, big = { dragon: .92, roiescargot: 1.5, roilapin: 1.25, escargot: 1.5, gelee: 1.7, lapin: 1.3, squelette: 1.4, gobelin: 1.5, coffre: 1.25, poule: 1.5, belier: 1.4, gargouille: 1.4, troll: 1.3, geleeroyale: 1.6, noir: 1.45, taupe: 1.4, belze: .82, demonmoyen: 1.25, dragonne: .9, gardien: .98, moine: .92, golem: .76, aragne: 1, gril: 1.2, plume: 1.05, encrier: 1.1, saucisse: 1.1, cocon: 1.15, sauteuse: 1.5, maitre: .86, lion: 1.25, dragonneau: 1.3, pigeon: 1.4 }[k as string] ?? 1.4;
  const heap = r.team.map((id, i) => { const [x, y, a] = POS[i]; return `<g transform="translate(${x} ${y}) rotate(${a}) scale(.66)">${A.border(A.heroBody(id, r.epi?.includes(id) ? ['epi'] : []), 'moi')}</g>`; }).join('');
  const hill = `<path d="M-130,190C-90,176 -60,186 -20,170C40,142 90,154 140,142C200,130 270,152 370,138C410,133 440,146 490,150V330H-130Z" fill="#B9C27C" stroke="${A.K}" stroke-width="3.200"/>`;
  return `<svg viewBox="${vue}"${taille}><g>${hill}</g><g class="bob"><g transform="translate(175 158) scale(${big})">${A.border(r.killer === 'piege' ? A.piegeBody('etagere') : A.mobBody(k), 'ennemi', .8)}</g></g>${heap}</svg>`;
}
/** Le Maître est grand : la scène monte un peu, sinon on lui coupe la tête */
const GRAND = '0 -62 350 362';
const titre = (a: string, b: string) => h('h1.wtitle', null, h('span', null, a), ' ', h('span.r', null, b));
const equipes = (all: Result[]) => h('section.wcard.bil', null, h('h2', null, 'Les équipes'), h('table', null, h('thead', null, h('tr', null, h('th'), h('th', { scope: 'col' }, 'Vaincus'), h('th', { scope: 'col' }, 'Dégâts'), h('th', { scope: 'col' }, 'Soins'), h('th', { scope: 'col' }, 'Parfaits'))), h('tbody', null, ...all.map((x) => { const t = somme(x.bilan ?? []); return h('tr', null, h('th', { scope: 'row' }, h('span', null, brut(x.name))), h('td', null, court(x.kills)), h('td', null, court(t.d)), h('td', null, court(t.s)), h('td', null, court(t.p))); }))));
/** La page de celui qui jouait le Maître */
function pageMaitre(all: Result[], o: { tavern: () => void; again: () => void; more: string }): HTMLElement {
  const r = all[0], M = r.mj!, g = M.gagne === 'maitre', perdu = M.gagne === 'heros', st = (a: string, b: string) => h('div', null, h('b', null, a), h('span', null, b)), tas: Result = { ...r, killer: 'maitre', team: all.flatMap((x) => x.team).slice(0, MAX_HEROES), epi: all.flatMap((x) => x.epi ?? []) };
  return h('main.wipe', null, h('div.vignes', { 'aria-hidden': 'true' }), h('div.wbody', null, g ? titre('Tous', 'KO !') : perdu ? titre('Tu es', 'battu !') : titre('Partie', 'arrêtée'), h('div.wscene', { 'aria-hidden': 'true', html: perdu ? dessinVictoire(all) : dessinFin(tas, GRAND) }),
    h('section.wcard', null, h('p.cause', null, g ? 'La campagne était équilibrée. C’est toi qui l’as écrite.' : perdu ? 'Ce jet ne comptait pas. Le dé a roulé sous la table.' : 'Les héros ont quitté la table. Tu ranges les figurines.'), h('div.wstats', null, st(clock(r.t), 'durée'), st(String(M.chutes), 'au tapis'), st(`+${M.or}`, 'or gagné')), h('p.wsmall', null, bilanMaitre(M))),
    bilan(all, ''), equipes(all), h('div.wbtns', null, h('button.btn', { onclick: o.tavern }, 'Taverne'), h('button.btn.go', { onclick: o.again }, o.more)), version()));
}
/** La page de celui qui regardait : comment ça s'est fini, et ce qu'ont fait tous les héros */
function pageSpectateur(all: Result[], o: { tavern: () => void; again: () => void; more: string }): HTMLElement {
  const r = all[0], M = r.mj, bravo = r.killer === 'bravo', gagne = M?.gagne === 'heros', st = (a: string, b: string) => h('div', null, h('b', null, a), h('span', null, b)), tas: Result = { ...r, killer: M ? 'maitre' : r.killer, team: all.flatMap((x) => x.team).slice(0, MAX_HEROES), epi: all.flatMap((x) => x.epi ?? []) };
  return h('main.wipe', null, h('div.vignes', { 'aria-hidden': 'true' }), h('div.wbody', null, bravo ? titreBravo() : gagne ? titre('Les héros', 'ont gagné !') : titre('Party', 'Wipe !'), h('div.wscene', { 'aria-hidden': 'true', html: bravo ? dessinBravo(all, new Set(['sommet'])) : gagne ? dessinVictoire(all) : dessinFin(tas, tas.killer === 'maitre' ? GRAND : undefined) }),
    h('section.wcard', null, h('p.cause', null, `Cause du décès : ${r.cause}`), h('div.wstats', null, st(clock(r.t), bravo ? 'ascension' : 'survie'), st(String(all.length), all.length > 1 ? 'équipes' : 'équipe'), st(String(Math.max(...all.map((x) => x.bosses))), 'boss')), h('p.wsmall', null, 'Tu as tout vu, et tu n’as rien pris. Sauf peut-être du pop-corn.')),
    bilan(all, ''), equipes(all), h('div.wbtns', null, h('button.btn', { onclick: o.tavern }, 'Taverne'), h('button.btn.go', { onclick: o.again }, o.more)), version()));
}
export function wipePage(all: Result[], me: string, best: number, o: { tavern: () => void; again: () => void; more: string; /** Le bestiaire avant la partie */ livre?: Livre; /** L'expérience de ses héros avant la partie */ exps?: Exps; region?: RegionId; /** Il regardait, sans jouer */ spec?: boolean; /** Héros débloqués et crans ouverts, pour dire ce qu'il reste à faire */ heros?: number; crans?: number }): HTMLElement {
  if (o.spec) return pageSpectateur(all, o);
  const r = all.find((x) => x.id === me) ?? all[0], M = r.mj, gagne = M?.gagne === 'heros'; if (M && r.id !== me) return pageMaitre(all, o);
  const bravo = r.killer === 'bravo', F = bravo ? finies(o.livre, r) : new Set<RegionId>(), scene = h('div.wscene', { 'aria-hidden': 'true', html: bravo ? dessinBravo(all, F) : gagne ? dessinVictoire(all) : dessinFin(r, r.killer === 'maitre' ? GRAND : undefined) });
  const st = (a: string, b: string) => h('div', null, h('b', null, a), h('span', null, b)), rec = !M && r.t > best && r.t > 30;
  return h(`main.wipe${bravo ? '.bravo' : ''}`, null, h('div.vignes', { 'aria-hidden': 'true' }), h('div.wbody', null, bravo ? titreBravo() : gagne ? titre('Bien', 'joué !') : titre('Party', 'Wipe !'), scene, h('section.wcard', null, h('p.cause', null, `Cause du décès : ${r.cause}`), h('div.wstats', null, st(clock(r.t), bravo ? 'ascension' : rec ? 'survie, record !' : 'survie'), st(`Niv. ${r.lvl}`, 'équipe'), st(`+${r.gold}`, 'or gagné')), h('p.wsmall', null, `${r.kills} ${r.kills > 1 ? 'ennemis vaincus' : 'ennemi vaincu'}${r.bosses ? `, ${r.bosses} boss` : ''}${r.best ? `. Le plus motivé : ${HEROES[r.best].nom}` : ''}.`), r.mal ? h('div.wmal', null, art(A.icon(A.malIcon(r.mal)), 'mi'), h('span', null, h('small', null, 'Malédiction'), h('b', null, MALEDICTIONS[r.mal].nom), h('span', null, `${MALEDICTIONS[r.mal].effet} Or +${Math.round(MALEDICTIONS[r.mal].or * 100)} %${r.t >= MAL_TEMPS ? ', et un objet de plus' : ''}.`))) : null, ...finZones(r), finCran(r), finContre(r), finTombes(r),
      r.killer === 'abandon' || gagne ? null : h('button.btn.cpart', { onclick: () => partage({ r, noms: [r.name || 'Notre équipe', ...all.filter((x) => x !== r).map((x) => x.name)], region: o.region ?? 'plaine', record: rec, dessin: bravo ? dessinBravo(all, F, '-107 8 564 322', ' width="1920" height="1096"') : dessinFin(r, CADRAGE, ' width="1920" height="1096"') }) }, bravo ? 'Partager notre victoire' : 'Partager notre défaite')),
    bravo ? suiteBravo(reste(o.heros ?? 0, o.crans ?? 0, F)) : null,
    finCV(r),
    finExp(r, o.exps),
    bilan(all, me),
    r.items.length ? h('section.wcard.loot', null, h('h2', null, 'Butin'), ...r.items.map((it) => h(`div.li.r${it.r}`, null, art(A.icon(A.itemIcon(ITEM[it.tpl].icone)), 'gl'), h('span', null, h('b', null, ITEM[it.tpl].nom), h('em', null, detail(it.tpl, it.r))), h('b.nv', null, RARITY[it.r].nom)))) : null,
    finLivre(r, o.livre),
    r.contrats?.length ? h('section.wcard', null, h('h2', null, 'Contrats du tavernier'), ...r.contrats.map(ligne), r.contrats.some(rempli) ? h('p.wsmall', null, 'La prime t’attend à la taverne.') : null) : null,
    all.length > 1 ? equipes(all) : null,
    h('div.wbtns', null, h('button.btn', { onclick: o.tavern }, 'Taverne'), h('button.btn.go', { onclick: o.again }, o.more)), version()));
}
