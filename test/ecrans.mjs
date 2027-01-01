import { writeFileSync } from 'node:fs';
// Parcourt l'app construite dans Chrome, avec un companion Bluetooth et un serveur de cartes simulés, puis coupe le réseau.
import puppeteer from 'puppeteer-core';
import { createRequire } from 'node:module';
import { preview } from 'vite';
const req = createRequire(import.meta.url);
const vt = req('geojson-vt'); const geojsonvt = vt.default ?? vt; const vtpbf = req('vt-pbf');
const out = process.argv[2] ?? '/tmp/shots';
const IMAGE = `${out}/grande-image.png`;
await req('sharp')({ create: { width: 2400, height: 1500, channels: 3, background: '#4a7' } }).png().toFile(IMAGE);
const f = (type, coordinates, properties) => ({ type: 'Feature', properties, geometry: { type, coordinates } });
const fc = (...features) => new geojsonvt({ type: 'FeatureCollection', features }, { maxZoom: 14, indexMaxZoom: 5 });
const couches = {
  water: fc(f('Polygon', [[[-73.62, 45.55], [-73.5, 45.58], [-73.5, 45.6], [-73.62, 45.57], [-73.62, 45.55]]], { class: 'river' })),
  landcover: fc(f('Polygon', [[[-73.61, 45.49], [-73.58, 45.49], [-73.58, 45.515], [-73.61, 45.515], [-73.61, 45.49]]], { class: 'wood' })),
  transportation: fc(f('LineString', [[-73.7, 45.5], [-73.4, 45.54]], { class: 'motorway' }), f('LineString', [[-73.6, 45.4], [-73.55, 45.6]], { class: 'minor' }), f('LineString', [[-73.61, 45.495], [-73.595, 45.505], [-73.58, 45.5]], { class: 'path' })),
  place: fc(f('Point', [-73.5673, 45.52], { class: 'city', name: 'Montréal', rank: 1 })),
  poi: fc(f('Point', [-73.575, 45.505], { class: 'hospital', subclass: 'hospital', name: 'Hôpital' })),
};
const tuile = (z, x, y) => { const o = {}; for (const [k, i] of Object.entries(couches)) { const t = i.getTile(z, x, y); if (t) o[k] = t; } return Buffer.from(vtpbf.fromGeojsonVt(o, { version: 2 })); };

const s = await preview({ preview: { port: 4179 }, logLevel: 'error' });
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=direct://'] });
const p = await nav.newPage();
const erreurs = []; let externes = 0, horsLigne = false;
p.on('pageerror', (e) => erreurs.push(String(e)));
p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET/.test(m.text())) erreurs.push(m.text()); });
await p.emulateTimezone('America/Toronto');
await p.setViewport({ width: 390, height: 800, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
await nav.defaultBrowserContext().overridePermissions('http://localhost:4179', ['geolocation']);
await p.setGeolocation({ latitude: 45.5017, longitude: -73.5673, accuracy: 8 });
// Relief d'essai : une pente de 0 à 255 m, au format terrarium.
const PENTE = Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), i = x.createImageData(256, 256); for (let n = 0; n < 65536; n++) i.data.set([128, n >> 8, 0, 255], n * 4); x.putImageData(i, 0, 0); return c.toDataURL(); })).split(',')[1], 'base64');
await p.setRequestInterception(true);
p.on('request', (r) => {
  const u = new URL(r.url()), h = { 'access-control-allow-origin': '*' };
  if (u.hostname === 'elevation-tiles-prod.s3.amazonaws.com') return horsLigne ? r.abort() : r.respond({ headers: h, contentType: 'image/png', body: PENTE });
  if (u.hostname.startsWith('overturemaps-extras')) { if (horsLigne) externes++; return r.abort(); }
  if (u.hostname !== 'tiles.openfreemap.org') return r.continue();
  externes++;
  if (horsLigne) return r.abort();
  if (u.pathname === '/planet') return r.respond({ headers: h, contentType: 'application/json', body: JSON.stringify({ tiles: ['https://tiles.openfreemap.org/planet/v/{z}/{x}/{y}.pbf'] }) });
  const [z, x, y] = u.pathname.match(/\d+/g).map(Number);
  r.respond({ headers: h, body: tuile(z, x, y) });
});
await p.evaluateOnNewDocument(() => {
  // Radio minimale : mêmes trames que le vrai firmware, livrées par Web Bluetooth.
  const o = (...a) => Uint8Array.from(a.flat()), txt = (t, n) => { const b = [...new TextEncoder().encode(t)]; return n ? [...b, ...Array(n - b.length).fill(0)] : b; };
  const u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255], K = (n) => Array(32).fill(n);
  const file = [o(8, 0, 1, 0, u32(1000), txt('Alex: Rendu au chalet, 45.53000, -73.60000')), o(7, K(2).slice(0, 6), 1, 0, u32(1001), txt('Tout le monde va bien <b>ici</b>'))];
  window.__recu = (t) => { file.push(o(7, K(2).slice(0, 6), 1, 0, u32(Date.now() / 1000 | 0), txt(t))); tx.value = new DataView(o(0x83).buffer); tx.dispatchEvent(new Event('characteristicvaluechanged')); };
  const contact = (n, t, nom, la, lo) => o(3, K(n), t, 0, 255, Array(64).fill(0), txt(nom, 32), u32(Date.now() / 1000 - 600), u32(la), u32(lo), u32(1));
  const rep = (t) => ({ 22: () => [o(13, 8, Array(6).fill(0), txt('1 Dec 2026', 12), txt('T'))], 1: () => [o(5, 1, 20, 22, K(1), u32(0), u32(0), 0, 0, 0, 0, u32(910525), u32(62500), 7, 5, txt('Moi'))],
    4: () => [o(2, u32(2)), contact(2, 1, 'Alex', 45530000, -73600000), contact(3, 2, 'Répéteur Mont-Royal', 45505000, -73590000), o(4, u32(0))],
    31: () => [t[1] === 0 ? o(18, 0, txt('Public', 32), Array(16).fill(0)) : o(1, 2)], 20: () => [o(12, 172, 15)], 10: () => [file.shift() ?? o(10)], 2: () => [o(6, 0, u32(777), u32(500)), o(0x82, u32(777), u32(900))] })[t[0]]?.() ?? [o(0)];
  const tx = new EventTarget(); Object.assign(tx, { uuid: '6e400003-b5a3-f393-e0a9-e50e24dcca9e', properties: {}, startNotifications: async () => tx, stopNotifications: async () => tx });
  const rx = { uuid: '6e400002-b5a3-f393-e0a9-e50e24dcca9e', properties: {}, writeValueWithResponse: async (v) => { const t = new Uint8Array(v.buffer ?? v, v.byteOffset ?? 0, v.byteLength); for (const r of rep(t)) setTimeout(() => { tx.value = new DataView(r.buffer); tx.dispatchEvent(new Event('characteristicvaluechanged')); }, 2); } };
  rx.writeValue = rx.writeValueWithResponse;
  const d = new EventTarget(), sv = { uuid: '6e400001-b5a3-f393-e0a9-e50e24dcca9e', device: d, getCharacteristic: async (u) => (u.startsWith('6e400003') ? tx : rx), getCharacteristics: async () => [tx, rx] };
  Object.assign(d, { id: 'faux', name: 'MeshCore-Test', gatt: { connected: false, connect: async () => { d.gatt.connected = true; return d.gatt; }, disconnect() { d.gatt.connected = false; }, getPrimaryService: async () => sv, getPrimaryServices: async () => [sv] } });
  tx.service = sv;
  Object.defineProperty(navigator, 'bluetooth', { value: { getAvailability: async () => true, requestDevice: async () => d, getDevices: async () => [d] } });
});
const att = (ms) => new Promise((r) => setTimeout(r, ms));
const va = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await att(300); };
const photo = (n) => p.screenshot({ path: `${out}/${n}.png` });
const clic = async (sel) => { await p.waitForSelector(sel, { timeout: 5000 }); await p.$eval(sel, (e) => e.click()); await att(250); };
const texte = () => p.evaluate(() => document.body.innerText);
const verifier = (nom, ok) => { console.log(ok ? 'ok ' : 'ÉCHEC', nom); if (!ok) process.exitCode = 1; };
// Inventaire en images : un groupe, puis une chose. Les soins ont un niveau de plus.
const chercherType = (zone, t) => p.evaluate((z, type) => {
  const boutons = (o) => [...document.querySelectorAll(`${o} [data-a=ajout-rayon]`)].map((b) => b.dataset.v), prendre = () => { const b = document.querySelector(`#feuille [data-a=ajout-type][data-v="${type}"]`); b?.click(); return !!b; };
  for (const id of boutons(z)) {
    document.querySelector(`${z} [data-a=ajout-rayon][data-v="${id}"]`).click();
    if (prendre()) return true;
    if (id === 'sante') for (const s of boutons('#feuille')) { document.querySelector(`#feuille [data-a=ajout-rayon][data-v="${s}"]`).click(); if (prendre()) return true; document.querySelector('[data-a=ajout-retour]').click(); }
    document.querySelector(z === '#vue' ? '[data-a=fermer]' : '[data-a=ajout]').click();
  }
  return false;
}, zone, t);
const combler = async (t) => { if (!(await chercherType('#vue', t))) throw new Error('pas dans ce qui manque : ' + t); await att(150); };
const choisirType = async (t) => { await clic('[data-a="article"]'); if (!(await chercherType('#feuille', t))) throw new Error('pas dans les groupes : ' + t); await att(150); };
const manquants = () => p.evaluate(() => { const r = []; for (const id of [...document.querySelectorAll('#vue [data-a=ajout-rayon]')].map((b) => b.dataset.v)) { document.querySelector(`#vue [data-a=ajout-rayon][data-v="${id}"]`).click(); r.push(document.querySelector('#feuille').innerText); if (id === 'sante') for (const s of [...document.querySelectorAll('#feuille [data-a=ajout-rayon]')].map((b) => b.dataset.v)) { document.querySelector(`#feuille [data-a=ajout-rayon][data-v="${s}"]`).click(); r.push(document.querySelector('#feuille').innerText); document.querySelector('[data-a=ajout-retour]').click(); } document.querySelector('[data-a=fermer]').click(); } return r.join('\n'); });

