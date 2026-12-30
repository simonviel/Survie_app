import { cles, ecrire, effacer, lire, tout } from './db';
import { chercherMaisons, Z_MAISONS } from './maisons';

// Conditions d'OpenFreeMap pour le hors-ligne : au plus 3 000 tuiles et 50 Mo par
// téléchargement lancé par la personne, 4 requêtes à la fois. https://openfreemap.org/tos/
export const MAX_TUILES = 3000;
export const MAX_OCTETS = 50 * 1024 * 1024;
const PARALLELE = 4;
export const ZOOM_MAX = 14;
const TILEJSON = 'https://tiles.openfreemap.org/planet';

export type Bbox = [ouest: number, sud: number, est: number, nord: number];
export interface Zone { id: string; nom: string; bbox: Bbox; zoom: number; octets: number; manquantes: number; date: number; /** Niveau du relief gardé avec la zone. */ relief?: number; /** Maisons et numéros civiques gardés avec la zone. */ maisons?: boolean }
type Tuile = [z: number, x: number, y: number];

const borne = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export function tuileDe(lon: number, lat: number, z: number): [number, number] {
  const n = 2 ** z;
  const la = (borne(lat, -85.05, 85.05) * Math.PI) / 180;
  return [
    borne(Math.floor(((lon + 180) / 360) * n), 0, n - 1),
    borne(Math.floor(((1 - Math.asinh(Math.tan(la)) / Math.PI) / 2) * n), 0, n - 1),
  ];
}
function etendue(b: Bbox, z: number) {
  const [x0, y0] = tuileDe(b[0], b[3], z);
  const [x1, y1] = tuileDe(b[2], b[1], z);
  return { x0, y0, x1, y1 };
}
export function compter(b: Bbox, zoom: number): number {
  let n = 0;
  for (let z = 0; z <= zoom; z++) { const e = etendue(b, z); n += (e.x1 - e.x0 + 1) * (e.y1 - e.y0 + 1); }
  return n;
}
/** Le meilleur niveau de détail qui respecte la limite de tuiles. */
export function planifier(b: Bbox): { zoom: number; tuiles: number } {
  let zoom = ZOOM_MAX;
  while (zoom > 0 && compter(b, zoom) > MAX_TUILES) zoom--;
  return { zoom, tuiles: compter(b, zoom) };
}
export function lister(b: Bbox, zoom: number): Tuile[] {
  const l: Tuile[] = [];
  for (let z = 0; z <= zoom; z++) {
    const e = etendue(b, z);
    for (let x = e.x0; x <= e.x1; x++) for (let y = e.y0; y <= e.y1; y++) l.push([z, x, y]);
  }
  return l;
}

// Relief : Terrain Tiles, données ouvertes sur AWS. Au-delà du niveau 12, le détail au Québec n'augmente plus vraiment.
export const RELIEF_MAX = 12;
const RELIEF_MIN = 7, MAX_RELIEF = 400, URL_RELIEF = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png';
export function listerRelief(b: Bbox, zoom: number): Tuile[] {
  let z = Math.min(RELIEF_MAX, zoom), l = lister(b, z).filter((t) => t[0] >= RELIEF_MIN);
  while (l.length > MAX_RELIEF) { z--; l = l.filter((t) => t[0] <= z); }
  return l;
}
export function detail(zoom: number): string {
  if (zoom >= 14) return 'rues, sentiers et bâtiments';
  if (zoom >= 12) return 'rues principales et plans d’eau';
  if (zoom >= 9) return 'routes et villes';
  return 'vue d’ensemble seulement';
}

const cle = (t: Tuile) => t.join('/'), cleRelief = (t: Tuile) => 'relief/' + t.join('/'), cleMaisons = (t: Tuile) => 'maisons/' + t.join('/');
const listerMaisons = (z: Pick<Zone, 'bbox' | 'zoom'>) => (z.zoom >= Z_MAISONS ? lister(z.bbox, Z_MAISONS).filter((t) => t[0] === Z_MAISONS) : []);
const clesZone = (z: Pick<Zone, 'bbox' | 'zoom'>) => [...lister(z.bbox, z.zoom).map(cle), ...listerRelief(z.bbox, z.zoom).map(cleRelief), ...listerMaisons(z).map(cleMaisons)];
let gabarit: Promise<string> | null = null;
function urlTuiles(f: typeof fetch): Promise<string> {
  gabarit ??= f(TILEJSON).then(async (r) => {
    if (!r.ok) throw new Error('Serveur de cartes : ' + r.status);
    return (await r.json()).tiles[0] as string;
  }).catch((e) => { gabarit = null; throw e; });
  return gabarit;
}
const remplir = (g: string, t: Tuile) => g.replace('{z}', `${t[0]}`).replace('{x}', `${t[1]}`).replace('{y}', `${t[2]}`);

