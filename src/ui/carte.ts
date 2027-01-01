import { addProtocol, type GeoJSONSource, LngLatBounds, Map as Carte, Marker, setWorkerUrl, type MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import courbes from 'maplibre-contour';
import type { Pos } from '../lib/geo';
import { capActuel, estRecent, gps, surGps } from '../lib/gps';
import type { Contact } from '../lib/radio';
import { pref, setPref } from '../lib/prefs';
import { chargerMaisons, chargerTuile, planifier, RELIEF_MAX, ZOOM_MAX, type Bbox, type Zone } from '../lib/tuiles';
import type { PointTrace } from '../lib/trace';
import { contours, ligneRoutes, ligneTrace, styleCarte, traitsTrous } from './style-carte';
import { fmtDistance } from '../lib/geo';
import type { Trou } from '../lib/trous';
import type { Point } from '../lib/points';
import { pointsRelais, type RelaisNote, type RouteTracee } from './style-carte';

setWorkerUrl(workerUrl);
addProtocol('maisons', async (p, a) => ({ data: await chargerMaisons(p.url, a.signal) }));
addProtocol('hors', async (p, a) => ({ data: await chargerTuile(p.url, a.signal) }));
// Courbes de niveau calculées sur le téléphone à partir du relief gardé avec les zones.
const relief = new courbes.DemSource({ url: 'relief://{z}/{x}/{y}', encoding: 'terrarium', maxzoom: RELIEF_MAX, minzoom: 7, sparse: true, worker: false, timeoutMs: 20000 });
(relief.manager as unknown as { getTile: GetTileFunction }).getTile = async (url, a) => ({ data: new Blob([await chargerTuile(url, a.signal, true)], { type: 'image/png' }) });
relief.setupMaplibre({ addProtocol: addProtocol as never });
const COURBES = relief.contourProtocolUrl({ thresholds: { 10: [100, 200], 11: [50, 200], 12: [20, 100], 13: [10, 50] } });
const sources = { ombre: relief.sharedDemProtocolUrl, courbes: COURBES };

type GetTileFunction = (url: string, a: AbortController) => Promise<{ data: Blob }>;
let carte: Carte | null = null;
let moi: Marker | null = null;
let suivre = false;
let aZoomer = false; // demande de localisation faite avant le premier signal GPS
let marques: Marker[] = [];
let sombre: boolean | null = null;
let gardees: Zone[] = [];
let lesTrous: Trou[] = [];
let chemin: PointTrace[] = [];
let marquesTrous: Marker[] = [];
let routes: RouteTracee[] = [];
let marquesRoute: Marker[] = [];
/** Pendant le guidage, la carte tourne avec l'auto. */
let conduite = false;

const el = (classe: string, texte = '') => { const d = document.createElement('div'); d.className = classe; d.textContent = texte; return d; };

/** Un toucher simple sur la carte, pour qui le demande. */
export const surToucher = { f: null as ((p: Pos) => void) | null };
export async function creerCarte(cont: HTMLElement, nuit: boolean, surAppui: (p: Pos) => void, surBouge: () => void): Promise<Carte> {
  if (carte) { if (sombre !== nuit) { sombre = nuit; carte.setStyle(styleCarte(nuit, sources, gardees, lesTrous, chemin, routes, lesRelais)); } carte.resize(); return carte; }
  // Sans adresse de polices, MapLibre dessine le texte avec celles de l'app : il faut les charger avant.
  await Promise.all([document.fonts.load('400 24px Barlow'), document.fonts.load('600 24px Barlow')]);
  sombre = nuit;
  const f = gps.fix;
  const vue = pref<{ c: [number, number]; z: number }>('vueCarte', f ? { c: [f.lon, f.lat], z: 12 } : { c: [-72.5, 46.8], z: 5 });
  carte = new Carte({ container: cont, style: styleCarte(nuit, sources, gardees, lesTrous, chemin, routes, lesRelais), center: vue.c, zoom: vue.z, maxZoom: 18, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false });
  carte.touchZoomRotate.disableRotation();
  carte.on('error', () => { /* tuile absente hors ligne : la carte garde le niveau inférieur */ });
  carte.on('rotate', orienter);
  // De loin, les ponts se chevauchent et cachent le trajet.
  const loin = () => cont.classList.toggle('loin', carte!.getZoom() < 9); carte.on('zoom', loin); loin();
  carte.on('dragstart', () => { suivre = false; cadre = null; });
  carte.on('zoomstart', (e) => { if (e.originalEvent) cadre = null; });
  carte.on('moveend', () => { const c = carte!.getCenter(); setPref('vueCarte', { c: [c.lng, c.lat], z: carte!.getZoom() }); surBouge(); });
  let t: ReturnType<typeof setTimeout> | undefined;
  const annuler = () => clearTimeout(t);
  const viser = (e: MapMouseEvent) => surAppui({ lat: e.lngLat.lat, lon: e.lngLat.lng });
  carte.on('contextmenu', viser);
  carte.on('click', (e) => { surToucher.f?.({ lat: e.lngLat.lat, lon: e.lngLat.lng }); if (lesRelais.length) { const q = carte!.queryRenderedFeatures([[e.point.x - 12, e.point.y - 12], [e.point.x + 12, e.point.y + 12]], { layers: ['relais'] })[0]; if (q) toucheRelais?.(q.properties.i as number); } });
  carte.on('touchstart', (e) => { annuler(); if (e.points.length === 1) t = setTimeout(() => surAppui({ lat: e.lngLat.lat, lon: e.lngLat.lng }), 600); });
  for (const n of ['touchmove', 'touchend', 'touchcancel'] as const) carte.on(n, annuler);
  // Posés avant que le style soit prêt, les relais n'avaient pas encore de source.
  carte.on('load', () => { if (toucheRelais) poserRelais(lesRelais, toucheRelais); });
  surGps(placerMoi); placerMoi();
  return carte;
}

function placerMoi() {
  const f = gps.fix;
  if (!carte || !f) return;
  if (!moi) { const d = el('moi'); d.append(el('moi-cap')); moi = new Marker({ element: d }).setLngLat([f.lon, f.lat]).addTo(carte); }
  moi.setLngLat([f.lon, f.lat]);
  const d = moi.getElement(), c = capActuel();
  d.classList.toggle('vieux', !estRecent(f));
  const fl = d.firstElementChild as HTMLElement;
  fl.hidden = c === null;
  orienter();
  if (conduite) { if (suivre) carte.easeTo({ center: [f.lon, f.lat], zoom: zoomConduite, bearing: (f.vitesse ?? 0) > (zoomConduite > 16 ? 0.8 : 2) && f.cap !== null && !Number.isNaN(f.cap) ? f.cap : carte.getBearing(), offset: [0, 90], duration: 900, easing: (t) => t }); return; }
  // Un nouveau déplacement annulerait le zoom en cours.
  if (suivre && !carte.isMoving()) carte.easeTo({ center: [f.lon, f.lat], ...(aZoomer ? { zoom: Math.max(14, carte.getZoom()) } : {}) });
  if (suivre) aZoomer = false;
}
/** La pointe suit le cap même quand la carte tourne. */
function orienter() { const c = capActuel(); if (carte && moi && c !== null) (moi.getElement().firstElementChild as HTMLElement).style.transform = `rotate(${c - carte.getBearing()}deg)`; }
export function centrerSurMoi() {
  suivre = true;
  const f = gps.fix;
  aZoomer = !f;
  if (carte && f) carte.easeTo({ center: [f.lon, f.lat], zoom: Math.max(14, carte.getZoom()) });
  cadre = null;
}
let zoomConduite = 15.5;
export function conduire(oui: boolean, zoom = 15.5) { zoomConduite = zoom; if (conduite === oui) return; conduite = oui; suivre = oui; if (oui) placerMoi(); else carte?.easeTo({ bearing: 0, zoom: 13 }); }
/** Trajets proposés, le choisi par-dessus, et les endroits à toucher : ponts, routes bloquées. */
export function poserRoutes(l: RouteTracee[], marques: { pos: Pos; nom: string; svg?: string; classe: string; f: () => void }[]) {
  routes = l; (window as unknown as { __routes: unknown }).__routes = l; // Lu par test/routes-ecrans.mjs.
  if (!carte) return;
  carte.getSource<GeoJSONSource>('routes')?.setData(ligneRoutes(l));
  marquesRoute.forEach((m) => m.remove());
  marquesRoute = marques.map((m) => {
    const b = document.createElement('button');
    b.className = `marque ${m.classe}`; b.setAttribute('aria-label', m.nom); b.title = m.nom;
    if (m.svg) b.innerHTML = m.svg; else b.textContent = m.nom;
    b.addEventListener('click', (e) => { e.stopPropagation(); m.f(); });
    return new Marker({ element: b }).setLngLat([m.pos.lon, m.pos.lat]).addTo(carte!);
  });
}
/** Mètres par pixel, pour savoir ce que touche un doigt. */
export const parPixel = () => (carte ? (40075016 * Math.cos((carte.getCenter().lat * Math.PI) / 180)) / (512 * 2 ** carte.getZoom()) : 10);
let cadre: Bbox | null = null;
/** Le menu a changé de hauteur : le trajet reprend la place, sauf si la personne a déjà bougé la carte. */
export const recadrerRoute = (bas: number) => { if (cadre && !conduite) cadrerRoute(cadre, bas); };
export const cadrerRoute = (b: Bbox, bas: number) => { suivre = false; cadre = b; carte?.fitBounds(new LngLatBounds([b[0], b[1]], [b[2], b[3]]), { padding: { top: 40, left: 30, right: 30, bottom: bas + 20 }, animate: false }); };
/** Glisse la carte si l'endroit est sous un menu qui commence à `haut`, en pixels de l'écran. */
export function degager(p: Pos, haut: number) {
  if (!carte || conduite) return;
  const r = carte.getContainer().getBoundingClientRect(), y = carte.project([p.lon, p.lat]).y, libre = haut - r.top;
  if (libre > 90 && y > libre - 30) { suivre = false; carte.panBy([0, y - libre / 2 - 20], { duration: 300 }); }
}
/** Épingle de l'endroit montré. Elle reste quand on ferme le menu; la toucher le rouvre. */
let epingle: Marker | null = null;
export function poserEpingle(p: Pos | null, svg = '', nom = '', f?: () => void) {
  epingle?.remove(); epingle = null;
  if (!carte || !p) return;
  const b = document.createElement('button');
  b.className = 'epingle'; b.setAttribute('aria-label', nom || 'Endroit choisi'); b.innerHTML = `<svg viewBox="0 0 48 62" aria-hidden="true"><path d="M24 60C20 48 4 38 4 23a20 20 0 0 1 40 0C44 38 28 48 24 60z"/></svg><i>${svg}</i>`;
  b.addEventListener('click', (e) => { e.stopPropagation(); f?.(); });
  epingle = new Marker({ element: b, anchor: 'bottom' }).setLngLat([p.lon, p.lat]).addTo(carte);
}
/** Montre l'endroit et la personne ensemble, dans ce qui reste au-dessus d'un menu qui commence à `haut` (pixels de l'écran). */
export function cadrerLieu(p: Pos, haut: number) {
  if (!carte) return;
  suivre = false; cadre = null;
  const f = gps.fix, r = carte.getContainer().getBoundingClientRect(), bas = Math.max(0, r.bottom - haut), libre = r.height - bas;
  if (f && libre > 170) carte.fitBounds(new LngLatBounds([Math.min(p.lon, f.lon), Math.min(p.lat, f.lat)], [Math.max(p.lon, f.lon), Math.max(p.lat, f.lat)]), { padding: { top: 84, left: 40, right: 84, bottom: bas + 28 }, maxZoom: 16, bearing: 0, animate: false });
  else carte.jumpTo({ center: [p.lon, p.lat], zoom: 14 });
}
export function allerA(p: Pos) { suivre = false; carte?.jumpTo({ center: [p.lon, p.lat], zoom: Math.max(13, carte.getZoom()) }); }
/** Resserre la vue jusqu'à ce que la zone visible entre dans la limite avec tout le détail. */
export function rapprocher() { while (carte && planifier(visible()).zoom < ZOOM_MAX) carte.jumpTo({ zoom: carte.getZoom() + 0.25 }); }
export const visible = (): Bbox => { const b = carte!.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]; };
export const cadrer = (b: Bbox) => carte?.fitBounds(new LngLatBounds([b[0], b[1]], [b[2], b[3]]), { padding: 20, animate: false });

