// Version web comme sur un iPhone, servie sous /Survie_app/ : installation, vrai hors-ligne (serveur arrêté), mise à jour.
// Chrome imite l'écran et l'absence de Bluetooth, pas Safari lui-même.
import puppeteer from 'puppeteer-core';
import { createServer } from 'node:http';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[2] ?? '/tmp/shots', site = mkdtempSync(join(tmpdir(), 'web-'));
cpSync('dist', site, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', wasm: 'application/wasm', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const servir = () => new Promise((ok) => {
  const s = createServer((q, r) => {
    const c = new URL(q.url, 'http://x').pathname;
    if (!c.startsWith('/Survie_app/')) { r.writeHead(404).end(); return; }
    const f = c.slice(12) || 'index.html';
    let d; try { d = readFileSync(join(site, f)); } catch { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] ?? 'text/plain' }).end(d);
  }).listen(4183, () => ok(s));
});
const arreter = (s) => new Promise((ok) => { s.close(ok); s.closeAllConnections(); });
let s = await servir();
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=direct://'] });
const U = 'http://localhost:4183/Survie_app/', PHRASE = 'tasse orange nuage vélo', erreurs = [], partages = [];
const att = (ms) => new Promise((r) => setTimeout(r, ms));
const verifier = (nom, ok) => { console.log(ok ? 'ok ' : 'ÉCHEC', nom); if (!ok) process.exitCode = 1; };
await nav.defaultBrowserContext().overridePermissions('http://localhost:4183', ['geolocation']);
const ouvrir = async (icone) => {
  const p = await nav.newPage();
  p.on('pageerror', (e) => erreurs.push(String(e)));
  await p.setUserAgent({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await p.setGeolocation({ latitude: 45.5017, longitude: -73.5673, accuracy: 8 });
  await p.exposeFunction('partage', (x) => { partages.push(x); });
  await p.evaluateOnNewDocument((i) => {
    delete Navigator.prototype.bluetooth;
    if (i) Object.defineProperty(navigator, 'standalone', { value: true });
    navigator.canShare = () => true;
    navigator.share = async (d) => { await window.partage(d.text ?? `${d.files[0].name}|${(await d.files[0].text()).length}`); };
  }, icone);
  return p;
};
const texte = (p) => p.evaluate(() => document.body.innerText);
const va = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await att(350); };
const clic = async (p, sel) => { await p.waitForSelector(sel, { timeout: 8000 }); await p.$eval(sel, (e) => e.click()); await att(300); };
const photo = (p, n) => p.screenshot({ path: `${out}/web-${n}.png` });
try {
  let p = await ouvrir(false);
  await p.goto(U); await att(600);
  verifier('Safari : étapes pour l’écran d’accueil', /Mets l’app sur ton écran d’accueil/.test(await texte(p))); await photo(p, 'safari'); await p.close();

  p = await ouvrir(true); await p.goto(U);
  await p.waitForFunction(() => document.querySelector('.situation') && !/se garde sur ce téléphone/.test(document.body.innerText), { timeout: 15000 }); await photo(p, 'accueil');
  await va(p, '#/listes/preparation'); await p.waitForFunction(() => /App gardée sur ce téléphone/.test(document.body.innerText), { timeout: 15000 });
  verifier('app gardée, sans rappel d’installation ni jumelage', !/Mets l’app sur|Jumeler/.test(await texte(p)));
  await va(p, '#/messages'); verifier('messages : bitchat et MeshCore proposés', /bitchat[\s\S]*MeshCore/.test(await texte(p)) && !/Jumeler/.test(await texte(p))); await photo(p, 'messages');
  await va(p, '#/guides'); verifier('livres Kiwix cachés', !/Livres pour/.test(await texte(p)));
  await va(p, '#/coffre'); await p.type('[name=phrase]', PHRASE); await p.type('[name=encore]', PHRASE); await clic(p, '#coffre-creer button');
  await clic(p, '[data-a="coffre-note"]'); await p.type('#piece-note [name=nom]', 'Essai'); await p.type('#piece-note [name=t]', 'faux numéro 123'); await clic(p, '#piece-note button'); await att(300);
  await clic(p, '[data-a="coffre-sauver"]'); await att(500);
  verifier('copie du coffre par le partage', partages.some((x) => /^survie-.*\.coffre\|\d{3,}/.test(x)) && /Dernière copie/.test(await texte(p)));
  await p.close();

  // Le serveur est vraiment arrêté : tout doit venir de l'appareil.
  await arreter(s);
  p = await ouvrir(true); await p.goto(U); await att(800);
  verifier('hors ligne : l’app démarre', /Où en es-tu/.test(await texte(p)));
  await va(p, '#/guide/etouffement'); verifier('hors ligne : guide illustré', (await p.$$('.dessin')).length > 2);
  await va(p, '#/carte'); await clic(p, '[data-a="centrer"]'); await att(2500);
  verifier('serveur arrêté : carte et position', !!(await p.$('#carte canvas')) && /45[.,]50/.test(await texte(p))); await photo(p, 'carte');
  await clic(p, '[data-a="envoyer-position"]'); verifier('position partagée', partages.some((x) => /45\.50/.test(x)));
  await clic(p, '[data-a="point-ici"]'); await p.type('#point input[name=nom]', 'Chalet'); await clic(p, '#point button.principal');
  await va(p, '#/'); await clic(p, '[data-v="bugout"]'); await clic(p, '[data-a="depart-partir"]'); await att(300);
  verifier('itinéraire calculé dans l’app', !!(await p.$('a[href^="#/carte/route/45.50"]'))); await photo(p, 'bugout');
  await va(p, '#/coffre'); await p.type('[name=phrase]', PHRASE); await clic(p, '#coffre-ouvrir button'); await att(1500);
  verifier('hors ligne : coffre rouvert', /Essai/.test(await texte(p)));
  verifier('aucun débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  // Nouvelle version : empreinte changée, puis retour du réseau.
  await va(p, '#/preparation');
  writeFileSync(join(site, 'sw.js'), readFileSync(join(site, 'sw.js'), 'utf8').replace(/VERSION = '\w+'/, "VERSION = 'nouvelle'"));
  s = await servir();
  await clic(p, '[data-a="chercher-maj"]');
  await p.waitForSelector('[data-a="maj"]', { timeout: 15000 }); verifier('nouvelle version offerte', true); await photo(p, 'maj');
  await Promise.all([p.waitForNavigation({ timeout: 10000 }), p.$eval('[data-a="maj"]', (e) => e.click())]); await att(800); await va(p, '#/bugout');
  verifier('nouvelle version en place, ancienne remplacée, données gardées', JSON.stringify(await p.evaluate(() => caches.keys())) === '["survie-nouvelle"]' && /Chalet/.test(await texte(p)));
} catch (e) { console.log('ÉCHEC', e.message); process.exitCode = 1; }
console.log('erreurs JS :', erreurs.length ? erreurs : 'aucune');
await nav.close(); await arreter(s).catch(() => {}); process.exit();
