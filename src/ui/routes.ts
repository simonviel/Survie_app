import { poignee } from './glisser';
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Picto } from '../content/pictos';
import { partagerFichier } from '../lib/apps';
import { calculer, lireLieux, route as routeSous, type Lieu } from '../lib/calcul-route';
import { cap, direction, distance, fmtDistance, type Pos } from '../lib/geo';
import { demarrerGps, estRecent, gps, precipiterGps, surGps } from '../lib/gps';
import { Guide, motVirage, secours, type Suivi } from '../lib/guidage';
import type { Blocage, Mode, Sens, Style, Trajet } from '../lib/itineraire';
import { pref, setPref } from '../lib/prefs';
import { points } from '../lib/points';
import { normaliser } from '../lib/recherche';
import type { Bbox } from '../lib/tuiles';
import type * as CarteUI from './carte';
import { Brut, entete, html, ico } from './html';
import { picto } from './menu';
import { essencePour } from './vehicules';

/** Trajets à pied, à vélo ou en auto calculés sur le cell, et guidage virage par virage. Tout sans réseau. */
interface Lien { avis: (t: string) => void; aller: (h: string) => void; feuille: (c: Brut) => void; fermer: () => void; confirmer: (e: HTMLElement) => boolean; /** Dangers connus : les miens et ceux des autres. */ dangers: () => { nom: string; pos: Pos }[]; /** Vrai si la carte détaillée de cet endroit est sur le cell. */ couvert: (p: Pos) => boolean }
let l: Lien;
interface Garde { id: string; nom: string; a: Pos; /** Absent : en auto. */ mode?: Mode; style: Style; blocages: Bloque[]; trajets: Trajet[]; temps: number }
type Bloque = Blocage & { nom: string };
const GARDES_MAX = 6, NOMBRE = 5, RAYON_PONT = 60, RAYON_ROUTE = 25;
const MODES: [Mode, Picto, string][] = [['pied', 'a-pied', 'À pied'], ['velo', 'a-velo', 'À vélo'], ['auto', 'en-auto', 'En auto']];
const ACTIFS: [Style, Picto, string][] = [['tranquille', 'tranquille', 'Loin des autos'], ['court', 'court', 'Plus court']];
const ZOOM: Record<Mode, number> = { auto: 15.5, velo: 16, pied: 17 };
const STYLES: [Style, Picto, string][] = [['petites', 'petites-routes', 'Petites routes'], ['sans-autoroute', 'sans-autoroute', 'Sans autoroute'], ['rapide', 'autoroute', 'Rapide']];

const natif = registerPlugin<{ dire(o: { texte: string }): Promise<{ oui: boolean }>; veiller(o: { oui: boolean }): Promise<void> }>('Outils');
const surCell = Capacitor.isNativePlatform();

const cleStyle = (m: Mode) => (m === 'auto' ? 'routeStyle' : 'routeStyleActif');
function styleDe(m: Mode) { return pref<Style>(cleStyle(m), m === 'auto' ? 'petites' : 'tranquille'); }
const e = {
  a: null as (Pos & { nom: string }) | null, arg: '',
  mode: pref<Mode>('routeMode', 'auto'), style: styleDe(pref<Mode>('routeMode', 'auto')), blocages: [] as Bloque[], trajets: [] as Trajet[], choisi: 0,
  calcul: false, erreur: '', viser: false, tour: 0,
  guide: null as Guide | null, suivi: null as Suivi | null, dernierCalcul: 0, dernierFix: 0, annulable: null as { b: Bloque; jusqua: number; avant: Trajet } | null, muet: pref('routeMuette', false), sansVoix: false,
};
let ui: typeof CarteUI | null = null;
const surPage = () => location.hash.startsWith('#/carte') && !!document.querySelector('#route');
export const guidageActif = () => !!e.guide;
export const lienRoute = (p: Pos, nom = '') => `#/carte/route/${p.lat.toFixed(5)},${p.lon.toFixed(5)}/${encodeURIComponent(nom || 'Destination')}`;