export function poserZones(zones: Zone[], l: Trou[], combler: (i: number) => void) {
  gardees = zones; lesTrous = l;
  if (!carte) return;
  carte.getSource<GeoJSONSource>('zones')?.setData(contours(zones));
  carte.getSource<GeoJSONSource>('trous')?.setData(traitsTrous(l));
  marquesTrous.forEach((m) => m.remove());
  marquesTrous = l.map((t, i) => {
    const b = document.createElement('button');
    b.className = 'marque trou'; b.textContent = `Trou de ${fmtDistance(t.metres)}`;
    b.addEventListener('click', (e) => { e.stopPropagation(); combler(i); });
    return new Marker({ element: b }).setLngLat([(t.a.lon + t.b.lon) / 2, (t.a.lat + t.b.lat) / 2]).addTo(carte!);
  });
}

export function poserChemin(l: PointTrace[]) { chemin = l; carte?.getSource<GeoJSONSource>('chemin')?.setData(ligneTrace(l)); }

let lesRelais: RelaisNote[] = [], toucheRelais: ((i: number) => void) | null = null;
/** Où les relais répondent : plein et vert, petit et orange, ou un anneau rouge. */
export function poserRelais(l: RelaisNote[], f: (i: number) => void) { lesRelais = l; toucheRelais = f; carte?.getSource<GeoJSONSource>('relais')?.setData(pointsRelais(l)); }

