// La page « Joueurs », pour l'administrateur : tous les comptes, qui est venu, quand, et combien de temps.
import { brut, clock, h, nb } from './dom';
export interface Known { id: number; name: string; role: string; best: number; runs: number; seen: number; created: number; gold: number; /** Il a choisi son mot de passe */ ouvert: boolean; jours: number; temps: number; multi: number; heros: number; on: boolean; play: boolean; avec: number }
export interface Comptes { users: Known[]; jour: number; semaine: number; mois: number; online: number; games: number }
export type Tri = 'vu' | 'neuf' | 'temps';
const J = 864e5, minuit = (t: number) => new Date(t).setHours(0, 0, 0, 0), heure = (t: number) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
/** « aujourd'hui à 14:32 », « hier à 22:10 », « le 24/12 à 18:02 » */
export function quand(t: number, maintenant = Date.now()): string { const d = Math.round((minuit(maintenant) - minuit(t)) / J); return d <= 0 ? `aujourd’hui à ${heure(t)}` : d === 1 ? `hier à ${heure(t)}` : d < 7 ? `il y a ${d} jours, à ${heure(t)}` : `le ${new Date(t).toLocaleDateString('fr-FR')}`; }
/** « 3 h 12 », « 48 min » */
export const duree = (s: number): string => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const s = (n: number) => n > 1 ? 's' : '';
export function joueurs(c: Comptes | null, tri: Tri, cherche: string, o: { tri: (t: Tri) => void; cherche: (v: string) => void; lien: (u: Known) => void; offre: (u: Known) => void; relit: () => void; url: string }): HTMLElement[] {
  if (!c) return [h('section.sheet', null, h('p', null, 'Le moine compte les comptes…'))];
  const q = cherche.trim().toLowerCase(), l = [...c.users].filter((u) => !q || u.name.toLowerCase().includes(q)).sort((a, b) => tri === 'vu' ? Number(b.on) - Number(a.on) || b.seen - a.seen : tri === 'neuf' ? b.created - a.created : b.temps - a.temps), neufs = c.users.filter((u) => u.created > Date.now() - 7 * J).length;
  const cas = (n: number, t: string) => h('div', null, h('b', null, nb(n)), h('span', null, t));
  return [
    h('section.sheet', null, h('div.shead', null, h('h2', null, `${nb(c.users.length)} compte${s(c.users.length)}`), h('button.btn.sm', { onclick: o.relit }, 'Actualiser')), h('div.jstats', null, cas(c.online, 'en ligne'), cas(c.jour, 'venus aujourd’hui'), cas(c.semaine, 'venus en 7 jours'), cas(c.mois, 'venus en 30 jours'), cas(neufs, `nouveau${neufs > 1 ? 'x' : ''} en 7 jours`))),
    o.url ? h('section.sheet', null, h('p.lien', null, 'Lien valable 48 h, une seule fois : ', h('code', null, o.url))) : null,
    h('section.sheet', null, h('div.jtri', { role: 'group', 'aria-label': 'Trier' }, ...([['vu', 'Dernière visite'], ['neuf', 'Inscription'], ['temps', 'Temps de jeu']] as const).map(([k, n]) => h(`button.btn.sm${k === tri ? '.on' : ''}`, { 'aria-pressed': String(k === tri), onclick: () => o.tri(k) }, n))),
      c.users.length > 8 ? h('input', { id: 'jq', 'aria-label': 'Chercher un pseudo', placeholder: 'Chercher un pseudo', value: cherche, autocomplete: 'off', oninput: (e: Event) => o.cherche((e.target as HTMLInputElement).value) }) : null,
      h('ul.joueurs', null, ...l.map((u) => h(`li${u.on ? '.on' : ''}`, null,
        h('div.jn', null, h('b', null, brut(u.name)), u.role === 'admin' ? h('span.tag', null, 'Admin') : null, h('span.jo', null, u.on ? u.play ? `en partie${u.avec ? ` avec ${u.avec} autre${s(u.avec)}` : ''}` : 'en ligne' : '')),
        h('p', null, h('b', null, u.on ? 'Là maintenant. ' : `Dernière visite ${quand(u.seen)}. `), u.jours > 1 ? `${u.jours} jours de visite.` : ''),
        h('p', null, u.runs ? `${nb(u.runs)} partie${s(u.runs)}${u.multi ? `, dont ${nb(u.multi)} à plusieurs` : ''}, ${duree(u.temps)} de jeu, record ${clock(u.best)}.` : 'N’a encore fini aucune partie.'),
        h('p.hint', null, `Compte créé ${quand(u.created)}. ${u.heros} héros${u.role === 'admin' ? '' : `, ${nb(u.gold)} or`}.${u.ouvert ? '' : ' Mot de passe pas encore choisi.'}`),
        h('div.jb', null, u.role === 'admin' ? null : h('button.btn.sm.go', { onclick: () => o.offre(u) }, 'Offrir un cadeau'), h('button.btn.sm', { onclick: () => o.lien(u) }, 'Lien pour changer son mot de passe')))), l.length ? null : h('li', null, h('p', null, 'Aucun pseudo ne correspond.'))))].filter((e) => e !== null);
}