const heures = (min: number) => { const m = Math.max(1, Math.round(min)); return m >= 1440 ? `${Math.round(m / 60)} h` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const aHeure = (min: number) => { if (min >= 1440) return `${Math.round(min / 1440)} j`; const d = new Date(Date.now() + min * 6e4); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };

// ------------------------------------------------------------------ Voix
let bip: AudioContext | null = null;
/** Sans voix française sur le cell, deux notes et une vibration : regarder l'écran. */
function sonner() {
  bip ??= new AudioContext(); void bip.resume();
  for (const [i, f] of [660, 990].entries()) { const o = bip.createOscillator(), g = bip.createGain(), t = bip.currentTime + i * 0.2; o.frequency.value = f; g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(bip.destination); o.start(t); o.stop(t + 0.2); }
  navigator.vibrate?.([200, 100, 200]);
}
async function dire(texte: string) {
  if (e.muet) return;
  let oui = false;
  if (surCell) oui = (await natif.dire({ texte }).catch(() => ({ oui: false }))).oui;
  else if ('speechSynthesis' in window) {
    const v = speechSynthesis.getVoices().filter((x) => x.lang.startsWith('fr') && x.localService), u = new SpeechSynthesisUtterance(texte);
    if (v.length) { u.lang = 'fr-CA'; u.voice = v.find((x) => x.lang === 'fr-CA') ?? v[0]; speechSynthesis.cancel(); speechSynthesis.speak(u); oui = true; }
  }
  if (!oui) sonner();
  if (e.sansVoix === oui) { e.sansVoix = !oui; peindre(); }
}
let veille: WakeLockSentinel | null = null;
function veiller(oui: boolean) {
  if (surCell) void natif.veiller({ oui }).catch(() => {});
  if (!oui) { void veille?.release().catch(() => {}); veille = null; } else if (!veille || veille.released) void navigator.wakeLock?.request('screen').then((v) => { if (e.guide) veille = v; else void v.release(); }).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && e.guide && e.mode !== 'pied') veiller(true); });

