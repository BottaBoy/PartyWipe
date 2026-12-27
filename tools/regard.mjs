// Regarde le jeu dans un vrai navigateur et fait des captures. Usage : node tools/regard.mjs URL DOSSIER [largeur hauteur]
import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const [url, out, W = 390, H = 844] = process.argv.slice(2), w = +W, ht = +H, tel = w < 700; fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--accept-lang=fr-FR', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: w, height: ht, deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: tel });
p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.log('[console]', m.type(), m.text().slice(0, 300)); }); p.on('pageerror', (e) => console.log('[erreur]', String(e.stack ?? e).slice(0, 600)));
const shot = async (n) => { await p.screenshot({ path: `${out}/${n}.png` }); console.log('capture', n); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const click = (t) => p.evaluate((t) => { const e = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(t) && !x.disabled); if (!e) return false; e.click(); return true; }, t).then((ok) => { if (!ok) console.log('BOUTON ABSENT', t); return ok; });
await p.goto(url, { waitUntil: 'networkidle0' }); await shot('01-entree');
const nom = 'Test' + Math.floor(Math.random() * 1e5); await p.type('#n', nom); await p.type('#p', 'motdepasse1'); await click('Rejoindre'); await wait(1200); await shot('02-salon');
await click('Lancer la partie'); await wait(500); await shot('03-regles'); await click('Suite'); await click('Suite'); await click('C’est parti'); await wait(2500); await shot('04-debut');
if (tel) { await p.touchscreen.touchStart(80, ht - 160); await p.touchscreen.touchMove(120, ht - 210); } else { await p.keyboard.down('KeyD'); }
await wait(6000); await shot('05-combat'); await wait(9000); await shot('06-combat');
for (let i = 0; i < 6; i++) { await wait(4000); if (await p.$('.upbtn')) break; } await shot('07-niveau');
if (tel) await p.touchscreen.touchEnd(); else await p.keyboard.up('KeyD');
if (await p.$('.upbtn')) { await p.evaluate(() => document.querySelector('.upbtn').click()); await wait(500); await shot('08-cartes'); await p.evaluate(() => document.querySelector('.card')?.click()); await wait(800); }
await p.evaluate(() => document.querySelector('.pausb')?.click()); await wait(500); await shot('09-pause');
fs.writeFileSync(`${out}/nom.txt`, nom); console.log(await p.evaluate(() => document.querySelector('.modal')?.innerText)); await b.close();
