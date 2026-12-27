import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { SMTPServer } from './smtp';
import { buildApp } from '../src/app';
import { badName } from '../src/auth';
import { loadConfig } from '../src/config';
import { Courrier, oubli } from '../src/courrier';
import { mediane, type Stats } from '../src/stats';
let app: FastifyInstance; const H = { 'x-party-wipe': '1' }, PASS = 'escargot12';
class Client { cookie = ''; id = 0; constructor(public name: string) {}
  async call(method: 'GET' | 'POST', url: string, payload?: object) { const r = await app.inject({ method, url, headers: { ...H, cookie: this.cookie }, payload }); const c = r.cookies.find((x) => x.name === 'pw_session'); if (c?.value) this.cookie = `pw_session=${c.value}`; return { code: r.statusCode, ...r.json() } as any; }
  async signup(mail?: string) { const r = await this.call('POST', '/api/register', { name: this.name, pass: PASS, mail }); this.id = r.me.id; return this; }
}
beforeAll(async () => { app = await buildApp(loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 500, mail: null })); });
afterAll(() => app.close());
const boite = () => app.courrier.boite, jeton = (t: string) => /\/(?:mail|lien)\/([\w-]+)/.exec(t)![1], tour = () => new Promise((r) => setTimeout(r, 20));

