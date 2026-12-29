import { distance, type Pos } from './geo';
import { chargerTuile, RELIEF_MAX, tuileDe } from './tuiles';

const RAD = Math.PI / 180, JOUR = 864e5;

export interface Soleil { lever: number; coucher: number; aube: number; /** Fin du crépuscule civil : il fait noir pour marcher. */ noir: number }
/** Heures du soleil pour le jour de `quand`, à une ou deux minutes près. Null près des pôles, quand il ne se couche pas. */
export function soleil(quand: number, p: Pos): Soleil | null {
  // Midi local, sinon le soir au Québec tomberait déjà sur le lendemain en temps universel.
  const d = new Date(quand); d.setHours(12, 0, 0, 0);
  const j = Math.round(d.getTime() / JOUR + 2440587.5 - 2451545.0 - 0.0008 + p.lon / 360) - p.lon / 360 + 0.0009;
  const m = (357.5291 + 0.98560028 * j) % 360, c = 1.9148 * Math.sin(m * RAD) + 0.02 * Math.sin(2 * m * RAD) + 0.0003 * Math.sin(3 * m * RAD);
  const l = (m + c + 180 + 102.9372) % 360, transit = 2451545.0 + j + 0.0053 * Math.sin(m * RAD) - 0.0069 * Math.sin(2 * l * RAD);
  const dec = Math.asin(Math.sin(l * RAD) * Math.sin(23.44 * RAD)), ms = (x: number) => (x - 2440587.5) * JOUR;
  const angle = (h: number) => (Math.sin(h * RAD) - Math.sin(p.lat * RAD) * Math.sin(dec)) / (Math.cos(p.lat * RAD) * Math.cos(dec));
  const jour = angle(-0.833), civil = angle(-6);
  if (Math.abs(jour) > 1 || Math.abs(civil) > 1) return null;
  const a = Math.acos(jour) / RAD / 360, b = Math.acos(civil) / RAD / 360;
  return { lever: ms(transit - a), coucher: ms(transit + a), aube: ms(transit - b), noir: ms(transit + b) };
}
/** L'heure où faire demi-tour pour être revenu avant la noirceur, si le retour est aussi long que l'aller. */
export const demiTour = (depart: number, noir: number, marge: number) => depart + (noir - marge - depart) / 2;

export type Terrain = 'route' | 'sentier' | 'hors' | 'neige';
export const TERRAINS: Record<Terrain, [string, number]> = { route: ['Route ou piste', 5], sentier: ['Sentier', 4], hors: ['Sans sentier, en forêt', 2.5], neige: ['Neige, sans raquettes', 2] };
export interface Marche { km: number; montee: number; terrain: Terrain; /** Âges du groupe. */ ages: number[]; /** Le sac le plus lourd. */ kg: number }
/** Minutes de marche, pauses comprises. Règle de Naismith (une heure de plus par 600 m de montée), ralentie pour les enfants, les aînés et la charge. */
export function dureeMarche(m: Marche): { marche: number; pauses: number } {
  const lent = Math.min(Infinity, ...m.ages.map((a) => (a < 8 ? 2.5 : a < 12 ? 3.5 : a >= 75 ? 3 : Infinity)));
  const charge = m.kg > 18 ? 0.7 : m.kg > 10 ? 0.85 : 1;
  const marche = (m.km / Math.min(TERRAINS[m.terrain][1] * charge, lent)) * 60 + m.montee / 10 / charge;
  return { marche, pauses: Math.floor(marche / 60) * 10 };
}
/** Un demi-litre d'eau par heure et par personne, par temps doux. */
export const EAU_HEURE = 0.5;

/** Montées cumulées. Les petites bosses sous le seuil sont du bruit du relevé. */
export function montees(alt: number[], seuil = 10): { montee: number; descente: number } {
  let bas = alt[0], montee = 0, descente = 0;
  for (const a of alt) { if (a - bas >= seuil) { montee += a - bas; bas = a; } else if (bas - a >= seuil) { descente += bas - a; bas = a; } }
  return { montee: Math.round(montee), descente: Math.round(descente) };
}
/** Relief en ligne droite entre deux points, avec les cartes déjà téléchargées ou le réseau. Null s'il en manque. */
export async function relief(a: Pos, b: Pos): Promise<{ montee: number; descente: number } | null> {
  const n = Math.min(400, Math.max(8, Math.round(distance(a, b) / 100))), images = new Map<string, Promise<ImageData | null>>();
  const image = (z: number, x: number, y: number) => {
    const k = `${z}/${x}/${y}`;
    if (!images.has(k)) images.set(k, chargerTuile(`relief://${k}`, undefined, true).then(async (d) => {
      const i = await createImageBitmap(new Blob([d]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
      const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height);
    }).catch(() => null));
    return images.get(k)!;
  };
  const alt: number[] = [];
  for (let i = 0; i <= n; i++) {
    const lat = a.lat + ((b.lat - a.lat) * i) / n, lon = a.lon + ((b.lon - a.lon) * i) / n;
    let v: number | null = null;
    for (let z = RELIEF_MAX; z >= 9 && v === null; z--) {
      const [x, y] = tuileDe(lon, lat, z), d = await image(z, x, y); if (!d) continue;
      const t = 2 ** z, fx = ((lon + 180) / 360) * t - x, fy = ((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2) * t - y;
      const o = (Math.min(d.height - 1, Math.floor(fy * d.height)) * d.width + Math.min(d.width - 1, Math.floor(fx * d.width))) * 4;
      v = d.data[o] * 256 + d.data[o + 1] + d.data[o + 2] / 256 - 32768;
    }
    if (v === null) return null;
    alt.push(v);
  }
  return montees(alt);
}

export interface Visee { pos: Pos; cap: number }
/** Où se croisent deux visées. `retour` : visées prises vers des points connus, pour se situer soi-même. `marge` : erreur en mètres pour une boussole juste à 5° près. */
export function croiser(a: Visee, b: Visee, retour = false): { pos: Pos; marge: number } | 'parallele' | 'ailleurs' {
  const k = Math.cos(a.pos.lat * RAD), M = 111195, dx = (b.pos.lon - a.pos.lon) * M * k, dy = (b.pos.lat - a.pos.lat) * M, t = retour ? 180 : 0;
  const ua = [Math.sin((a.cap + t) * RAD), Math.cos((a.cap + t) * RAD)], ub = [Math.sin((b.cap + t) * RAD), Math.cos((b.cap + t) * RAD)], det = ua[0] * ub[1] - ua[1] * ub[0];
  if (Math.abs(det) < Math.sin(12 * RAD)) return 'parallele';
  const ra = (dx * ub[1] - dy * ub[0]) / det, rb = (dx * ua[1] - dy * ua[0]) / det;
  if (ra <= 0 || rb <= 0) return 'ailleurs';
  return { pos: { lat: a.pos.lat + (ra * ua[1]) / M, lon: a.pos.lon + (ra * ua[0]) / (M * k) }, marge: Math.round((Math.max(ra, rb) * Math.tan(5 * RAD)) / Math.abs(det)) };
}
/** Inclinaison du cell posé à plat, en degrés, quel que soit le sens de la pente. */
export const pente = (beta: number, gamma: number) => Math.acos(Math.min(1, Math.abs(Math.cos(beta * RAD) * Math.cos(gamma * RAD)))) / RAD;
