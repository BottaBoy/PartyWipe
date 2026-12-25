// Copie sûre de la base pendant que le jeu tourne, contrôlée avant d'être gardée. Restaurer : arrêter le service, copier le fichier à la place de party-wipe.db, relancer.
import Database from 'better-sqlite3'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
process.umask(0o077); const dir = path.join(os.homedir(), 'backups/partywipe'), f = path.join(dir, `party-wipe-${new Date().toLocaleDateString('sv')}.db`), tmp = `${f}.tmp`; fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fs.rmSync(tmp, { force: true });
const db = new Database(path.join(process.env.PW_DATA, 'party-wipe.db'), { readonly: true }); await db.backup(tmp); db.close();
const c = new Database(tmp); c.pragma('journal_mode = DELETE'); if (c.pragma('integrity_check', { simple: true }) !== 'ok') throw new Error('copie illisible, la précédente est gardée'); const n = c.prepare('SELECT count(*) n FROM users').get().n; c.close(); fs.renameSync(tmp, f);
for (const x of fs.readdirSync(dir)) if (/^party-wipe-\d{4}-\d\d-\d\d\.db$/.test(x) && Date.now() - fs.statSync(path.join(dir, x)).mtimeMs > 14 * 864e5) fs.rmSync(path.join(dir, x));
console.log(`sauvegarde : ${f}, ${n} joueurs, ${fs.statSync(f).size} octets`);