// ------------------------------------------------------------------ Destination
const choixMode = () => html`<div class="route-modes" role="group" aria-label="Je me déplace">${MODES.map(([m, p, n]) => html`<button data-a="route-mode" data-v="${m}" aria-pressed="${m === e.mode}" aria-label="${n}">${picto(p)}<span>${n}</span></button>`)}</div>`;
function changerMode(m: Mode) { if (m !== e.mode && !surPage()) e.arg = ''; e.mode = m; e.style = styleDe(m); setPref('routeMode', m); }
export function vueRoute(): Brut {
  const voulu = MODES.find(([m]) => location.hash === `#/route/${m}`)?.[0];
  if (voulu && !e.guide) { changerMode(voulu); history.replaceState(null, '', '#/route'); }
  const recents = pref<(Pos & { nom: string })[]>('routeRecents', []), g = pref<Garde[]>('routesGardees', []);
  const ligne = (h: string, p: Picto, nom: string, sous = '') => html`<li><a class="ligne avec-picto" href="${h}"><i class="ton-route">${picto(p)}</i><span><b>${nom}</b>${sous ? html`<small>${sous}</small>` : ''}</span>${ico('suite')}</a></li>`;
  return html`${entete('Où vas-tu?', true)}${e.guide && e.a ? html`<a class="bouton principal large" href="${lienRoute(e.a, e.a.nom)}">${ico('fleche')}Continuer vers ${e.a.nom}</a>` : choixMode()}
    <label class="cache" for="ou-aller">Ville ou village</label><input id="ou-aller" type="search" placeholder="Ville ou village" autocomplete="off" enterkeyhint="search">
    <ul class="liste" id="ou-trouve"></ul>
    <div id="ou-reste">${g.length ? html`<h2>Trajets gardés</h2><ul class="liste">${g.map((x) => html`${ligne(`#/carte/route/garde/${x.id}`, 'garder-trajet', x.nom, `${MODES.find(([m]) => m === (x.mode ?? 'auto'))![2]}, ${x.trajets.length} ${x.trajets.length > 1 ? 'trajets' : 'trajet'}, ${fmtDistance(x.trajets[0].metres)}`)}`)}</ul>` : ''}
    ${recents.length ? html`<h2>Récents</h2><ul class="liste">${recents.map((x) => ligne(lienRoute(x, x.nom), 'petites-routes', x.nom))}</ul>` : ''}
    ${points.length ? html`<h2>Mes points</h2><ul class="liste">${points.filter((p) => p.genre !== 'danger').map((p) => ligne(lienRoute(p, p.nom), 'position', p.nom))}</ul>` : ''}
    <a class="bouton large" href="#/carte">${ico('carte')}Ou garde le doigt sur la carte</a></div>`;
}
let demandeLieux = 0;
async function chercherLieu(q: string) {
  const n = ++demandeLieux, ul = document.querySelector('#ou-trouve'), reste = document.querySelector<HTMLElement>('#ou-reste'), m = normaliser(q).trim();
  if (!ul || !reste) return;
  reste.hidden = m.length > 1;
  if (m.length < 2) { ul.innerHTML = ''; return; }
  let tous: Lieu[];
  try { tous = await lireLieux(); } catch { l.avis('Liste des villes illisible.'); return; }
  if (n !== demandeLieux) return;
  const cle = m.replace(/^(st|ste)[ -]/, (x) => (x.startsWith('ste') ? 'sainte ' : 'saint ')).replace(/[-’']/g, ' ');
  const nom = (x: Lieu) => normaliser(x[0]).replace(/[-’']/g, ' '), f = gps.fix;
  const t = tous.map((x) => ({ x, s: nom(x).startsWith(cle) ? 0 : nom(x).includes(` ${cle}`) ? 1 : 9 })).filter((o) => o.s < 9)
    .sort((a, b) => a.s - b.s || a.x[4] - b.x[4] || (f ? distance(f, { lat: a.x[1], lon: a.x[2] }) - distance(f, { lat: b.x[1], lon: b.x[2] }) : 0)).slice(0, 8);
  ul.innerHTML = t.length ? html`${t.map(({ x }) => html`<li><a class="ligne" href="${lienRoute({ lat: x[1], lon: x[2] }, x[0])}"><span><b>${x[0]}</b><small>${x[3]}${f ? `, ${fmtDistance(distance(f, { lat: x[1], lon: x[2] }))} au ${direction(cap(f, { lat: x[1], lon: x[2] }))}` : ''}</small></span>${ico('suite')}</a></li>`)}`.s : html`<li class="note">Rien à ce nom entre Montréal et Mont-Joli. Montre l’endroit sur la carte.</li>`.s;
}
document.addEventListener('input', (ev) => { const x = ev.target as HTMLInputElement; if (x.id === 'ou-aller') void chercherLieu(x.value); });

// ------------------------------------------------------------------ Calcul
/** Une position fraîche, sinon la dernière connue. */
async function maPosition(): Promise<Pos | null> {
  if (estRecent(gps.fix)) return gps.fix;
  await demarrerGps();
  if (!estRecent(gps.fix)) await new Promise<void>((ok) => { const t = setTimeout(fin, 20_000), f = surGps(() => { if (estRecent(gps.fix) || gps.erreur) fin(); }); function fin() { clearTimeout(t); f(); ok(); } });
  return gps.fix;
}
async function lancer() {
  if (!e.a) return;
  if (!e.arg.includes(',')) e.arg = '';
  const n = ++e.tour; e.calcul = true; e.erreur = ''; peindre();
  try {
    const de = await maPosition(); if (n !== e.tour) return;
    if (!de) { e.erreur = gps.erreur ?? 'Je ne sais pas où tu es. Va dehors, puis réessaie.'; return; }
    const r = await calculer({ mode: e.mode, de, a: e.a, style: e.style, blocages: e.blocages, nombre: NOMBRE }); if (n !== e.tour) return;
    if ('erreur' in r) { e.trajets = []; e.erreur = { depart: 'Aucune route connue près de toi. L’app connaît le Québec, de Montréal à Mont-Joli.', arrivee: 'Aucune route connue près de là. L’app connaît le Québec, de Montréal à Mont-Joli.', aucun: 'Aucun chemin sans passer par ce qui est bloqué. Débloque un endroit.' }[r.erreur]; return; }
    e.trajets = r.trajets; e.choisi = 0;
  } catch (x) { if (n === e.tour) e.erreur = `Le calcul a échoué. ${(x as Error).message}`; }
  finally { if (n === e.tour) { e.calcul = false; peindre(); if (!e.erreur) cadrer(); } }
}
function cadrer() {
  const t = e.trajets[e.choisi]; if (!t || !ui || !surPage()) return;
  const b: Bbox = [180, 90, -180, -90]; for (const [x, y] of t.ligne) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  peindre(); ui.cadrerRoute(b, document.querySelector<HTMLElement>('#route')?.offsetHeight ?? 300);
}
/** Montre l'écran de trajet par-dessus la carte. Rappelé à chaque retour sur la page. */
export function ouvrirRoute(carte: typeof CarteUI, arg?: string, nom?: string) {
  ui = carte;
  ui.surToucher.f = (p) => void toucher(p);
  document.querySelector('#vue')!.innerHTML = html`<div id="route-haut"></div><div class="outils"><button class="rond" data-a="route-centrer" aria-label="Me suivre">${ico('position')}</button></div><div id="route"></div>`.s;
  peint = ['', '', ''];
  if (e.guide) { ui.conduire(true, ZOOM[e.mode]); peindre(); return; }
  if (arg === 'garde') {
    const g = pref<Garde[]>('routesGardees', []).find((x) => x.id === nom); if (!g) { l.aller('#/route'); return; }
    if (e.arg !== g.id) { e.tour++; Object.assign(e, { arg: g.id, a: { ...g.a, nom: g.nom }, mode: g.mode ?? 'auto', style: g.style, blocages: g.blocages, trajets: g.trajets, choisi: 0, calcul: false, erreur: '', viser: false }); }
    cadrer(); return;
  }
  const [lat, lon] = (arg ?? '').split(',').map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) { l.aller('#/route'); return; }
  if (e.arg === `${arg}/${nom}`) { cadrer(); peindre(); return; }
  Object.assign(e, { arg: `${arg}/${nom}`, a: { lat, lon, nom: nom || 'Destination' }, blocages: [], trajets: [], choisi: 0, viser: false });
  setPref('routeRecents', [e.a, ...pref<(Pos & { nom: string })[]>('routeRecents', []).filter((x) => x.nom !== e.a!.nom)].slice(0, 4));
  void lancer();
}
/** La carte est quittée : ses lignes et ses marques de trajet partent, sauf pendant le guidage. */
export function quitterRoute() { e.viser = false; if (ui) { ui.surToucher.f = null; ui.conduire(false); if (!e.guide) ui.poserRoutes([], []); } peint = ['', '', '']; }

// ------------------------------------------------------------------ Blocages
async function bloquer(b: Bloque) {
  e.blocages = [...e.blocages, b]; e.viser = false;
  if (e.guide) await contourner(b); else await lancer();
}
async function toucher(p: Pos) {
  if (!e.viser || !ui) return;
  const r = await routeSous(p, Math.max(40, ui.parPixel() * 30), e.mode).catch(() => null);
  if (!r) { l.avis('Pas de route ici. Rapproche la carte et touche la route.'); return; }
  e.viser = false; peindre();
  demander({ ...r, rayon: RAYON_ROUTE });
}
let propose: Bloque | null = null;
function demander(b: Bloque, metres = 0) {
  propose = b;
  l.feuille(html`<div class="mission-tete"><i class="plaque route-plaque">${picto('route-bloquee')}</i><span><small>${metres ? `Pont, ${metres} m` : 'Route'}</small><h2>${b.nom}</h2></span></div><button class="principal large" data-a="route-bloquer-oui">Bloquer ici et changer de chemin</button>`);
}

document.addEventListener('menu-bouge', (ev) => { const m = ev.target as HTMLElement; if (m.id === 'route' && surPage() && !e.guide) ui?.recadrerRoute(m.offsetHeight); });

// ------------------------------------------------------------------ Guidage
/** Direction de l'auto. Arrêtée devant un barrage, c'est celle où elle roulait en arrivant. */
let roulait: (Pos & { cap: number }) | null = null;
const capAuto = () => (gps.fix && roulait && distance(gps.fix, roulait) < 60 ? roulait.cap : null);
async function contourner(b: Bloque | null) {
  const f = gps.fix, avant = e.guide?.trajet; if (!f || !e.a || !avant || e.calcul) return;
  const n = ++e.tour; e.calcul = true; e.dernierCalcul = Date.now(); peindre();
  let t: Trajet | null = null;
  try {
    const r = await calculer({ mode: e.mode, de: f, a: e.a, style: e.style, blocages: e.blocages, nombre: 1, cap: capAuto() });
    if ('trajets' in r) t = r.trajets[0];
  } catch { /* Le calcul est tombé : un trajet préparé d'avance peut encore servir. */ t = secours(e.trajets, gps.fix ?? f, e.blocages); }
  if (n !== e.tour) return;
  e.calcul = false;
  if (!e.guide) { peindre(); return; }
  if (!t) {
    if (b) { e.blocages = e.blocages.filter((x) => x !== b); l.avis('Aucun autre chemin trouvé. Je garde le même.'); void dire('Aucun autre chemin trouvé.'); }
    else l.avis('Rejoins une route, je recalcule ensuite.');
    peindre(); return;
  }
  if (b) e.annulable = { b, jusqua: Date.now() + 20_000, avant };
  const rythme = e.guide.rythme; e.guide = new Guide(t); e.guide.rythme = rythme; e.suivi = null;
  await dire('Nouveau trajet.');
  avancer(true);
}
/** Un relevé GPS vient d'arriver. */
function avancer(force = false) {
  const f = gps.fix; if (!e.guide || !f) return;
  if (!force && f.temps === e.dernierFix) { return; }
  e.dernierFix = f.temps;
  if (f.precision > 120) return;
  if ((f.vitesse ?? 0) > 2.5 && f.cap !== null && !Number.isNaN(f.cap)) roulait = { lat: f.lat, lon: f.lon, cap: f.cap };
  const s = (e.suivi = e.guide.suivre(f));
  if (e.annulable && Date.now() > e.annulable.jusqua) e.annulable = null;
  if (s.dire) void dire(s.dire);
  if (s.etat === 'hors' && !e.calcul && Date.now() - e.dernierCalcul > 8000) void contourner(null);
  peindre();
}
surGps(() => avancer());
// Le temps passe aussi sans relevé : un GPS perdu doit se voir.
setInterval(() => { if (e.guide && surPage()) peindre(); }, 5000);

async function partir() {
  const t = e.trajets[e.choisi]; if (!t) return;
  const p = await maPosition();
  if (!p) { l.avis(gps.erreur ?? 'Pas encore de signal GPS.'); return; }
  bip ??= new AudioContext(); void bip.resume(); // Permis seulement pendant un toucher.
  e.guide = new Guide(t); e.suivi = null; e.annulable = null; e.dernierCalcul = 0; e.dernierFix = 0; roulait = null;
  if (e.mode !== 'pied') veiller(true); // À pied, un écran allumé des heures viderait la pile.
  await demarrerGps(); await precipiterGps(true);
  ui?.conduire(true, ZOOM[e.mode]); await dire(`En route vers ${e.a!.nom}.`); avancer(true); peindre();
}
async function arreter() {
  e.guide = null; e.suivi = null; e.annulable = null; e.tour++; e.calcul = false;
  veiller(false); if ('speechSynthesis' in window) speechSynthesis.cancel(); ui?.conduire(false);
  await precipiterGps(false);
  e.arg = ''; l.aller('#/route');
}

// ------------------------------------------------------------------ Dessin
const FLECHES: Record<Sens | 'tout-droit' | 'arrivee', string> = {
  'tout-droit': 'M24 44V10M12 20 24 7l12 13', gauche: 'M34 44V24a5 5 0 0 0-5-5H10M20 7 8 19l12 12', droite: 'M14 44V24a5 5 0 0 1 5-5h19M28 7l12 12-12 12',
  'leger-gauche': 'M28 44V29L14 13M13 27V11h16', 'leger-droite': 'M20 44V29l14-16M35 27V11H19', 'serre-gauche': 'M34 44V8L13 32M12 16v18h18', 'serre-droite': 'M14 44V8l21 24M36 16v18H18',
  'demi-tour': 'M35 44V18a10 10 0 0 0-20 0v18M5 27l10 11 10-11', arrivee: 'M14 44V6M14 8h22l-6 8 6 8H14',
};
const fleche = (s: keyof typeof FLECHES) => new Brut(`<svg class="virage" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="${FLECHES[s]}"/></svg>`);
const maj = (t: string) => t[0].toUpperCase() + t.slice(1);
/** Près d'un virage, la distance change vite : arrondir pour rester lisible. */
const pas = (m: number) => (m < 1000 ? `${Math.max(0, Math.round(m / (m < 200 ? 10 : 50)) * (m < 200 ? 10 : 50))} m` : fmtDistance(m));

function hautGuide(): Brut {
  const s = e.suivi;
  if (!s) return html`<div class="guide-haut">${fleche('tout-droit')}<span><b>${gps.fix ? 'Un instant…' : 'Recherche du GPS…'}</b></span></div>`;
  if (e.calcul || s.etat === 'hors') return html`<div class="guide-haut cherche">${fleche('demi-tour')}<span><b>${e.calcul ? 'Je cherche un autre chemin' : 'Hors du trajet'}</b></span></div>`;
  if (s.etat === 'arrive') return html`<div class="guide-haut">${fleche('arrivee')}<span><b>${e.a!.nom}</b><small>Destination atteinte</small></span></div>`;
  if (!estRecent(gps.fix) || Date.now() - gps.fix!.temps > 15_000) return html`<div class="guide-haut cherche">${fleche('tout-droit')}<span><b>GPS perdu</b><small>${s.prochain ? `Ensuite : ${motVirage(s.prochain.sens)}${s.prochain.nom ? `, ${s.prochain.nom}` : ''}` : 'Continue'}</small></span></div>`;
  if (s.prochain?.sens === 'demi-tour' && !s.dans) return html`<div class="guide-haut">${fleche('demi-tour')}<span><b class="grand">Demi-tour</b><strong>dès que possible</strong></span></div>`;
  const v = s.prochain, puis = v && s.ensuite && s.ensuite.d - v.d < 150 ? s.ensuite : null;
  return html`<div class="guide-haut">${fleche(v ? v.sens : 'arrivee')}<span><b class="grand">${pas(s.dans)}</b><strong>${v ? v.nom || maj(motVirage(v.sens)) : e.a!.nom}</strong>${puis ? html`<small>puis ${motVirage(puis.sens)}</small>` : ''}</span></div>`;
}
function basGuide(): Brut {
  const s = e.suivi, a = e.annulable;
  if (s?.etat === 'arrive') return html`<div class="route-panneau"><button class="principal large partir" data-a="route-stop">Terminé</button></div>`;
  return html`<div class="route-panneau guide-bas"><p class="guide-reste"><span><b>${s ? fmtDistance(s.reste) : fmtDistance(e.guide!.total)}</b><small>restent</small></span><span><b>${aHeure(s?.minutes ?? e.guide!.trajet.minutes)}</b><small>arrivée, à peu près</small></span></p>
    ${e.sansVoix && !e.muet ? html`<p class="alerte">Pas de voix française sur ce cell : je sonne avant chaque virage.</p>` : ''}
    <div class="route-gestes">${a ? html`<button data-a="route-annuler">${picto('route-bloquee')}<span>Annuler blocage</span></button>` : html`<button class="rouge" data-a="route-devant" ${e.calcul ? 'disabled' : ''}>${picto('route-bloquee')}<span>Bloqué devant</span></button>`}
    <button data-a="route-voix" aria-pressed="${!e.muet}">${ico('son')}<span>${e.muet ? 'Muet' : 'Voix'}</span></button><button data-a="route-etapes">${picto('liste')}<span>Étapes</span></button><button data-a="route-stop">${ico('fermer')}<span>Arrêter</span></button></div></div>`;
}
function basPlan(): Brut {
  const t = e.trajets[e.choisi], gardee = pref<Garde[]>('routesGardees', []).some((g) => g.id === e.arg);
  if (e.viser) return html`<div class="route-panneau"><p><b>Touche la route bloquée sur la carte.</b></p><button class="large" data-a="route-viser">Annuler</button></div>`;
  const styles = html`<div class="route-styles" role="group" aria-label="Genre de routes">${(e.mode === 'auto' ? STYLES : ACTIFS).map(([s, p, n]) => html`<button data-a="route-style" data-v="${s}" aria-pressed="${s === e.style}">${picto(p)}<span>${n}</span></button>`)}</div>`;
  if (t?.villes?.length && !grandes) void lireLieux().then((x) => { grandes = x.filter((y) => y[4] < 2); peindre(); }).catch(() => {});
  const hors = t ? Math.round(partCouverte(t) * 100) : 100, menaces = t ? surMonChemin(t) : [];
  return html`<div class="route-panneau">${poignee}<div class="route-tete"><h2>${e.a?.nom}</h2>${choixMode()}</div>${styles}
    ${e.calcul ? html`<p class="note" role="status">${estRecent(gps.fix) ? 'Je cherche les chemins…' : 'Je cherche ta position…'}</p>` : e.erreur ? html`<p class="alerte">${e.erreur}</p><button class="large" data-a="route-encore">Réessayer</button>` : ''}
    ${t && !e.calcul ? html`<div class="route-choix" role="group" aria-label="Trajets">${e.trajets.map((x, i) => html`<button data-a="route-choisir" data-v="${i}" aria-pressed="${i === e.choisi}"><b>${heures(x.minutes)}</b><small>${fmtDistance(x.metres)}</small></button>`)}</div>
      <p class="note">${(t.mode ? resumeActif(t) : [t.autoroute > 500 ? `${fmtDistance(t.autoroute)} d’autoroute` : 'Aucune autoroute', t.nonPave > 500 ? `${fmtDistance(t.nonPave)} non pavés` : '']).filter(Boolean).join(', ')}.${hors < 90 ? html` <a href="#/carte/zones">Carte détaillée : ${hors} % du chemin.</a>` : ''}</p>
      ${t.villes ? html`<p class="note">${enVille(t)}</p>` : ''}
      ${t.mode ? '' : essencePour(t.metres)}
      ${menaces.map((m) => html`<p class="alerte menace">${m.nom} sur ce chemin <button data-a="route-danger" data-v="${m.i}">Éviter</button></p>`)}
      <div class="route-gestes"><button data-a="route-viser">${picto('route-bloquee')}<span>Bloquer</span></button><button data-a="${gardee ? 'route-oublier' : 'route-garder'}" aria-pressed="${gardee}">${picto('garder-trajet')}<span>${gardee ? 'Gardé' : 'Garder'}</span></button><button data-a="route-etapes">${picto('liste')}<span>Étapes</span></button><button data-a="route-gpx">${ico('envoyer')}<span>Envoyer</span></button></div>
      <button class="principal large partir" data-a="route-partir">${ico('fleche', true)}Partir</button>` : ''}</div>`;
}
/** De novembre à avril, un sentier est rarement déneigé : le dire avant de partir. */
function resumeActif(t: Trajet) {
  const s = t.sentier ?? 0, hiver = [10, 11, 0, 1, 2, 3].includes(new Date().getMonth());
  return [s > 200 ? `${fmtDistance(s)} de sentiers et de pistes${hiver ? ', peut-être pas déneigés' : ''}` : 'Tout le long des rues', t.principale > 500 ? `${fmtDistance(t.principale)} sur de grosses routes` : ''];
}
let grandes: Lieu[] | null = null;
/** Les villes au milieu du chemin; celles du départ et de l'arrivée vont de soi. */
function enVille(t: Trajet) {
  const bout = (i: number) => ({ lon: t.ligne.at(i)![0], lat: t.ligne.at(i)![1] }), noms = new Set<string>();
  const proche = (p: Pos) => (grandes ?? []).map((x) => ({ nom: x[0], m: distance(p, { lat: x[1], lon: x[2] }) })).sort((a, b) => a.m - b.m)[0], bouts = [bout(0), bout(-1)].map((p) => ({ p, v: proche(p) }));
  for (const v of t.villes!) {
    const q = proche(v); if (v.metres < 500 || bouts.some((b) => distance(b.p, v) < 5000 || (q && b.v?.m < 8000 && b.v.nom === q.nom))) continue;
    noms.add(q && q.m < 8000 ? q.nom : 'une ville');
  }
  const l0 = [...noms]; if (!l0.length) return 'Aucune ville en chemin.';
  const vus = l0.length > 4 ? [...l0.slice(0, 3), `${l0.length - 3} autres`] : l0;
  return `Passe par ${vus.length > 1 ? `${vus.slice(0, -1).join(', ')} et ${vus.at(-1)}` : vus[0]}.`;
}
let couverture: { t: Trajet; v: number } | null = null;
function partCouverte(t: Trajet) {
  if (couverture?.t === t) return couverture.v;
  const n = Math.max(1, Math.floor(t.ligne.length / 80)), p = t.ligne.filter((_, i) => i % n === 0);
  couverture = { t, v: p.filter(([lon, lat]) => l.couvert({ lat, lon })).length / p.length };
  return couverture.v;
}
const surMonChemin = (t: Trajet) => l.dangers().map((d, i) => ({ ...d, i })).filter((d) => !e.blocages.some((b) => distance(b, d.pos) < 30) && t.ligne.some(([lon, lat], i) => pres(d.pos, t.ligne[i - 1] ?? [lon, lat], [lon, lat]) < 100));
function pres(p: Pos, a: [number, number], b: [number, number]) {
  const c = Math.cos((p.lat * Math.PI) / 180), ux = (b[0] - a[0]) * c, uy = b[1] - a[1], wx = (p.lon - a[0]) * c, wy = p.lat - a[1], q = ux * ux + uy * uy, k = q ? Math.max(0, Math.min(1, (wx * ux + wy * uy) / q)) : 0;
  return Math.hypot(wx - k * ux, wy - k * uy) * 111195;
}
let peint = ['', '', ''];
/** Ne touche qu'à ce qui a changé : un bouton remplacé sous le doigt perdrait le toucher. */
function peindre() {
  if (!surPage() || !ui) return;
  const haut = e.guide ? hautGuide().s : '', bas = e.guide ? basGuide().s : basPlan().s;
  if (haut !== peint[0]) { document.querySelector('#route-haut')!.innerHTML = haut; peint[0] = haut; }
  if (bas !== peint[1]) { document.querySelector('#route')!.innerHTML = bas; peint[1] = bas; }
  const t = e.guide?.trajet ?? e.trajets[e.choisi], sorte = `${e.arg}|${e.guide ? `g${e.tour}|${Math.round((e.suivi?.fait ?? 0) / 100)}` : `${e.choisi}|${e.tour}|${e.calcul}`}|${e.blocages.length}`;
  if (sorte === peint[2]) return;
  peint[2] = sorte;
  const lignes = !t ? [] : e.guide ? [{ ligne: e.guide.resteLigne(), choisie: true }] : e.trajets.map((x, i) => ({ ligne: x.ligne, choisie: i === e.choisi }));
  const ponts = t && !e.guide ? t.ponts.filter((p, i, tous) => p.metres >= 60 && !e.blocages.some((b) => distance(b, p) < 100) && !tous.slice(0, i).some((q) => q.metres >= 60 && distance(p, q) < 200)) : [];
  ui.poserRoutes(lignes, [
    ...ponts.map((p) => ({ pos: p, nom: `Pont, ${p.nom}`, classe: 'pont', svg: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M2 9h20M2 18v-3a4 4 0 0 1 4-4 4 4 0 0 1 4 4v3M14 18v-3a4 4 0 0 1 8 0v3"/></svg>', f: () => demander({ lat: p.lat, lon: p.lon, nom: p.nom, rayon: RAYON_PONT }, p.metres) })),
    ...e.blocages.map((b) => ({ pos: b, nom: `Bloqué : ${b.nom}. Toucher pour débloquer.`, classe: 'bloque', svg: picto('route-bloquee').s, f: () => { if (e.guide) return; e.blocages = e.blocages.filter((x) => x !== b); void lancer(); } })),
    ...(e.a ? [{ pos: e.a, nom: e.a.nom, classe: 'arrivee', f: () => {} }] : []),
  ]);
}

// ------------------------------------------------------------------ Gestes
function gpx(t: Trajet, nom: string) {
  const x = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Survie" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${x(nom)}</name><trkseg>\n${t.ligne.map(([lon, lat]) => `<trkpt lat="${lat.toFixed(5)}" lon="${lon.toFixed(5)}"/>`).join('\n')}\n</trkseg></trk></gpx>\n`;
}
export const ACTIONS_ROUTES: Record<string, (v: string, el: HTMLElement) => void | Promise<void>> = {
  'route-mode': (v) => {
    if (v === e.mode || e.guide) return;
    changerMode(v as Mode); document.querySelectorAll<HTMLElement>('[data-a="route-mode"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    if (!surPage()) return;
    if (e.arg.length > 30 && !e.arg.includes(',')) e.arg = ''; e.trajets = []; return lancer();
  },
  'route-style': (v) => { if (v === e.style && e.trajets.length) return; e.style = v as Style; setPref(cleStyle(e.mode), v); if (e.arg.length > 30 && !e.arg.includes(',')) e.arg = ''; return lancer(); },
  'route-choisir': (v) => { e.choisi = +v; cadrer(); peindre(); },
  'route-encore': () => lancer(),
  'route-partir': () => partir(),
  'route-stop': async (_, el) => { if (e.suivi?.etat === 'arrive' || l.confirmer(el.querySelector('span') ?? el)) await arreter(); },
  'route-centrer': async () => { await demarrerGps(); ui?.centrerSurMoi(); },
  'route-viser': () => { e.viser = !e.viser; peindre(); },
  'route-bloquer-oui': async () => { const b = propose; propose = null; l.fermer(); if (b) await bloquer(b); },
  'route-danger': async (v) => { const d = l.dangers()[+v]; if (d) await bloquer({ ...d.pos, nom: d.nom, rayon: 100 }); },
  // Ce que la personne voit d'où elle est arrêtée : une centaine de mètres en auto, moins à pied.
  'route-devant': async () => { if (!e.guide) return; const p = e.guide.devant(e.mode === 'auto' ? 100 : 40); await bloquer({ ...p, nom: e.suivi?.rue || 'Route', rayon: RAYON_ROUTE }); },
  'route-annuler': () => { const a = e.annulable; if (!a) return; e.blocages = e.blocages.filter((x) => x !== a.b); e.annulable = null; e.tour++; e.calcul = false; e.guide = new Guide(a.avant); avancer(true); peindre(); },
  'route-voix': () => { e.muet = !e.muet; setPref('routeMuette', e.muet); if (!e.muet) void dire('Voix activée.'); peindre(); },
  'route-etapes': () => {
    const t = e.guide?.trajet ?? e.trajets[e.choisi]; if (!t) return;
    const f = e.suivi?.fait ?? 0;
    l.feuille(html`<h2>${e.a!.nom}, ${fmtDistance(t.metres)}</h2><ol class="route-liste">${t.virages.filter((v) => !e.guide || v.d > f).map((v) => html`<li>${fleche(v.sens)}<span><b>${v.nom || maj(motVirage(v.sens))}</b><small>${v.nom ? maj(motVirage(v.sens)) : ''}</small></span><small>${pas(v.d - (e.guide ? f : 0))}</small></li>`)}<li>${fleche('arrivee')}<span><b>${e.a!.nom}</b></span><small>${pas(t.metres - (e.guide ? f : 0))}</small></li></ol>`);
  },
  'route-gpx': async () => { const t = e.trajets[e.choisi]; if (t) await partagerFichier(`trajet-${normaliser(e.a!.nom).replace(/[^a-z0-9]+/g, '-')}.gpx`, gpx(t, e.a!.nom)); },
  'route-garder': () => {
    const g: Garde = { id: crypto.randomUUID(), nom: e.a!.nom, a: { lat: e.a!.lat, lon: e.a!.lon }, mode: e.mode, style: e.style, blocages: e.blocages, temps: Date.now(), trajets: e.trajets.map((t) => ({ ...t, ligne: t.ligne.map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)] as [number, number]) })) };
    const avant = pref<Garde[]>('routesGardees', []);
    try { setPref('routesGardees', [g, ...avant].slice(0, GARDES_MAX)); } catch { l.avis('Plus de place. Oublie un vieux trajet gardé.'); return; }
    e.arg = g.id; history.replaceState(null, '', `#/carte/route/garde/${g.id}`);
    l.avis(`${g.trajets.length} trajets gardés sur ce cell.${avant.length >= GARDES_MAX ? ' Le plus vieux a été effacé.' : ''}`); peindre();
  },
  'route-oublier': (_, el) => { if (!l.confirmer(el.querySelector('span')!)) return; setPref('routesGardees', pref<Garde[]>('routesGardees', []).filter((g) => g.id !== e.arg)); e.arg = ''; l.aller('#/route'); },
};
export const brancherRoutes = (x: Lien) => { l = x; };
