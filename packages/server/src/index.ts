import { buildApp } from './app';
import { loadConfig } from './config';
const conf = loadConfig(), app = await buildApp(conf, true);
await app.listen({ host: conf.ecoute, port: conf.port }); console.log(`Party Wipe écoute sur ${conf.ecoute}:${conf.port}. Les parties à plusieurs se calculent ${conf.calcul === 'joueurs' ? 'chez les joueurs' : 'ici'}.`);
let off = false; for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => { if (off) return; off = true; app.hub.save(); void Promise.race([app.close(), new Promise((r) => setTimeout(r, 3000))]).finally(() => process.exit(0)); });
