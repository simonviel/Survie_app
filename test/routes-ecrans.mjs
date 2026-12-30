// Conduite simulée dans l'app construite, réseau coupé : destination, trajets, pont bloqué, virage manqué, route bloquée devant, arrivée. node test/routes-ecrans.mjs [dossier]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
const out = process.argv[2] ?? '/tmp/shots'; mkdirSync(out, { recursive: true });
const s = await preview({ preview: { port: 4185 }, logLevel: 'error' }), url = 'http://localhost:4185/';
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=direct://', '--autoplay-policy=no-user-gesture-required'] });
const p = await nav.newPage(), erreurs = [], att = (ms) => new Promise((r) => setTimeout(r, ms));
p.on('pageerror', (e) => erreurs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) erreurs.push(m.text()); });
await p.setViewport({ width: 390, height: 800, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await nav.defaultBrowserContext().overridePermissions(url, ['geolocation']);
const verifier = (nom, ok, plus = '') => { console.log(ok ? 'ok ' : 'ÉCHEC', nom, ok ? '' : plus); if (!ok) process.exitCode = 1; };
const texte = (q = 'body') => p.$eval(q, (e) => e.innerText).catch(() => ''), photo = (n) => p.screenshot({ path: `${out}/${n}.png` });
const clic = async (q) => { await p.waitForSelector(q, { timeout: 8000 }); await p.$eval(q, (e) => e.click()); await att(150); };
const attendre = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await att(100); } return false; };
// GPS et voix remplacés avant l'app : on dicte chaque relevé et on note chaque phrase.
await p.evaluateOnNewDocument(() => {
  window.__dits = []; let suivis = [], der = null, n = 0;
  const pos = (f) => ({ timestamp: Date.now(), coords: { latitude: f.lat, longitude: f.lon, accuracy: 8, heading: f.cap ?? null, speed: f.v ?? 0, altitude: null, altitudeAccuracy: null } });
  window.__gps = (f) => { der = f; for (const x of suivis) x.ok(pos(f)); };
  Object.defineProperty(navigator, 'geolocation', { value: { watchPosition: (ok) => { suivis.push({ id: ++n, ok }); if (der) setTimeout(() => ok(pos(der)), 5); return n; }, clearWatch: (id) => { suivis = suivis.filter((x) => x.id !== id); }, getCurrentPosition: (ok) => der && ok(pos(der)) } });
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'fr-CA', localService: true }], cancel() {}, speak: (u) => window.__dits.push(u.text) } });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } set voice(_) {} };
});
const gps = (f) => p.evaluate((x) => window.__gps(x), f), dits = () => p.evaluate(() => window.__dits);
const R = 111195, dist = (a, b) => Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * R;
const capDe = (a, b) => ((Math.atan2((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 180) / Math.PI + 360) % 360;
/** Points tous les `pas` mètres. */
const relever = (l, pas) => { const o = []; let reste = 0; for (let i = 1; i < l.length; i++) { const d = dist(l[i - 1], l[i]); for (; reste < d; reste += pas) { const k = reste / d; o.push({ lon: l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, lat: l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k, cap: capDe(l[i - 1], l[i]), v: pas }); } reste -= d; } o.push({ lon: l.at(-1)[0], lat: l.at(-1)[1], v: 0 }); return o; };
/** La ligne du trajet choisi, lue sur la carte. */
const ligne = () => p.evaluate(() => window.__routes.find((r) => r.choisie).ligne);
try {
  await p.goto(url, { waitUntil: 'load' }); await att(300);
  await gps({ lat: 45.3066, lon: -73.2545 });
  // Mode avion : le service worker ne sert pas ici, donc on précharge les fichiers de route comme l'app installée les a.
  await p.evaluate(() => { location.hash = '#/route'; }); await p.waitForSelector('#ou-aller');
  await p.evaluate(async () => { const f = window.fetch, c = {}; for (const n of ['routes-qc.bin', 'sentiers-qc.bin', 'lieux-qc.json']) c[n] = await (await f(n)).arrayBuffer(); window.fetch = (u, ...a) => (c[u] ? Promise.resolve(new Response(c[u].slice(0))) : f(u, ...a)); });
  await p.evaluate(() => { location.hash = '#/carte'; }); await att(1200); await p.evaluate(() => { location.hash = '#/route'; }); await p.waitForSelector('#ou-aller');
  await p.type('#ou-aller', 'rimou'); await attendre(async () => /Rimouski/.test(await texte('#ou-trouve')));
  verifier('Rimouski trouvé en tapant', /^Rimouski/.test(await texte('#ou-trouve')), await texte('#ou-trouve')); await photo('r1-destination');
  await clic('#ou-trouve a'); await attendre(async () => !!(await p.$('.route-choix button')));
  const n1 = (await p.$$('.route-choix button')).length; verifier('plusieurs trajets', n1 >= 3, n1); verifier('aucune autoroute', /Aucune autoroute/.test(await texte('#route')));
  await attendre(async () => /en chemin|Passe par/.test(await texte('#route'))); verifier('aucune ville en chemin', /Aucune ville en chemin/.test(await texte('#route')), await texte('#route'));
  await p.$$eval('.route-choix button', (l) => l.at(-1).click()); await att(300); console.log('   dernier :', (await texte('#route')).match(/.*(en chemin|Passe par).*/)?.[0]); await clic('.route-choix button');
  await att(800); await photo('r2-trajets');
  await p.setOfflineMode(true); console.log('--- réseau coupé');
  const avant = await ligne();
  await clic('.marque.pont'); verifier('pont : on demande avant de bloquer', /Pont, \d+ m/.test(await texte('#feuille')), await texte('#feuille')); await photo('r3-pont');
  await clic('[data-a="route-bloquer-oui"]'); await attendre(async () => !!(await p.$('.route-choix button')) && !!(await p.$('.marque.bloque')));
  verifier('autre chemin après un pont bloqué', JSON.stringify(await ligne()) !== JSON.stringify(avant)); await att(400); await photo('r4-bloque');
  await clic('[data-a="route-garder"]'); verifier('trajets gardés', /Gardé/.test(await texte('#route')));
  await clic('[data-a="route-etapes"]'); verifier('étapes', (await p.$$('.route-liste li')).length > 50); await photo('r5-etapes'); await clic('[data-a="fermer"]');
  // Une vraie conduite, plus courte.
  await p.evaluate(() => { location.hash = '#/carte/route/45.41330,-72.99910/Rougemont'; }); await attendre(async () => /Rougemont/.test(await texte('#route')) && !!(await p.$('.route-choix button')));
  let l = await ligne(); await clic('[data-a="route-partir"]'); await attendre(async () => !!(await p.$('.guide-haut')));
  let pts = relever(l, 22), i = 0;
  for (; i < 90; i++) { await gps(pts[i]); await att(12); }
  await att(1200); await photo('r6-guidage'); verifier('dit où tourner', (await dits()).some((t) => /^(Dans|Tourne).*(gauche|droite)/.test(t)), JSON.stringify(await dits()));
  // Manquer un virage : filer tout droit 400 m.
  const coin = pts.findIndex((q, j) => j > i + 60 && pts[j + 1] && Math.abs(((q.cap - pts[j + 1].cap + 540) % 360) - 180) > 60);
  for (; i <= coin; i++) { await gps(pts[i]); await att(6); }
  const c = pts[coin], t0 = (await dits()).length; let trouve = false;
  for (let k = 1; k < 30 && !trouve; k++) { const m = (k * 15) / R; await gps({ lat: c.lat + m * Math.cos((c.cap * Math.PI) / 180), lon: c.lon + (m * Math.sin((c.cap * Math.PI) / 180)) / Math.cos((c.lat * Math.PI) / 180), cap: c.cap, v: 15 }); await att(150); trouve = (await dits()).slice(t0).includes('Nouveau trajet.'); }
  verifier('virage manqué : nouveau trajet', trouve, JSON.stringify((await dits()).slice(t0)));
  await att(300); l = await ligne(); pts = relever(l, 22);
  for (i = 0; i < 60; i++) { await gps(pts[i]); await att(10); }
  await att(8200); const t1 = (await dits()).length, vieux = JSON.stringify(await ligne());
  await clic('[data-a="route-devant"]'); await attendre(async () => (await dits()).slice(t1).some((t) => /Nouveau trajet|Aucun autre/.test(t)));
  verifier('bloqué devant : nouveau trajet', (await dits()).slice(t1).includes('Nouveau trajet.') && JSON.stringify(await ligne()) !== vieux, JSON.stringify((await dits()).slice(t1))); await att(1200); await photo('r7-bloque-devant');
  { const n = await ligne(), a = Math.atan2((n[1][0] - n[0][0]) * 0.7, n[1][1] - n[0][1]) * 180 / Math.PI, derriere = Math.abs(((a - pts[59].cap + 540) % 360) - 180) > 90; verifier(`demi-tour annoncé seulement s'il le faut (${derriere ? 'il le faut' : 'inutile ici'})`, /Demi-tour/.test(await texte('#route-haut')) === derriere && (await dits()).slice(t1).some((t) => /^Fais demi-tour/.test(t)) === derriere, await texte('#route-haut')); }
  verifier('on peut annuler', /Annuler/.test(await texte('#route')));
  // Aller voir une fiche ne coupe pas le guidage.
  await p.evaluate(() => { location.hash = '#/guide/hemorragie'; }); await att(300); l = await p.evaluate(() => window.__routes.find((r) => r.choisie).ligne); pts = relever(l, 22);
  for (i = 0; i < 20; i++) { await gps(pts[i]); await att(10); }
  await p.evaluate(() => { location.hash = '#/carte'; }); await attendre(async () => !!(await p.$('.guide-haut'))); verifier('le guidage continue pendant une fiche', /restent/.test(await texte('#route')));
  for (; i < pts.length; i++) { await gps(pts[i]); await att(5); }
  await attendre(async () => /Destination atteinte/.test(await texte('#route-haut'))); verifier('arrivée', (await dits()).includes('Destination atteinte.'), JSON.stringify((await dits()).slice(-6))); await photo('r8-arrivee');
  await clic('[data-a="route-stop"]'); await att(400); verifier('retour au choix, trajet gardé offert', /Trajets gardés[\s\S]*Rimouski/.test(await texte('#vue')));
  await clic('#ou-reste a[href*="garde"]'); await attendre(async () => !!(await p.$('.route-choix button'))); verifier('trajet gardé rouvert sans calcul ni réseau', /Gardé/.test(await texte('#route')));
  // À pied et à vélo, toujours sans réseau.
  await gps({ lat: 45.3066, lon: -73.2545 }); const debut = (await dits()).length;
  await p.evaluate(() => { location.hash = '#/route/pied'; }); await attendre(async () => !!(await p.$('.route-modes [data-v="pied"][aria-pressed="true"]'))); verifier('choix du mode', /À pied[\s\S]*À vélo[\s\S]*En auto/.test(await texte('#vue'))); await photo('r9-modes');
  await p.evaluate(() => { location.hash = '#/carte/route/45.44960,-73.28700/Chambly'; }); const chemin = async () => { await attendre(async () => !!(await p.$('.route-choix button'))); return { t: await texte('#route'), l: await ligne() }; };
  const aPied = await chemin(); verifier('à pied : par les sentiers', /de sentiers et de pistes/.test(aPied.t) && /Loin des autos/.test(aPied.t), aPied.t); await att(800); await photo('r10-pied');
  await clic('.route-tete [data-v="velo"]'); const aVelo = await chemin(); verifier('à vélo : un autre temps', aVelo.t !== aPied.t && await p.$('.route-tete [data-v="velo"][aria-pressed="true"]') !== null, aVelo.t);
  await clic('.route-tete [data-v="auto"]'); verifier('en auto : retour aux petites routes', /Petites routes/.test((await chemin()).t));
  await p.evaluate(() => { location.hash = '#/route'; }); await att(200); await clic('[data-a="route-mode"][data-v="pied"]'); await p.evaluate(() => { location.hash = '#/carte/route/45.31000,-73.23300/Iberville'; }); await chemin();
  pts = relever(await ligne(), 8).map((q) => ({ ...q, v: q.v && 1.4 })); await clic('[data-a="route-partir"]'); await attendre(async () => !!(await p.$('.guide-haut')));
  for (i = 0; i < pts.length; i++) { await gps(pts[i]); await att(4); if (i === 90) { await att(1000); await photo('r11-guidage-pied'); } }
  await attendre(async () => /Destination atteinte/.test(await texte('#route-haut'))); verifier('à pied : guidé jusqu’au bout', (await dits()).slice(debut).includes('Destination atteinte.'), JSON.stringify((await dits()).slice(debut)));
  const large = await p.evaluate(() => document.documentElement.scrollWidth); verifier('rien ne dépasse', large <= 390, large);
  verifier('aucune erreur', !erreurs.length, erreurs.join('\n'));
  console.log((await dits()).slice(0, 14).join('\n'));
} catch (e) { console.error(e); await photo('r-erreur'); console.log(erreurs); process.exitCode = 1; } finally { await nav.close(); await s.close(); }
