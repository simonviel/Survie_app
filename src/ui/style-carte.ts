import type { StyleSpecification, LayerSpecification } from 'maplibre-gl';
import { feature, mesh } from 'topojson-client';
import { detaillee, type Trou } from '../lib/trous';
import type { Zone } from '../lib/tuiles';
import type { PointTrace } from '../lib/trace';
import monde from 'world-atlas/countries-50m.json';

/* eslint-disable @typescript-eslint/no-explicit-any */
const m = monde as any;
const POLICE = ['Barlow', 'sans-serif'];
const nom: any = ['coalesce', ['get', 'name:fr'], ['get', 'name']];
const cl = (...c: string[]): any => ['in', ['get', 'class'], ['literal', c]];
const larg = (a: number, b: number): any => ['interpolate', ['exponential', 1.5], ['zoom'], 6, a / 6, 12, a, 17, b];

/** Contour des zones gardées sur le téléphone. */
export const contours = (zones: Zone[]): any => ({ type: 'FeatureCollection', features: zones.map((z) => {
  const [o, s, e, n] = z.bbox;
  return { type: 'Feature', properties: { nom: z.nom, complet: detaillee(z) }, geometry: { type: 'LineString', coordinates: [[o, n], [e, n], [e, s], [o, s], [o, n]] } };
}) });

/** Un trait entre les bords de deux groupes de zones qui ne se touchent pas. */
export const traitsTrous = (l: Trou[]): any => ({ type: 'FeatureCollection', features: l.map((t) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[t.a.lon, t.a.lat], [t.b.lon, t.b.lat]] } })) });

export const ligneTrace = (l: PointTrace[]): any => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: l.length > 1 ? l.map(([, lat, lon]) => [lon, lat]) : [] } });

export interface RouteTracee { ligne: [number, number][]; choisie: boolean }
export const ligneRoutes = (l: RouteTracee[]): any => ({ type: 'FeatureCollection', features: [...l].sort((a, b) => +a.choisie - +b.choisie).map((r) => ({ type: 'Feature', properties: { choisie: r.choisie }, geometry: { type: 'LineString', coordinates: r.ligne.length > 1 ? r.ligne : [] } })) });

export interface RelaisNote { lat: number; lon: number; force: 'bon' | 'faible' | 'rien' }
export const pointsRelais = (l: RelaisNote[]): any => ({ type: 'FeatureCollection', features: l.map((m, i) => ({ type: 'Feature', properties: { force: m.force, i }, geometry: { type: 'Point', coordinates: [m.lon, m.lat] } })) });

