// Départ, détresse, silence et relais, avec une radio simulée trame par trame. Le temps avance par sauts.
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';
const out = process.argv[2] ?? '/tmp/shots-alertes'; mkdirSync(out, { recursive: true });
const s = await preview({ preview: { port: 4187 }, logLevel: 'error' });
const nav = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = nav.defaultBrowserContext(); await ctx.overridePermissions('http://localhost:4187', ['geolocation']);
const p = await nav.newPage(), erreurs = []; p.on('pageerror', (e) => erreurs.push(e.message));
await p.setViewport({ width: 390, height: 800, deviceScaleFactor: 2 }); await p.setGeolocation({ latitude: 45.5017, longitude: -73.5673, accuracy: 8 });
await p.setRequestInterception(true); p.on('request', (r) => (/^(http:\/\/localhost|data:|blob:)/.test(r.url()) ? r.continue() : r.abort()));
await p.evaluateOnNewDocument(() => {
  let saut = +(sessionStorage.saut ?? 0); const vrai = Date.now.bind(Date), D = Date; window.__saut = (min) => { saut += min * 6e4; sessionStorage.saut = saut; };
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(vrai() + saut); } static now() { return vrai() + saut; } };
  // La ronde de chaque minute passe aux demi-secondes.
  const si = window.setInterval; window.setInterval = (f, ms, ...a) => si(f, ms === 60_000 ? 500 : ms, ...a);
  // Le relevé GPS suit l'horloge de l'essai.
  const g = navigator.geolocation, n = (f) => (x) => f({ coords: x.coords, timestamp: Date.now() }), gw = g.watchPosition.bind(g), gc = g.getCurrentPosition.bind(g); g.watchPosition = (f, e, o) => { si(() => gc(n(f), () => {}, { maximumAge: 0 }), 700); return gw(n(f), e, o); }; g.getCurrentPosition = (f, e, o) => gc(n(f), e, { ...o, maximumAge: 1000 });
  const o = (...a) => Uint8Array.from(a.flat()), txt = (t, n2) => { const b = [...new TextEncoder().encode(t)]; return n2 ? [...b, ...Array(n2 - b.length).fill(0)] : b; };
  const u32 = (x) => [x & 255, (x >> 8) & 255, (x >> 16) & 255, (x >>> 24) & 255], K = (x) => Array(32).fill(x), file = []; let num = 0;
  const pousser = (b) => { tx.value = new DataView(b.buffer); tx.dispatchEvent(new Event('characteristicvaluechanged')); };
  window.__envoyes = []; window.__relais = []; window.__accuse = true; window.__demandes = 0;
  window.__recu = (t, de = 2) => { file.push(o(7, K(de).slice(0, 6), 1, 0, u32((Date.now() / 1000 | 0) + num++), txt(t))); pousser(o(0x83)); };
  const contact = (i, t, nom, la, lo) => o(3, K(i), t, 0, 255, Array(64).fill(0), txt(nom, 32), u32(Date.now() / 1000 - 600), u32(la), u32(lo), u32(1));
  const rep = (t) => ({ 22: () => [o(13, 8, Array(6).fill(0), txt('1 Dec 2026', 12), txt('T'))], 1: () => [o(5, 1, 20, 22, K(1), u32(0), u32(0), 0, 0, 0, 0, u32(910525), u32(62500), 7, 5, txt('Moi'))],
    4: () => [o(2, u32(4)), contact(2, 1, 'Marie', 0, 0), contact(4, 1, 'Alex', 0, 0), contact(3, 2, 'Mont-Royal', 45505000, -73590000), contact(5, 2, 'Île Sainte-Hélène', 45515000, -73533000), o(4, u32(0))],
    31: () => [o(1, 2)], 20: () => [o(12, 172, 15)], 10: () => [file.shift() ?? o(10)],
    55: () => { window.__demandes++; const q = [...t.slice(3, 7)]; return [o(0), ...window.__relais.map(([i, va, vi]) => o(0x8e, (vi * 4) & 255, 200, 0, 0x92, (va * 4) & 255, q, K(i)))]; },
    2: () => { window.__envoyes.push([t[7], new TextDecoder().decode(t.slice(13))]); const a = 777 + num++; return window.__accuse ? [o(6, 0, u32(a), u32(500)), o(0x82, u32(a), u32(900))] : [o(6, 0, u32(a), u32(50))]; } })[t[0]]?.() ?? [o(0)];
  const tx = new EventTarget(); Object.assign(tx, { uuid: '6e400003-b5a3-f393-e0a9-e50e24dcca9e', properties: {}, startNotifications: async () => tx, stopNotifications: async () => tx });
  const rx = { uuid: '6e400002-b5a3-f393-e0a9-e50e24dcca9e', properties: {}, writeValueWithResponse: async (v) => { const t = new Uint8Array(v.buffer ?? v, v.byteOffset ?? 0, v.byteLength); for (const r of rep(t)) setTimeout(() => pousser(r), 2); } }; rx.writeValue = rx.writeValueWithResponse;
  const d = new EventTarget(), sv = { uuid: '6e400001-b5a3-f393-e0a9-e50e24dcca9e', device: d, getCharacteristic: async (u) => (u.startsWith('6e400003') ? tx : rx), getCharacteristics: async () => [tx, rx] };
  Object.assign(d, { id: 'faux', name: 'MeshCore-Test', gatt: { connected: false, connect: async () => { d.gatt.connected = true; return d.gatt; }, disconnect() { d.gatt.connected = false; }, getPrimaryService: async () => sv, getPrimaryServices: async () => [sv] } }); tx.service = sv;
  Object.defineProperty(navigator, 'bluetooth', { value: { getAvailability: async () => true, requestDevice: async () => d, getDevices: async () => [d] } });
});
const att = (ms) => new Promise((r) => setTimeout(r, ms)), va = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await att(350); }, photo = async (n) => { await att(150); await p.screenshot({ path: `${out}/${n}.png` }); };
const clic = async (q) => { await p.waitForSelector(q, { timeout: 20000 }); await p.$eval(q, (e) => e.click()); await att(300); }, texte = () => p.evaluate(() => document.querySelector('#vue').innerText.replace(/[\u00a0\u202f]/g, ' ')), feu = () => p.$eval('#feuille', (e) => (e.hidden ? '' : e.innerText.replace(/[\u00a0\u202f]/g, ' ')));
const verifier = (nom, ok) => { console.log(ok ? 'ok ' : 'ÉCHEC', nom); if (!ok) process.exitCode = 1; }, envoyes = () => p.evaluate(() => window.__envoyes.splice(0)), recu = async (t, de) => { await p.evaluate((x, y) => window.__recu(x, y), t, de); await att(700); }, saut = async (m) => { await p.evaluate((x) => window.__saut(x), m); await att(1800); };
try {
  await p.goto('http://localhost:4187/'); await att(500);
  await p.evaluate(() => { localStorage['survie.mode'] = '"panne"'; }); await p.reload(); await att(500);
  await va('#/proches/detresse'); verifier('sans radio : le 911, la lampe et le sifflet', /911[\s\S]*Jumeler une radio[\s\S]*Lampe SOS/.test(await texte()));
  await va('#/messages'); await clic('[data-a="jumeler"]'); await att(1200); verifier('deux personnes et le lien vers les relais', /Marie[\s\S]*Alex[\s\S]*Où ma radio passe/.test(await texte()));

  // On part.
  await va('#/proches/partir'); verifier('sans points, il les demande', /Choisir les points/.test(await texte()));
  await p.evaluate(() => { localStorage['survie.plan'] = JSON.stringify({ rdv: [{ texte: 'Gros érable' }, { texte: 'École du village', pos: { lat: 45.52, lon: -73.56 } }, { texte: 'Chalet <b>', pos: { lat: 46.1, lon: -73.9 } }], change: 1 }); });
  await va('#/proches'); await photo('1-proches'); await va('#/proches/partir'); verifier('trois points', (await p.$$('.carreau')).length === 3 && /Chalet <b>/.test(await texte())); await photo('2-partir');
  await clic('[data-a="alerte-partir"][data-v="2"]'); await photo('3-a-qui'); await envoyes(); await clic('#partir button'); await att(900);
  const e1 = await envoyes(), id = /#(\w{3})$/.exec(e1[0]?.[1] ?? '')?.[1]; verifier('un message à chacun, lisible', e1.length === 2 && /^📍 On part au point 2 : École du village, 45\.52000, -73\.56000\. Réponds « vu » #\w{3}$/.test(e1[0][1]));
  await recu(`✅ J’y vais : point 2 #${id}`); verifier('Marie y va, Alex pas encore', /Marie y va[\s\S]*Alex\s*Rendu à sa radio/.test(await texte())); await photo('4-part');
  await saut(16); const e2 = await envoyes(); verifier('renvoyé à Alex seulement', e2.length === 1 && e2[0][0] === 4);
  await recu('vu', 4); verifier('« vu » écrit à la main suffit', /Alex a vu ton message/.test(await texte())); await saut(20); verifier('plus rien ne part', (await envoyes()).length === 0);
  await clic('[data-a="alerte-la"]'); await att(700); verifier('j’y suis, dit aux deux', (await envoyes()).filter((x) => /🏁 J’y suis : point 2/.test(x[1])).length === 2);
  await clic('[data-a="alerte-fin"]'); await clic('[data-a="alerte-fin"]'); await att(700); verifier('annulé', (await envoyes()).filter((x) => /On ne part plus au point 2/.test(x[1])).length === 2 && /Où vous retrouvez-vous/.test(await texte()));
  await va('#/panne'); await recu('📍 On part au point 3 : Chalet, 46.10000, -73.90000. Réponds « vu » #qq3'); verifier('départ de Marie ouvert partout', /Marie : on part au point 3[\s\S]*Chalet[\s\S]*J’y vais/.test(await feu())); await photo('5-recu');
  await clic('#feuille [data-a="alerte-dire"][data-v^="vais"]'); await att(700); verifier('répondu, avec le chemin', /✅ J’y vais : point 3 #qq3/.test((await envoyes()).map((x) => x[1]).join()) && /Marie part au\s*Point 3[\s\S]*Y aller[\s\S]*J’y suis/.test(await texte())); await photo('6-jy-vais');
  await recu('✔️ On ne part plus au point 3 #qq3'); verifier('Marie annule', /Annulé à/.test(await texte()));

  // Détresse.
  await va('#/proches/detresse'); await photo('7-detresse'); await clic('[data-a="alerte-sos"][data-v="blessé"]'); await photo('8-envoyer'); await clic('#sos button'); await att(1500);
  const s1 = await envoyes(), ids = /#(\w{3})$/.exec(s1[0]?.[1] ?? '')?.[1]; verifier('détresse avec la position, aux deux', new Set(s1.map((x) => x[0])).size === 2 && s1.some((x) => /^🆘 Détresse : blessé\. 45\.50170, -73\.56730, relevé à \d+ h( \d\d)?\. Réponds « vu » #\w{3}$/.test(x[1]))); verifier('pas encore vue', /Pas encore vu/.test(await texte())); await photo('9-pas-vu');
  await p.setGeolocation({ latitude: 45.503, longitude: -73.5673, accuracy: 8 }); await att(900); await envoyes(); await saut(4); await p.waitForFunction(() => window.__envoyes.length >= 2, { timeout: 25000 }).catch(() => {}); await att(300); const s2 = await envoyes(); verifier('renvoyée avec la nouvelle position', s2.length >= 2 && /45\.50300/.test(s2.at(-1)[1]) && s2.every((x) => x[1].endsWith(`#${ids}`)));
  await p.reload(); await att(1500);
  // Web Bluetooth oublie l'appareil au rechargement; l'app Android, non.
  await va('#/messages'); await clic('[data-a="oublier"]'); await clic('[data-a="oublier"]').catch(() => {}); await att(1500); await clic('[data-a="jumeler"]'); await att(1200); await envoyes(); await p.evaluate(() => window.__saut(20)); await att(2500); verifier('l’app redémarre, la détresse continue', (await envoyes()).some((x) => x[1].startsWith('🆘'))); await va('#/'); verifier('visible à l’ouverture', /Ta détresse est en cours/.test(await texte()));
  await va('#/messages/loin/' + encodeURIComponent('c:020202020202')); verifier('une seule bulle malgré les envois', (await p.$$eval('.bulle', (l) => l.filter((x) => /🆘/.test(x.textContent)).length)) === 1);
  await va('#/proches/detresse'); await recu(`👍 Vu, j’arrive #${ids}`, 4); verifier('Alex arrive', /Quelqu’un l’a vu[\s\S]*Alex arrive/.test(await texte())); await photo('10-vu'); await saut(30); verifier('elle ne se répète plus', !(await envoyes()).some((x) => x[1].startsWith('🆘')));
  await clic('#vue [data-a="alerte-fin"]'); await clic('#vue [data-a="alerte-fin"]'); await att(700); verifier('réglé, dit aux deux', (await envoyes()).filter((x) => /Détresse finie/.test(x[1])).length === 2);
  const hm = () => p.evaluate(() => { const d = new Date(); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; });
  await va('#/panne'); await recu(`🆘 Détresse : coincé. 45.52870, -73.56730, relevé à ${await hm()}. Réponds « vu » #ss9`); verifier('détresse de Marie', /Marie est en détresse : coincé[\s\S]*2,\d km au nord[\s\S]*J’arrive[\s\S]*J’appelle le 911/.test(await feu())); await photo('11-marie');
  await clic('#feuille [data-a="alerte-dire"][data-v^="arrive"]'); await att(800); verifier('j’arrive, et la carte reste sous la main', /👍 Vu, j’arrive #ss9/.test((await envoyes()).map((x) => x[1]).join()) && /Tu as dit que tu arrives[\s\S]*Voir sur la carte/.test(await texte()));
  await recu(`🆘 Détresse : coincé. 45.52900, -73.56730, relevé à ${await hm()}. Réponds « vu » #ss9`); verifier('sa position suit, sans redemander', /45\.52900/.test(await texte()) && !(await feu())); await recu('✔️ Détresse finie #ss9'); verifier('finie', !/en détresse/.test(await texte()));

  // Silence.
  await va('#/proches/silence'); await p.evaluate(() => { const d = new Date(Date.now() + 2 * 36e5), h = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, f = 'c:020202020202'; document.querySelector(`[name="q:${f}"]`).value = '1'; document.querySelector(`[name="h:${f}"]`).value = h; }); await photo('12-attendre'); await clic('#silence button'); verifier('attendue', /Attendu avant/.test(await texte()));
  await va('#/panne'); await saut(125); verifier('dans la grâce, rien', !/Pas de signe/.test(await feu())); await saut(10); verifier('silence : dernière position offerte', /Pas de signe de Marie[\s\S]*Dernière position, il y a 2 h/.test(await feu())); await photo('13-silence');
  await clic('#feuille [data-a="silence-demander"]'); await att(700); verifier('demandé', /📣 Appel de .*comment vas-tu/.test((await envoyes()).map((x) => x[1]).join()) && !(await feu())); await recu('Oui oui, tout va bien'); await saut(60); verifier('un message suffit', !/Pas de signe/.test(await feu())); await va('#/proches/silence'); verifier('a donné signe', /A donné signe/.test(await texte()));

  // Relais.
  await va('#/relais'); await photo('14-relais'); await p.evaluate(() => { window.__relais = [[3, 6, 8], [5, -7, 2]]; }); await clic('[data-a="relais-debut"]');
  const route = [[45.503, [[3, 6, 8], [5, -7, 2]]], [45.508, [[3, 2, 5]]], [45.513, [[3, -9, -4]]], [45.518, []], [45.523, [[5, -11, -8]]], [45.528, [[5, 4, 7]]]];
  for (const [lat, r] of route) { await p.setGeolocation({ latitude: lat, longitude: -73.5673, accuracy: 8 }); await p.evaluate((x) => { window.__relais = x; }, r); await att(1000); await p.evaluate(() => window.__saut(1.2)); await att(16500); }
  verifier('six endroits notés, deux relais', /6 endroits[\s\S]*Mont-Royal\s*3 endroits, jusqu’à[\s\S]*Île Sainte-Hélène\s*3 endroits/.test(await texte()) && (await p.evaluate(() => window.__demandes)) === 6); await photo('15-note');
  const avant = await p.evaluate(() => window.__demandes); await saut(5); verifier('arrêté, il ne demande plus', (await p.evaluate(() => window.__demandes)) === avant); await clic('[data-a="relais-stop"]');
  await va('#/carte/relais'); await att(2500); await photo('16-carte'); await p.mouse.click(195, 300); verifier('légende sur la carte', /Passe bien\s*Faible\s*Rien/.test(await texte()));
  const pt = await p.evaluate(() => { const r = document.querySelector('#carte').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  for (let y = pt[1] + 20; y < pt[1] + pt[3] - 90 && !/relais ici|Aucun relais/.test(await feu()); y += 12) { await p.mouse.click(pt[0] + pt[2] / 2, y); await att(60); } verifier('un point touché dit qui a répondu', /relais ici|Aucun relais/i.test(await feu())); await photo('17-point');
  await va('#/panne'); await clic('.urgence'); await photo('18-urgence'); verifier('détresse dans Urgence', /Détresse par radio/.test(await feu())); await clic('[data-a="fermer"]'); await va('#/panne/contact'); await photo('19-contact'); await va('#/bugout/signaler'); await photo('20-signaler');
} catch (e) { console.log('ÉCHEC', e.message); process.exitCode = 1; await photo('erreur').catch(() => {}); }
console.log('erreurs JS :', erreurs.length ? erreurs.join(' | ') : 'aucune'); if (erreurs.length) process.exitCode = 1;
await nav.close(); s.httpServer.close(); process.exit();
