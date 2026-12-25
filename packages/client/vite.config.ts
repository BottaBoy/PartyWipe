import { defineConfig } from 'vite';
export default defineConfig({ server: { port: 5174, proxy: { '/api': 'http://127.0.0.1:8795', '/ws': { target: 'ws://127.0.0.1:8795', ws: true } } }, build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: { pixi: ['pixi.js'] } } } } });
