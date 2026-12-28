// Mesure la lecture d'étiquettes dans l'app, sur un dossier de photos et un fichier « nom calories/portion » par ligne. node test/etiquettes-mesure.mjs URL dossier verite.txt
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const [, , url, dossier, verite] = process.argv, l = readFileSync(verite, 'utf8').trim().split('\n').map((x) => x.split(' '));
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--proxy-server=direct://'] }), t0 = Date.now(), temps = [];
let bon = 0, vide = 0, portion = 0, portionVide = 0;
await Promise.all([0, 1, 2, 3].map(async (j) => {
  const p = await (await nav.createBrowserContext()).newPage(); await p.setViewport({ width: 390, height: 800 });
  await p.goto(url + '#/inventaire/maison'); await p.waitForSelector('[data-a="aliment"]', { timeout: 20000 });
  for (let i = j; i < l.length; i += 4) {
    const [nom, v] = l[i], [k, q] = v.split('/');
    await p.evaluate(() => document.querySelector('[data-a="aliment"]').click());
    const [c] = await Promise.all([p.waitForFileChooser(), p.evaluate(() => document.querySelector('[data-a="photo-etiquette"]').click())]); const t = Date.now(); await c.accept([`${dossier}/${nom}.jpg`]);
    await p.waitForFunction(() => /Lu :|rien pu lire|pas marché/.test(document.querySelector('#lecture')?.textContent ?? ''), { timeout: 90000 }); temps.push(Date.now() - t);
    const r = await p.$eval('#aliment', (f) => [f.kcal.value, f.pour.value.replace(',', '.')]);
    if (r[0] === k) bon++; else if (!r[0]) vide++; else console.log('FAUX calories', nom, 'vrai', k, 'lu', r[0]);
    if (r[1] === q) portion++; else if (!r[1]) portionVide++; else console.log('FAUX portion', nom, 'vrai', q, 'lu', r[1]);
    await p.evaluate(() => document.querySelector('[data-a="fermer"]').click());
  }
}));
temps.sort((a, b) => a - b);
console.log(`${l.length} photos. Calories : ${bon} justes, ${vide} non lues, ${l.length - bon - vide} fausses. Portion : ${portion} justes, ${portionVide} non lues, ${l.length - portion - portionVide} fausses. Temps médian ${temps[l.length >> 1]} ms, pire ${temps.at(-1)} ms, total ${Date.now() - t0} ms.`);
await nav.close();
