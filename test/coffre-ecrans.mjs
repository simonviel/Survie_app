// Parcourt le coffre dans l'app construite, avec de faux documents : node test/coffre-ecrans.mjs photo.jpg scan.pdf
import puppeteer from 'puppeteer-core';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { preview } from 'vite';
const [, , jpg, pdf, out = '/tmp/shots'] = process.argv, P = 'lampe castor violon neige', P2 = 'tuque orange piano rail';
const dl = mkdtempSync('/tmp/coffre-');
const s = await preview({ preview: { port: 4181 }, logLevel: 'error' });
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--proxy-server=direct://'] });
const erreurs = [], att = (ms) => new Promise((r) => setTimeout(r, ms));
const verifier = (nom, ok) => { console.log(ok ? 'ok ' : 'ÉCHEC', nom); if (!ok) process.exitCode = 1; };
let p;
const ouvrir = async (ctx) => {
  p = await ctx.newPage(); p.on('pageerror', (e) => erreurs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) erreurs.push(m.text()); });
  await p.setViewport({ width: 390, height: 800 });
  await (await p.createCDPSession()).send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl, browserContextId: ctx.id }).catch(() => {});
  await p.goto('http://localhost:4181/#/coffre'); await att(500);
};
const remplir = async (id, v) => { for (const [k, t] of Object.entries(v)) await p.$eval(`#${id} [name=${k}]`, (e, x) => { e.value = x; }, t); await p.$eval(`#${id} button`, (b) => b.click()); await att(1500); };
const texte = () => p.evaluate(() => document.body.innerText), avis = () => p.$eval('#avis', (e) => e.textContent);
const photo = (n) => p.screenshot({ path: `${out}/${n}.png` });
const fichier = async (f, nom) => { const [c] = await Promise.all([p.waitForFileChooser(), p.$eval('[data-a="coffre-fichier"]', (e) => e.click())]); await c.accept([f]); await p.waitForSelector('#piece-nom'); await remplir('piece-nom', { nom }); };
try {
  await ouvrir(nav.defaultBrowserContext()); await photo('c1-creer');
  await remplir('coffre-creer', { phrase: 'court', encore: 'court' }); verifier('phrase courte refusée', /Trop courte/.test(await avis()));
  await remplir('coffre-creer', { phrase: P, encore: P }); verifier('coffre créé', /Prendre une photo/.test(await texte()));
  await fichier(jpg, 'Permis'); await fichier(pdf, 'Bail');
  await p.click('[data-a="coffre-note"]'); await remplir('piece-note', { nom: 'Numéros', t: 'Police FAUX-123 <b>' });
  verifier('trois documents', /Bail[\s\S]*Numéros[\s\S]*Permis/.test(await texte())); await photo('c2-liste');
  const va = async (nom) => { await p.evaluate((n) => [...document.querySelectorAll('.liste a')].find((a) => a.innerText.includes(n)).click(), nom); await att(1200); };
  await va('Permis'); verifier('photo affichée, réduite', (await p.$eval('#piece img', (i) => i.naturalWidth)) === 3000); await photo('c3-photo'); await p.goBack(); await att(300);
  await va('Bail'); verifier('PDF affiché', await p.$eval('#piece canvas', (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60) n++; return n > 500; })); await photo('c4-pdf'); await p.goBack(); await att(300);
  await va('Numéros'); verifier('note échappée', (await texte()).includes('FAUX-123 <b>')); await p.goBack(); await att(300);
  // Famille : âges en clair, besoins dans le coffre, résumé sans nom dans l'inventaire.
  const page = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await att(300); };
  const personne = async (nom, age) => { await page('#/famille'); await p.click('[data-a="personne"]'); await remplir('personne', { nom, age }); };
  await personne('Zoé', '38'); await personne('Tom', '5'); await personne('Léa', '0'); await photo('f1-famille');
  verifier('âges de la famille', /Tom\s*Enfant, 5 ans/.test(await texte()) && /Bébé, moins de 1 an/.test(await texte()));
  await p.evaluate(() => [...document.querySelectorAll('.liste a')].find((x) => x.innerText.includes('Tom')).click()); await att(400);
  await p.$eval('#besoins [value=diabete-insuline]', (e) => { e.checked = true; }); await p.$eval('#besoins [value=vegetarien]', (e) => { e.checked = true; }); await photo('f2-besoins');
  await remplir('besoins', { medicaments: 'Fauxmédic', notes: 'NOTE-PRIVÉE' });
  // Carnet de doses, dans le coffre.
  await p.evaluate(() => [...document.querySelectorAll('.liste a')].find((x) => x.innerText.includes('Tom')).click()); await att(400);
  await p.click('[data-a="dose"]'); await remplir('dose', { nom: 'Sirop-FAUXDOSE <b>', dose: '5 ml', heures: '4', max: '2' }); verifier('médicament au carnet', /Sirop-FAUXDOSE <b>, 5 ml\s*Aucune prise notée/.test(await texte()));
  await p.click('[data-a="dose-prise"]'); await att(300); await p.$eval('#dose-prise button', (b) => b.click()); await att(1200); verifier('prochaine heure permise', /Pas avant (demain à )?\d+ h \d\d\s*Dernière : \d+ h \d\d\. 1 en 24 heures/.test(await texte())); await photo('f4-doses');
  await p.click('[data-a="dose-prise"]'); await att(300); verifier('trop tôt', /Trop tôt/.test(await texte())); await photo('f5-trop-tot'); await p.$eval('#dose-prise button', (b) => b.click()); await att(1200); verifier('maximum atteint', /maximum de 2 en 24 heures atteint/.test(await texte()));
  await page('#/inventaire'); const inv = await texte(); await photo('f3-inventaire');
  const manquants = () => p.evaluate(() => { const r = []; for (const id of [...document.querySelectorAll('#vue [data-a=ajout-rayon]')].map((b) => b.dataset.v)) { document.querySelector(`#vue [data-a=ajout-rayon][data-v="${id}"]`).click(); r.push(document.querySelector('#feuille').innerText); if (id === 'sante') for (const s of [...document.querySelectorAll('#feuille [data-a=ajout-rayon]')].map((b) => b.dataset.v)) { document.querySelector(`#feuille [data-a=ajout-rayon][data-v="${s}"]`).click(); r.push(document.querySelector('#feuille').innerText); document.querySelector('[data-a=ajout-retour]').click(); } document.querySelector('[data-a=fermer]').click(); } return r.join('\n'); });
  const m1 = await manquants();
  verifier('inventaire selon la famille', /Insuline[^\n]*\s*0 sur 14 jours/.test(m1) && /Repas végétariens\s*0 sur 4\s290 kcal/.test(m1) && /Eau\s*0 sur 36 L/.test(m1) && /Lait maternisé/.test(m1) && /Fauxmédic/.test(m1) && /1 adulte, 1 enfant, 1 bébé/.test(inv));
  verifier('aucune note ni nom lié aux besoins en clair', await p.evaluate(() => !JSON.stringify(localStorage).includes('NOTE-PRIV') && !/Tom|Zoé|Léa/.test(localStorage['survie.familleSpecial'])));
  // Sac de Tom : ses besoins paraissent coffre ouvert, jamais coffre fermé.
  await page('#/sacs'); await p.click('[data-a="contenant"]'); await p.evaluate(() => { const s = document.querySelector('#contenant [name=a]'); s.value = [...s.options].find((o) => o.textContent === 'Tom').value; }); await remplir('contenant', { nom: 'Sac bleu', ou: 'Entrée' });
  const m2 = await manquants();
  verifier('sac de Tom, coffre ouvert', /Insuline[^\n]*\s*0 sur 14 jours/.test(m2) && /Eau\s*0 sur 6 L/.test(m2));
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('survie.inventaire') ?? '[]'); l.push({ id: 'poso1', type: 'x-diarrhee', nom: 'Boîte-essai', qte: 12, posologie: { unite: 'pilule', debut: 2, suite: 1, heures: 4, max: 8 } }); localStorage.setItem('survie.inventaire', JSON.stringify(l)); });
  await p.reload(); await att(700);
  verifier('sac de Tom, coffre fermé', !/Insuline|Fauxmédic/.test(await texte()) && /Ouvre le coffre pour voir aussi/.test(await texte()));
  verifier('rien de médical lié au sac en clair', await p.evaluate(() => !/insuline|fauxm/i.test(localStorage['survie.contenants'])));
  await page('#/coffre'); await remplir('coffre-ouvrir', { phrase: P });
  // Posologie notée dans l'inventaire, reprise dans le carnet. La première prise est plus forte : le maximum en prises n'est pas deviné.
  await page('#/famille'); await p.evaluate(() => [...document.querySelectorAll('.liste a')].find((x) => x.innerText.includes('Tom')).click()); await att(400);
  await p.click('[data-a="dose"][data-c]'); await att(300); await p.click('[data-a="dose-reprendre"]'); verifier('carnet : posologie reprise', await p.$eval('#dose', (f) => ['nom', 'dose', 'heures', 'max'].map((n) => f.elements.namedItem(n).value.replace(/\s/g, ' ')).join('|')) === 'Boîte-essai|2 pilules, puis 1|4|' && /compte des prises/.test(await texte())); await photo('f6-reprendre');
  await remplir('dose', { max: '7' }); verifier('carnet : médicament ajouté', /Boîte-essai, 2\s*pilules, puis 1/.test(await texte())); verifier('inventaire : personne n’y est nommé', await p.evaluate(() => !/Tom|Zoé|Léa/.test(localStorage['survie.inventaire'])));
  await page('#/coffre'); verifier('besoins absents de la liste du coffre', !/Besoins de la famille/.test(await texte()));

  const brut = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('survie'); r.onsuccess = () => { const g = r.result.transaction('coffre').objectStore('coffre').getAll(); g.onsuccess = () => ok(g.result.map((x) => [x.fiche?.d, x.contenu?.d].filter(Boolean).map((b) => new TextDecoder('latin1').decode(b)).join('')).join('')); }; }));
  verifier('rien en clair dans la base', brut.length > 1000 && !/Permis|Bail|FAUX|JFIF|%PDF|NOTE-PRIV|diabete/.test(brut) && await p.evaluate(() => !JSON.stringify(localStorage).includes('FAUXDOSE')));
  await p.click('[data-a="coffre-sauver"]'); await att(1500); const f = readdirSync(dl).find((x) => x.endsWith('.coffre'));
  verifier('copie enregistrée', !!f); // Le chiffré est écrit en base64 : quatre lettres comme « FAUX » y tombent parfois par hasard. On cherche donc dans les octets décodés.
  const copie = readFileSync(`${dl}/${f}`, 'utf8'), octets = [...copie.matchAll(/"([A-Za-z0-9+/=]{16,})"/g)].map((x) => Buffer.from(x[1], 'base64').toString('latin1')).join('\n');
  verifier('rien en clair dans la copie', octets.length > 100_000 && !/Permis|FAUX|JFIF|%PDF|NOTE-PRIV|diabete/.test(octets) && !/Permis|NOTE-PRIV|diabete/.test(copie));
  await p.$eval('#coffre-changer', (e) => { e.closest('details').open = true; }); await remplir('coffre-changer', { ancienne: P, phrase: P2, encore: P2 }); verifier('phrase changée', /Phrase changée/.test(await avis()));
  await p.click('[data-a="coffre-fermer"]'); await att(300); verifier('verrouillé', !/Permis/.test(await texte())); await photo('c5-verrou');
  await remplir('coffre-ouvrir', { phrase: P }); verifier('ancienne phrase refusée', /incorrecte/.test(await avis()));
  await remplir('coffre-ouvrir', { phrase: P2 }); verifier('nouvelle phrase acceptée', /Permis/.test(await texte()));
  await p.reload(); await att(600); verifier('verrouillé après redémarrage', !!(await p.$('#coffre-ouvrir')));

  // Téléphone neuf : la copie redonne tout.
  await ouvrir(await nav.createBrowserContext());
  await p.$eval('details', (e) => { e.open = true; }); await (await p.$('#coffre-restaurer input[type=file]')).uploadFile(`${dl}/${f}`);
  await remplir('coffre-restaurer', { phrase: 'mauvaise phrase ici' }); verifier('copie : mauvaise phrase refusée', /incorrecte/.test(await avis()) && !!(await p.$('#coffre-creer')));
  await remplir('coffre-restaurer', { phrase: P }); verifier('copie restaurée', /Bail[\s\S]*Numéros[\s\S]*Permis/.test(await texte()));
  await p.evaluate(() => { location.hash = '#/famille'; }); await att(300); verifier('famille restaurée', /Tom[\s\S]*Léa/.test(await texte())); await p.evaluate(() => { location.hash = '#/coffre'; }); await att(300);
  await va('Permis'); verifier('photo restaurée lisible', (await p.$eval('#piece img', (i) => i.naturalWidth)) === 3000);
  verifier('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
} catch (e) { console.log('ÉCHEC', e.message); await photo('c-erreur'); process.exitCode = 1; }
console.log('erreurs JS :', erreurs.length ? erreurs : 'aucune');
await nav.close(); await s.close(); process.exit();
