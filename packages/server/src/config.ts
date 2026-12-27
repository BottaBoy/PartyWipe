// Réglages du serveur, lus dans l'environnement.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
/** Relais d'envoi des e-mails et adresse d'expédition. Sans eux, les messages restent en mémoire. */
export interface Poste { host: string; port: number; from: string }
export interface Config { port: number; data: string; url: string; secure: boolean; web: string | null; tries: number; mail: Poste | null }
export const loadConfig = (o: Partial<Config> = {}): Config => ({ port: Number(process.env.PORT ?? 8795), data: process.env.PW_DATA ?? path.join(ROOT, 'data'), url: (process.env.PUBLIC_URL ?? 'http://localhost:5174').replace(/\/$/, ''), secure: process.env.COOKIE_SECURE === 'true', web: process.env.PW_WEB ?? path.join(ROOT, 'packages/client/dist'), tries: 10, mail: process.env.MAIL_FROM ? { host: process.env.SMTP_HOST ?? '127.0.0.1', port: Number(process.env.SMTP_PORT ?? 25), from: process.env.MAIL_FROM } : null, ...o });
