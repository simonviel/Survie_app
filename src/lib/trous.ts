import { distance, type Pos } from './geo';
import { tuileDe, ZOOM_MAX, type Bbox, type Zone } from './tuiles';

/** Espace sans carte détaillée entre deux groupes de zones. a et b en sont les bords les plus proches. */
export interface Trou { de: string; vers: string; a: Pos; b: Pos; metres: number; bbox: Bbox }
interface Rect { nom: string; x0: number; y0: number; x1: number; y1: number }

const N = 2 ** ZOOM_MAX;
const lon = (x: number) => (x / N) * 360 - 180;
const lat = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI;
export const detaillee = (z: Zone) => z.zoom >= ZOOM_MAX && !z.manquantes;

/** Ce qui est vraiment gardé : des tuiles entières, un peu plus large que le cadre choisi. */
function rect(z: Zone): Rect {
  const [x0, y0] = tuileDe(z.bbox[0], z.bbox[3], ZOOM_MAX), [x1, y1] = tuileDe(z.bbox[2], z.bbox[1], ZOOM_MAX);
  return { nom: z.nom, x0, y0, x1: x1 + 1, y1: y1 + 1 };
}
/** Sur un axe : l'espace entre deux segments, ou leur partie commune s'ils se chevauchent. */
function axe(a0: number, a1: number, b0: number, b1: number): { bas: number; haut: number; a: number; b: number } {
  if (a1 < b0) return { bas: a1, haut: b0, a: a1, b: b0 };
  if (b1 < a0) return { bas: b1, haut: a0, a: a0, b: b1 };
  const bas = Math.max(a0, b0), haut = Math.min(a1, b1), m = (bas + haut) / 2;
  return { bas, haut, a: m, b: m };
}
function entre(r: Rect, s: Rect): Trou {
  const x = axe(r.x0, r.x1, s.x0, s.x1), y = axe(r.y0, r.y1, s.y0, s.y1);
  const a = { lon: lon(x.a), lat: lat(y.a) }, b = { lon: lon(x.b), lat: lat(y.b) };
  return { de: r.nom, vers: s.nom, a, b, metres: distance(a, b), bbox: [lon(x.bas), lat(y.haut), lon(x.haut), lat(y.bas)] };
}

/** Les plus petits trous à combler pour que toutes les zones détaillées forment un seul morceau. */
export function trous(zones: Zone[]): Trou[] {
  const l = zones.filter(detaillee).map(rect), groupe = l.map((_, i) => i);
  const chef = (i: number): number => (groupe[i] === i ? i : (groupe[i] = chef(groupe[i])));
  const paires = l.flatMap((r, i) => l.slice(i + 1).map((s, k) => ({ i, j: i + 1 + k, t: entre(r, s) }))).sort((p, q) => p.t.metres - q.t.metres);
  const out: Trou[] = [];
  for (const { i, j, t } of paires) {
    if (chef(i) === chef(j)) continue;
    groupe[chef(i)] = chef(j);
    if (t.metres > 0) out.push(t);
  }
  return out;
}
