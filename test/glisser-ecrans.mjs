// Menu de la carte : on le baisse et on le remonte du doigt, sans perdre ce qu'on a écrit. node test/glisser-ecrans.mjs [dossier]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
const out = process.argv[2] ?? '/tmp/shots'; mkdirSync(out, { recursive: true });
const s = await preview({ preview: { port: 4199 }, logLevel: 'error' }), url = 'http://localhost:4199/', att = (m) => new Promise((r) => setTimeout(r, m));
const nav = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=direct://'] });
const p = await nav.newPage(), erreurs = []; p.on('pageerror', (e) => erreurs.push(String(e)));
await p.setViewport({ width: 390, height: 800, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await nav.defaultBrowserContext().overridePermissions(url, ['geolocation']); await p.setGeolocation({ latitude: 45.3066, longitude: -73.2545, accuracy: 8 });
const verifier = (nom, ok, plus = '') => { console.log(ok ? 'ok   ' : 'ÉCHEC', nom, ok ? '' : plus); if (!ok) process.exitCode = 1; };
const clic = async (q) => { await p.waitForSelector(q, { timeout: 8000 }); await p.$eval(q, (e) => e.click()); await att(250); }, photo = (n) => p.screenshot({ path: `${out}/${n}.png` });
const cote = (q) => p.$eval(q, (e) => { const r = e.getBoundingClientRect(); return { haut: Math.round(r.top), h: Math.round(r.height), x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
const glisser = async (q, dy) => { const c = await cote(q), d = await p.touchscreen.touchStart(c.x, c.y); for (let i = 1; i <= 6; i++) { await d.move(c.x, c.y + (dy * i) / 6); await att(16); } await d.end(); await att(450); };
const toucher = async (q) => { const c = await cote(q); await p.touchscreen.tap(c.x, c.y); await att(450); };
try {
  await p.goto(url); await p.evaluate(() => localStorage.setItem('survie.vueCarte', JSON.stringify({ c: [-68.5, 48.4], z: 8 })));
  await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('survie'); r.onsuccess = () => { const t = r.result.transaction('points', 'readwrite'); t.objectStore('points').put({ id: 'e', nom: 'Essai', genre: 'autre', lat: 48.05, lon: -68.5, temps: 1 }); t.oncomplete = ok; }; }));
  await p.goto(url + '#/carte'); await p.reload(); await att(2000);
  const marque = () => p.evaluate(() => { const r = [...document.querySelectorAll('.marque')].find((m) => m.textContent === 'Essai').getBoundingClientRect(); return Math.round(r.bottom); });
  await p.evaluate(() => [...document.querySelectorAll('.marque')].find((m) => m.textContent === 'Essai').click()); await att(900); await photo('g1-point');
  const f1 = await cote('#feuille'); verifier('un point s’ouvre court : la moitié de l’écran au plus', f1.h <= 400, f1.h); verifier('le point reste visible au-dessus', (await marque()) < f1.haut, [await marque(), f1.haut]);
  const b = await p.$$eval('.y-aller a', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom].map(Math.round); })); verifier('boutons alignés, sans se toucher', b[0][2] === b[1][2] && b[0][3] === b[1][3] && b[1][0] - b[0][1] >= 6, JSON.stringify(b));
  await clic('#feuille summary'); await p.$eval('#point [name=nom]', (e) => { e.value = 'Essai changé'; });
  await p.$eval('#feuille', (e) => { e.scrollTop = 0; }); await glisser('.poignee', 260); const f2 = await cote('#feuille'); await photo('g2-basse'); verifier('glissée vers le bas : une petite barre', f2.h < 200, f2.h); verifier('le nom et « Y aller » restent', await p.$eval('#feuille h2', (e) => e.offsetHeight > 0) && await p.$eval('.y-aller', (e) => e.offsetHeight > 0));
  await glisser('#feuille h2', -120); verifier('glissée vers le haut : elle revient, avec ce qui était écrit', (await cote('#feuille')).h > 300 && await p.$eval('#point [name=nom]', (e) => e.value) === 'Essai changé');
  await toucher('.poignee'); verifier('un toucher sur la barre la baisse', (await cote('#feuille')).h < 200); await toucher('#feuille h2'); verifier('un toucher sur le nom la remonte', (await cote('#feuille')).h > 300);
  await glisser('#feuille h2', 25); verifier('un petit geste ne la baisse pas', (await cote('#feuille')).h > 300);
  await p.$eval('#feuille', (e) => { e.scrollTop = 200; }); const d0 = await p.$eval('#feuille', (e) => e.scrollTop); if (d0) { await glisser('#feuille .note', 60); verifier('une longue feuille défile avant de se baisser', !(await p.$('#feuille.basse'))); }
  await toucher('.poignee'); await clic('[data-a="fermer"]'); await clic('[data-a="zones"]'); verifier('la suivante s’ouvre remontée', !(await p.$('#feuille.basse'))); await glisser('.zones-tete', 200); verifier('les cartes hors ligne se baissent aussi', (await cote('#feuille')).h < 200, (await cote('#feuille')).h); await photo('g3-zones'); await clic('[data-a="fermer"]');
  await p.evaluate(() => { location.hash = '#/route'; }); await p.type('#ou-aller', 'rimou'); await p.waitForSelector('#ou-trouve a'); await clic('#ou-trouve a'); await p.waitForSelector('.route-choix button', { timeout: 30000 }); await att(700); await photo('g4-trajet');
  verifier('de loin, les ponts ne cachent pas le trajet', await p.$$eval('.marque.pont', (l) => l.length > 0 && l.every((e) => !e.offsetHeight))); const r1 = await cote('.route-panneau');
  await glisser('.route-tete h2', 220); const r2 = await cote('.route-panneau'); await photo('g5-trajet-bas'); verifier('le menu du trajet se baisse', r2.h < 190 && r2.h < r1.h / 2, `${r1.h} ${r2.h}`); verifier('« Partir » reste', await p.$eval('.partir', (e) => e.offsetHeight > 0));
  await toucher('.route-panneau .poignee'); verifier('et remonte', Math.abs((await cote('.route-panneau')).h - r1.h) < 4);
  await p.evaluate(() => { location.hash = '#/inventaire'; }); await att(400); await clic('[data-a="article"]'); verifier('ailleurs que sur la carte, rien ne change', !(await p.$('#feuille .poignee')));
} catch (e) { verifier(String(e), false); await photo('g-erreur'); }
verifier('aucune erreur', !erreurs.length, erreurs.join('\n')); await nav.close(); await s.close(); process.exit();
