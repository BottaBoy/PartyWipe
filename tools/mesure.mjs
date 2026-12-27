// Temps de calcul par image, partie lancée. Usage : node tools/mesure.mjs URL LIEN_ADMIN|- [minute] [lent ×]
import puppeteer from 'puppeteer-core';
const [url, lien, minute = '0', lent = '1'] = process.argv.slice(2), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--accept-lang=fr-FR', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 }); p.on('pageerror', (e) => console.log('[erreur]', String(e.stack).slice(0, 500)));
const click = (t) => p.evaluate((t) => { const e = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(t) && !x.disabled); e?.click(); return !!e; }, t);
await p.goto(url, { waitUntil: 'networkidle0' }); await p.type('#n', 'Mes' + Math.floor(Math.random() * 1e6)); await p.type('#p', 'motdepasse1'); await click('Rejoindre'); await wait(1000);
await p.evaluate(() => fetch('/api/settings', { method: 'POST', headers: { 'content-type': 'application/json', 'x-party-wipe': '1' }, body: '{"seen":true}' })); await p.reload({ waitUntil: 'networkidle0' }); await wait(500);
await click('Lancer la partie'); await wait(3000);
const c = await p.createCDPSession(); await c.send('Emulation.setCPUThrottlingRate', { rate: +lent }); await c.send('Profiler.enable'); await c.send('Profiler.start');
await p.evaluate(() => { window.__n = 0; const f = () => { window.__n++; requestAnimationFrame(f); }; f(); }); const m0 = await p.metrics(); await wait(8000); const m1 = await p.metrics(), n = await p.evaluate(() => window.__n), { profile } = await c.send('Profiler.stop');
console.log(`images/s ${(n / 8).toFixed(1)} · script ${((m1.ScriptDuration - m0.ScriptDuration) / n * 1000).toFixed(2)} ms/image · mise en page ${((m1.LayoutDuration + m1.RecalcStyleDuration - m0.LayoutDuration - m0.RecalcStyleDuration) / n * 1000).toFixed(2)} ms/image`);
const self = new Map(), dt = profile.timeDeltas, id = new Map(profile.nodes.map((x) => [x.id, x])); profile.samples.forEach((s, i) => { const f = id.get(s).callFrame, k = `${f.functionName || '?'} ${f.url.split('/').pop()}:${f.lineNumber}:${f.columnNumber}`; self.set(k, (self.get(k) ?? 0) + dt[i] / 1000); });
console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${(v / n).toFixed(2)} ms/image ${k}`).join('\n')); await b.close();