export interface MarqueIntention { cle: string; pos: Pos; svg: string; nom: string; quand: string; avec: string[]; retard: boolean }
export function poserMarques(points: Point[], contacts: Contact[], prevues: MarqueIntention[], ouvrir: (t: 'point' | 'contact' | 'intention' | 'danger', id: string) => void, dangers: { cle: string; pos: Pos; quoi: string; de: string }[] = []) {
  if (!carte) return;
  marques.forEach((m) => m.remove());
  const m = (p: Pos, classe: string, nom: string, f: () => void) => {
    const b = document.createElement('button');
    b.className = 'marque ' + classe; b.textContent = nom;
    b.addEventListener('click', (e) => { e.stopPropagation(); f(); });
    return pose(p, b);
  };
  const pose = (p: Pos, b: HTMLElement) => new Marker({ element: b, anchor: 'bottom' }).setLngLat([p.lon, p.lat]).addTo(carte!);
  const mi = (i: MarqueIntention) => {
    const b = document.createElement('button'), s = document.createElement('span'), q = document.createElement('small');
    b.className = `marque prevue${i.retard ? ' retard' : ''}`; b.innerHTML = i.svg; s.textContent = i.nom; q.textContent = `${i.quand}${i.avec.length ? `, avec ${i.avec.join(', ')}` : ''}`; s.append(q); b.append(s);
    b.addEventListener('click', (e) => { e.stopPropagation(); ouvrir('intention', i.cle); });
    return pose(i.pos, b);
  };
  marques = [
    ...points.map((p) => m(p, 'genre-' + p.genre, p.nom, () => ouvrir('point', p.id))),
    ...contacts.filter((c) => c.pos).map((c) => m(c.pos!, 'radio', c.nom, () => ouvrir('contact', c.cle))),
    ...prevues.map(mi),
    ...dangers.map((d) => m(d.pos, 'genre-danger', `${d.quoi}, ${d.de}`, () => ouvrir('danger', d.cle))),
  ];
}