/** Une demande qui ne répond jamais bloquerait tout sans rien dire : on lâche après 30 secondes. */
const ATTENTE = 30000;
async function limite<T>(signal: AbortSignal | undefined, f: (s: AbortSignal) => Promise<T>, ms = ATTENTE): Promise<T> {
  const c = new AbortController(), arret = () => c.abort(); let trop = false;
  if (signal?.aborted) arret(); else signal?.addEventListener('abort', arret);
  const t = setTimeout(() => { trop = true; arret(); }, ms);
  // La course couvre aussi une source qui ignorerait le signal.
  try { return await Promise.race([f(c.signal), new Promise<never>((_, non) => c.signal.addEventListener('abort', () => non(new Error(trop ? 'aucune réponse après 30 secondes' : 'arrêté'))))]); }
  finally { clearTimeout(t); signal?.removeEventListener('abort', arret); }
}
/** Pourquoi ça n'a pas marché, en mots, avec le détail technique pour pouvoir le corriger. */
export function raisonDe(e: unknown): string {
  const m = (e as Error)?.message ?? String(e);
  if (/espace/.test(m)) return m;
  if (!navigator.onLine) return 'Aucun réseau.';
  if (/aucune réponse|timed out|timeout/i.test(m)) return 'Le serveur ne répond pas. Réessaie sur un meilleur réseau.';
  return /failed to fetch|network|load failed/i.test(m) ? 'Le serveur est injoignable avec ce réseau.' : `Le serveur a refusé (${m.slice(0, 80)}).`;
}

async function chercher(f: typeof fetch, url: string, pause: number, signal?: AbortSignal): Promise<{ data: ArrayBuffer; poids: number }> {
  for (let essai = 0; ; essai++) {
    try {
      return await limite(signal, async (s) => {
        const r = await f(url, { signal: s });
        if (r.status === 204 || r.status === 404) return { data: new ArrayBuffer(0), poids: 0 };
        if (!r.ok) throw new Error(`${r.status}`);
        const data = await r.arrayBuffer();
        return { data, poids: Number(r.headers.get('content-length')) || data.byteLength };
      });
    } catch (e) {
      if (signal?.aborted || essai >= 2) throw e;
      await new Promise((ok) => setTimeout(ok, pause * 2 ** essai));
    }
  }
}

export interface Avancement { faites: number; total: number; octets: number }

/** Ce qu'on ajoute à une zone déjà gardée, sans retoucher à sa carte. */
export type Ajout = 'relief' | 'maisons';
/** Une zone très large n'a ni relief ni maisons à recevoir : ne pas l'offrir. */
export const manqueA = (z: Zone, quoi: Ajout) => (quoi === 'relief' ? !z.relief && listerRelief(z.bbox, z.zoom).length > 0 : !z.maisons && listerMaisons(z).length > 0);

