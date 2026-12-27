// Une boîte aux lettres de poche : juste assez de SMTP pour recevoir une lettre pendant un essai, sans rien envoyer dehors.
import net from 'node:net';
export interface Recue { de: string; a: string; texte: string }
export class SMTPServer {
  readonly lettres: Recue[] = []; port = 0; private s = net.createServer((c) => {
    let de = '', a = '', corps: string[] | null = null, reste = ''; const dit = (t: string) => c.write(`${t}\r\n`); dit('220 poche'); c.on('error', () => c.destroy());
    c.on('data', (d) => { reste += d.toString('utf8'); for (let i = reste.indexOf('\r\n'); i >= 0; i = reste.indexOf('\r\n')) { const l = reste.slice(0, i); reste = reste.slice(i + 2); if (corps) { if (l === '.') { this.lettres.push({ de, a, texte: corps.join('\n') }); corps = null; dit('250 merci'); } else corps.push(l); continue; } const m = l.toUpperCase(), adr = /<(.*?)>/.exec(l)?.[1] ?? ''; if (m.startsWith('MAIL')) { de = adr; dit('250 ok'); } else if (m.startsWith('RCPT')) { a = adr; dit('250 ok'); } else if (m === 'DATA') { corps = []; dit('354 vas-y'); } else if (m === 'QUIT') { dit('221 salut'); c.end(); } else dit('250 ok'); } });
  });
  static async open(port = 0): Promise<SMTPServer> { const s = new SMTPServer(); await new Promise<void>((ok) => s.s.listen(port, '127.0.0.1', ok)); s.port = (s.s.address() as net.AddressInfo).port; return s; }
  close = () => new Promise<void>((ok) => this.s.close(() => ok()));
}