try {
  await p.goto('http://localhost:4179/', { waitUntil: 'load' }); await att(400);
  await va('#/'); await clic('[data-v="panne"]'); await clic('[data-a="debut-panne"][data-v="2"]'); await photo('1-panne');
  verifier('compteur du frigo', /Frigo fermé\s*encore 2 h 00/.test(await texte()));
  await va('#/guides'); await p.type('#q', 'garrot'); await att(100);
  verifier('recherche', (await p.$eval('#resultats a', (e) => e.getAttribute('href'))) === '#/guide/hemorragie');
  await photo('2-recherche'); await va('#/guide/rcr'); await photo('3-guide'); await va('#/urgence'); await photo('4-urgence');
  // Tout doit être à trois touchers au plus de l'accueil. Le bouton Urgence compte pour un.
  const prof = await p.evaluate(async () => {
    const pause = () => new Promise((r) => setTimeout(r, 30)), liens = (e) => [...e.querySelectorAll('a[href^="#/"]')].map((x) => x.getAttribute('href')), tout = {};
    location.hash = '#/guides'; await pause(); const q = document.querySelector('#q'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true }));
    for (const m of ['preparation', 'panne', 'bugout', 'mission']) {
      const d = '#/' + m, vus = { [d]: 0 }, file = [d]; for (const x of ['preparation', 'panne', 'bugout', 'mission']) if (x !== m) { vus['#/' + x] = 2; file.push('#/' + x); }
      location.hash = d; await pause(); document.querySelector('.urgence').click();
      for (const h of liens(document.querySelector('#feuille'))) if (!(h in vus)) { vus[h] = 2; file.push(h); }
      while (file.length) {
        const h = file.shift(); if (vus[h] >= 3 || h === '#/' || h.startsWith('#/carte')) continue;
        location.hash = h; await pause();
        const roue = document.querySelector('#roue');
        for (const l of liens(roue.hidden ? document.body : roue)) if (l !== '#/' && (!(l in vus) || vus[l] > vus[h] + 1)) { vus[l] = vus[h] + 1; file.push(l); }
      }
      tout[m] = vus;
    }
    return tout;
  });
  for (const [m, vus] of Object.entries(prof)) {
    const guides = Object.keys(vus).filter((h) => h.startsWith('#/guide/'));
    verifier(`${m} : ${guides.length} guides à 3 touchers au plus`, guides.length === 64 && Object.values(vus).every((n) => n <= 3));
    verifier(`${m} : pages à 3 touchers au plus`, ['#/lieux', '#/plan', '#/coffre', '#/sinistres', '#/outils', '#/inventaire', '#/sacs', '#/proches', '#/messages', '#/radio', '#/trajet', '#/carte'].filter((h) => !(vus[h] <= 3)).map((h) => (console.log('   loin :', h), h)).length === 0);
  }
  // Ouverture, roues, barre du bas.
  const GRANDES = ['abriter', 'nourrir', 'soigner', 'blesse', 'visage', 'froid', 'malade', 'reparer', 'maison'];
  await va('#/'); verifier('ouverture : quatre situations', (await p.$$('.situation')).length === 4 && await p.$eval('#tete', (e) => e.hidden)); await photo('34-ouverture');
  for (const [m, roues] of [['preparation', ['famille', 'cartes', 'reperer', ...GRANDES]], ['panne', GRANDES], ['bugout', ['partir', 'reperer', 'marcher', 'signaler', 'auto', ...GRANDES]], ['mission', ['soigner', 'reperer', 'signaler', 'marcher', 'abriter', 'nourrir']]]) {
    await va('#/'); await clic(`[data-v="${m}"]`); if (m === 'bugout') { verifier('bugout : à pied ou en voiture d’abord', /Tu pars comment/.test(await texte())); await photo('50-depart'); await clic('[data-a="depart-partir"]'); } await photo('34-' + m);
    verifier(`${m} : carreaux, barre de cinq`, (await p.$$('.carreaux .carreau')).length === (m === 'mission' ? 6 : 9) && (await p.$$('#nav > *')).length === 5 && await p.evaluate((x) => document.documentElement.dataset.mode === x, m));
    for (const r of [...roues, 'contact']) {
      await va(`#/${m}/${r}`); await photo(`34-${m}-${r}`);
      const e = await p.evaluate(() => { const l = [...document.querySelectorAll('.pastille-roue')].map((x) => x.getBoundingClientRect()), z = document.querySelector('#roue').getBoundingClientRect(); return { double: [...document.querySelectorAll('.pastille-roue svg')].some((x) => x.innerHTML === document.querySelector('.moyeu svg').innerHTML), n: l.length, dedans: l.every((x) => x.left >= 0 && x.right <= innerWidth && x.top >= z.top && x.bottom <= z.bottom), separes: l.every((x, i) => l.every((y, j) => j <= i || x.right <= y.left + 1 || y.right <= x.left + 1 || x.bottom <= y.top + 1 || y.bottom <= x.top + 1)) }; });
      if (e.double || e.n < 3 || e.n > 7 || !e.dedans || !e.separes) verifier(`roue ${m}/${r} ${JSON.stringify(e)}`, false);
    }
  }
  verifier('roues : 3 à 7 choix, rien ne se touche', true);
  await va('#/bugout'); await clic('a[href="#/bugout/nourrir"]'); await clic('#roue a[href="#/guide/eau-trouver"]'); await clic('[data-a="retour"]'); verifier('retour du guide à la roue', !(await p.$eval('#roue', (e) => e.hidden)));
  await clic('.moyeu'); verifier('le centre ferme la roue', await p.$eval('#roue', (e) => e.hidden) && /#\/bugout$/.test(p.url()));
  await va('#/bugout'); await clic('a[href="#/bugout/soigner"]'); await clic('#roue a[href="#/bugout/malade"]'); await clic('.moyeu'); verifier('le centre d’une petite roue ramène à la grande', !(await p.$eval('#roue', (e) => e.hidden)) && /#\/bugout\/soigner$/.test(p.url()));
  await va('#/bugout'); await va('#/bugout/nourrir'); await p.mouse.click(195, 300); await att(250); verifier('entre deux bulles : la roue reste', !(await p.$eval('#roue', (e) => e.hidden)));
  await p.mouse.click(30, 80); await att(300); verifier('à côté de la roue : retour au menu', await p.$eval('#roue', (e) => e.hidden) && /#\/bugout$/.test(p.url()));
  await va('#/guide/feu'); await va('#/bugout/contact'); await p.mouse.click(30, 700); await att(300); verifier('roue Contact : retour à la page d’avant', /#\/guide\/feu$/.test(p.url()));
  await clic('.urgence'); await p.mouse.click(200, 90); await att(250); verifier('à côté d’Urgence : elle se ferme, sans rien ouvrir', await p.$eval('#feuille', (e) => e.hidden) && /#\/guide\/feu$/.test(p.url()));
  await va('#/bugout/signaler'); await clic('#roue [data-a="sifflet"]'); verifier('sifflet dans la roue', !!(await p.$('#roue [data-a="sifflet"][aria-pressed="true"]'))); await clic('#roue [data-a="sifflet"]');
  await va('#/guides'); await p.type('#q', 'inventaire'); await att(150); verifier('recherche : pages de l’app', !!(await p.$('#resultats a[href="#/inventaire"]'))); await p.$eval('#q', (e) => { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await va('#/bugout'); verifier('bugout : aucune liste sur l’accueil', (await p.$$('#vue input[type=checkbox], #vue .suite')).length === 0);
  await va('#/bugout/partir'); await clic('#roue a[href="#/depart"]'); verifier('bugout : quoi emporter à deux touchers', /À pied[\s\S]*En voiture/.test(await texte())); await va('#/listes/bugout'); verifier('la liste écrite reste là', /Dans le sac/.test(await texte()));
  await va('#/panne'); await clic('.suite'); verifier('panne : la liste derrière une ligne', (await p.$$('#vue input[type=checkbox]')).length > 5);
  await va('#/preparation'); verifier('préparation : prochaine étape', /Dire qui vit chez toi/.test(await texte())); await va('#/panne');
  await clic('.urgence'); verifier('six bulles', (await p.$$('.bulles-urgence a')).length === 6); await photo('4b-bulles');
  await clic('.bulles-urgence a:last-child'); verifier('déshydratation en images', (await p.$$('.dessin')).length === 6 && /Cuillères à thé rases/.test(await texte()));
  await va('#/outils'); await photo('32-outils'); await clic('[data-a="lampe"][data-v="sos"]'); verifier('sans lampe, l’écran clignote', !!(await p.$('#flash'))); await p.$eval('#flash', (e) => e.click()); await att(100); verifier('éteint d’un toucher', !(await p.$('#flash')));
  await clic('[data-a="sifflet"]'); verifier('sifflet', !!(await p.$('[data-a="sifflet"][aria-pressed="true"]'))); await va('#/outils/demi-tour'); await att(100);
  await p.$eval('#demi-tour [name=h]', (e) => { e.value = '08:00'; e.dispatchEvent(new Event('input', { bubbles: true })); }); verifier('demi-tour calculé', /Fais demi-tour au plus tard à\s*1[1-3] h \d\d[\s\S]*noir à \d\d h/.test(await texte())); await photo('32-demi-tour');
  await va('#/outils/marche'); await p.$eval('#marche [name=km]', (e) => { e.value = '10'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await p.$eval('#marche [name=montee]', (e) => { e.value = '600'; e.dispatchEvent(new Event('input', { bubbles: true })); }); verifier('durée à pied', /3 h 30/.test(await texte())); await photo('32-marche');
  const incliner = (alpha, beta) => p.evaluate((o) => { for (const t of ['deviceorientationabsolute', 'deviceorientation']) window.dispatchEvent(Object.assign(new Event(t), o)); }, { alpha, beta, gamma: 0 });
  await va('#/outils/pente'); await att(300); await incliner(0, 34); verifier('pente', /34°[\s\S]*avalanches/.test(await texte())); await photo('32-pente');
  await va('#/outils/visee'); if (await p.$('[data-a="outils-gps"]')) { await clic('[data-a="outils-gps"]'); await att(800); } await incliner(0, 0); await att(700); await incliner(0, 0); await clic('[data-a="visee-noter"]'); await photo('32-visee');
  await p.setGeolocation({ latitude: 45.5017, longitude: -73.5545, accuracy: 8 }); await att(900); await incliner(27, 0); await att(700); await incliner(27, 0); await clic('[data-a="visee-noter"]'); await photo('32-visee-2'); verifier('deux visées : endroit trouvé', /L’endroit est à peu près ici[\s\S]*km au nord-ouest/.test(await texte())); await clic('[data-a="visee-mode"]');
  await p.setGeolocation({ latitude: 45.5017, longitude: -73.5673, accuracy: 8 }); await att(900);
  await va('#/sinistres'); verifier('sept sinistres, le feu en premier', (await p.$$('.sinistres a')).length === 7 && /^Feu de maison/.test(await p.$eval('.sinistres b', (e) => e.textContent))); await photo('29-sinistres');
  await va('#/guide/incendie'); verifier('incendie : partir et point de rencontre', /Sors tout de suite[\s\S]*Aucun point de rencontre/.test(await texte())); await photo('29-incendie');
  for (const x of ['feu-foret', 'deversement', 'tornade', 'seisme', 'tempete']) { await va('#/guide/' + x); await photo('29-' + x); }
  await va('#/guide/inondation'); await photo('29-inondation'); await clic('[data-a="je-pars"]'); verifier('je pars : mode bugout, à pied ou en voiture', /Tu pars comment/.test(await texte()) && await p.evaluate(() => document.documentElement.dataset.mode === 'bugout')); await va('#/panne'); await va('#/guide/deshydratation');
  await clic('.urgence'); await photo('29-urgence'); await clic('.bulles-urgence a:last-child'); verifier('feuille fermée même si on y est déjà', await p.$eval('#feuille', (e) => e.hidden));
  await va('#/carte'); await clic('[data-a="centrer"]'); await att(2500);
  await clic('[data-a="zones"]'); await photo('5-zones');
  await p.type('#zone input', 'Maison'); await clic('#zone button');
  await p.waitForFunction(() => /Prêt|incomplet/.test(document.querySelector('#avis').textContent), { timeout: 60000 });
  verifier('zone complète', /Prêt hors ligne : Maison\./.test(await texte()));
  verifier('sans la source des maisons, la zone reste bonne, dit pourquoi et les offre', /Maisons, Maison : \d+ morceaux? manque[\s\S]*(injoignable|réseau)[\s\S]*Ajouter les maisons à Maison/.test(await texte()));
  await clic('[data-a="fermer"]'); await clic('[data-a="point-ici"]'); await p.type('#point input[name=nom]', 'Chalet'); await clic('#point button.principal');
  await va('#/messages'); await clic('[data-a="jumeler"]'); await att(1200); await photo('6-messages');
  verifier('contacts reçus', /Alex/.test(await texte()));
  await va('#/proches'); verifier('mes proches : dernière position connue', /Alex\s*Vu il y a [\s\S]*km au/.test(await texte()) || /Alex\s*Vu à l’instant[\s\S]*km au/.test(await texte())); await photo('28-proches');
  await va('#/proches/position'); await clic('#position-auto [name=a]'); await photo('28-position-choix'); await clic('#position-auto button.principal'); await att(2500);
  verifier('position envoyée aux 3 heures, reçue', /Position aux 3 heures/.test(await texte()) && /Alex\s*Reçu/.test(await texte())); await photo('28-position');
  await va('#/messages'); verifier('message lisible sans l’app', /Position auto : 45\.50170, -73\.56730 à \d+ h \d\d/.test(await texte()));
  await va('#/proches/position'); await clic('[data-a="position-stop"]'); verifier('partage arrêté', !!(await p.$('#position-auto')));
  // État : le mien part, celui d'Alex arrive.
  await va('#/proches/etat'); await photo('35-choisir'); await clic('#position-auto [name=a]'); await clic('#position-auto button.principal'); verifier('état demandé avant l’envoi', /Choisis d’abord/.test(await texte()));
  await clic('[data-a="mon-etat"][data-v="ok"]'); await p.select('#position-auto [name=quoi]', 'etat'); await clic('#position-auto button.principal'); await att(2500);
  verifier('mon état part', /État aux 3 heures/.test(await texte()) && /Alex\s*Reçu/.test(await texte())); await photo('35-actif');
  await clic('[data-a="mon-etat"][data-v="aide"]'); verifier('aide : un deuxième toucher exigé', /Toucher encore/.test(await texte())); await clic('[data-a="mon-etat"][data-v="aide"]'); await att(2500);
  verifier('911 rappelé', /n’appelle pas les secours/.test(await texte())); await photo('35-aide');
  const quand = await p.evaluate(() => { const d = new Date(Date.now() - 2 * 36e5); return `${d.getDate()} à ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; });
  await p.evaluate((q) => window.__recu(`🤒 Malade, dit le ${q}. Nouvelles aux 3 h. Position auto : 45.53000, -73.60000 à 9 h 00 (±8 m)`), quand); await att(700);
  verifier('changement signalé', /Alex : Malade/.test(await p.$eval('#avis', (e) => e.textContent)) && !!(await p.$('#nav .pastille')));
  await va('#/proches'); verifier('Alex : Malade, dit il y a 2 h', /Alex : Malade\s*Dit il y a (2 h|1 h 59|120 min)/.test((await texte()).replace(/[\u00a0\u202f]/g, ' '))); await photo('35-proches');
  await va('#/messages/loin/' + encodeURIComponent('c:020202020202')); const messages = await texte(); verifier('messages lisibles sans l’app', /🙂 OK, dit le \d+ à \d+ h \d\d\. Nouvelles aux 3 h\./.test(messages) && /🆘 Besoin d’aide/.test(messages));
  await va('#/proches/etat'); await clic('[data-a="position-stop"]'); await att(1500);
  // Intentions : la mienne part, Alex la voit, puis la sienne arrive sur ma carte.
  await va('#/intention'); verifier('intention : l’endroit d’abord', /À quel endroit/.test(await texte()));
  await p.evaluate(() => { location.hash = '#/carte/voir/45.51000,-73.57000'; }); await att(900); await clic('#feuille summary'); await clic('#feuille a[href*="intention"]'); await att(300);
  await p.$eval('.mission input[value=fouiller]', (e) => e.click()); await p.type('#intention [name=nom]', 'École');
  await p.$eval('#intention', (f) => { const d = new Date(Date.now() + 864e5), z = (n) => String(n).padStart(2, '0'); f.jour.value = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; f.debut.value = '17:00'; f.fin.value = '19:00'; f.retour.value = '21:00'; f.nom.dispatchEvent(new Event('input', { bubbles: true })); });
  const demain = await p.evaluate(() => new Date(Date.now() + 864e5).getDate()), /* le jour de l’écran, pas celui de la machine d’essai */ attendu = `🎯 Fouiller : École, 45.51000, -73.57000, le ${demain} entre 17 h et 19 h, retour le ${demain} à 21 h #`;
  verifier('aperçu du message', (await p.$eval('#intention-texte', (e) => e.textContent)).startsWith(attendu)); await photo('36-forme'); await p.$eval('#vue', (e) => { e.scrollTop = 9999; }); await photo('36-forme-bas');
  await p.$eval('#intention button.principal', (e) => e.click()); await att(2500);
  const feu = () => p.$eval('#feuille', (e) => e.textContent.replace(/\s+/g, ' ')); verifier('intention partie, rendue, sur ma carte', /Fouiller : École/.test(await feu()) && /Demain, entre 17 h et 19 h/.test(await feu()) && /Alex ?Rendu à sa radio/.test(await feu()) && (await p.$$('.marque.prevue')).length === 1); await photo('36-mienne');
  const ident = await p.$eval('[data-intention]', (e) => e.dataset.intention.split('|')[1]);
  await p.evaluate((x) => window.__recu(`🎯 Vu : Fouiller École #${x}`), ident); await att(700); verifier('Alex a répondu Vu', /A répondu « Vu »/.test(await feu()));
  await p.evaluate(([x, j]) => window.__recu(`🎯 Je viens le ${j} à 17 h 30 : Fouiller École #${x}`), [ident, demain]); await att(700); verifier('Alex vient à 17 h 30', /Alex : vient à 17 h 30/.test(await feu()) && /avec Alex/.test(await p.$eval('.marque.prevue', (e) => e.textContent))); await photo('37-vient');
  await clic('[data-a="intention-attends"]'); await att(1500); verifier('je l’attends', /Sait que tu l’attends/.test(await feu()));
  await p.evaluate((j) => window.__recu(`🎯 Occuper : Chalet <b>, 45.53000, -73.60000, le ${j} à partir de 8 h, retour le ${j} à 20 h #zz9`), demain); await att(700);
  verifier('intention d’Alex annoncée et posée', /Alex : Occuper : Chalet <b>/.test(await p.$eval('#avis', (e) => e.textContent)) && (await p.$$('.marque.prevue')).length === 2);
  await p.evaluate(() => { location.hash = '#/carte/intention/' + encodeURIComponent('c:020202020202|zz9'); }); await att(1200); verifier('nom reçu échappé', /Chalet <b>/.test(await feu())); await photo('36-recue');
  await clic('[data-v^="Vu|"]'); await att(1500); verifier('Vu répondu', /Tu as répondu « Vu »/.test(await feu()));
  await clic('#feuille summary'); await p.$eval('#rejoindre input', (e) => { e.value = '09:30'; }); await photo('37-heure'); await clic('#rejoindre button'); await att(1500);
  verifier('je viens à une autre heure', /Tu viens à 9 h 30\. Rendu à sa radio, mais Alex n’a pas encore confirmé/.test(await feu()));
  await p.evaluate(() => window.__recu('🎯 Je t’attends : Occuper Chalet #zz9')); await att(700); verifier('Alex m’attend', /Alex t’attend/.test(await feu())); await photo('37-attend');
  await p.evaluate((j) => window.__recu(`🎯 Occuper : Chalet <b>, 45.53000, -73.60000, le ${j} à partir de 10 h, retour le ${j} à 20 h #zz9`), demain); await att(700); verifier('changée : on me redemande', /Ça a changé depuis ta réponse/.test(await feu())); await photo('37-change');
  await clic('[data-a="intention-vient"]'); await att(1500); verifier('je viens encore', /Tu viens à 10 h\./.test(await feu()));
  await clic('[data-a="fermer"]'); await att(300); await photo('36-carte');
  await va('#/proches'); verifier('qui va où', /Qui va où[\s\S]*Alex : Occuper[\s\S]*Tu viens à 10 h[\s\S]*Moi : Fouiller[\s\S]*Alex vient à 17 h 30/.test(await texte()) && /Alex[\s\S]*Malade/.test(await texte())); await photo('36-proches');
  await p.evaluate(() => window.__recu('🎯 De retour : Occuper Chalet #zz9')); await att(700); verifier('Alex de retour : retiré', !/Alex : Occuper/.test(await texte()));
  await p.evaluate((x) => { location.hash = '#/carte/intention/' + encodeURIComponent('moi|' + x); }, ident); await att(1200); await clic('#feuille a[href*="modifier"]'); await att(400);
  verifier('modifier : tout est repris', (await p.$eval('#intention', (f) => [f.nom.value, f.m.value, f.debut.value, f.fin.value, f.retour.value].join())) === 'École,fouiller,17:00,19:00,21:00');
  await p.$eval('#intention [name=fin]', (e) => { e.value = ''; }); await p.$eval('#intention button.principal', (e) => e.click()); await att(2000); verifier('réponse périmée ou gardée selon le changement', /Alex : (à redemander)/.test(await feu())); verifier('modifiée, pas doublée', /à partir de 17 h/.test(await feu()) && (await p.$$('.marque.prevue')).length === 1);
  await clic('[data-v^="De retour"]'); await att(1800); verifier('de retour : plus sur la carte', /Tu es de retour/.test(await feu()) && (await p.$$('.marque.prevue')).length === 0); await clic('[data-a="fermer"]');
  // En mission : j'annonce, Alex vient, je pars, j'approche, on se dit nos ETA, un danger, puis j'annule et je rentre.
  { const hm = (x = 0) => p.evaluate((m) => { const d = new Date(Date.now() + m * 6e4); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; }, x), recu = (t) => p.evaluate((x) => window.__recu(x), t), envoyes = async () => { const h = await p.evaluate(() => location.hash); await va('#/messages/loin/' + encodeURIComponent('c:020202020202')); const t = await texte(); await va(h); return t; }, feuVide = () => p.$eval('#feuille', (e) => e.hidden);
    await va('#/mission'); verifier('mission : rien en cours, deux départs possibles', /Annoncer où je vais[\s\S]*Partir sans l’annoncer/.test(await texte())); await photo('39-choisir');
    await va('#/intention/45.51000,-73.56700/Pont'); await p.$eval('#intention', (f) => { const d = new Date(Date.now() + 5 * 36e5); f.retour.value = `${String(d.getHours()).padStart(2, '0')}:00`; f.retour.dispatchEvent(new Event('input', { bubbles: true })); }); await p.$eval('#intention button.principal', (e) => e.click()); await att(2500);
    const n = await p.$eval('[data-intention]', (e) => e.dataset.intention.split('|')[1]), j = await p.evaluate(() => new Date(Date.now() + 36e5).getDate());
    await recu(`🎯 Je viens le ${j} à ${await hm(60)} : Me rendre Pont #${n}`); await att(700); await clic('#feuille [data-a="mission-debut"]'); await att(900);
    verifier('mission : direction, heure limite et qui vient', /Me rendre : Pont/.test(await texte()) && /Demi-tour au plus tard à\s*\d+ h/.test(await texte()) && /9[23]0 m/.test(await p.$eval('#ici-texte', (e) => e.textContent)) && /Avec toi[\s\S]*Alex[\s\S]*A dit/.test(await texte())); await photo('39-mission');
    await p.setGeolocation({ latitude: 45.5062, longitude: -73.5671, accuracy: 8 }); await att(1500);
    verifier('point de contrôle proposé à 500 m', /à 4\d0 m du but/.test(await p.$eval('[data-a="eta-demander"].principal', (e) => e.textContent))); await photo('39-controle');
    await clic('[data-a="eta-demander"]'); await att(1500); verifier('ETA demandée, rendue', /ETA demandée à .* rendue à sa radio/.test(await texte()));
    await recu(`🎯 ETA 10 min, à ${await hm(10)} : Me rendre Pont #${n}`); await att(700); verifier('ETA d’Alex', /Arrive à \d+ h[^,]*, dans (9|10) min/.test(await texte())); await photo('39-eta');
    await va('#/preparation'); await recu(`🎯 ETA? À 300 m du but à ${await hm()} : Me rendre Pont #${n}`); await att(800); verifier('sa question s’ouvre partout', !(await feuVide()) && /Alex demande ton ETA/.test(await p.$eval('#feuille', (e) => e.textContent))); await photo('39-question');
    await clic('#feuille [data-a="eta-dire"][data-v^="5>"]'); await att(1500); verifier('répondu en un toucher', await feuVide()); await va('#/mission'); verifier('plus de question', !/demande ton ETA/.test(await texte()));
    const f1 = await envoyes(); verifier('messages lisibles sans l’app', /🎯 ETA\? À 4\d0 m du but à \d+ h[^:]*: Me rendre Pont #/.test(f1) && /🎯 ETA 5 min, à \d+ h[^:]*: Me rendre Pont #/.test(f1));
    await clic('[data-a="danger-signaler"]'); await p.$eval('#danger input[value="Route bloquée"]', (e) => e.click()); await p.type('#danger [name=t]', 'arbre'); await photo('39-danger'); await p.$eval('#danger button.principal', (e) => e.click()); await att(1800);
    verifier('danger signalé, sur ma carte et chez Alex', /Tous l’ont reçu/.test(await p.$eval('#avis', (e) => e.textContent)) && /Dangers autour[\s\S]*Route bloquée, arbre/.test(await texte()) && /⚠️ Danger : Route bloquée, arbre, 45\.50620, -73\.56710, vu le/.test(await envoyes()));
    await recu(`⚠️ Danger : Glace <b>, 45.50900, -73.56700, vu le ${await p.evaluate(() => new Date().getDate())} à ${await hm()} #q2w`); await att(800); verifier('danger d’Alex', /Glace <b>[\s\S]*près du but\. Vu par Alex/.test(await texte())); await photo('39-dangers'); await p.$eval('#mission-dangers', (e) => e.scrollIntoView()); await photo('39-dangers-bas');
    await va('#/carte'); await att(900); verifier('dangers sur la carte', (await p.$$('.marque.genre-danger')).length === 2); await photo('39-carte');
    await va('#/carte/danger/' + encodeURIComponent('c:020202020202|q2w')); await att(900); await photo('39-fiche-danger'); await clic('[data-a="danger-masquer"]'); await att(400); verifier('danger retiré de ma carte', (await p.$$('.marque.genre-danger')).length === 1);
    await va('#/'); await photo('39-ouverture'); await va('#/mission'); await clic('[data-a="mission-rentrer"]'); verifier('annuler demande confirmation', !/Tu rentres/.test(await texte())); await clic('[data-a="mission-rentrer"]'); await att(1800);
    verifier('je rentre : par mon chemin, encore attendu', /Tu rentres\. Attendu à/.test(await texte()) && /Retour sur tes pas/.test(await p.$eval('#ici-texte', (e) => e.textContent))); await photo('39-rentre');
    await clic('[data-a="mission-fin"]'); await clic('[data-a="mission-fin"]'); await att(1800); const f2 = await envoyes(); verifier('annulé puis de retour, dits à Alex', /J’annule, je rentre : Me rendre Pont[\s\S]*De retour : Me rendre Pont/.test(f2) && /Partir sans l’annoncer/.test(await texte()));
    await va('#/carte'); await att(900); await p.evaluate(() => document.querySelector('.marque.genre-danger').click()); await att(400); await photo('39-mon-danger'); await clic('[data-a="danger-fini"]'); await clic('[data-a="danger-fini"]'); await att(1500); verifier('danger réglé', (await p.$$('.marque.genre-danger')).length === 0 && /⚠️ Danger fini : Route bloquée/.test(await envoyes()));
    // La mission d'Alex, vue par quelqu'un qui le rejoint.
    await recu(`🎯 Occuper : Chalet, 45.53000, -73.60000, le ${j} à partir de ${await hm(60)} #zz8`); await att(600); await va('#/carte/intention/' + encodeURIComponent('c:020202020202|zz8')); await att(900); await clic('[data-a="intention-vient"]'); await att(1500); await clic('#feuille [data-a="mission-debut"]'); await att(800);
    await recu(`🎯 ETA? À ${await hm()} : Occuper Chalet #zz8`); await att(700); verifier('question d’Alex en tête', /Alex demande ton ETA[\s\S]*Je ne viens plus/.test(await texte())); await photo('39-rejoint');
    await recu('🎯 J’annule, je rentre : Occuper Chalet #zz8'); await att(700); verifier('Alex annule : n’y va pas', /Alex a annulé et rentre\. N’y va pas pour rien/.test(await texte())); await photo('39-annule');
    await p.setGeolocation({ latitude: 45.5017, longitude: -73.5673, accuracy: 8 }); await att(700); await clic('[data-a="mission-fin"]'); await clic('[data-a="mission-fin"]'); await att(700); await recu('🎯 De retour : Occuper Chalet #zz8'); await att(700); if (!(await feuVide())) await clic('[data-a="fermer"]'); }
  // L'appel, puis le signal secret.
  { const recu = (t) => p.evaluate((x) => window.__recu(x), t), hm = () => p.evaluate(() => { const d = new Date(); return [d.getDate(), `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`]; }), feu = () => p.$eval('#feuille', (e) => (e.hidden ? '' : e.innerText)), avis = () => p.$eval('#avis', (e) => e.textContent), fil = async () => { await va('#/messages/loin/' + encodeURIComponent('c:020202020202')); return texte(); }, saisir = (s, t) => p.$eval(s, (e, x) => { e.value = x; }, t);
    await va('#/proches/appel'); await photo('40-appel'); await p.$eval('#appel button', (e) => e.click()); await att(1800); verifier('appel parti, silence expliqué', /0 sur 1[\s\S]*Rendu à sa radio[\s\S]*ne veut pas dire en danger/.test(await texte())); await clic('[data-a="appel-relancer"]'); verifier('pas de relance avant dix minutes', /Laisse-leur le temps/.test(await avis()));
    const id = /📣 Appel de [^:]+: comment vas-tu\? #([a-z0-9]{3})/.exec(await fil())[1], [j, h] = await hm(); await va('#/proches/appel');
    await recu(`🤕 Blessé, dit le ${j} à ${h}, en réponse à l’appel #${id}. Position auto : 45.53000, -73.60000 à ${h}`); await att(800); verifier('Alex a répondu Blessé', /1 sur 1[\s\S]*Alex : Blessé/.test(await texte())); await photo('40-reponse'); await va('#/proches'); verifier('état à jour, sans retard annoncé', /Alex : Blessé/.test(await texte()) && !/attendues aux 0/.test(await texte())); await photo('40-proches');
    await va('#/panne'); await recu(`📣 Appel de ${h} : comment vas-tu? #kk7`); await att(800); verifier('appel d’Alex ouvert partout', /Alex fait l’appel[\s\S]*Besoin d’aide/.test(await feu())); await photo('40-question');
    await clic('[data-a="fermer"]'); await recu('Allo'); await att(700); verifier('fermé, il ne revient pas tout seul', !(await feu())); await va('#/'); verifier('mais il reste à l’ouverture', /Alex fait l’appel/.test(await texte())); await clic('#vue [data-a="appel-dire"][data-v^="ok>"]'); await att(1600);
    verifier('répondu en un toucher, avec la position', !/fait l’appel/.test(await texte()) && /🙂 OK, dit le \d+ à \d+ h \d\d, en réponse à l’appel #kk7\. Position auto : 45\.50/.test(await fil()));
    await va('#/proches/signal'); await photo('41-regler'); await saisir('#signal [name=m1]', 'cannelle'); await saisir('#signal [name=m2]', 'tracteur'); await p.$eval('#signal button', (e) => e.click()); await att(300); verifier('mot trop connu refusé', /Trop courant/.test(await avis()));
    await saisir('#signal [name=m1]', 'Géranium'); await p.$eval('#signal button', (e) => e.click()); await att(400); await saisir('#signal-essai input', 'le tracteur et le geranium'); await p.$eval('#signal-essai button', (e) => e.click()); await att(300); verifier('signal vérifié, mots invisibles', /donnerait le signal\./.test(await avis()) && !/ne donnerait/.test(await avis()) && !/g[eé]ranium/i.test(await p.evaluate(() => JSON.stringify(localStorage))));
    await fil(); await p.type('#composer textarea', 'Le geranium est sur le tracteur'); await clic('#composer .principal'); await att(1500); verifier('chez moi, rien ne paraît', !(await feu()) && !/signal/i.test(await p.$eval('#vue', (e) => e.innerText)) && await p.evaluate(() => !localStorage.getItem('survie.signauxRecus')));
    await va('#/preparation'); await recu('Exercice : geranium, tracteur'); await att(900); verifier('exercice reconnu', /Exercice : Alex a donné le signal/.test(await feu())); await clic('#feuille [data-a="signal-regle"]');
    await recu('Tout va bien, le Tracteur est à côté du géranium'); await att(900); verifier('alerte chez le proche', /Alex a utilisé votre signal secret[\s\S]*N’écris pas que tu as compris[\s\S]*911[\s\S]*Dernière position/.test(await feu())); await photo('41-alerte');
    await clic('#feuille [data-a="signal-regle"]'); await clic('#feuille [data-a="signal-regle"]'); await att(400); await va('#/'); verifier('réglé', !/signal secret/.test(await texte())); await va('#/proches/signal'); await clic('[data-a="signal-effacer"]'); await clic('[data-a="signal-effacer"]'); }
  // En mission à deux : ma position part d'après la distance, celle d'Alex donne son heure d'arrivée.
  { const recu = (t) => p.evaluate((x) => window.__recu(x), t), hm = (x = 0) => p.evaluate((m) => { const d = new Date(Date.now() + m * 6e4); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; }, x), j = await p.evaluate(() => new Date(Date.now() + 36e5).getDate());
    const fil = async () => { await va('#/messages/loin/' + encodeURIComponent('c:020202020202')); const t = await texte(); await va('#/mission'); return t; };
    await recu(`🎯 Occuper : Tour, 45.52870, -73.56730, le ${j} à partir de ${await hm(60)} #tt2`); await att(600); await va('#/carte/intention/' + encodeURIComponent('c:020202020202|tt2')); await att(900); await clic('[data-a="intention-vient"]'); await att(1500); await clic('#feuille [data-a="mission-debut"]'); await att(1000);
    verifier('partage proposé selon la distance, pas imposé', /Dire où je suis en chemin\s*À 2,0 km, 1,0 km et 500 m du but, puis à l’arrivée/.test(await texte()) && !(await p.$eval('#partage-pas', (e) => e.checked)) && !/À \d+ m du but à .*Occuper Tour/.test(await fil()));
    await p.$eval('#partage-pas', (e) => e.click()); await att(1800); verifier('premier envoi, rendu', /Dernier envoi à .* rendu à 1 sur 1/.test(await texte())); await p.$eval('.partage', (e) => e.scrollIntoView({ block: 'end' })); await photo('42-partage'); verifier('position lisible sans l’app', /🎯 À 3000 m du but à \d+ h[^,]*, 45\.50170, -73\.56730 : Occuper Tour #tt2/.test(await fil()));
    await recu(`🎯 À 1800 m du but à ${await hm(-15)}, 45.51250, -73.56730 : Occuper Tour #tt2`); await recu(`🎯 À 900 m du but à ${await hm()}, 45.52060, -73.56730 : Occuper Tour #tt2`); await att(900);
    verifier('Alex avance : distance, âge et arrivée', /900 m du but maintenant\. À ce rythme, là vers \d+ h/.test(await texte())); await p.$eval('.partage', (e) => e.scrollIntoView({ block: 'end' })); await photo('42-avance');
    await clic('[data-a="mission-moyen"][data-v="velo"]'); await att(900); verifier('à vélo : un seul endroit en chemin', /À 1,5 km du but, puis à l’arrivée/.test(await texte())); await photo('43-velo'); await clic('[data-a="mission-moyen"][data-v="auto"]'); await att(900); verifier('en auto : à l’arrivée seulement', /en chemin\s*À l’arrivée\./.test(await texte())); await clic('[data-a="mission-moyen"][data-v="pied"]'); await att(900);
    await recu(`🎯 À 900 m du but à ${await hm()}, arrêt de 20 min, 45.52061, -73.56730 : Occuper Tour #tt2`); await att(800); verifier('Alex n’avance plus', /n’avance plus depuis 20 min/.test(await p.$eval('#avis', (e) => e.textContent)) && /même endroit depuis 20 min/.test(await texte()));
    await va('#/carte'); await att(800); verifier('Alex sur la carte, avec l’heure', /Alex, \d+ h/.test(await p.evaluate(() => [...document.querySelectorAll('.marque.radio')].map((e) => e.textContent).join('|')))); await va('#/mission');
    await p.setGeolocation({ latitude: 45.52865, longitude: -73.5673, accuracy: 8 }); await att(2200); verifier('rendu : dit tout de suite', /🎯 Sur place à \d+ h[^:]*: Occuper Tour #tt2/.test(await fil()));
    await p.setGeolocation({ latitude: 45.5017, longitude: -73.5673, accuracy: 8 }); await att(700); await clic('[data-a="mission-fin"]'); await clic('[data-a="mission-fin"]'); await att(700); await recu('🎯 De retour : Occuper Tour #tt2'); await att(500); }
  // Mes véhicules : l'auto trouvée par son nom, corrigée, et ce que demande un voyage.
  { await va('#/vehicules'); await clic('[data-a="vehicule-nouveau"]'); await p.type('#auto-cherche', 'mazda 3'); await p.waitForSelector('[data-a="vehicule-annee"]', { timeout: 6000 }); await clic('[data-a="vehicule-annee"][data-v="2018"]'); await att(500);
    verifier('auto trouvée par marque, modèle et année', /Mazda3 .*2018[\s\S]*2 L, 4 cylindres, 7,5 L aux 100 km/.test(await texte('#auto-trouve'))); await photo('43-choisir');
    await p.$eval('#auto-cherche', (e) => { e.value = 'infiniti qx60 2019'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await att(500); await clic('[data-a="vehicule-prendre"]'); await att(300);
    verifier('chiffres proposés, tous modifiables', (await p.$$eval('#vehicule input:not([type=radio])', (l) => l.map((e) => e.value).join('|'))) === 'Infiniti QX60 AWD 2019|10,9|13,1|74'); await photo('43-corriger');
    await p.$eval('#vehicule [name="hiver"]', (e) => { e.value = '14'; }); await clic('#vehicule .principal'); await att(500); await clic('[data-a="vehicule-niveau"][data-v$=">1"]'); await att(300); await p.type('#voyage-km', '637'); await att(200);
    const t = await texte(); verifier('plein, niveau et voyage', /Un plein : 675 km l’été, 525 km l’hiver/.test(t) && /Hiver\s*90 L\s*Il manque 16 L/.test(t) && /Été\s*70 L\s*Ça passe, il en resterait 4 L/.test(t)); await photo('43-vehicule');
    await va('#/inventaire/tenir'); verifier('véhicule dans l’inventaire', /Mes véhicules\s*Infiniti QX60 AWD 2019/.test(await texte())); }
  // À vélo ou en auto, les envois s'espacent et la durée change.
  { await va('#/mission'); await clic('[data-a="mission-moyen"][data-v="velo"]'); await att(200); verifier('mode choisi avant de partir', await p.$eval('[data-a="mission-moyen"][data-v="velo"]', (e) => e.getAttribute('aria-pressed') === 'true')); await photo('43-mode'); await clic('[data-a="mission-moyen"][data-v="pied"]'); }
  await va('#/messages/loin/' + encodeURIComponent('c:020202020202')); await p.type('#composer textarea', 'Bien reçu'); await clic('#composer .principal'); await att(500); await photo('7-fil');
  const fil = await texte();
  verifier('accusé de réception', /Bien reçu[\s\S]*reçu/.test(fil)); verifier('HTML reçu échappé', fil.includes('<b>ici</b>'));

  await va('#/preparation'); await p.evaluate(() => { window.partage = ''; Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => { window.partage = d.text; } }); });
  await clic('[data-a="partager-app"]'); await att(300); await photo('22-partage'); await clic('[data-a="partager-lien"]'); await att(200);
  verifier('lien de l’app partagé', /Survie_app\/raw\/apk\/survie\.apk\n/.test(await p.evaluate(() => window.partage))); await clic('[data-a="fermer"]');
  await va('#/lieux'); await att(700); verifier('lieux utiles tirés de la carte', /Hôpital et CLSC\s*Hôpital\s*(6|7)\d0 m au nord-ouest/.test(await texte())); await photo('14-lieux');
  await clic('#lieux a[href*="voir"]'); await att(1200); verifier('lieu ouvert sur la carte', (await p.$eval('#feuille h2', (e) => e.textContent)) === 'Hôpital'); await photo('14b-lieu');
  { const v = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), f = r('#feuille'), e = r('.epingle'), m = r('.moi'); return { h: f.height, e: e.bottom <= f.top && e.top >= 50, m: m.bottom <= f.top && m.top >= 50, x: [e.left, e.right, m.left, m.right] }; }); verifier('lieu : épingle et moi visibles au-dessus d’un petit menu', v.h < 340 && v.e && v.m && v.x.every((x) => x >= 0 && x <= 390), JSON.stringify(v)); }
  await clic('[data-a="fermer"]'); verifier('menu fermé : l’épingle reste', !!(await p.$('.epingle'))); await clic('.epingle'); verifier('épingle touchée : le menu revient', /Y aller[\s\S]*Enregistrer/.test(await p.$eval('#feuille', (e) => e.innerText)));
  await clic('[data-a="lieu-garder"]'); await att(300); verifier('lieu enregistré : le nom remplace l’épingle', !(await p.$('.epingle')) && await p.evaluate(() => [...document.querySelectorAll('.marque')].some((m) => m.textContent === 'Hôpital'))); await clic('#feuille summary'); await clic('[data-a="effacer-point"]'); await clic('[data-a="effacer-point"]'); await att(200);
  // Marche de 330 m vers le nord, puis retour demandé.
  await va('#/trajet'); await clic('[data-a="trajet-debut"]');
  for (let i = 1; i <= 6; i++) { await p.setGeolocation({ latitude: 45.5017 + i * 0.0005, longitude: -73.5673, accuracy: 8 }); await att(350); }
  verifier('trajet mesuré', /(2[5-9]|3[0-4])0 m/.test(await texte())); await photo('15-trajet');
  await va('#/bugout'); await va('#/trajet'); await clic('[data-a="trajet-retour"]'); await att(500);
  verifier('retour affiché sur l’accueil', /Retour sur tes pas[\s\S]*(2|3)\d0 m[\s\S]*Vers le sud, par ton chemin/.test(await texte())); await photo('15b-retour');
  await va('#/trajet'); await p.type('#trajet-garder input', 'Boucle'); await clic('#trajet-garder button'); await att(500);
  verifier('trajet gardé, retour toujours suivi', /Trajets gardés\s*Boucle/.test(await texte()));
  await va('#/carte/trajet/' + await p.$eval('[data-a="trajet-effacer"]', (e) => e.dataset.v)); await att(900); await photo('15c-carte');
  await va('#/trajet'); await p.$eval('details.region', (e) => { e.open = true; }); await clic('[data-a="trajet-retour"][data-v=""]'); await p.setGeolocation({ latitude: 45.5017, longitude: -73.5673, accuracy: 8 });
  await va('#/plan'); await p.type('[name=r0]', 'Érable du voisin <b>'); await p.type('[name=r1]', 'Bibliothèque'); await p.select('[name=p1]', await p.$eval('[name=p1] option:last-child', (e) => e.value)); await p.type('[name=horsTel]', '418 555-0100'); await p.type('[name=contacts]', 'Voisin 450 555-0101'); await clic('#plan button.principal');
  verifier('plan affiché, numéros à toucher', /Érable du voisin <b>/.test(await texte()) && (await p.$$('a[href="tel:4505550101"], a[href="tel:4185550100"]')).length === 2); await photo('16-plan');
  await clic('[data-a="plan-aller"]'); verifier('rendez-vous devenu destination', /Chalet/.test(await texte()));
  // Images de la personne : ajoutées à un guide, réduites, retrouvées après relance, retirables.
  await va('#/guide/auto-panne'); verifier('auto en panne et survoltage en dessins', (await p.$$('.dessin')).length === 9); await photo('27-auto');
  for (const id of ['scie-chaine', 'petit-moteur', 'affuter', 'auto-panne']) { await va('#/guide/' + id); verifier(`${id} lisible, sans débordement`, (await p.$$('ol li')).length >= 6 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
  // Images des manuels dans les guides sans dessin, et bulles selon la saison.
  for (const [id, n] of [['bandages', 6], ['fracture', 4], ['noeuds', 19], ['abri', 6], ['soleil-main', 3], ['abri-neige', 4], ['hemorragie', 2]]) {
    await va('#/guide/' + id); await p.waitForFunction(() => [...document.querySelectorAll('.photo-guide')].every((i) => i.complete));
    verifier(`${id} : ${n} images chargées`, await p.$$eval('.photo-guide', (l, k) => l.length === k && l.every((i) => i.naturalWidth > 300), n));
    await photo('g-' + id);
  }
  await p.evaluate(() => { const D = Date; window.__D = D; window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [2026, 6, 15, 14])); } static now() { return D.now(); } }; });
  await va('#/guides'); await clic('.urgence'); verifier('été : coup de chaleur en bulle, hypothermie dessous', /Coup de chaleur[\s\S]*Autre|Coup de chaleur/.test(await p.$eval('.bulles-urgence', (e) => e.innerText)) && /Gelé, confus/.test(await p.$eval('.hors-saison', (e) => e.innerText))); await photo('18-ete');
  await p.evaluate(() => { window.Date = window.__D; });
  await clic('.bulles-urgence a:nth-child(4)'); verifier('coup de chaleur en images', (await p.$$('.dessin')).length === 5); await photo('19-chaleur');
  await va('#/guide/etouffement');
  verifier('pas de bouton Croix-Rouge sans leur app', (await p.$('[data-a="croix-rouge"]')) === null);
  const [choix] = await Promise.all([p.waitForFileChooser(), clic('[data-a="image-ajouter"]')]);
  await choix.accept([IMAGE]); await p.waitForSelector('#mes-images img'); await att(400);
  await p.reload(); await p.waitForSelector('#mes-images img'); await att(300);
  verifier('mon image reste dans le guide, réduite', await p.$eval('#mes-images img', (i) => i.naturalWidth === 1600));
  await p.$eval('#mes-images', (e) => e.scrollIntoView()); await photo('17-mes-images');
  await clic('[data-a="image-effacer"]'); await clic('[data-a="image-effacer"]'); await att(400);
  verifier('mon image retirée', (await p.$$('#mes-images img')).length === 0);
  await va('#/inventaire/manque'); verifier('inventaire vide', /Eau\s*0 sur 12 L/.test(await manquants()));
  await combler('eau'); await p.type('#article input[name=volume]', '8,5'); await clic('#article button.principal');
  await combler('nourriture'); await p.type('#aliment input[name=nom]', 'Chili <b>'); await p.type('#aliment input[name=kcal]', '275'); await p.type('#aliment input[name=pour]', '150'); await p.type('#aliment input[name=poids]', '400'); await p.$eval('#aliment input[name=qte]', (e) => { e.value = ''; }); await p.type('#aliment input[name=qte]', '9');
  verifier('calories calculées en direct', /6\s597 kcal en tout\s*733 par emballage\. 3,6 kg\. 3 jours pour toi/.test(await texte()));
  await p.$eval('#aliment input[name=expire]', (e) => { const d = new Date(Date.now() + 10 * 864e5); e.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await photo('11-article'); await clic('#aliment button.principal');
  const reste1 = await manquants(); await photo('11-manque'); const lire = async (...l) => { let t = ''; for (const h of l) { await va('#/inventaire/' + h); t += await texte() + '\n'; } return t; }, inv = await lire('tenir', 'maison');
  verifier('inventaire compté', /Eau\s*8,5 sur 12 L/.test(reste1) && /Nourriture\s*2 jours/.test(inv) && /À manger\s*6\s597 sur 6\s600 kcal/.test(reste1) && /Chili <b>\s*Expire dans 10 jours/.test(inv));
  verifier('inventaire sans débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await va('#/inventaire'); await photo('11-inventaire'); verifier('inventaire : roue de sept catégories, six outils, sans défiler', (await p.$$('.roue-page .pastille-roue')).length === 7 && (await p.$$('.outils-inv > *')).length === 6 && await p.$eval('#vue', (e) => e.scrollHeight <= e.clientHeight + 2));
  await clic('.roue-page a[href$="provisions"]'); verifier('une catégorie : mes choses et leur endroit', /Chili <b>\s*Expire dans 10 jours\s*Maison/.test(await texte())); await photo('11-categorie'); await va('#/inventaire');
  // Expiration : une durée remplit la date, « Renouvelé » repart de là.
  const dans = (n) => p.evaluate((k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, n);
  const ouvrirArticle = (nom) => p.evaluate(async (n) => { const a = JSON.parse(localStorage['survie.inventaire']).find((x) => x.nom.includes(n)); if (!a) throw new Error('pas noté : ' + n); const b = document.createElement('button'); b.dataset.a = 'article'; b.dataset.v = a.id; document.querySelector('#vue').append(b); b.click(); b.remove(); }, nom), essence = () => p.evaluate(() => JSON.parse(localStorage.getItem('survie.inventaire')).find((a) => a.type === 'essence'));
  await choisirType('essence'); await p.type('#article [name=volume]', '25'); await p.$eval('#article [name=qte]', (e) => { e.value = '1'; }); await p.type('#article [name=duree]', '60');
  verifier('60 jours : la date se remplit', (await p.$eval('#article [name=expire]', (e) => e.value)) === (await dans(60))); await p.$eval('#article [name=duree]', (e) => e.scrollIntoView({ block: 'center' })); await photo('40-duree'); await clic('#article button.principal'); await att(100);
  verifier('bidon neuf : gardé, pas encore à remplacer', (await essence()).duree === 60 && !/À remplacer[\s\S]*Essence ou diesel/.test(await lire('remplacer')));
  await p.evaluate((j) => { const l = JSON.parse(localStorage.getItem('survie.inventaire')); l.find((a) => a.type === 'essence').expire = j; localStorage.setItem('survie.inventaire', JSON.stringify(l)); }, await dans(3)); await p.reload(); await att(500); await va('#/inventaire/remplacer');
  verifier('à 3 jours : à remplacer', /À remplacer\s*Essence ou diesel\s*Expire dans 3 jours/.test(await texte())); await p.$eval('.renouveler', (e) => e.scrollIntoView({ block: 'center' })); await photo('41-renouveler');
  await clic('.renouveler'); await att(100); verifier('renouvelé en un toucher : 60 jours de plus', (await essence()).expire === (await dans(60)) && (await essence()).qte === 1);
  await clic('.renouveler'); verifier('sans durée : demande la nouvelle date', /Chili <b> : renouvelé/.test(await p.$eval('#feuille', (e) => e.innerText))); await p.$eval('#renouveler [name=expire]', (e, j) => { e.value = j; e.dispatchEvent(new Event('input', { bubbles: true })); }, await dans(10)); await photo('42-nouvelle-date'); await clic('#renouveler button.principal'); await att(100);
  verifier('nouvelle date gardée', /Chili <b>\s*Expire dans 10 jours/.test(await texte()));
  await va('#/inventaire/maison'); await ouvrirArticle('Essence ou diesel'); await clic('[data-a="effacer-article"]'); await clic('[data-a="effacer-article"]'); await att(100); await va('#/inventaire');
  // Ajouter en images : groupes, recherche, nom libre, changer de sorte, enchaîner.
  await clic('[data-a="article"]'); verifier('11 groupes, bébé caché sans bébé', (await p.$$('#feuille [data-a=ajout-rayon]')).length === 11 && !/Bébé/.test(await p.$eval('#feuille', (e) => e.innerText))); await photo('43-groupes');
  await clic('#feuille [data-a="ajout-rayon"][data-v="lumiere"]'); verifier('un groupe : ses choses', /Lampe[\s\S]*Piles[\s\S]*Pile externe/.test(await p.$eval('#feuille', (e) => e.innerText))); await photo('44-groupe');
  await clic('[data-a="ajout-type"][data-v="batterie"]'); const vu = (n) => p.$eval(`#article [name=${n}]`, (e) => e.value.replace(/\s/g, ' ')); await p.type('#article [name=wh]', '1229'); verifier('pile : les Wh donnent les mAh et des repères', (await vu('taille')) === '332 162' && /47 recharges[\s\S]*Frigo/.test(await p.$eval('#litres', (e) => e.innerText))); await photo('51-pile');
  await p.$eval('#article [name=taille]', (e) => { e.value = ''; }); await p.type('#article [name=taille]', '26800'); verifier('pile : les mAh donnent les Wh', (await vu('wh')) === '99,2' && !/Frigo/.test(await p.$eval('#litres', (e) => e.innerText)));
  verifier('fiche : où, et les trois cases', (await p.$('#article select[name=dans]')) !== null && (await p.$$('#pars .puce')).length === 3); await clic('#pars [value=auto]'); await p.type('#article [name=nom]', 'Pile de poche'); await clic('#article button.principal');
  await va('#/depart/auto'); verifier('fiche : en voiture', /Pile de poche/.test(await texte())); await va('#/depart/pied'); verifier('pas à pied', !/Pile de poche/.test(await texte()));
  await va('#/depart/ranger/pied'); verifier('ce qui part : trois cases en haut', (await p.$$('.cases a')).length === 3); await photo('52-cases'); await clic('.cases a[href$="auto"]'); verifier('case « En voiture »', /Pile de poche/.test(await texte())); await photo('53-case');
  const toucher = () => p.evaluate(() => [...document.querySelectorAll('[data-a=depart-ou]')].find((b) => /Pile de poche/.test(b.textContent)).click()); await toucher(); await clic('[data-a="depart-mettre"][data-c="pied"]'); verifier('les deux boutons allumés ensemble', (await p.$$('#feuille .a-prendre[aria-pressed=true]')).length === 2); await photo('54-feuille'); await clic('[data-a="fermer"]'); await va('#/depart/ranger/pied'); verifier('à pied', /Pile de poche/.test(await texte())); await va('#/depart/ranger/auto'); verifier('et en voiture en même temps', /Pile de poche/.test(await texte()));
  await toucher(); await clic('#feuille [data-a="article"]'); const coches = () => p.$$eval('#pars input[type=checkbox]', (l) => l.filter((e) => e.checked).map((e) => e.value).join()); verifier('fiche : les deux cochés', (await coches()) === 'pied,auto'); await clic('#pars [value=auto]'); verifier('à pied seulement, possible', (await coches()) === 'pied'); await clic('#pars [value=reste]'); verifier('« Reste » éteint les deux', (await coches()) === 'reste'); await clic('[data-a="effacer-article"]'); await clic('[data-a="effacer-article"]'); await att(100); await va('#/inventaire'); await clic('[data-a="article"]');
  await p.type('#cherche-ajout', 'tylenol'); verifier('recherche par marque', (await p.$('#rayons [data-v="x-acetaminophene"]')) !== null); await p.$eval('#cherche-ajout', (e) => { e.value = ''; }); await p.type('#cherche-ajout', 'polisporin'); verifier('recherche avec une faute', (await p.$('#rayons [data-v="x-onguent"]')) !== null); await photo('45-faute'); await p.$eval('#cherche-ajout', (e) => { e.value = ''; }); await p.type('#cherche-ajout', 'riz'); await photo('45-recherche'); await clic('[data-a="ajout-aliment"]'); verifier('aliment trouvé et rempli', /Riz/.test(await p.$eval('#aliment [name=nom]', (e) => e.value)) && (await p.$eval('#aliment [name=kcal]', (e) => +e.value)) > 100); await clic('[data-a="fermer"]');
  await clic('[data-a="article"]'); await photo('45-groupes'); await clic('#feuille [data-v="sante"]'); await photo('45-g-sante'); for (const g of ['saignement', 'plaies', 'entorse', 'douleur', 'ventre', 'danger']) { await clic(`#feuille [data-v="${g}"]`); await photo('45-g-' + g); await clic('[data-a="ajout-retour"]'); }
  await clic('[data-v="saignement"]'); await clic('[data-v="mat-garrot"]'); verifier('garrot : sert à, pas pour', /Sert à\s*Un saignement grave[\s\S]*Pas pour\s*Le cou/.test(await texte())); await photo('45-garrot'); await clic('[data-a="fermer"]'); await clic('[data-a="article"]'); await clic('#feuille [data-v="sante"]');
  await clic('[data-a="ajout-rayon"][data-v="medicaments"]'); await clic('[data-v="x-antibio"]'); verifier('antibiotiques : nom et force, aucun conseil', /L’app ne donne ni dose ni conseil/.test(await texte()) && !!(await p.$('#article [name=taille]'))); await photo('45-antibio'); await clic('[data-a="fermer"]');
  await clic('[data-a="article"]'); await clic('#feuille [data-v="sante"]'); await clic('[data-a="ajout-rayon"][data-v="plaies"]'); await clic('[data-v="autre-plaies"]'); verifier('une chose à soi dans un groupe', /Autre chose : Petite plaie/.test(await texte())); await clic('[data-a="fermer"]');
  await clic('[data-a="article"]'); await p.type('#cherche-ajout', 'Violon'); await clic('[data-a="ajout-libre"]'); verifier('nom libre gardé', (await p.$eval('#article [name=nom]', (e) => e.value)) === 'Violon'); await p.type('#article [name=qte]', '2');
  await clic('[data-a="ajout-changer"]'); await chercherType('#feuille', 'outils'); verifier('changer de sorte garde le nom et la quantité', (await p.$eval('#article', (f) => ['type', 'nom', 'qte'].map((n) => f.elements.namedItem(n).value).join(' '))) === 'outils Violon 2'); await photo('46-choisi');
  await clic('#article [name=suite]'); verifier('enregistré, prêt pour le suivant', (await p.$('#feuille [data-a=ajout-rayon]')) !== null && /Violon/.test(await p.evaluate(() => localStorage.getItem('survie.inventaire')))); await clic('[data-a="fermer"]');
  await va('#/inventaire/maison'); await ouvrirArticle('Violon'); await clic('[data-a="effacer-article"]'); await clic('[data-a="effacer-article"]'); await att(100); await va('#/inventaire');
  // Chaque sorte dans sa mesure : argent en $, piles par format, médicaments en jours.
  const champ = (n, v) => p.$eval(`#article [name=${n}]`, (e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, v), effacer = async (nom) => { await va('#/inventaire/maison'); await ouvrirArticle(nom); await clic('[data-a="effacer-article"]'); await clic('[data-a="effacer-article"]'); await att(100); };
  await choisirType('argent'); verifier('argent : un montant, sans date ni auto', (await p.$('#article [name=montant]')) !== null && (await p.$('#article [name=expire]')) === null && (await p.$('#article [name=emporte]')) === null); await champ('montant', '240'); await photo('47-argent'); await clic('#article button.principal'); await att(100);
  await va('#/inventaire/categorie/garder'); await p.$eval('.phase.argent', (e) => e.scrollIntoView({ block: 'center' })); verifier('argent : total en $', /Argent comptant\s*240\s\$/.test(await texte())); await photo('48-argent-total');
  await clic('[data-a="argent-voir"]'); verifier('argent : caché', /Argent comptant\s*•••\s\$/.test(await texte()) && !/240/.test(await texte()));
  await va('#/inventaire'); await choisirType('piles'); await champ('qte', '8'); await clic('#article button.principal'); verifier('piles : le format est demandé', /Choisis d’abord le format/.test(await texte())); await clic('#sortes [data-v="AA"]'); await photo('49-piles'); await clic('#article button.principal'); await att(100);
  await choisirType('medicaments'); await champ('doses', '60'); await champ('parJour', '2'); verifier('60 doses à 2 par jour : 30 jours', /30 jours/.test(await p.$eval('#litres', (e) => e.innerText))); await photo('50-doses'); await clic('#article button.principal'); await att(100);
  await clic('[data-a="article"]'); await clic('#feuille [data-a="ajout-rayon"][data-v="lumiere"]'); verifier('groupe : 8 AA', /Piles\s*8 AA/.test(await p.$eval('#feuille', (e) => e.innerText))); await clic('[data-a="fermer"]');
  await va('#/inventaire/chercher'); await p.type('#cherche', 'e'); verifier('liste : chaque mesure', /60 doses, 2 par jour/.test(await texte()) && /8\s*piles/.test(await texte()) && /•••\s\$/.test(await texte())); await p.$eval('.montant', (e) => e.scrollIntoView({ block: 'center' })); await photo('51-mesures');
  await va('#/proches/envoyer'); verifier('partage : argent offert, pas coché', await p.$eval('#avec-argent input', (e) => !e.checked));
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('survie.inventaire')); delete l.find((a) => a.type === 'argent').montant; delete l.find((a) => a.type === 'piles').sorte; localStorage.setItem('survie.inventaire', JSON.stringify(l)); }); await p.reload(); await att(500); await va('#/inventaire/chercher'); await p.type('#cherche', 'p');
  verifier('déjà noté avant : gardé, à préciser', /Touche pour dire le montant/.test(await texte()) && /Touche pour dire le format/.test(await texte()) && /8\s*jeux/.test(await texte()));
  // Posologie recopiée de l'étiquette (demandé par Simon : « 2 pilules, puis 1 aux x heures »).
  await va('#/inventaire'); await choisirType('x-diarrhee'); await clic('#posologie summary'); verifier('posologie : rien de proposé', await p.$eval('#article', (f) => ['debut', 'suite', 'heures', 'max', 'note'].every((n) => !f.elements.namedItem('poso-' + n).value)));
  await champ('nom', 'Fauxmédic'); await champ('qte', '12'); for (const [n, v] of [['debut', '2'], ['suite', '1'], ['heures', '4'], ['max', '1'], ['note', 'Après chaque selle molle']]) await champ('poso-' + n, v);
  await clic('#article button.principal'); verifier('posologie : maximum impossible refusé', /plus petit qu’une prise/.test(await texte())); await champ('poso-max', '8'); await p.$eval('#posologie', (e) => e.scrollIntoView({ block: 'start' })); await photo('52-posologie'); await clic('#article button.principal'); await att(100);
  await va('#/inventaire/categorie/soigner'); verifier('posologie : pas dans la liste', /Fauxmédic/.test(await texte()) && !/puis 1|selle molle/.test(await texte())); await photo('53-posologie-liste');
  await ouvrirArticle('Fauxmédic'); verifier('posologie : lue en touchant le médicament, avec « J’en ai pris »', /2\s*pilules, puis 1, au moins 4\s*h entre deux prises, 8\s*pilules au plus en 24\s*h\. Après chaque selle molle\s*J’en ai pris/.test(await p.$eval('#feuille', (e) => e.innerText))); verifier('la fiche s’ouvre par le haut', (await p.$eval('#feuille', (e) => e.scrollTop)) === 0); await photo('54-posologie-touchee');
  await clic('#article button.principal'); await att(100); verifier('posologie : gardée après une correction', /"posologie":\{"unite":"pilule","debut":2/.test(await p.evaluate(() => localStorage.getItem('survie.inventaire'))));
  await va('#/inventaire'); await choisirType('lampe'); verifier('posologie : pas sur une lampe', (await p.$('#posologie')) === null); await clic('[data-a="fermer"]');
  for (const n of ['Argent comptant', 'Piles de rechange', 'Médicaments essentiels', 'Fauxmédic']) await effacer(n); await va('#/inventaire');
  // Sacs et lieux : créer, remplir, déplacer, situer, retrouver.
  await va('#/famille'); await clic('[data-a="personne"]'); await p.type('#personne [name=nom]', 'Alex'); await p.type('#personne [name=age]', '40'); await clic('#personne button.principal');
  await va('#/inventaire/endroits'); await clic('[data-a="contenant"][data-c="lieu"]'); await p.type('#contenant [name=nom]', 'Cave'); await clic('#contenant button.principal'); await att(200);
  await va('#/inventaire/endroits'); await photo('19-endroits'); await clic('[data-a="contenant"][data-c="sac"]'); await p.type('#contenant [name=nom]', 'Sac d’Alex'); await p.select('#contenant [name=a]', await p.$eval('#contenant [name=a] option:last-child', (e) => e.value));
  await p.type('#contenant [name=ou]', 'Garde-robe <b>'); await p.select('#contenant [name=p]', 'ici'); await photo('19-form-sac'); await clic('#contenant button.principal'); await att(300);
  const sacIci = await p.evaluate(() => location.hash); verifier('sac créé : à qui, où, quoi y mettre', /Sac d’Alex\s*Alex\s*Garde-robe <b>\s*Vérifié à l’instant/.test(await texte())); await clic('a[href$="/manque"]'); verifier('ce qui manque au sac', /Eau\s*0 sur 6 L/.test(await manquants()));
  await combler('eau'); await p.type('#article input[name=volume]', '4'); await clic('#article button.principal');
  await combler('sifflet'); await clic('[data-a="ecarter"]'); verifier('sifflet écarté de ce sac seulement', /Pas dans ce sac\s*Sifflet/.test(await texte()));
  await combler('couteau'); await p.type('#article input[name=qte]', '1'); await p.select('#article [name=dans]', await p.$$eval('#article [name=dans] option', (l) => l.find((o) => o.textContent === 'Cave').value)); await clic('#article button.principal');
  verifier('ajouté à la cave, pas au sac', await va(sacIci).then(async () => !/Couteau/.test(await texte())));
  await p.$eval('#vue', (e) => { e.scrollTop = 0; }); await att(3500); await va(sacIci); await photo('19-sac');
  await va('#/inventaire/maison'); await ouvrirArticle('Chili'); await clic('[data-a="deplacer"]');
  await p.$eval('#deplacer [name=qte]', (e) => { e.value = ''; }); await p.type('#deplacer [name=qte]', '3'); await clic('#deplacer button.principal');
  verifier('3 emballages déplacés, 6 restent', /Chili <b>\s*(Expire dans \d+ jours|× 6)/.test(await texte()));
  // Réserves fixes : deux chauffe-eau et cent kilos de riz comptent à la maison, pas dans l'auto.
  const jours = async (titre) => p.evaluate((t) => { const h = [...document.querySelectorAll('.chrono')].find((x) => x.querySelector('h2')?.textContent === t); return [...h.querySelectorAll('.jauges b')].map((b) => parseInt(b.textContent)); }, titre);
  await va('#/inventaire/tenir'); const avant = [await jours('Tu restes à la maison'), await jours('Tu pars en auto')];
  await va('#/inventaire/maison'); await choisirType('eau'); await clic('[data-a="modele-eau"][data-v="0"]'); await p.keyboard.type('2');
  verifier('chauffe-eau : litres et jours en direct', /363,7 L en tout\s*90 jours pour toi/.test(await texte()) && await p.$eval('#article [name=emporte]', (e) => e.value === 'rien')); await photo('23-chauffe-eau'); await clic('#article button.principal');
  await clic('[data-a="aliment"]'); await p.type('#aliment [name=nom]', 'riz blanc'); await clic('[data-a="choisir-aliment"]'); await p.type('#aliment [name=poids]', '25000'); await p.$eval('#aliment [name=qte]', (e) => { e.value = ''; }); await p.type('#aliment [name=qte]', '4');
  verifier('baril de 25 kg proposé comme fixe', /100 kg/.test(await texte()) && await p.$eval('#aliment [name=emporte]', (e) => e.value === 'rien'));
  await p.select('#aliment [name=emporte]', 'part'); await clic('#aliment button.principal'); verifier('combien emporter, demandé', /Écris combien d’emballages/.test(await texte()));
  await p.$eval('#aliment [name=part]', (e) => { e.value = '0,4'; }); await photo('24-riz'); await clic('#aliment button.principal');
  await choisirType('eau'); await clic('[data-a="modele-eau"][data-v="4"]'); await p.type('#article [name=volume]', '200'); await clic('#article button.principal');
  await va('#/inventaire/tenir'); await att(3500); await photo('25-previsions');
  const reste = await jours('Tu restes à la maison'), auto = await jours('Tu pars en auto');
  verifier(`fixe compté à la maison seulement (${JSON.stringify([avant, reste, auto])})`, reste[0] === Math.floor((8.5 + 4 + 363.7) / 4) && reste[1] === avant[0][1] && auto[0] === avant[1][0] && auto[1] === avant[1][1] && /La nourriture manque en premier/.test(await texte()) && /faute de gaz/.test(await texte()));
  // L'inventaire relié : eau à traiter, gaz, génératrice, et ce qui aiderait le plus.
  const ajouter = async (type, champs, puce) => { await choisirType(type); if (puce) await clic(puce); for (const [k, v] of Object.entries(champs)) { await p.$eval(`#article [name=${k}]`, (e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); } await att(100); };
  await clic('[data-a="objectif"][data-v="30"]'); await va('#/inventaire');
  const liens = async () => { const t = await lire('manque', 'tenir'); await va('#/inventaire'); return t; };
  verifier('liens : eau sans traitement et riz sans feu', /200 L de plus attendent un traitement/.test(await liens()) && /pas assez de feu pour la cuire/.test(await liens()));
  verifier('ce qui aiderait le plus', /Ce qui t’aiderait le plus/.test(await liens()));
  await ajouter('traitement', { qte: '3', contenu: '50' }); verifier('pastilles reliées à l’eau, en direct', /De quoi traiter 150 L\s*Il restera 50 L sans traitement, sur 200/.test(await texte())); await photo('26-pastilles'); await clic('#article button.principal');
  await ajouter('rechaud', {}); await p.type('#article [name=nom]', 'WhisperLite International'); verifier('réchaud : le modèle dit ce qu’il brûle', (await p.$$eval('#brule input', (l) => l.filter((e) => e.checked).map((e) => e.name).join())) === 'brule-naphta,brule-essence' && /monoxyde/.test(await texte())); await photo('55-rechaud'); await clic('[data-a="fermer"]');
  await ajouter('propane', {}, '[data-a="grosseur-gaz"][data-v="9000"]'); verifier('bonbonne reliée à la cuisson', /9 kg de gaz/.test(await texte())); await photo('26-gaz'); await clic('#article button.principal');
  await ajouter('generatrice', {}, '[data-a="conso"][data-v="0,5"]'); await clic('#article button.principal');
  await ajouter('essence', { volume: '20' }); await clic('#article button.principal');
  verifier('génératrice reliée à l’essence', /20 L : 40 heures, soit 10 jours à 4 heures par jour/.test(await liens()));
  verifier('objectif de 30 jours : riz cuit, eau couverte', !/pas assez de feu|impossibles à boire/.test(await liens())); await va('#/inventaire/manque'); await p.$$eval('h2', (l) => l.find((h) => h.textContent.includes('dépend')).scrollIntoView()); await att(3500); await photo('26-liens');
  verifier('liens sans débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await va('#/inventaire/tenir'); await clic('[data-a="objectif"][data-v="3"]');
  await va('#/inventaire/maison'); verifier('beaucoup de choses : par catégories', (await p.$$('.carreaux a[href^="#/inventaire/maison/"]')).length > 2); await photo('25-maison'); await va('#/inventaire/chercher'); await p.$eval('#cherche', (e) => { e.value = ''; }); await p.type('#cherche', 'a'); verifier('réserves fixes marquées', /Chauffe-eau 40 gallons\s*Maison\s*363,7 L en tout, reste à la maison/.test(await texte()) && /0,4 sur 4 à emporter/.test(await texte()));
  verifier('prévisions sans débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const nom of ['Chauffe-eau', 'Riz blanc', 'Baril', 'Filtre, pastilles', 'Propane', 'Génératrice', 'Essence']) { await ouvrirArticle(nom); await clic('[data-a="effacer-article"]'); await clic('[data-a="effacer-article"]'); await att(150); }
  // Aliment choisi dans la liste de Santé Canada, rangé dans le sac.
  await va('#/sacs'); await p.$eval('#vue .liste a', (e) => e.click()); await clic('[data-a="aliment"]'); await p.type('#aliment input[name=nom]', 'beurre arach'); await photo('20-propositions');
  await clic('[data-a="choisir-aliment"]'); await p.type('#aliment input[name=poids]', '500'); verifier('beurre d’arachide : 589 kcal pour 100 g', /2\s945 kcal en tout/.test(await texte())); await photo('20-aliment'); await clic('#aliment button.principal');
  // Étiquette fabriquée pour l'essai, lue par l'app elle-même.
  const lirePhoto = async (html, delai = 45000) => {
    const f = await nav.newPage(); await f.setViewport({ width: 700, height: 900 }); await f.setContent(html); await f.screenshot({ path: '/tmp/etiquette.png' }); await f.close(); await p.bringToFront();
    const [ch] = await Promise.all([p.waitForFileChooser(), clic('[data-a="photo-etiquette"]')]); await ch.accept(['/tmp/etiquette.png']);
    await p.waitForFunction(() => /Lu :|rien pu lire|pas marché/.test(document.querySelector('#lecture')?.textContent ?? ''), { timeout: delai });
  };
  const L = (a, b = '') => `<tr><td style="border-top:2px solid #000">${a}</td><td style="border-top:2px solid #000;text-align:right">${b}</td></tr>`;
  await clic('[data-a="aliment"]'); await lirePhoto(`<table style="font:28px 'Liberation Sans';width:640px;margin:20px;border:3px solid #000;padding:12px"><tr><td colspan=2><b style="font-size:44px">Nutrition Facts<br>Valeur nutritive</b><br>Per 2 bars (46 g)<br>pour 2 barres (46 g)</td></tr>${L('<b>Calories 210</b>', '% valeur quotidienne')}${L('Fat / Lipides 9 g', '13 %')}${L('Carbohydrate / Glucides 31 g', '10 %')}${L('Protein / Protéines 4 g')}${L('Sodium 135 mg', '6 %')}</table>`);
  verifier('étiquette lue sur l’appareil', /Lu : 210 calories pour 46 g\. Le compte concorde/.test(await texte()) && await p.$eval('#aliment', (f) => f.kcal.value === '210' && f.pour.value === '46')); await photo('21-etiquette');
  await lirePhoto('<p style="font:30px sans-serif">Bonjour</p>'); verifier('photo sans tableau : l’app le dit', /rien pu lire/.test(await texte())); await clic('[data-a="fermer"]');
  await clic('[data-a="aliment"]'); await p.type('#aliment input[name=nom]', 'riz blanc'); await clic('[data-a="choisir-aliment"]'); await clic('#aliment button.principal'); verifier('sans le poids, l’app demande', /Écris le contenu de l’emballage/.test(await texte()));
  await p.type('#aliment input[name=poids]', '1000'); await clic('#aliment button.principal'); await p.evaluate(() => [...document.querySelectorAll('[data-a=depart-ou]')].find((b) => /Riz blanc/.test(b.textContent)).click()); verifier('riz à cuire dans le sac', /Riz blanc, sec\s*3\s650 kcal, à cuire/.test(await texte())); await photo('20-chose'); await clic('[data-a="plus"]'); verifier('quantité changée dans la petite feuille', (await p.$eval('#feuille .qte', (e) => e.innerText)).trim() === '2'); await clic('[data-a="moins"]'); await clic('[data-a="fermer"]'); await p.$eval('#vue', (e) => { e.scrollTop = 0; }); await att(3500); await photo('20-sac');
  await va('#/sacs'); verifier('jours sans cuisson', /Nourriture\s*2 jours\s*1 jour de nourriture à cuire ne compte pas, faute de gaz/.test(await texte()));
  await va('#/inventaire/maison');
  // Un article noté en repas avant la 0.9 garde sa valeur, marquée comme estimée.
  await p.evaluate(() => { const k = 'survie.inventaire', l = JSON.parse(localStorage[k]); l.push({ id: 'vieux', type: 'nourriture', nom: 'Vieux repas', qte: 3 }); localStorage[k] = JSON.stringify(l); }); await p.reload(); await att(700);
  await va('#/inventaire/chercher'); await p.$eval('#cherche', (e) => { e.value = ''; }); await p.type('#cherche', 'vieux'); verifier('ancien repas converti', /Vieux repas\s*Maison\s*2\s200 kcal, estimées/.test(await texte())); await ouvrirArticle('Vieux'); await clic('[data-a="effacer-article"]'); await clic('[data-a="effacer-article"]');
  await va('#/inventaire/tenir'); verifier('deux calculs séparés', /Eau\s*3 jours\s*Nourriture\s*4 jours[\s\S]*Tu pars à pied, avec tes sacs\s*Eau à boire\s*2 jours\s*Nourriture\s*2 jours/.test(await texte()));
  await photo('19-inventaire'); await va('#/inventaire/chercher'); await p.$eval('#cherche', (e) => { e.value = ''; }); await p.type('#cherche', 'couteau'); verifier('retrouvé : dans la cave', /Couteau[^\n]*\s*Cave/.test(await texte())); await p.$eval('#cherche', (e) => { e.value = ''; }); await p.type('#cherche', 'shampoo'); verifier('pas encore noté : à ajouter tout de suite', /rien noté sous ce nom[\s\S]*Shampoing/.test(await texte())); await clic('#trouvailles [data-v="x-shampoing"]'); verifier('la fiche s’ouvre', /Shampoing/.test(await p.$eval('#article .choisi', (e) => e.innerText))); await clic('[data-a="fermer"]');
  await p.$eval('#cherche', (e) => e.scrollIntoView()); await photo('19-cherche');
  await va('#/bugout/partir'); await clic('#roue a[href="#/sacs"]'); verifier('bugout : où est le sac, en deux touchers', /Sac d’Alex[\s\S]*Garde-robe <b>/.test(await texte())); await photo('19-bugout');
  await va('#/depart/pied'); verifier('à pied : le sac, sous son endroit', /Garde-robe <b>[\s\S]*Sac d’Alex[\s\S]*Partir maintenant/.test(await texte())); await clic('[data-a="depart-pris"]'); verifier('sac pris', (await p.$$('.a-prendre[aria-pressed=true]')).length === 1); await photo('50-pied');
  await va('#/depart/auto/choisir'); await p.evaluate(() => [...document.querySelectorAll('.a-prendre')].find((b) => /Couteau/.test(b.textContent)).click()); await va('#/depart/auto'); verifier('en voiture : le couteau de la cave en plus', /Cave[\s\S]*Couteau/.test(await texte())); await va('#/depart/pied'); verifier('à pied : pas le couteau', !/Couteau/.test(await texte()));
  // Tout le setup passe à un deuxième téléphone, vide, puis revient.
  await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async (o) => { window.__f = o.files ? await o.files[0].text() : o.text; }; });
  await va('#/proches/envoyer'); await photo('28-envoyer'); await p.type('#partage-envoi [name=nom]', 'Alex <b>'); await clic('#partage-envoi button[value=loin]'); await p.waitForSelector('.code-partage', { timeout: 8000 }); await photo('28-code');
  const code = await p.$eval('.code-partage', (e) => e.textContent), fichier = await p.evaluate(() => window.__f);
  verifier('message chiffré, assez court pour Messenger', fichier.length > 500 && fichier.length < 15000 && /survie\.apk/.test(fichier) && !/Riz |Sac d|Chili/.test(fichier)); writeFileSync('/tmp/partage-survie.txt', fichier);
  const ctx2 = await nav.createBrowserContext(), q = await ctx2.newPage(); q.on('pageerror', (e) => erreurs.push('2e : ' + e.message)); await q.setViewport({ width: 390, height: 844 });
  await q.goto('http://localhost:4179/#/proches/recevoir', { waitUntil: 'load' }); await att(600);
  await q.evaluate(() => { navigator.clipboard.readText = async () => 'allo'; }); await q.$eval('[data-a="partage-coller"]', (e) => e.click()); await q.waitForSelector('#partage-colle'); await q.evaluate(() => document.querySelector('#feuille [data-a="fermer"]').click());
  await q.screenshot({ path: `${out}/31-recevoir.png` }); await q.evaluate((t) => { navigator.clipboard.readText = async () => 'Alex :\n' + t; }, fichier); await q.$eval('[data-a="partage-coller"]', (e) => e.click()); await q.waitForSelector('#partage-recu [name=code]'); await q.screenshot({ path: `${out}/31-code.png` }); await q.type('#partage-recu [name=code]', 'AAAA-AAAA-AAAA'); await q.$eval('#partage-recu button.principal', (e) => e.click()); await att(1500);
  verifier('mauvais code refusé', /Code incorrect/.test(await q.evaluate(() => document.body.innerText)));
  await q.$eval('#partage-recu [name=code]', (e, c) => { e.value = c.toLowerCase(); }, code); await q.$eval('#partage-recu button.principal', (e) => e.click()); await q.waitForSelector('[data-a="partage-accepter"]', { timeout: 8000 }); await q.screenshot({ path: `${out}/28-recevoir.png` });
  verifier('aperçu avant d’accepter', /De Alex <b>[\s\S]*choses ajoutées/.test(await q.evaluate(() => document.body.innerText)));
  await q.$eval('[data-a="partage-accepter"]', (e) => e.click()); await att(900);
  const compte = (g) => g.evaluate(() => ['inventaire', 'contenants', 'famille'].map((k) => JSON.parse(localStorage.getItem('survie.' + k) ?? '[]').length).join());
  verifier('même inventaire, mêmes sacs, même famille', (await compte(q)) === (await compte(p)) && !/^0/.test(await compte(q)));
  await q.evaluate(() => { location.hash = '#/sacs'; }); await att(300); verifier('sacs visibles sur l’autre téléphone', /Sac d’Alex/.test(await q.evaluate(() => document.body.innerText)));
  await q.evaluate(() => { location.hash = '#/proches'; }); await att(300); await q.$eval('[data-a="partage-annuler"]', (e) => e.click()); await att(500); verifier('retour en arrière', /^0,1,0$/.test(await compte(q)));
  // Deuxième envoi, par fichier : le code de la maison est déjà connu, rien à taper.
  await q.evaluate(() => { location.hash = '#/proches/recevoir'; }); await att(300); await (await q.$('#partage-fichier [name=f]')).uploadFile('/tmp/partage-survie.txt'); await q.$eval('#partage-fichier button', (e) => e.click()); await q.waitForSelector('[data-a="partage-accepter"]', { timeout: 8000 }); verifier('deuxième envoi : ouvert sans code', true); await q.evaluate(() => { location.hash = '#/'; }); await att(300);
  // Le même setup, d'écran à caméra. La caméra simulée voit l'écran du premier téléphone un peu flou et de travers.
  await va('#/panne'); await va('#/proches/envoyer'); await clic('#partage-envoi button.principal'); await p.waitForSelector('#qr-defile'); await att(400); await photo('30-montrer');
  const total = await p.evaluate(() => +(/dans (\d+) images/.exec(document.body.innerText)?.[1] ?? 1)), vues = new Set();
  for (let i = 0; i < 400 && vues.size < total; i++) { vues.add(await p.$eval('#qr-defile', (c) => c.toDataURL())); await att(70); }
  verifier(`toutes les images défilent (${total})`, vues.size === total);
  await q.evaluate((l) => {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); let i = 0; window.__cam = [];
    Promise.all(l.map((u) => { const im = new Image(); im.src = u; return im.decode().then(() => im); })).then((ims) => setInterval(() => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#665'; g.fillRect(0, 0, 1280, 720); g.translate(640, 360); g.rotate(.06); g.filter = 'blur(1px)'; g.drawImage(ims[i++ % ims.length], -270, -270, 540, 540); }, 220));
    navigator.mediaDevices.getUserMedia = async () => { const f = c.captureStream(15); window.__cam.push(...f.getTracks()); return f; };
    location.hash = '#/proches/recevoir';
  }, [...vues]);
  await att(500); await q.screenshot({ path: `${out}/30-recevoir.png` }); await q.$eval('[data-a="qr-lire"]', (e) => e.click()); await q.waitForSelector('#viseur video'); await att(900); await q.screenshot({ path: `${out}/30-viser.png` });
  await q.waitForSelector('[data-a="partage-accepter"]', { timeout: 45000 }); verifier('QR lu, caméra fermée', /De Alex <b>/.test(await q.evaluate(() => document.body.innerText)) && await q.evaluate(() => window.__cam.every((t) => t.readyState === 'ended')));
  await q.$eval('[data-a="partage-accepter"]', (e) => e.click()); await att(900); verifier('QR : même inventaire de l’autre côté', (await compte(q)) === (await compte(p)));
  await clic('[data-a="qr-fin"]'); verifier('fin du code', !(await p.$('#qr-defile')));
  await ctx2.close(); await va('#/preparation');
  // Une fiche dit où est le matériel, sous l'étape qui s'en sert.
  await va('#/guide/hemorragie'); await att(200); verifier('fiche : matériel pas noté, après les gestes', /Pas noté dans ton inventaire[\s\S]*Garrot/.test(await texte()));
  await clic('[data-a="materiel-ajouter"][data-v="garrot"]'); verifier('type garrot choisi d’avance', (await p.$eval('#article [name=type]', (e) => e.value)) === 'mat-garrot'); await p.$eval('#article [name=qte]', (e) => { e.value = '1'; }); await clic('#article button.principal'); await att(400);
  verifier('fiche : le garrot est à la maison, à l’étape 3', /Garrot : Maison/.test(await p.$eval('.guide ol li:nth-child(3) .ou-prendre', (e) => e.textContent))); await p.$eval('.guide ol li:nth-child(3)', (e) => e.scrollIntoView()); await photo('38-fiche'); await va('#/preparation'); await att(300);
  await clic('a[href="#/sacs"]'); await photo('19-sacs'); await p.$eval('#vue .liste a', (e) => e.click()); await att(300); await clic('#vue a[href*="carte/voir"]'); await att(1200); await photo('19-sac-carte'); await va('#/preparation');
  // Sept mois plus tard, le sac est à vérifier. Le vérifier le remet à jour.
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (localStorage[k].includes('"genre":"sac"')) localStorage[k] = localStorage[k].replace(/("genre":"sac".*?"verifie":)\d+/, `$1${Date.now() - 213 * 864e5}`); });
  await p.reload(); await att(800); verifier('rappel des 6 mois sur l’accueil', /1 sac à vérifier/.test(await texte()));
  await va('#/sacs'); await p.$eval('#vue .liste a', (e) => e.click()); await clic('[data-a="sac-verifie"]'); await va('#/preparation'); verifier('rappel levé après vérification', !/à vérifier/.test(await texte()));
  // Une trousse dans le sac : créée, remplie, sortie, remise, effacée.
  const lien = (t) => p.evaluate((x) => [...document.querySelectorAll('#vue a')].find((e) => e.textContent.includes(x))?.click(), t);
  await va('#/sacs'); await p.$eval('#vue .liste a', (e) => e.click()); await att(250); const duSac = (await p.$$('#vue [data-a="depart-ou"][data-v^="a:"]')).length;
  await clic('[data-a="boite"]'); await photo('19-boite'); await clic('[data-a="boite-neuve"][data-v^="Trousse"]');
  verifier('trousse dans le sac : le chemin se lit', /Trousse de premiers soins[\s\S]*Dans Sac d’Alex, Garde-robe <b>|Trousse de premiers soins[\s\S]*Dans Sac d’Alex/.test(await texte()) && /Avec tout le reste de Sac d’Alex/.test(await texte()));
  await lien('Ce qui manque et la vérification'); await att(250); await clic('[data-a="depart-ou"][data-v^="a:"]'); await clic('[data-a="deplacer"]');
  await p.evaluate(() => { const v = document.querySelector('#deplacer [name=vers]'); v.value = [...v.options].find((o) => /^Trousse/.test(o.textContent)).value; }); await clic('#deplacer button.principal');
  verifier('la chose est dans la trousse, plus dans le sac', (await p.$$('#vue [data-a="depart-ou"][data-v^="a:"]')).length === duSac - 1 && /Trousse de premiers soins\s*1 chose/.test(await texte())); await photo('19-sac-trousse');
  await lien('Trousse de premiers soins'); await att(250); verifier('dedans', (await p.$$('#vue [data-a="depart-ou"][data-v^="a:"]')).length === 1); await photo('19-trousse');
  await clic('[data-a="contenant"][data-v]'); await photo('19-form-trousse'); verifier('dans un sac, ni personne ni carte à choisir', await p.evaluate(() => [...document.querySelectorAll('#contenant [data-sans]')].every((e) => !e.offsetParent)));
  await p.select('#contenant [name=dedans]', ''); await clic('#contenant button.principal'); await va('#/sacs'); verifier('sortie du sac : deux sacs', /Trousse de premiers soins/.test(await texte()));
  await lien('Sac d’Alex'); await att(250); await clic('[data-a="boite"]'); await clic('[data-a="ranger"]'); await va('#/sacs'); verifier('remise dans le sac', !/Trousse de premiers soins/.test(await p.$eval('#vue', (e) => e.innerText)));
  await lien('Sac d’Alex'); await att(250); await lien('Trousse de premiers soins'); await att(250); await clic('[data-a="contenant"][data-v]'); await clic('[data-a="effacer-contenant"]'); await clic('[data-a="effacer-contenant"]'); await att(200);
  await va('#/sacs'); await lien('Sac d’Alex'); await att(250); verifier('trousse effacée, contenu resté dans le sac', (await p.$$('#vue [data-a="depart-ou"][data-v^="a:"]')).length === duSac);
  await va('#/sacs'); await p.$eval('#vue .liste a', (e) => e.click()); await clic('[data-a="contenant"][data-v]'); await clic('[data-a="effacer-contenant"]'); await clic('[data-a="effacer-contenant"]'); await att(200);
  await va('#/inventaire/maison'); verifier('sac effacé, contenu revenu à la maison', (await p.$$eval('.carreaux a[href^="#/inventaire/maison/"] small', (l) => l.reduce((s, e) => s + parseInt(e.textContent), 0))) === 7);
  verifier('sacs sans débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  horsLigne = true; externes = 0; await p.setOfflineMode(false);
  await p.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
  await p.goto('http://localhost:4179/#/carte', { waitUntil: 'load' }); await p.reload(); await att(4000); await photo('8-carte-hors-ligne');
  verifier('carte hors ligne sans aucune requête externe', externes === 0);
  // Une deuxième zone, à l'est de la première, laisse un trou.
  await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('survie'); r.onsuccess = () => { const o = r.result.transaction('zones', 'readwrite').objectStore('zones'), g = o.getAll(); g.onsuccess = () => { const z = g.result[0], d = z.bbox[2] - z.bbox[0]; o.put({ ...z, id: 'est', nom: 'Est', bbox: [z.bbox[2] + 9 * d, z.bbox[1], z.bbox[2] + 12 * d, z.bbox[3]] }).onsuccess = () => ok(); }; }; }));
  await p.reload(); await att(2500); await clic('[data-a="zones"]'); await photo('9c-trous');
  verifier('trou signalé', /Un trou entre tes zones/.test(await texte()) && /Entre (Maison et Est|Est et Maison)/.test(await texte()));
  await clic('[data-a="voir-zones"]'); await att(1200); await photo('9d-trou-carte');
  verifier('trou sur la carte', (await p.$$eval('.marque.trou', (l) => l.length)) === 1);
  await clic('.marque.trou'); verifier('zone du trou proposée', /Maison|Est/.test(await p.$eval('#zone input', (e) => e.value))); await photo('9e-combler'); await clic('[data-a="fermer"]');
  await va('#/bugout'); await va('#/carte'); await att(1500); await photo('9-carte-jour'); await clic('[data-a="zones"]'); await photo('9a-zones'); await clic('[data-a="fermer"]'); await p.evaluate(() => { location.hash = '#/carte/voir/45.53,-73.60'; }); await att(1500); await photo('9b-detail'); await va('#/bugout'); await photo('10-bugout');
  await va('#/inventaire/categorie/provisions'); verifier('inventaire gardé après redémarrage', /Chili <b>/.test(await texte()) && /8,5/.test(await texte())); await photo('12-inventaire-jour'); await va('#/bugout');
  verifier('destination affichée', /Chalet/.test(await texte()));
  await p.evaluate(() => { location.hash = '#/carte/voir/45.53,-73.60'; }); await att(900); await clic('[data-a="lieu-nommer"]'); await p.type('#point input[name=nom]', 'Est'); await p.$eval('#point button.principal', (e) => e.click()); await att(400);
  await va('#/carte'); await p.evaluate(() => [...document.querySelectorAll('.marque')].find((m) => m.textContent === 'Est').click()); await clic('[data-a="destination"]'); await va('#/bugout');
  const tourner = (a) => p.evaluate((x) => { const e = new Event('deviceorientationabsolute'); Object.defineProperty(e, 'alpha', { value: x }); dispatchEvent(e); }, a);
  await p.evaluate(() => { window.__b = document.querySelector('.ici button'); });
  await tourner(90); await att(800); const s1 = await p.$eval('#cadran', (e) => e.getAttribute('style')); await tourner(80); await att(800); const s2 = await p.$eval('#cadran', (e) => e.getAttribute('style'));
  const n = (t, k) => +t.match(new RegExp(k + ':(-?[\\d.]+)'))[1];
  verifier('la boussole tourne et la flèche suit la destination', Math.abs(n(s2, 'rose') - n(s1, 'rose') + 10) < 0.2 && Math.abs(n(s2, 'vers') - n(s1, 'vers') + 10) < 0.2 && !/inconnue/.test(await p.$eval('#cadran', (e) => e.className.baseVal)));
  verifier('les boutons ne sont pas redessinés', await p.evaluate(() => window.__b === document.querySelector('.ici button') && window.__b.isConnected));
  await photo('13-accueil-bugout');
  verifier('aucun débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
} catch (e) { console.log('ÉCHEC', e.message); await photo('erreur'); process.exitCode = 1; }
console.log('erreurs JS :', erreurs.length ? erreurs : 'aucune');
await nav.close(); await s.close(); process.exit();
