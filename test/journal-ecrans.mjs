// Panne, rendez-vous radio, eau de pluie et soins, avec une fausse maison : node test/journal-ecrans.mjs [dossier]
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';
const out = process.argv[2] ?? '/tmp/shots', s = await preview({ preview: { port: 4187 }, logLevel: 'error' });
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--proxy-server=direct://'] });
const p = await nav.newPage(), erreurs = [], att = (ms) => new Promise((r) => setTimeout(r, ms));
p.on('pageerror', (e) => erreurs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) erreurs.push(m.text()); });
const verifier = (nom, ok) => { console.log(ok ? 'ok ' : 'ÉCHEC', nom); if (!ok) process.exitCode = 1; };
const texte = () => p.evaluate(() => document.body.innerText.replace(/[\u00a0\u202f]/g, ' ')), va = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await att(300); };
const photo = (n) => p.screenshot({ path: `${out}/${n}.png` }), clic = async (q) => { await p.waitForSelector(q, { timeout: 5000 }); await p.$eval(q, (e) => e.click()); await att(250); };
const saisir = (q, v) => p.$eval(q, (e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, v), pref = (k) => p.evaluate((x) => JSON.parse(localStorage[`survie.${x}`]), k);
try {
  await p.emulateTimezone('America/Toronto'); await p.setViewport({ width: 390, height: 800 });
  await p.goto('http://localhost:4187/#/panne'); await att(300);
  await p.evaluate(() => {
    const m = (k, v) => { localStorage[`survie.${k}`] = JSON.stringify(v); };
    m('debutPanne', Date.now() - 26 * 36e5); m('inventaireReglages', { personnes: 2, jours: 7, ignores: [] });
    m('contenants', [{ id: 'maison', genre: 'lieu', nom: 'Maison', verifie: 0 }, { id: 's', genre: 'sac', nom: 'Sac bleu', verifie: Date.now() }]);
    m('inventaire', [
      { id: 'ori', type: 'nourriture', nom: 'Orignal haché <b>', qte: 4, kcal: 900, gel: true, cuire: true }, { id: 'riz', type: 'nourriture', nom: 'Riz blanc', qte: 40, kcal: 1650, cuire: true, emporte: 0 },
      { id: 'chili', type: 'nourriture', nom: 'Chili en conserve', qte: 12, kcal: 450 }, { id: 'barres', type: 'nourriture', nom: 'Barres', qte: 6, kcal: 250, dans: 's' },
      { id: 'cruche', type: 'eau', nom: 'Cruche', qte: 1, format: 10 }, { id: 'chauffe', type: 'eau', nom: 'Chauffe-eau', qte: 1, format: 182, eau: 'traiter', emporte: 0 },
      { id: 'past', type: 'traitement', nom: 'Pastilles', qte: 2, traite: 50, traitement: { genre: 'pastilles', contenu: 50, litres: 1 } }, { id: 'gaz', type: 'propane', nom: 'Gaz de camping', qte: 3, gaz: 465 }]);
  });
  await p.reload(); await att(400); verifier('accueil : journal sous le compteur', /Journal de panne, jour 2\s*Eau \d+ jours?, nourriture \d+ jours?\. Quoi manger aujourd’hui/.test(await texte())); await photo('33-accueil');
  await va('#/journal'); const t = await texte(); await p.screenshot({ path: `${out}/33-journal.png`, fullPage: true });
  verifier('congelé en premier, sac absent', /À manger en premier\s*Orignal haché <b>/.test(t) && !/Sac bleu\. Il ne reste/.test(t)); verifier('eau à traiter reliée aux pastilles', /Chauffe-eau\s*Reste ici si tu pars\. À traiter/.test(t) && (await p.$eval('[name=past]', (e) => +e.value.replace(',', '.'))) > 0);
  verifier('journal sans débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await saisir('[name=ori]', '2'); await saisir('[name=cruche]', '8'); await saisir('[name=chauffe]', '6'); await saisir('[name=past]', '6'); await saisir('[name=chili]', '3'); await clic('#journal button.principal'); await att(200);
  const a = Object.fromEntries((await pref('inventaire')).map((x) => [x.id, x.qte])); verifier('inventaire corrigé', a.ori === 2 && Math.abs(a.cruche - 0.2) < 1e-6 && Math.abs(a.chauffe * 182 - 176) < 0.05 && a.past === 1.88 && a.chili === 9);
  verifier('jour noté', /Aujourd’hui est noté/.test(await texte())); await photo('33-note'); await clic('[data-a="journal-annuler"]'); verifier('note annulée', (await pref('inventaire')).find((x) => x.id === 'chili').qte === 12);
  await saisir('[name=chili]', 'deux'); await clic('#journal button.principal'); verifier('mot refusé', /Écris des chiffres/.test(await p.$eval('#avis', (e) => e.textContent)));
  await p.evaluate(() => { localStorage['survie.debutPanne'] = String(Date.now() - 80 * 36e5); }); await p.reload(); await att(400); verifier('congelé trop vieux', /Congelé depuis trop longtemps sans courant : Orignal/.test(await texte()));
  await va('#/plan/modifier'); await saisir('[name=r0]', 'Gros érable'); await saisir('[name=radioCanal]', 'Canal 5 <i>'); await saisir('[name=radioHeures]', '20h30, 8:00'); await photo('33-plan-saisie'); await clic('#plan button.principal'); await va('#/plan');
  verifier('rendez-vous radio', /Canal 5 <i>\s*À 8 h, 20 h 30\s*Prochain : (demain à )?(8 h|20 h 30|maintenant)/.test(await texte())); await p.evaluate(() => [...document.querySelectorAll('h2')].at(-1).scrollIntoView()); await photo('33-plan');
  await va('#/guide/eau-pluie'); await clic('a[href="#/outils/pluie"]'); await saisir('[name=place]', '400'); verifier('pluie', /400 L[\s\S]*176 L déborderont/.test(await texte())); await photo('33-pluie');
  await clic('[data-a="pluie-noter"]'); const e = (await pref('inventaire')).find((x) => x.nom === 'Eau de pluie'); verifier('pluie dans l’inventaire', e.qte === 400 && e.eau === 'traiter' && e.emporte === 0);
  for (const g of ['conserves', 'latrine', 'savon', 'fievre', 'gastro', 'rhume', 'medicaments']) { await va('#/guide/' + g); await p.screenshot({ path: `${out}/33-${g}.png`, fullPage: true }); }
} catch (e) { console.log('ÉCHEC', e.message); await photo('33-erreur'); process.exitCode = 1; }
console.log('erreurs JS :', erreurs.length ? erreurs : 'aucune'); await nav.close(); await s.close(); process.exit();
