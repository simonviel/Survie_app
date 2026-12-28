import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { cles, lire } from './db';
import { distance, type Pos } from './geo';
import { tuileDe } from './tuiles';

/** Lieux utiles tirés des cartes déjà sur le téléphone : aucun téléchargement de plus, aucun réseau. */
export type GenreLieu = 'soins' | 'pharmacie' | 'eau' | 'epicerie' | 'essence' | 'refuge' | 'secours';
export interface Lieu extends Pos { genre: GenreLieu; nom: string }
export const GENRES_LIEUX: { id: GenreLieu; nom: string; note?: string }[] = [
  { id: 'soins', nom: 'Hôpital et CLSC' },
  { id: 'pharmacie', nom: 'Pharmacie' },
  { id: 'eau', nom: 'Eau potable', note: 'Surtout des fontaines de parc, souvent fermées l’hiver.' },
  { id: 'epicerie', nom: 'Épicerie' },
  { id: 'essence', nom: 'Essence', note: 'Sans courant, la plupart des pompes ne marchent pas.' },
  { id: 'refuge', nom: 'Refuge possible', note: 'Écoles, centres communautaires, hôtels de ville et arénas. C’est ta municipalité qui annonce lesquels ouvrent.' },
  { id: 'secours', nom: 'Police et pompiers' },
];

export function classer(p: Record<string, unknown>): GenreLieu | null {
  const nom = String(p.name ?? '');
  switch (p.subclass) {
    case 'hospital': return 'soins';
    // Les cartes appellent « clinique » aussi bien un podiatre qu'un CLSC : on garde ceux qui soignent les urgences mineures.
    case 'clinic': case 'doctors': return /\bCLSC\b|\bGMF|urgence|médecine (de )?famill/i.test(nom) ? 'soins' : null;
    case 'pharmacy': return 'pharmacie';
    case 'drinking_water': return 'eau';
    case 'supermarket': case 'greengrocer': case 'convenience': return 'epicerie';
    case 'fuel': return 'essence';
    case 'school': case 'community_centre': case 'townhall': return nom ? 'refuge' : null;
    case 'sports_centre': case 'ice_rink': return /ar[ée]na/i.test(nom) ? 'refuge' : null;
    case 'police': case 'fire_station': return 'secours';
    default: return null;
  }
}

const memoire = new Map<string, Lieu[]>();
export function extraire(d: ArrayBuffer, x: number, y: number): Lieu[] {
  const c = d.byteLength ? new VectorTile(new PbfReader(new Uint8Array(d))).layers.poi : undefined, l: Lieu[] = [];
  for (let i = 0; i < (c?.length ?? 0); i++) {
    const f = c!.feature(i), genre = classer(f.properties);
    if (!genre) continue;
    const g = f.toGeoJSON(x, y, 14).geometry;
    if (g.type !== 'Point') continue;
    l.push({ genre, nom: String(f.properties['name:fr'] ?? f.properties.name ?? ''), lon: g.coordinates[0], lat: g.coordinates[1] });
  }
  return l;
}

const LOIN = 60_000, PAR_GENRE = 4, MAX = 3000;
export type Trouves = Map<GenreLieu, (Lieu & { metres: number })[]>;
/** Du plus proche au plus loin, tuile par tuile. S'arrête dès que rien de plus proche ne peut apparaître. */
export async function lieuxProches(p: Pos, avance: (t: Trouves) => void, continuer: () => boolean): Promise<{ trouves: Trouves; tuiles: number }> {
  const [x0, y0] = tuileDe(p.lon, p.lat, 14), cote = (40_075_017 * Math.cos((p.lat * Math.PI) / 180)) / 2 ** 14;
  const l = ((await cles('tuiles')) as string[]).filter((k) => k.startsWith('14/')).map((k) => { const [, x, y] = k.split('/').map(Number); return { k, x, y, d: Math.hypot(Math.max(0, Math.abs(x - x0) - 1), Math.max(0, Math.abs(y - y0) - 1)) * cote }; })
    .filter((t) => t.d < LOIN).sort((a, b) => a.d - b.d).slice(0, MAX);
  const trouves: Trouves = new Map(GENRES_LIEUX.map((g) => [g.id, []]));
  let n = 0;
  for (const t of l) {
    if ([...trouves.values()].every((q) => q.length >= PAR_GENRE && q[PAR_GENRE - 1].metres <= t.d)) break;
    if (!memoire.has(t.k)) { const d = await lire<ArrayBuffer>('tuiles', t.k); let r: Lieu[] = []; try { r = d ? extraire(d, t.x, t.y) : []; } catch { /* tuile abîmée */ } memoire.set(t.k, r); }
    for (const q of memoire.get(t.k)!) {
      const liste = trouves.get(q.genre)!, metres = distance(p, q);
      // Un même lieu revient dans deux tuiles voisines, ou une fois par pavillon.
      if (liste.some((o) => distance(o, q) < 30 || (q.nom && o.nom === q.nom && distance(o, q) < 400))) continue;
      liste.push({ ...q, metres }); liste.sort((a, b) => a.metres - b.metres); liste.length = Math.min(liste.length, PAR_GENRE);
    }
    if (++n % 60 === 0) { avance(trouves); await new Promise((r) => setTimeout(r)); if (!continuer()) break; }
  }
  return { trouves, tuiles: l.length };
}
