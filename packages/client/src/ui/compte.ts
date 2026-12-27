// L'adresse e-mail du compte, facultative : l'ajouter, la changer, la retirer. Et la demande d'un nouveau mot de passe.
import { laLangue } from '../i18n/tr';
import { h, toast, ecrit } from './dom';
import { api, type Me } from './net';
const champ = (id: string, type: string, auto: string, plus: Record<string, unknown> = {}) => h<HTMLInputElement>('input', { id, type, name: id, autocomplete: auto, autocapitalize: 'off', spellcheck: 'false', ...plus });
export const champMail = (id: string, requis = false) => champ(id, 'email', 'email', { maxlength: 200, inputmode: 'email', required: requis || undefined });
/** Une fenêtre avec un formulaire ; `envoie` rend un message d'erreur, ou rien si tout va bien */
function fenetre(titre: string, corps: (HTMLElement | null)[], bouton: string, envoie: () => Promise<void>, autre: HTMLElement | null = null): () => void {
  const err = h('p.err', { role: 'alert' }), ferme = () => { removeEventListener('keydown', key, true); d.remove(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ferme(); } }; let part = false;
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': titre }, h('form.sheet', { onsubmit: async (e: Event) => { e.preventDefault(); if (part) return; part = true; err.textContent = ''; try { await envoie(); ferme(); } catch (x) { ecrit(err, (x as Error).message); } finally { part = false; } } }, h('h2', null, titre), ...corps, err, h('div.row', null, h('button.btn', { onclick: ferme }, 'Annuler'), h('button.btn.go', { type: 'submit' }, bouton)), autre));
  document.body.append(d); addEventListener('keydown', key, true); d.querySelector('input')?.focus(); return ferme;
}
function change(me: Me, fini: (m: Me) => void): void {
  const m = champMail('cm', true), p = champ('cp', 'password', 'current-password', { required: true }); m.value = me.mailNeuf ?? me.mail ?? '';
  const envoie = async (mail: string) => { const r = await api('POST', '/api/mail', { mail, pass: p.value, langue: laLangue() }); fini(r.me); toast(!mail ? 'Adresse retirée du compte.' : r.me.mailOk && !r.me.mailNeuf ? 'C’était déjà la bonne adresse.' : 'E-mail envoyé. Ouvre-le et touche le bouton.'); };
  const ferme = fenetre(me.mail ? 'Changer d’adresse' : 'Ajouter une adresse e-mail', [h('p', null, 'Elle sert à refaire ton mot de passe, et à rien d’autre. Pas de publicité, pas même pour l’escargot.'), h('label', { for: 'cm' }, 'Adresse e-mail'), m, h('label', { for: 'cp' }, 'Ton mot de passe actuel'), p], 'Enregistrer', () => envoie(m.value),
    me.mail ? h('button.link', { onclick: async () => { if (!p.value) { p.focus(); toast('Écris d’abord ton mot de passe.', true); return; } try { await envoie(''); ferme(); } catch (e) { toast((e as Error).message, true); } } }, 'Retirer mon adresse') : null);
}
/** Dans les réglages : où en est l'adresse de ce compte */
export function ligneMail(me: Me, fini: (m: Me) => void): HTMLElement {
  const att = me.mailNeuf ?? (me.mail && !me.mailOk ? me.mail : null), encore = h('button.btn', { onclick: async () => { encore.disabled = true; try { fini((await api('POST', '/api/mail/renvoyer', { langue: laLangue() })).me); toast('E-mail envoyé. Ouvre-le et touche le bouton.'); } catch (e) { toast((e as Error).message, true); encore.disabled = false; } } }, 'Renvoyer l’e-mail') as HTMLButtonElement;
  return h('div.col.cmail', null, me.mail && me.mailOk ? h('p', null, 'Adresse e-mail : ', h('b', null, me.mail), '.') : null, att ? h('p', null, 'À confirmer : ', h('b', null, att), '. Un e-mail est parti, touche le bouton qu’il contient. Regarde aussi dans les indésirables.') : null, me.mail ? null : h('p', null, 'Sans adresse e-mail, un mot de passe oublié est perdu pour de bon.'),
    h('div.row', null, att ? encore : null, h('button.btn', { onclick: () => change(me, fini) }, me.mail ? 'Changer d’adresse' : 'Ajouter une adresse e-mail')));
}
/** « Mot de passe oublié ? » : la réponse est la même, que le compte existe ou non */
export function formeOubli(pseudo: string, retour: () => void): HTMLElement {
  const err = h('p.err', { role: 'alert' }), q = champ('q', 'text', 'username', { maxlength: 200, required: true }); q.value = pseudo;
  const f = h('form.sheet', { onsubmit: async (e: Event) => { e.preventDefault(); err.textContent = ''; try { await api('POST', '/api/oubli', { qui: q.value, langue: laLangue() }); f.replaceChildren(h('h2', null, 'Le pigeon est parti'), h('p', null, 'Si ce compte a une adresse e-mail, elle recevra un lien dans la minute. Il marche pendant une heure. Regarde aussi dans les indésirables.'), h('p', null, 'Rien n’arrive ? Le compte n’a sans doute pas d’adresse. Demande un lien à la personne qui t’a fait découvrir le jeu.'), h('button.btn.go', { onclick: retour }, 'Retour à la connexion')); f.querySelector('button')!.focus(); } catch (x) { ecrit(err, (x as Error).message); } } },
    h('h2', null, 'Mot de passe oublié'), h('p', null, 'Ça arrive aux meilleurs, et à l’escargot tous les matins.'), h('label', { for: 'q' }, 'Ton pseudo, ou ton adresse e-mail'), q, err, h('button.btn.go', { type: 'submit' }, 'Recevoir un lien'), h('button.link', { onclick: retour }, 'Retour à la connexion')); return f;
}
