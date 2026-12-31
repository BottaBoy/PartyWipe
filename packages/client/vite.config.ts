import fs from 'node:fs'; import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
/** La liste des fichiers du jeu, pour que l'appareil les garde tous et sache jouer sans réseau. Les musiques sont trop lourdes. */
const liste = (): Plugin => ({ name: 'liste', apply: 'build', writeBundle(o, l) { const f = Object.keys(l).filter((k) => /\.(js|css|woff2)$/.test(k)).map((k) => `/${k}`); fs.writeFileSync(path.join(o.dir!, 'fichiers.json'), JSON.stringify([...f.sort(), '/manifest.webmanifest', '/icone-192.png', '/'])); } });
export default defineConfig({ plugins: [liste()], server: { port: 5174, proxy: { '/api': 'http://127.0.0.1:8795', '/ws': { target: 'ws://127.0.0.1:8795', ws: true } } }, build: { target: 'es2022', sourcemap: 'hidden' /* pour lire une panne : tools/pile.mts */, chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: { pixi: ['pixi.js'] } } } } });
