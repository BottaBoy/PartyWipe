// Le courrier du jeu : confirmer une adresse, refaire un mot de passe. Sans relais configuré, les messages restent en mémoire (développement, tests).
import nodemailer, { type Transporter } from 'nodemailer';
import type { Poste } from './config';
import { sha, type Db } from './db';
export type Langue = 'fr' | 'en' | 'de';
export type Sorte = 'adresse' | 'oubli';
export interface Lettre { to: string; subject: string; text: string; html: string }
/** Au plus trois lettres de chaque sorte par heure à une même adresse, et deux cents par jour en tout : le jeu ne sert pas à inonder quelqu'un */
const PAR_HEURE = 3, PAR_JOUR = 200;
export class Courrier {
  readonly boite: Lettre[] = []; private t: Transporter | null;
  constructor(private db: Db, private p: Poste | null, private rate: (m: string) => void) { this.t = p ? nodemailer.createTransport({ host: p.host, port: p.port, secure: p.port === 465, ignoreTLS: p.host === '127.0.0.1' || p.host === 'localhost', connectionTimeout: 8000, socketTimeout: 12000 }) : null; }
  private cle = (to: string, sorte: Sorte) => sha(`${sorte} ${to}`);
  peut(to: string, sorte: Sorte): boolean { const n = Date.now(), compte = (sql: string, ...a: unknown[]) => (this.db.prepare(sql).get(...a) as { n: number }).n; return compte('SELECT count(*) n FROM envois WHERE cle=? AND at>?', this.cle(to, sorte), n - 36e5) < PAR_HEURE && compte('SELECT count(*) n FROM envois WHERE at>?', n - 864e5) < PAR_JOUR; }
  /** Faux : trop de lettres, ou relais en panne. L'adresse n'est jamais écrite dans le journal. */
  async envoie(l: Lettre, sorte: Sorte): Promise<boolean> {
    if (!this.peut(l.to, sorte)) { this.rate('courrier : trop de lettres, envoi refusé'); return false; } this.db.prepare('INSERT INTO envois VALUES(?,?)').run(this.cle(l.to, sorte), Date.now());
    if (!this.t) { this.boite.push(l); if (this.boite.length > 50) this.boite.shift(); return true; }
    try { await this.t.sendMail({ from: { name: 'Party Wipe', address: this.p!.from }, headers: { 'Auto-Submitted': 'auto-generated' }, ...l }); return true; } catch (e) { this.rate(`courrier : le relais a refusé (${(e as { code?: string }).code ?? 'erreur'})`); return false; }
  }
  menage = () => this.db.prepare('DELETE FROM envois WHERE at<?').run(Date.now() - 864e5);
}
const insec = (s: string) => s.replace(/ ([!?:;»])/g, '\u00a0$1');
const net = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Titre, phrases, boutons : la même lettre en texte et en page */
function lettre(to: string, subject: string, titre: string, avant: string[], liens: [string, string][], apres: string[]): Lettre {
  titre = insec(titre); avant = avant.map(insec); apres = apres.map(insec);
  const p = (t: string) => `<p style="margin:0 0 14px;font:17px/1.5 Georgia,serif;color:#3A2010">${net(t)}</p>`;
  return { to, subject, text: [titre, '', ...avant, '', ...liens.flatMap(([n, u]) => [n, u, '']), ...apres, '', 'Party Wipe'].join('\n'),
    html: `<!doctype html><html><body style="margin:0;padding:24px 12px;background:#F1E0B8"><div style="max-width:480px;margin:0 auto;background:#FBF3DF;border:3px solid #3A2010;border-radius:12px;padding:24px 22px"><h1 style="margin:0 0 16px;font:700 26px/1.15 Georgia,serif;color:#A32815">${net(titre)}</h1>${avant.map(p).join('')}${liens.map(([n, u]) => `<p style="margin:0 0 14px"><a href="${net(u)}" style="display:inline-block;background:#A32815;color:#FFF6DC;text-decoration:none;font:700 18px/1.2 Georgia,serif;border:2px solid #3A2010;border-radius:10px;padding:13px 20px">${net(n)}</a></p>`).join('')}${apres.map(p).join('')}</div></body></html>` };
}
export const confirme = (to: string, nom: string, url: string, l: Langue): Lettre => l === 'de'
  ? lettre(to, 'Bestätige deine Adresse', `Hallo ${nom}!`, ['Die Brieftaube will sicher sein, dass diese Adresse wirklich dir gehört. Wir brauchen sie nur, falls du dein Passwort vergisst.'], [['Adresse bestätigen', url]], ['Der Link gilt drei Tage. Du hast das gar nicht verlangt? Dann tu nichts: Die Taube kommt darüber hinweg.'])
  : l === 'en'
  ? lettre(to, 'Confirm your address', `Hello ${nom}!`, ['A carrier pigeon needs to know this address is really yours. It will only be used if you forget your password.'], [['Confirm my address', url]], ['The link works for three days. If you never asked for this, do nothing: the pigeon will get over it.'])
  : lettre(to, 'Confirme ton adresse', `Bonjour ${nom} !`, ['Le pigeon voyageur veut être sûr que cette adresse est bien la tienne. Elle ne servira que si tu oublies ton mot de passe.'], [['Confirmer mon adresse', url]], ['Le lien marche pendant trois jours. Si tu n’as rien demandé, ne fais rien : le pigeon s’en remettra.']);
export const oubli = (to: string, liens: [string, string][], l: Langue): Lettre => l === 'de'
  ? lettre(to, 'Wähle ein neues Passwort', 'Passwort vergessen', [liens.length > 1 ? 'Mehrere Konten benutzen diese Adresse. Nimm deins und wähle dann ein neues Passwort.' : `Konto: ${liens[0][0]}. Wähle ein neues Passwort, und die Schnecke erfährt nichts davon.`], liens.map(([n, u]) => [liens.length > 1 ? `Passwort für ${n}` : 'Neues Passwort wählen', u]), ['Der Link gilt eine Stunde und nur einmal. Du hast das gar nicht verlangt? Dann tu nichts: Dein Passwort ist noch dasselbe.'])
  : l === 'en'
  ? lettre(to, 'Choose a new password', 'Forgotten password', [liens.length > 1 ? 'Several accounts use this address. Pick yours, then choose a new password.' : `Account: ${liens[0][0]}. Choose a new password, and the snail will never know.`], liens.map(([n, u]) => [liens.length > 1 ? `Password for ${n}` : 'Choose a new password', u]), ['The link works for one hour, only once. If you never asked for this, do nothing: your password has not changed.'])
  : lettre(to, 'Choisis un nouveau mot de passe', 'Mot de passe oublié', [liens.length > 1 ? 'Plusieurs comptes utilisent cette adresse. Prends le tien, puis choisis un nouveau mot de passe.' : `Compte : ${liens[0][0]}. Choisis un nouveau mot de passe, et l’escargot n’en saura rien.`], liens.map(([n, u]) => [liens.length > 1 ? `Mot de passe de ${n}` : 'Choisir un nouveau mot de passe', u]), ['Le lien marche pendant une heure, une seule fois. Si tu n’as rien demandé, ne fais rien : ton mot de passe n’a pas changé.']);