/** Télécharge une zone. Reprend là où un essai précédent s'est arrêté. */
export async function telecharger(
  zone: Pick<Zone, 'id' | 'nom' | 'bbox'>, avance: (a: Avancement) => void,
  opts: { signal?: AbortSignal; fetch?: typeof fetch; pause?: number; quoi?: Ajout; /** Pour les essais. */ maisons?: typeof chercherMaisons } = {},
): Promise<Zone & { echecs: number; raison?: string }> {
  const f = opts.fetch ?? fetch.bind(globalThis);
  const { zoom } = planifier(zone.bbox);
  const { quoi } = opts, relief = quoi === 'maisons' ? [] : listerRelief(zone.bbox, zoom);
  const deja = new Set((await cles('tuiles')) as string[]);
  const g = quoi ? '' : await limite(opts.signal, () => urlTuiles(f));
  const maisons = quoi === 'relief' ? [] : listerMaisons({ bbox: zone.bbox, zoom }), resteM = maisons.filter((t) => !deja.has(cleMaisons(t)));
  const liste = [...(quoi ? [] : lister(zone.bbox, zoom)).map((t) => ({ cle: cle(t), url: remplir(g, t), carte: true })), ...relief.map((t) => ({ cle: cleRelief(t), url: remplir(URL_RELIEF, t), carte: false }))];
  const reste = liste.filter((t) => !deja.has(t.cle));
  let faites = liste.length - reste.length, octets = 0, deCarte = 0, i = 0, manquantes = 0, suite = 0, raison: string | undefined;
  avance({ faites, total: liste.length + maisons.length, octets });
  await Promise.all(Array.from({ length: PARALLELE }, async () => {
    while (i < reste.length) {
      if (opts.signal?.aborted || suite >= 12) return;
      const t = reste[i++];
      if (t.carte && deCarte >= MAX_OCTETS) continue;
      try {
        const r = await chercher(f, t.url, opts.pause ?? 400, opts.signal);
        await ecrire('tuiles', r.data, t.cle);
        octets += r.poids; if (t.carte) deCarte += r.poids; faites++; suite = 0;
      } catch (e) {
        // Stockage plein : continuer ne ferait qu'échouer en silence.
        if ((e as Error)?.name === 'QuotaExceededError') throw new Error('Le téléphone n’a plus assez d’espace.');
        manquantes++; suite++; raison = raisonDe(e);
      }
      avance({ faites, total: liste.length + maisons.length, octets });
    }
  }));
  manquantes = liste.length - faites;
  // Les maisons viennent d'ailleurs : si cette source flanche, la zone reste bonne et elles se complètent plus tard.
  let mFaites = maisons.length - resteM.length, mSuite = 0; i = 0;
  await Promise.all(Array.from({ length: PARALLELE }, async () => {
    while (i < resteM.length && !opts.signal?.aborted && mSuite < 6) {
      const t = resteM[i++];
      try { const d = await limite(opts.signal, (s) => (opts.maisons ?? chercherMaisons)(t[1], t[2], s)); await ecrire('tuiles', d, cleMaisons(t)); octets += d.byteLength; mFaites++; mSuite = 0; }
      catch (e) { if ((e as Error)?.name === 'QuotaExceededError') throw new Error('Le téléphone n’a plus assez d’espace.'); mSuite++; raison = raisonDe(e); }
      avance({ faites: faites + mFaites, total: liste.length + maisons.length, octets });
    }
  }));
  const avant = await lire<Zone>('zones', zone.id);
  const z: Zone = { ...zone, zoom, octets: (avant?.octets ?? 0) + octets, manquantes: quoi ? avant?.manquantes ?? 0 : manquantes, date: quoi && avant ? avant.date : Date.now(),
    relief: quoi === 'maisons' || (quoi && manquantes) ? avant?.relief : relief.at(-1)?.[0], ...(avant?.maisons || (maisons.length && mFaites === maisons.length) ? { maisons: true } : {}) };
  await ecrire('zones', z);
  return { ...z, echecs: manquantes + maisons.length - mFaites, raison };
}

export const zones = async () => (await tout<Zone>('zones')).sort((a, b) => b.date - a.date);

export async function supprimerZone(id: string) {
  const l = await zones();
  const z = l.find((q) => q.id === id);
  if (!z) return;
  const garder = new Set(l.filter((q) => q.id !== id).flatMap(clesZone));
  await effacer('tuiles', clesZone(z).filter((k) => !garder.has(k)));
  await effacer('zones', [id]);
}

/** Une position est-elle couverte en détail par une carte téléchargée? */
export const couvre = (l: Zone[], p: { lat: number; lon: number }) =>
  l.some((z) => z.zoom >= 12 && p.lon >= z.bbox[0] && p.lon <= z.bbox[2] && p.lat >= z.bbox[1] && p.lat <= z.bbox[3]);

/** Source de tuiles de la carte ou du relief : le téléphone d'abord, le réseau ensuite. */
export async function chargerTuile(url: string, signal?: AbortSignal, relief = false): Promise<ArrayBuffer> {
  const t = url.replace(/^\w+:\/\//, '').split('/').map(Number) as Tuile;
  const local = await lire<ArrayBuffer>('tuiles', relief ? cleRelief(t) : cle(t));
  if (local && (local.byteLength || !relief)) return local;
  // Statut 404 et source « sparse » : MapLibre affiche alors le niveau moins détaillé, s'il est sur le téléphone.
  const absente = () => Object.assign(new Error('tuile absente'), { status: 404 });
  if (!navigator.onLine) throw absente();
  try {
    const r = await fetch(remplir(relief ? URL_RELIEF : await urlTuiles(fetch.bind(globalThis)), t), { signal });
    if (r.ok) return await r.arrayBuffer();
  } catch (e) { if (signal?.aborted) throw e; }
  throw absente();
}
/** Maisons d'un carré : le téléphone d'abord, le réseau ensuite. */
export async function chargerMaisons(url: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  const t = url.replace(/^\w+:\/\//, '').split('/').map(Number) as Tuile, local = await lire<ArrayBuffer>('tuiles', cleMaisons(t));
  if (local) return local;
  if (navigator.onLine) try { return await chercherMaisons(t[1], t[2], signal); } catch (e) { if (signal?.aborted) throw e; }
  throw Object.assign(new Error('tuile absente'), { status: 404 });
}
