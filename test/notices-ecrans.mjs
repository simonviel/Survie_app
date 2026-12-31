// Guides d'utilisation : du modèle écrit au guide lu sans réseau. Android est imité; le « téléchargement » rend test/fixtures/faux-guide.pdf. node test/notices-ecrans.mjs dossier
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
import { preview } from 'vite';
const out = process.argv[2] ?? '/tmp/shots', faux = readFileSync('test/fixtures/faux-guide.pdf');
await preview({ preview: { port: 4187 }, logLevel: 'error' });
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--proxy-server=direct://'] }), p = await nav.newPage(), erreurs = [];
const att = (m) => new Promise((r) => setTimeout(r, m)), verifier = (n, ok) => { console.log(ok ? 'ok ' : 'ÉCHEC', n); if (!ok) process.exitCode = 1; };
p.on('pageerror', (e) => { if (!/not implemented on android/.test(e.message)) erreurs.push(e.message); });
await p.setViewport({ width: 390, height: 800 });
await p.setRequestInterception(true);
const dehors = [];
p.on('request', (r) => { if (!/^(http:\/\/localhost:4187|data:|blob:)/.test(r.url()) || /_capacitor_file_/.test(r.url())) dehors.push(r.url()); return /\/_capacitor_file_/.test(r.url()) ? r.respond({ status: 200, contentType: 'application/pdf', body: faux }) : r.continue(); });
await p.evaluateOnNewDocument(() => {
  window.androidBridge = { postMessage() {} }; window.appels = [];
  window.Capacitor = { convertFileSrc: (x) => `${location.origin}/_capacitor_file_${x}`, nativeCallback: () => '1',
    nativePromise: async (g, m, o) => { window.appels.push([g, m, o]); if (g === 'Notices' && window.refus) throw new Error('Le site a répondu 404. Le guide a peut-être changé d’adresse.'); return g === 'Notices' && m !== 'jeter' ? { chemin: '/cache/notice.pdf', octets: 1, url: o.url ?? 'https://exemple.invalid/x.pdf' } : {}; },
    PluginHeaders: [{ name: 'Notices', methods: ['telecharger', 'chercher', 'jeter'].map((name) => ({ name, rtype: 'promise' })) }] };
});
const texte = () => p.evaluate(() => document.body.innerText), feuille = () => p.$eval('#feuille', (e) => (e.hidden ? '' : e.innerText)), photo = (n) => p.screenshot({ path: `${out}/${n}.png` });
const clic = async (s) => { await p.$eval(s, (e) => { e.scrollIntoView({ block: 'center' }); e.click(); }); await att(350); }, page = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await att(400); };
/** Sans faire défiler : la barre du guide reste collée en haut. */
const toucher = async (s) => { await p.$eval(s, (e) => e.click()); await att(900); };
const ajouter = async (q, type, nom) => { await page('#/inventaire/maison'); await clic('[data-a="article"]'); await p.type('#cherche-ajout', q); await clic(`#feuille [data-v="${type}"]`); await p.$eval('#article [name=nom]', (e) => { e.value = ''; }); await p.type('#article [name=nom]', nom); await p.$eval('#article [name=qte]', (e) => { e.value = '2'; }); };
const ouvrir = async (nom) => { await page('#/inventaire/maison'); await p.evaluate((n) => [...document.querySelectorAll('#vue [data-a=depart-ou]')].find((x) => x.innerText.includes(n)).click(), nom); await att(300); await clic('#feuille .bouton-fiche'); };
const dessinee = (n) => p.$eval(`#notice .page[data-page="${n}"]`, (e) => { const c = e.querySelector('canvas'), h = e.getBoundingClientRect(); if (!c) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 90 && d[i + 3] > 0) k++; return k > 50 && h.top < innerHeight && h.bottom > 0; });
try {
  await p.goto('http://localhost:4187/#/inventaire'); await att(800);
  await ajouter('walkie', 'x-walkie', 'gaswei g2'); verifier('le modèle est proposé pendant qu’on écrit', /Gaswei G2 Pro\+/.test(await p.$eval('#modeles-appareil', (e) => e.innerText)) && !/G1/.test(await p.$eval('#modeles-appareil', (e) => e.innerText))); await photo('n1-modele');
  await clic('[data-a="notice-modele"]'); await clic('#article button.principal'); verifier('guide officiel offert après l’ajout', /Guide officiel de Gaswei G2 Pro\+[\s\S]*français à la page 15[\s\S]*Télécharger/.test(await feuille())); await photo('n2-offre');
  await clic('[data-a="notice-prendre"]'); await att(1500); verifier('guide ouvert à la partie française', await dessinee(15)); verifier('adresse du fabricant', await p.evaluate(() => /US-G2PRO_-User_Manual/.test(window.appels.find((x) => x[1] === 'telecharger')[2].url))); verifier('modèle trouvé dans le document : aucun doute', !/n’est pas écrit dans ce document/.test(await texte())); await photo('n3-guide');
  await p.$eval('#notice-page [name=n]', (e) => { e.value = '3'; }); await toucher('#notice-page button:not([type])'); verifier('aller à la page 3', await dessinee(3)); verifier('les pages loin de l’écran sont relâchées', (await p.$$('#notice canvas')).length < 12);
  await toucher('[data-a="notice-grand"]'); await photo('n3-grand'); verifier('agrandi, même page', await dessinee(3) && await p.$eval('#notice', (e) => e.scrollWidth > e.clientWidth * 1.5));
  dehors.length = 0; await ouvrir('Gaswei'); verifier('dans la fiche : lire le guide', /Lire le guide/.test(await feuille())); await photo('n4-fiche'); await clic('.lire-notice'); await att(1200); verifier('lu sans aucune demande au réseau', await dessinee(15) && dehors.length === 0);
  await page('#/livres'); verifier('dans la page des livres', /Guides d’utilisation\s*Gaswei G2 Pro\+/.test(await texte()));
  await ajouter('cb', 'x-cb', 'Violon CB-99'); await clic('#article button.principal'); verifier('modèle inconnu : chercher ou prendre son PDF', /Je n’ai pas le guide officiel/.test(await feuille()) && (await p.$('[data-a="notice-chercher"]')) !== null && (await p.$('[data-a="notice-fichier"]')) !== null); await photo('n5-inconnu');
  await clic('[data-a="notice-chercher"]'); await att(1500); verifier('trouvé en ligne, mais le modèle n’y est pas : averti', /Le modèle n’est pas écrit dans ce document/.test(await texte())); await photo('n6-doute');
  await clic('[data-a="notice-effacer"]'); await clic('[data-a="notice-effacer"]'); await att(400); await page('#/livres'); verifier('guide effacé', !/CB-99/.test(await texte()));
  await p.evaluate(() => { window.refus = true; }); await ajouter('walkie', 'x-walkie', 'Cobra RX680'); await clic('#article button.principal'); await clic('[data-a="notice-prendre"]'); await att(500); verifier('adresse morte : raison affichée, rien gardé', /changé d’adresse/.test(await texte()) && await p.evaluate(() => JSON.parse(localStorage['survie.notices']).length === 1)); await p.evaluate(() => { window.refus = false; }); await clic('[data-a="fermer"]');
  await ajouter('lampe', 'lampe', 'Petzl 300'); await clic('#article button.principal'); verifier('lampe : aucun guide demandé', (await feuille()) === ''); await ouvrir('Petzl'); verifier('lampe : rien dans la fiche', !/guide d’utilisation/i.test(await feuille())); await clic('[data-a="fermer"]');
  await p.evaluate(() => Object.defineProperty(navigator, 'onLine', { get: () => window.enLigne ?? false, configurable: true })); await ajouter('radio', 'radio', 'Midland ER310'); await clic('#article button.principal'); await clic('[data-a="notice-prendre"]'); verifier('sans réseau : demandé pour plus tard', /dès qu’il y a du réseau/.test(await feuille())); await clic('[data-a="fermer"]');
  await p.evaluate(() => { window.enLigne = true; dispatchEvent(new Event('online')); }); await att(4500); verifier('retour du réseau : téléchargé tout seul', await p.evaluate(() => JSON.parse(localStorage['survie.notices']).some((g) => g.appareil === 'midland-er310') && JSON.parse(localStorage['survie.noticesVoulues']).length === 0));
} catch (e) { verifier(`${e.message}\n${e.stack.split('\n')[2]}`, false); }
console.log('erreurs JS :', erreurs.length ? erreurs : 'aucune'); if (erreurs.length) process.exitCode = 1;
await nav.close(); process.exit();