describe('pseudos', () => {
  it('Véronique et Dominique sont les bienvenues, les gros mots non', () => { for (const n of ['Véronique', 'Dominique', 'Monique', 'Panique', 'Unique']) expect(badName(n)).toBeNull(); for (const n of ['nique', 'Nique_tout', 'GrosConnard', 'pute']) expect(badName(n)).not.toBeNull(); });
});
describe('adresse e-mail', () => {
  it('facultative à l’inscription, confirmée par un bouton et non par la simple ouverture du lien', async () => {
    const a = await new Client('Aline').signup(); expect((await a.call('GET', '/api/me')).me).toMatchObject({ mail: null, mailOk: false }); expect(boite()).toHaveLength(0);
    const b = await new Client('Basile').signup(' Basile@Exemple.org '); expect(boite().at(-1)!.to).toBe('basile@exemple.org'); expect(boite().at(-1)!.subject).toBe('Confirme ton adresse'); expect((await b.call('GET', '/api/me')).me).toMatchObject({ mail: 'basile@exemple.org', mailOk: false });
    const t = jeton(boite().at(-1)!.text), x = new Client('x'); expect((await x.call('POST', '/api/mail/confirmer', { t: 'faux' })).code).toBe(404); expect((await x.call('POST', '/api/mail/confirmer', { t })).code).toBe(200); expect((await b.call('GET', '/api/me')).me.mailOk).toBe(true); expect((await x.call('POST', '/api/mail/confirmer', { t })).code).toBe(404);
    expect((await new Client('Cyprien').call('POST', '/api/register', { name: 'Cyprien', pass: PASS, mail: 'cyprien@' })).code).toBe(400); expect(app.store.byName('Cyprien')).toBeUndefined();
  });
  it('changer d’adresse demande le mot de passe, et l’ancienne sert jusqu’à la confirmation', async () => {
    const a = await new Client('Dahlia').signup('dahlia@exemple.org'); await a.call('POST', '/api/mail/confirmer', { t: jeton(boite().at(-1)!.text) });
    expect((await a.call('POST', '/api/mail', { mail: 'pirate@exemple.org', pass: 'devine' })).code).toBe(403); expect((await new Client('x').call('POST', '/api/mail', { mail: 'a@b.fr', pass: PASS })).code).toBe(401);
    let r = await a.call('POST', '/api/mail', { mail: 'neuve@exemple.org', pass: PASS, langue: 'en' }); expect(r.me).toMatchObject({ mail: 'dahlia@exemple.org', mailOk: true, mailNeuf: 'neuve@exemple.org' }); expect(boite().at(-1)!.subject).toBe('Confirm your address');
    expect((await a.call('POST', '/api/mail/confirmer', { t: jeton(boite().at(-1)!.text) })).code).toBe(200); r = await a.call('GET', '/api/me'); expect(r.me).toMatchObject({ mail: 'neuve@exemple.org', mailOk: true, mailNeuf: null });
    r = await a.call('POST', '/api/mail', { mail: '', pass: PASS }); expect(r.me).toMatchObject({ mail: null, mailOk: false }); expect((await a.call('POST', '/api/mail/renvoyer')).code).toBe(400);
  });
  it('trois lettres par heure et par adresse, pas plus', async () => {
    const a = await new Client('Edgar').signup('edgar@exemple.org'), n = boite().length; expect((await a.call('POST', '/api/mail/renvoyer')).code).toBe(200); expect((await a.call('POST', '/api/mail/renvoyer')).code).toBe(200); const t = jeton(boite().at(-1)!.text); expect((await a.call('POST', '/api/mail/renvoyer')).code).toBe(429); expect(boite()).toHaveLength(n + 2);
    expect((await a.call('POST', '/api/mail/confirmer', { t })).code).toBe(200); // un refus ne casse pas le dernier lien envoyé
  });
});
describe('mot de passe oublié', () => {
  it('même réponse pour tout le monde ; le lien refait le mot de passe et ferme les autres sessions', async () => {
    const a = await new Client('Fanny').signup('famille@exemple.org'), b = await new Client('Gaspard').signup('famille@exemple.org'), x = new Client('x'), n = boite().length;
    for (const qui of ['Personne', 'nul@exemple.org', '', 'Fanny', 'FAMILLE@exemple.org']) { const r = await x.call('POST', '/api/oubli', { qui }); expect(r).toEqual({ code: 200, ok: true }); } await tour(); const l = boite().slice(n); expect(l).toHaveLength(2); expect(l[0].text).toContain('Compte : Fanny'.replace(' :', '\u00a0:')); expect(l[1].text).toContain('Mot de passe de Gaspard'); expect(l[1].text).toContain('Mot de passe de Fanny');
    const t = /Mot de passe de Gaspard\n\S+\/lien\/([\w-]+)/.exec(l[1].text)![1]; expect((await x.call('GET', `/api/link/${t}`)).name).toBe('Gaspard'); expect((await x.call('POST', `/api/link/${t}`, { pass: 'nouveau-mot' })).me.name).toBe('Gaspard'); expect((await b.call('GET', '/api/me')).code).toBe(401); expect((await a.call('GET', '/api/me')).code).toBe(200);
    expect((await new Client('x').call('POST', '/api/login', { name: 'Gaspard', pass: PASS })).code).toBe(401); expect((await new Client('x').call('POST', '/api/login', { name: 'Gaspard', pass: 'nouveau-mot' })).code).toBe(200);
  });
  it('le lien ne vaut qu’une heure', async () => { await new Client('Hector').signup('hector@exemple.org'); await new Client('x').call('POST', '/api/oubli', { qui: 'hector' }); await tour(); const e = app.store.db.prepare('SELECT l.expires FROM links l JOIN users u ON u.id=l.user WHERE u.name=?').get('Hector') as { expires: number }; expect(e.expires - Date.now()).toBeLessThanOrEqual(36e5); });
});
describe('envoi', () => {
  it('un vrai relais reçoit la lettre ; un relais absent ne casse rien et l’adresse n’est pas notée au journal', async () => {
    const s = await SMTPServer.open(), dit: string[] = [], c = new Courrier(app.store.db, { host: '127.0.0.1', port: s.port, from: 'jeu@exemple.org' }, (m) => dit.push(m)); expect(await c.envoie(oubli('zoe@exemple.org', [['Zoé <b>', 'http://x/lien/abc']], 'fr'), 'oubli')).toBe(true); expect(s.lettres[0].a).toBe('zoe@exemple.org'); expect(s.lettres[0].de).toBe('jeu@exemple.org'); expect(s.lettres[0].texte).toContain('Party Wipe'); expect(s.lettres[0].texte.split('text/html')[1]).not.toContain('<b>'); await s.close();
    expect(await c.envoie(oubli('yann@exemple.org', [['Yann', 'http://x']], 'en'), 'oubli')).toBe(false); expect(dit.join()).toContain('relais'); expect(dit.join()).not.toContain('yann');
  });
});
describe('statistiques', () => {
  const fin = (t: number, team: string[], killer: string, plus: object = {}) => ({ t, lvl: 3, gold: 5, kills: 40, bosses: 0, chests: 0, pity: 0, fresh: [], items: [], team, best: team[0], cause: 'x', killer, hero: team[0], ...plus });
  it('réservées à l’administrateur ; parties, responsables, héros, étapes et fluidité', async () => {
    const st = app.store, a = await new Client('Ismaël').signup(), b = await new Client('Joséphine').signup(), chef = new Client('Patronne'); st.create('Patronne', null, 'admin'); const { makeLink } = await import('../src/auth'); await chef.call('POST', `/api/link/${makeLink(st.db, st.byName('Patronne')!.id)}`, { pass: 'motdepasse-a-elle' });
    expect((await a.call('GET', '/api/admin/stats')).code).toBe(403); const av = await chef.call('GET', '/api/admin/stats?jours=7') as Stats;
    const joue = async (c: Client, s: number, r: ReturnType<typeof fin>) => { const run = st.startRun(c.id, true); st.db.prepare('UPDATE runs SET start=start-? WHERE id=?').run(s * 1000, run); expect((await c.call('POST', '/api/run', { run, r })).code).toBe(200); };
    await joue(a, 90, fin(90, ['mage', 'archere'], 'escargot', { bilan: [{ d: 900, s: 0, p: 2 }, { d: 300, s: 0, p: 1 }] })); await joue(a, 1200, fin(1200, ['mage'], 'dragon', { mal: 'nuit' })); await joue(b, 150, fin(150, ['chevalier'], 'escargot', { bilan: 'n’importe quoi' })); st.startRun(b.id, true); await joue({ ...chef, id: st.byName('Patronne')!.id, call: chef.call.bind(chef) } as Client, 60, fin(60, ['fee'], 'troll'));
    expect((await a.call('POST', '/api/mesure', { appareil: 'Android', ecran: '390x844@3', ips: 41.5, lent: .22, duree: 90 })).code).toBe(200); expect((await a.call('POST', '/api/mesure', { appareil: '<script>', ecran: '1x1', ips: 1, lent: 0, duree: 1 })).code).toBe(400);
    const s = await chef.call('GET', '/api/admin/stats?jours=7') as Stats; expect(s.parties).toBe(3); expect(s.joueurs).toBe(2); expect(s.med).toBe(150); expect(s.minutes[1]).toBe(1); expect(s.minutes[15]).toBe(1); expect(s.tueurs).toEqual([{ k: 'escargot', n: 2 }, { k: 'dragon', n: 1 }]); expect(s.heros[0]).toMatchObject({ k: 'mage', n: 2, med: 645, d: 600 }); expect(s.mals).toEqual([{ k: 'nuit', n: 1, med: 1200 }]); expect(s.jours).toHaveLength(1); expect(s.jours[0]).toMatchObject({ n: 3, u: 2 });
    expect(s.parcours.comptes).toBe(av.parcours.comptes); expect(s.parcours.fini).toBe(2); expect(s.appareils).toEqual([{ k: 'Android', n: 1, u: 1, ips: 41.5, lent: .22 }]); expect((await chef.call('GET', '/api/admin/stats?jours=0&moi=1')).parties).toBe(4);
  });
  it('médiane', () => { expect(mediane([])).toBe(0); expect(mediane([3, 1, 2])).toBe(2); expect(mediane([4, 1, 2, 3])).toBe(2.5); });
});
