import { buildApp } from './app';
import { loadConfig } from './config';
const conf = loadConfig(), app = await buildApp(conf, true);
await app.listen({ host: '127.0.0.1', port: conf.port }); console.log(`Party Wipe écoute sur 127.0.0.1:${conf.port}`);
let off = false; for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => { if (off) return; off = true; app.hub.save(); void Promise.race([app.close(), new Promise((r) => setTimeout(r, 3000))]).finally(() => process.exit(0)); });
