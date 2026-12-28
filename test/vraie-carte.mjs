// Télécharge une vraie zone OpenFreeMap dans Chrome, coupe le réseau, et photographie la carte. À lancer à la main.
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
const s = await createServer({ server: { port: 4181 }, logLevel: 'error' }); await s.listen();
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', `--proxy-server=${process.env.HTTPS_PROXY ?? 'direct://'}`, '--proxy-bypass-list=localhost'] });
const p = await nav.newPage(); await p.setUserAgent((await nav.userAgent()) + ' SurvieHorsLigne/0.1');
await p.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
const att = (ms) => new Promise((r) => setTimeout(r, ms)), clic = async (q) => { await p.waitForSelector(q); await p.$eval(q, (e) => e.click()); await att(300); };
p.on('pageerror', (e) => console.log('ERREUR', e.message));
await p.evaluateOnNewDocument(() => { if (!localStorage['survie.vueCarte']) { localStorage['survie.vueCarte'] = JSON.stringify({ c: [-73.59, 45.505], z: 12.5 }); localStorage['survie.mode'] = '"bugout"'; } });
await p.goto('http://localhost:4181/#/carte'); await att(6000); await p.screenshot({ path: '/tmp/reel/1.png' });
await clic('[data-a=zones]'); await p.type('#zone input', 'Mont-Royal'); const t = Date.now(); await clic('#zone button');
await p.waitForFunction(() => /prête hors ligne|incomplète|impossible/.test(document.querySelector('#avis').textContent), { timeout: 60000 });
console.log(await p.$eval('#avis', (e) => e.textContent), (Date.now() - t) / 1000, 's', await p.$eval('.zones', (e) => e.innerText));
// Zone d'avant la 0.11, sans relief : le bouton l'ajoute.
await p.evaluate(() => new Promise((ok) => { const o = indexedDB.open('survie'); o.onsuccess = () => { const t = o.result.transaction(['zones', 'tuiles'], 'readwrite'), z = t.objectStore('zones'), q = z.getAll(); q.onsuccess = () => q.result.forEach((x) => { delete x.relief; z.put(x); }); t.objectStore('tuiles').delete(IDBKeyRange.bound('relief/', 'relief0')); t.oncomplete = ok; }; }));
await p.reload(); await att(3000); await clic('[data-a=zones]'); await clic('[data-a=relief]'); await att(5000); console.log(await p.$eval('#feuille', (e) => e.innerText)); await p.screenshot({ path: '/tmp/reel/5.png' });
const c = await p.createCDPSession(); await c.send('Network.enable');
await p.setRequestInterception(true); p.on('request', (r) => (/openfreemap|elevation-tiles/.test(r.url()) ? r.abort() : r.continue()));
await p.evaluateOnNewDocument(() => { Object.defineProperty(navigator, 'onLine', { get: () => false }); });
const vue = async (n, lon, lat, z, mode) => { await p.evaluate((v, m) => { localStorage['survie.vueCarte'] = v; localStorage['survie.mode'] = m; }, JSON.stringify({ c: [lon, lat], z }), JSON.stringify(mode)); await p.reload(); await att(4500); await p.screenshot({ path: `/tmp/reel/${n}.png` }); };
await vue(2, -73.59, 45.505, 14.5, 'bugout'); await vue(3, -73.59, 45.505, 13.5, 'panne'); await vue(4, -73.59, 45.505, 12.2, 'bugout');
await nav.close(); await s.close(); process.exit();
