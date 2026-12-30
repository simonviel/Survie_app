// « Ajouter le relief » et « Ajouter les maisons » : jamais un toucher sans réaction. node test/zones-ecrans.mjs
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';
const s = await preview({ preview: { port: 4196 }, logLevel: 'error' }), att = (m) => new Promise((r) => setTimeout(r, m));
const n = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
let rate = 0; const verifier = (nom, ok) => { console.log(ok ? 'ok   ' : 'ÉCHEC', nom); if (!ok) rate++; };
/** source : 'muette' (ne répond jamais) ou 'refus'. Deux zones, la première avec des morceaux de carte manquants. */
async function ouvrir(source, wifi) {
  const p = await (await n.createBrowserContext()).newPage(); await p.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true }); await p.setRequestInterception(true);
  p.on('request', async (r) => {
    const u = r.url(), headers = { 'access-control-allow-origin': '*' }; if (/localhost|^data|^blob/.test(u)) return r.continue();
    if (/overturemaps/.test(u)) return source === 'refus' ? r.abort() : undefined;
    if (/\/planet$/.test(u)) return r.respond({ headers, contentType: 'application/json', body: JSON.stringify({ tiles: ['https://tiles.openfreemap.org/v/{z}/{x}/{y}.pbf'] }) });
    await att(40); return r.respond({ headers, body: 'x' });
  });
  if (wifi) await p.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'connection', { value: { type: 'wifi' } }));
  await p.goto('http://localhost:4196/#/carte'); await att(1200);
  await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('survie'); r.onsuccess = () => { const t = r.result.transaction('zones', 'readwrite'), o = t.objectStore('zones'); [['a', 'Maison', -73.2], ['b', 'Chalet', -73.0]].forEach(([id, nom, x], i) => o.put({ id, nom, bbox: [x, 45.3, x + 0.04, 45.33], zoom: 14, octets: 1e6, manquantes: i ? 0 : 3, date: 1 })); t.oncomplete = ok; }; }));
  await p.reload(); await att(2000); await p.$eval('[data-a=zones]', (e) => e.click());
  return { p, texte: () => p.$eval('#feuille', (e) => e.innerText), clic: (q) => p.$eval(q, (e) => e.click()) };
}
const wifi = (async () => {
  const { p, texte } = await ouvrir('muette', true); verifier('les deux boutons au départ', !!(await p.$('[data-a=maisons]')) && !!(await p.$('[data-a=relief]')));
  await att(8500); verifier('le téléchargement parti seul en Wi-Fi se voit, sans bouton mort', /Maisons, Maison/.test(await texte()) && !(await p.$('[data-a=maisons]')) && !!(await p.$('[data-a=stop-dl]')));
})();
const donnees = (async () => {
  const { p, texte, clic } = await ouvrir('refus', false);
  await clic('[data-a=relief]'); await att(50); verifier('réaction immédiate au toucher', /Relief, Maison[\s\S]*Ensuite : 1 autre/.test(await texte()) && !!(await p.$('#feuille progress')));
  verifier('l’avancement est visible sans défiler', await p.$eval('#feuille', (e) => e.scrollTop === 0));
  await p.waitForSelector('#bilan-dl', { timeout: 15000 }); verifier('le relief est ajouté à toutes les zones, même incomplètes', /Prêt hors ligne : Relief, Maison; Relief, Chalet\./.test(await texte()) && !(await p.$('[data-a=relief]')));
  await clic('[data-a=maisons]'); await p.waitForFunction(() => /Maisons, Chalet : \d+/.test(document.querySelector('#bilan-dl')?.textContent), { timeout: 15000 });
  verifier('un échec dit pourquoi, pour chaque zone', /Maisons, Maison : \d+ morceaux manquent\. Le serveur est injoignable/.test(await texte())); verifier('et le bouton reste pour réessayer', !!(await p.$('[data-a=maisons]')));
})();
await Promise.all([wifi, donnees]).catch((e) => verifier(String(e), false));
await n.close(); await s.close(); process.exit(rate ? 1 : 0);