/** Carte de terrain : l'eau, le bois et les chemins ressortent plus que les commerces. */
export function styleCarte(sombre: boolean, relief: { ombre: string; courbes: string }, zones: Zone[], lesTrous: Trou[], chemin: PointTrace[] = [], routes: RouteTracee[] = [], relaisNotes: RelaisNote[] = []): StyleSpecification {
  const c = sombre
    ? { mer: '#1f4d6b', terre: '#18282c', bois: '#1d4034', bati: '#4d4a43', batiBord: '#8f8672', route: '#5a7178', route2: '#b99a4b', sentier: '#e0a45a', texte: '#dce8e4', halo: '#10201f', eau: '#7fb8d6', limite: '#54707a', secours: '#ff8a75', courbe: '#a98b66', ombre: '#04090a', clair: '#48656b' }
    : { mer: '#a9d0e3', terre: '#f1f4ee', bois: '#cfe3c6', bati: '#ddcfbd', batiBord: '#a08c72', route: '#ffffff', route2: '#f3c04c', sentier: '#a1480c', texte: '#13231f', halo: '#ffffff', eau: '#1d5f8a', limite: '#7d8b8a', secours: '#b3261e', courbe: '#a9805a', ombre: '#5c6b5f', clair: '#ffffff' };
  const ligne = (id: string, filter: any, color: string, w: any, plus: any = {}, layer = 'transportation'): LayerSpecification =>
    ({ id, type: 'line', source: 'tuiles', 'source-layer': layer, filter, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': w, ...plus } });
  const texte = (id: string, layer: string, filter: any, size: any, color: string, plus: any = {}, minzoom = 0, source = 'tuiles'): LayerSpecification =>
    ({ id, type: 'symbol', source, 'source-layer': layer, minzoom, ...(filter ? { filter } : {}), layout: { 'text-field': nom, 'text-font': POLICE, 'text-size': size, 'text-max-width': 8, ...plus }, paint: { 'text-color': color, 'text-halo-color': c.halo, 'text-halo-width': 1.6 } });
  return {
    version: 8,
    sources: {
      monde: { type: 'geojson', data: feature(m, m.objects.land) as any },
      frontieres: { type: 'geojson', data: mesh(m, m.objects.countries, (a: any, b: any) => a !== b) as any },
      zones: { type: 'geojson', data: contours(zones) },
      trous: { type: 'geojson', data: traitsTrous(lesTrous) },
      chemin: { type: 'geojson', data: ligneTrace(chemin) },
      routes: { type: 'geojson', data: ligneRoutes(routes), attribution: 'Routes : Overture Maps' },
      relais: { type: 'geojson', data: pointsRelais(relaisNotes) },
      tuiles: { type: 'vector', tiles: ['hors://{z}/{x}/{y}'], minzoom: 0, maxzoom: 14, sparse: true, attribution: '© OpenMapTiles © OpenStreetMap, OpenFreeMap' },
      maisons: { type: 'vector', tiles: ['maisons://{z}/{x}/{y}'], minzoom: 14, maxzoom: 14, sparse: true, attribution: 'Maisons : Microsoft, Adresses Québec' },
      ombre: { type: 'raster-dem', tiles: [relief.ombre], encoding: 'terrarium', tileSize: 256, minzoom: 7, maxzoom: 12, attribution: 'Relief : Mapzen, USGS, Ressources naturelles Canada' },
      courbes: { type: 'vector', tiles: [relief.courbes], minzoom: 10, maxzoom: 14, sparse: true },
    },
    layers: [
      { id: 'fond', type: 'background', paint: { 'background-color': c.mer } },
      { id: 'terre', type: 'fill', source: 'monde', paint: { 'fill-color': c.terre } },
      { id: 'frontieres', type: 'line', source: 'frontieres', maxzoom: 7, paint: { 'line-color': c.limite, 'line-width': 1 } },
      { id: 'bois', type: 'fill', source: 'tuiles', 'source-layer': 'landcover', filter: cl('wood', 'wetland'), paint: { 'fill-color': c.bois } },
      { id: 'parc', type: 'fill', source: 'tuiles', 'source-layer': 'park', paint: { 'fill-color': c.bois, 'fill-opacity': 0.5 } },
      { id: 'ombre', type: 'hillshade', source: 'ombre', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': c.ombre, 'hillshade-highlight-color': c.clair, 'hillshade-accent-color': c.ombre } },
      { id: 'courbe', type: 'line', source: 'courbes', 'source-layer': 'contours', paint: { 'line-color': c.courbe, 'line-opacity': ['match', ['get', 'level'], 1, 0.9, 0.5], 'line-width': ['match', ['get', 'level'], 1, 1.4, 0.7] } },
      { id: 'eau', type: 'fill', source: 'tuiles', 'source-layer': 'water', paint: { 'fill-color': c.mer } },
      ligne('ruisseau', ['!=', ['get', 'brunnel'], 'tunnel'], c.eau, larg(1, 4), { 'line-opacity': 0.8 }, 'waterway'),
      { id: 'bati', type: 'fill', source: 'tuiles', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': c.bati, 'fill-outline-color': c.batiBord } },
      { id: 'maison', type: 'fill', source: 'maisons', 'source-layer': 'bati', minzoom: 14, paint: { 'fill-color': c.bati, 'fill-outline-color': c.batiBord } },
      ligne('rail', cl('rail'), c.limite, larg(1, 2), { 'line-dasharray': [4, 2] }),
      ligne('rue-bord', cl('minor', 'service', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'), c.limite, larg(2.6, 17)),
      ligne('rue', cl('minor', 'service', 'tertiary'), c.route, larg(1.6, 14)),
      ligne('route', cl('secondary', 'primary', 'trunk', 'motorway'), c.route2, larg(2, 15)),
      ligne('sentier', cl('path', 'track'), c.sentier, larg(1.2, 3), { 'line-dasharray': [2, 1.6] }),
      ligne('frontiere-prov', ['<=', ['get', 'admin_level'], 4], c.limite, 1.2, { 'line-dasharray': [5, 3] }, 'boundary'),
      { id: 'zone', type: 'line', source: 'zones', filter: ['get', 'complet'], paint: { 'line-color': c.sentier, 'line-width': 3 } },
      { id: 'zone-partielle', type: 'line', source: 'zones', filter: ['!', ['get', 'complet']], paint: { 'line-color': c.sentier, 'line-width': 2, 'line-dasharray': [3, 3] } },
      ...([[false, sombre ? '#8fa6ad' : '#6d7f86', 4], [true, '#2f7bff', 7]] as const).map(([v, col, w]) => ({ id: v ? 'route-choisie' : 'route-autre', type: 'line', source: 'routes', filter: ['==', ['get', 'choisie'], v], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': col, 'line-width': w, 'line-opacity': 0.9 } }) as LayerSpecification),
      { id: 'relais', type: 'circle', source: 'relais', paint: { 'circle-radius': ['match', ['get', 'force'], 'bon', 9, 'faible', 6, 7], 'circle-color': ['match', ['get', 'force'], 'bon', '#1f9d55', 'faible', '#f08a24', 'rgba(0,0,0,0)'], 'circle-stroke-width': ['match', ['get', 'force'], 'rien', 3, 1.5], 'circle-stroke-color': ['match', ['get', 'force'], 'rien', sombre ? '#ff7a66' : '#c42b1c', '#ffffff'] } },
      { id: 'chemin', type: 'line', source: 'chemin', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#2f7bff', 'line-width': 5, 'line-opacity': 0.85 } },
      texte('nom-rue', 'transportation_name', null, 12, c.texte, { 'symbol-placement': 'line' }, 13),
      texte('numero', 'adresse', null, ['interpolate', ['linear'], ['zoom'], 16.5, 11, 18, 14], c.texte, { 'text-field': ['get', 'n'], 'text-padding': 3 }, 16.5, 'maisons'),
      texte('altitude', 'contours', ['>', ['get', 'level'], 0], 11, c.courbe, { 'symbol-placement': 'line', 'text-field': ['concat', ['to-string', ['get', 'ele']], ' m'] }, 11, 'courbes'),
      texte('nom-eau', 'water_name', null, 13, c.eau, {}, 8),
      texte('nom-ruisseau', 'waterway', null, 12, c.eau, { 'symbol-placement': 'line' }, 12),
      texte('sommet', 'mountain_peak', null, 12, c.texte, { 'text-field': ['concat', '▲ ', nom, ['case', ['has', 'ele'], ['concat', '\n', ['to-string', ['get', 'ele']], ' m'], '']] }, 10),
      texte('utile', 'poi', cl('campsite', 'fuel', 'grocery', 'town_hall', 'school', 'drinking_water', 'lodging', 'harbor'), 12, c.texte, {}, 13),
      texte('secours', 'poi', cl('hospital', 'pharmacy', 'police', 'fire_station', 'doctors', 'shelter'), 13, c.secours, { 'symbol-sort-key': 0 }, 11),
      texte('ville', 'place', cl('city', 'town', 'village', 'hamlet', 'suburb'), ['match', ['get', 'class'], 'city', 18, 'town', 15, 13], c.texte, { 'symbol-sort-key': ['get', 'rank'] }),
      { id: 'trou', type: 'line', source: 'trous', layout: { 'line-cap': 'round' }, paint: { 'line-color': c.secours, 'line-width': 5, 'line-dasharray': [0.1, 2] } },
      { id: 'zone-nom', type: 'symbol', source: 'zones', layout: { 'text-field': ['get', 'nom'], 'text-font': POLICE, 'text-size': 13, 'symbol-placement': 'line', 'text-offset': [0, 0.9] }, paint: { 'text-color': c.sentier, 'text-halo-color': c.halo, 'text-halo-width': 1.5 } },
    ],
  };
}
