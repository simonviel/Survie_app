import type { Pos } from './geo';

/** Trajets calculés sur le cell, sans réseau. Données : outils/routes, un fichier pour l'auto, un autre pour la marche et le vélo. */
export type Mode = 'auto' | 'velo' | 'pied';
export type Style = 'rapide' | 'sans-autoroute' | 'petites' | 'tranquille' | 'court';
/** Classes de route : autoroute, voie rapide, route principale (132, 116), secondaire, collectrice, rang, rue. */
const POIDS: Record<'rapide' | 'sans-autoroute' | 'petites', number[]> = {
  rapide: [1, 1, 1, 1, 1, 1, 1],
  'sans-autoroute': [30, 8, 1, 1, 1, 1, 1.2],
  petites: [60, 25, 6, 2.5, 1, 1.1, 1.8],
};
/** À pied et à vélo : voie rapide, principale, secondaire, collectrice ou rang, rue, piste cyclable, sentier à pied, chemin ou sentier de bois. */
const ACTIF = {
  // km/h; à vélo, un sentier réservé aux piétons se fait à côté du vélo. Mêmes vitesses de marche que src/lib/marche.ts.
  vitesse: { pied: [5, 5, 5, 5, 5, 5, 5, 4], velo: [18, 18, 18, 18, 16, 17, 4, 10] },
  tranquille: { pied: [12, 4, 2.2, 1.2, 1, 0.9, 0.9, 1], velo: [15, 5, 2.5, 1.2, 1, 0.75, 1, 1.5] },
  court: { pied: [2, 1.1, 1, 1, 1, 1, 1, 1], velo: [3, 1.2, 1, 1, 1, 1, 1, 1] },
};
const SANS_NOM = ['', '', '', '', '', 'Piste cyclable', 'Sentier', 'Chemin'];
/** Une route au-delà de cette distance ne sert pas de départ ni d'arrivée. */
const PORTEE = 3000;

export interface Reseau {
  mode: Mode; /** Attributs du fichier, avant le choix du mode. */ brut: Uint8Array;
  n: number; m: number; lon: Int32Array; lat: Int32Array; a: Int32Array; b: Int32Array; long: Int32Array; nom: Int32Array;
  debut: Int32Array; glon: Int32Array; glat: Int32Array; attr: Uint8Array; vit: Uint8Array; pont: Uint8Array; noms: string[];
  /** Arcs qui partent de chaque nœud. Un arc = 2 × tronçon + sens (0 : de a vers b). */ tete: Int32Array; arcs: Int32Array;
  /** Cap au départ de chaque arc, en degrés. */ capArc: Int16Array; /** Virages interdits : arc d'où on vient vers arc où on ne peut pas aller. */ interdits: Map<number, number[]>;
}
/** Ce qu'un kilomètre de ville coûte de plus par les petites routes : à 6, on fait volontiers 30 km de campagne pour en éviter 5 de boulevards. */
const VILLE = 6;
const urbain = new WeakMap<Uint8Array, Float32Array>();
/** De 0 (campagne, village) à 1 (ville), pour chaque tronçon, d'après les rues autour : assez serrées tout près, et assez nombreuses à la ronde pour que ce ne soit pas un village. */
export function villes(r: Reseau): Float32Array {
  const deja = urbain.get(r.brut); if (deja) return deja;
  const DX = 640, DY = 450; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; // cellules de 500 m
  for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.lon[i]); x1 = Math.max(x1, r.lon[i]); y0 = Math.min(y0, r.lat[i]); y1 = Math.max(y1, r.lat[i]); }
  const l = Math.floor((x1 - x0) / DX) + 2, h = Math.floor((y1 - y0) / DY) + 2, s = new Float64Array(l * h), u = new Float32Array(r.m);
  const cx = (e: number) => Math.floor(((r.lon[r.a[e]] + r.lon[r.b[e]]) / 2 - x0) / DX) + 1, cy = (e: number) => Math.floor(((r.lat[r.a[e]] + r.lat[r.b[e]]) / 2 - y0) / DY) + 1;
  for (let e = 0; e < r.m; e++) if (classe(r, e) === 6) s[cy(e) * l + cx(e)] += r.long[e] / 1000;
  for (let y = 1; y < h; y++) for (let x = 1; x < l; x++) s[y * l + x] += s[y * l + x - 1] + s[(y - 1) * l + x] - s[(y - 1) * l + x - 1];
  const autourDe = (x: number, y: number, k: number) => { const a = Math.max(0, x - k - 1), b = Math.min(l - 1, x + k), c = Math.max(0, y - k - 1), d = Math.min(h - 1, y + k); return s[d * l + b] - s[c * l + b] - s[d * l + a] + s[c * l + a]; };
  const de0a1 = (v: number) => Math.max(0, Math.min(1, v));
  for (let e = 0; e < r.m; e++) { const x = cx(e), y = cy(e); u[e] = de0a1((autourDe(x, y, 2) - 8) / 20) * de0a1((autourDe(x, y, 6) - 35) / 50); }
  urbain.set(r.brut, u);
  return u;
}
export interface Blocage extends Pos { rayon: number }
export interface Trajet {
  metres: number; minutes: number; autoroute: number; principale: number; nonPave: number;
  ligne: [number, number][]; virages: Virage[]; etapes: { nom: string; metres: number }[]; ponts: (Pos & { nom: string; metres: number })[];
  /** En auto : morceaux du chemin en pleine ville, hors autoroute. */ villes?: (Pos & { metres: number })[];
  /** Part du chemin partagée avec le premier trajet proposé, de 0 à 1. */
  commun: number;
  /** Absent : en auto. */ mode?: Mode; /** Mètres de sentiers, de chemins et de pistes cyclables. */ sentier?: number;
  /** L'auto roule dans l'autre sens : il faut d'abord se retourner. */
  demiTour?: boolean;
}

export type Sens = 'demi-tour' | 'serre-gauche' | 'gauche' | 'leger-gauche' | 'leger-droite' | 'droite' | 'serre-droite';
/** Où tourner : `d` est la distance depuis le départ, en mètres. */
export interface Virage extends Pos { d: number; sens: Sens; nom: string }

const M = 1.11195; // mètres par cent-millième de degré de latitude
const ecartCap = (a: number, b: number) => ((b - a + 540) % 360) - 180;
/** Arcs permis à partir de chaque nœud. */
function etoile(n: number, m: number, a: Int32Array, b: Int32Array, attr: Uint8Array) {
  const tete = new Int32Array(n + 1);
  for (let e = 0; e < m; e++) { if (attr[e] & 8) tete[a[e] + 1]++; if (attr[e] & 16) tete[b[e] + 1]++; }
  for (let i = 0; i < n; i++) tete[i + 1] += tete[i];
  const place = tete.slice(), arcs = new Int32Array(tete[n]);
  for (let e = 0; e < m; e++) { if (attr[e] & 8) arcs[place[a[e]]++] = e * 2; if (attr[e] & 16) arcs[place[b[e]]++] = e * 2 + 1; }
  return { tete, arcs };
}
/** Le même réseau, vu à pied ou à vélo. Dans le fichier, les sens notés sont ceux du vélo; à pied, un seul bit (64) vaut pour les deux sens. */
export function pourMode(r: Reseau, mode: Mode): Reseau {
  if (mode === r.mode) return r;
  const attr = mode === 'pied' ? r.brut.map((x) => (x & 0xe7) | (x & 64 ? 24 : 0)) : r.brut;
  return { ...r, mode, attr, ...etoile(r.n, r.m, r.a, r.b, attr) };
}
export async function ouvrirReseau(gz: ArrayBuffer, mode: Mode = 'auto'): Promise<Reseau> {
  const t = new Uint8Array(gz);
  // Un serveur web peut avoir déjà décompressé le fichier.
  const brut = t[0] === 0x1f && t[1] === 0x8b ? await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : gz;
  const v = new DataView(brut);
  if (v.getUint32(0) !== 0x52544532) throw new Error('Fichier de routes illisible');
  const n = v.getUint32(4, true), m = v.getUint32(8, true), g = v.getUint32(12, true), l = v.getUint32(16, true), k = v.getUint32(20, true);
  let o = 24;
  const suite = (k: number) => { const s = new Int32Array(k); let x = 0; for (let i = 0; i < k; i++, o += 4) s[i] = x = (x + v.getInt32(o, true)) | 0; return s; };
  const octets = (k: number) => { const s = new Uint8Array(brut, o, k); o += k; return s; };
  const lon = suite(n), lat = suite(n), a = suite(m), b = suite(m), long = suite(m), nom = suite(m), debut = suite(m + 1), glon = suite(g), glat = suite(g);
  const attr = octets(m), vit = octets(m), pont = octets(m), vi = suite(k), vv = suite(k), noms = new TextDecoder().decode(octets(l)).split('\n');
  const interdits = new Map<number, number[]>();
  for (let i = 0; i < k; i++) { const q = interdits.get(vi[i]); if (q) q.push(vv[i]); else interdits.set(vi[i], [vv[i]]); }
  // Cap mesuré sur les 25 premiers mètres : le tout premier bout d'un coin est souvent de travers.
  const capArc = new Int16Array(m * 2);
  for (let e = 0; e < m; e++) for (const s of [0, 1]) {
    const x0 = lon[s ? b[e] : a[e]], y0 = lat[s ? b[e] : a[e]], c = Math.cos((y0 / 1e5) * (Math.PI / 180)), l2 = debut[e + 1] - debut[e];
    let x = 0, y = 0;
    for (let i = 0; i <= l2; i++) {
      const j = s ? debut[e + 1] - 1 - i : debut[e] + i;
      x = ((i < l2 ? glon[j] : lon[s ? a[e] : b[e]]) - x0) * c; y = (i < l2 ? glat[j] : lat[s ? a[e] : b[e]]) - y0;
      if ((x * x + y * y) * M * M >= 625) break;
    }
    capArc[e * 2 + s] = Math.round((Math.atan2(x, y) * 180) / Math.PI);
  }
  const r: Reseau = { mode: mode === 'auto' ? 'auto' : 'velo', brut: attr, n, m, lon, lat, a, b, long, nom, debut, glon, glat, attr, vit, pont, noms, ...etoile(n, m, a, b, attr), capArc, interdits };
  return pourMode(r, mode);
}

const classe = (r: Reseau, e: number) => r.attr[e] & 7;
const nommer = (r: Reseau, e: number) => r.noms[r.nom[e]] || (r.mode === 'auto' ? '' : SANS_NOM[classe(r, e)]);
function minutes(r: Reseau, e: number) {
  if (r.mode !== 'auto') return (r.long[e] / 1000 / (r.attr[e] & 128 ? 2.5 : ACTIF.vitesse[r.mode][classe(r, e)] * (r.mode === 'velo' && r.attr[e] & 32 && classe(r, e) !== 7 ? 0.75 : 1))) * 60;
  return (r.long[e] / 1000 / (r.vit[e] * (r.attr[e] & 32 ? 0.75 : 1) * (classe(r, e) < 2 ? 1 : 0.92))) * 60;
}
/** Points d'un tronçon, de a vers b, en cent-millièmes de degré. */
function forme(r: Reseau, e: number): [number, number][] {
  const p: [number, number][] = [[r.lon[r.a[e]], r.lat[r.a[e]]]];
  for (let i = r.debut[e]; i < r.debut[e + 1]; i++) p.push([r.glon[i], r.glat[i]]);
  p.push([r.lon[r.b[e]], r.lat[r.b[e]]]);
  return p;
}

/** Appelle f(tronçon, distance en m, segment, fraction du segment) pour chaque segment de route près de p. */
function autour(r: Reseau, p: Pos, rayon: number, f: (e: number, d: number, i: number, t: number) => void) {
  const px = p.lon * 1e5, py = p.lat * 1e5, c = Math.cos((p.lat * Math.PI) / 180), dx = rayon / M / c, dy = rayon / M;
  for (let e = 0; e < r.m; e++) {
    let x = r.lon[r.a[e]], y = r.lat[r.a[e]];
    const fin = r.debut[e + 1];
    for (let i = r.debut[e]; i <= fin; i++) {
      const x2 = i < fin ? r.glon[i] : r.lon[r.b[e]], y2 = i < fin ? r.glat[i] : r.lat[r.b[e]];
      if (Math.min(x, x2) - dx < px && Math.max(x, x2) + dx > px && Math.min(y, y2) - dy < py && Math.max(y, y2) + dy > py) {
        const ux = (x2 - x) * c, uy = y2 - y, wx = (px - x) * c, wy = py - y, q = ux * ux + uy * uy;
        const t = q ? Math.max(0, Math.min(1, (wx * ux + wy * uy) / q)) : 0, d = Math.hypot(wx - t * ux, wy - t * uy) * M;
        if (d <= rayon) f(e, d, i - r.debut[e], t);
      }
      x = x2; y = y2;
    }
  }
}
/** Où tombe un point du segment i sur le tronçon : 0 au début, 1 à la fin. */
function fraction(r: Reseau, e: number, i: number, t: number) {
  const g = forme(r, e), c = Math.cos((g[0][1] / 1e5) * (Math.PI / 180));
  let avant = 0, tout = 0;
  for (let j = 0; j + 1 < g.length; j++) { const l = Math.hypot((g[j + 1][0] - g[j][0]) * c, g[j + 1][1] - g[j][1]); avant += j < i ? l : j === i ? l * t : 0; tout += l; }
  return tout ? avant / tout : 0;
}
interface Accroche { e: number; d: number; i: number; t: number; f: number }
/** Le point de route le plus proche. Une autoroute compte seulement si on est dessus, pas de sa cour. */
function accrocher(r: Reseau, p: Pos): Accroche | null {
  for (const rayon of [30, 300, PORTEE]) {
    let m: Accroche | null = null;
    autour(r, p, rayon, (e, d, i, t) => { if (r.attr[e] & 24 && classe(r, e) > (r.mode !== 'auto' || rayon < 100 ? -1 : 1) && (!m || d < m.d)) m = { e, d, i, t, f: 0 }; });
    if (m) {
      const k = m as Accroche;
      k.f = fraction(r, k.e, k.i, k.t);
      return k;
    }
  }
  return null;
}
/** Cap de la route là où on est, de a vers b. */
function capSegment(r: Reseau, k: Accroche) { const g = forme(r, k.e), p = g[k.i], q = g[k.i + 1]; return (Math.atan2((q[0] - p[0]) * Math.cos((p[1] / 1e5) * (Math.PI / 180)), q[1] - p[1]) * 180) / Math.PI; }
/** Morceau d'un tronçon entre deux accroches (null : le bout). */
function morceau(r: Reseau, e: number, de: Accroche | null, a: Accroche | null): [number, number][] {
  const g = forme(r, e), pt = (k: Accroche): [number, number] => [g[k.i][0] + (g[k.i + 1][0] - g[k.i][0]) * k.t, g[k.i][1] + (g[k.i + 1][1] - g[k.i][1]) * k.t];
  return [...(de ? [pt(de)] : []), ...g.slice(de ? de.i + 1 : 0, a ? a.i + 1 : g.length), ...(a ? [pt(a)] : [])];
}

type Bout = { e: number; sens: 0 | 1; part: number; ligne: [number, number][] };
/** Endroits bloqués sur un tronçon, en fractions. */
type Bloques = Map<number, number[]>;
/** Minutes : un demi-tour doit en valoir la peine, et chaque coin fait perdre du temps. */
const DEMI_TOURS: Record<Mode, number> = { auto: 4, velo: 0.5, pied: 0 }, COINS: Record<Mode, number> = { auto: 0.2, velo: 0.1, pied: 0.05 };
function chercher(r: Reseau, cout: Float64Array, d: Accroche, z: Accroche, bloques: Bloques, contre: 0 | 1 | null, reel: Map<number, number>): Bout[] | null {
  const permis = (e: number, sens: number) => r.attr[e] & (sens ? 16 : 8);
  const libre = (e: number, x: number, y: number) => !bloques.get(e)?.some((q) => q >= Math.min(x, y) && q <= Math.max(x, y));
  const brut = (e: number) => reel.get(e)!, DEMI_TOUR = DEMI_TOURS[r.mode], COIN = COINS[r.mode];
  if (d.e === z.e && permis(d.e, d.f <= z.f ? 0 : 1) && libre(d.e, d.f, z.f)) {
    const l = d.f <= z.f ? morceau(r, d.e, d, z) : morceau(r, d.e, z, d).reverse();
    return [{ e: d.e, sens: d.f <= z.f ? 0 : 1, part: Math.abs(z.f - d.f), ligne: l }];
  }
  // On cherche d'arc en arc, et non d'un coin à l'autre, pour respecter les virages interdits et compter le temps de tourner.
  const { a, b, tete, arcs, capArc, interdits } = r, na = r.m * 2, dist = new Float64Array(na).fill(Infinity), par = new Int32Array(na).fill(-1), fait = new Uint8Array(na);
  // Tas binaire; les doublons périmés sont sautés à la sortie.
  let tc = new Float64Array(1 << 16), tn = new Int32Array(1 << 16), k = 0;
  const pousser = (c: number, x: number) => {
    if (k === tn.length) { const c2 = new Float64Array(k * 2), n2 = new Int32Array(k * 2); c2.set(tc); n2.set(tn); tc = c2; tn = n2; }
    let i = k++;
    while (i) { const p = (i - 1) >> 1; if (tc[p] <= c) break; tc[i] = tc[p]; tn[i] = tn[p]; i = p; }
    tc[i] = c; tn[i] = x;
  };
  const semer = (sens: 0 | 1, c: number) => { if (contre === sens) c += DEMI_TOUR; const x = d.e * 2 + sens; dist[x] = c; par[x] = -2; pousser(c, x); };
  if (permis(d.e, 0) && libre(d.e, d.f, 1)) semer(0, (1 - d.f) * brut(d.e));
  if (permis(d.e, 1) && libre(d.e, 0, d.f)) semer(1, d.f * brut(d.e));
  const cz = brut(z.e), parA = permis(z.e, 0) && libre(z.e, 0, z.f), parB = permis(z.e, 1) && libre(z.e, z.f, 1);
  let mieux = Infinity, fin = -1, s1: 0 | 1 = 0;
  while (k) {
    const c = tc[0], x = tn[0], cl = tc[--k], xl = tn[k];
    let i = 0;
    for (;;) { let q = 2 * i + 1; if (q >= k) break; if (q + 1 < k && tc[q + 1] < tc[q]) q++; if (tc[q] >= cl) break; tc[i] = tc[q]; tn[i] = tn[q]; i = q; }
    tc[i] = cl; tn[i] = xl;
    if (fait[x]) continue;
    if (c >= mieux) break;
    fait[x] = 1;
    const ex = x >> 1, h = x & 1 ? a[ex] : b[ex], dans = capArc[x ^ 1] + 180, non = interdits.get(x);
    for (let j = tete[h]; j < tete[h + 1]; j++) {
      const y = arcs[j], e = y >> 1;
      if (e === ex || non?.includes(y)) continue;
      const q = Math.abs(ecartCap(dans, capArc[y])), t = c + (q > 165 ? DEMI_TOUR : q > 40 ? COIN : 0);
      if (e === z.e) {
        if (y & 1 ? parB : parA) { const f = t + (y & 1 ? 1 - z.f : z.f) * cz; if (f < mieux) { mieux = f; fin = x; s1 = (y & 1) as 0 | 1; } }
      }
      const w = t + cout[e];
      if (w < dist[y]) { dist[y] = w; par[y] = x; pousser(w, y); }
    }
  }
  if (fin < 0) return null;
  const l: Bout[] = [];
  let x = fin;
  while (par[x] >= 0) { const e = x >> 1, s = (x & 1) as 0 | 1, g = forme(r, e); l.push({ e, sens: s, part: 1, ligne: s ? g.reverse() : g }); x = par[x]; }
  l.reverse();
  const s0 = (x & 1) as 0 | 1;
  l.unshift({ e: d.e, sens: s0, part: s0 ? d.f : 1 - d.f, ligne: s0 ? morceau(r, d.e, null, d).reverse() : morceau(r, d.e, d, null) });
  l.push({ e: z.e, sens: s1, part: s1 ? 1 - z.f : z.f, ligne: s1 ? morceau(r, z.e, z, null).reverse() : morceau(r, z.e, null, z) });
  return l;
}

/** Ce qu'il faut dire à une intersection, ou null si la route se suit toute seule. */
function virage(r: Reseau, x: Bout, y: Bout): Sens | null {
  const dans = r.capArc[(x.e * 2 + x.sens) ^ 1] + 180, a = ecartCap(dans, r.capArc[y.e * 2 + y.sens]), n = y.sens ? r.b[y.e] : r.a[y.e];
  if (Math.abs(a) > 170) return 'demi-tour';
  let droit = 180, autres = 0;
  for (let j = r.tete[n]; j < r.tete[n + 1]; j++) {
    const e = r.arcs[j] >> 1;
    if (e === y.e || e === x.e) continue;
    autres++; droit = Math.min(droit, Math.abs(ecartCap(dans, r.capArc[r.arcs[j]])));
  }
  const q = Math.abs(a);
  if (!autres || q < 15) return null;
  // La même route qui courbe se suit, sauf si une autre continue plus droit.
  if (q < 40 ? droit > q + 10 : droit > q && r.nom[x.e] === r.nom[y.e] && r.nom[y.e] !== 0) return null;
  const cote = a < 0 ? 'gauche' : 'droite';
  return q < 40 ? `leger-${cote}` : q > 125 ? `serre-${cote}` : cote;
}

function resumer(r: Reseau, l: Bout[], premier: Set<number> | null): Trajet {
  const t: Trajet = { metres: 0, minutes: 0, autoroute: 0, principale: 0, nonPave: 0, ligne: [], virages: [], etapes: [], ponts: [], commun: 0, ...(r.mode === 'auto' ? { villes: [] } : { mode: r.mode, sentier: 0 }) };
  const ville = r.mode === 'auto' ? villes(r) : null; let dedans = 0;
  for (const [i, { e, part, ligne }] of l.entries()) {
    const v = i ? virage(r, l[i - 1], l[i]) : null;
    if (v) t.virages.push({ d: t.metres, sens: v, nom: nommer(r, e), lon: ligne[0][0] / 1e5, lat: ligne[0][1] / 1e5 });
    const m = r.long[e] * part, c = classe(r, e), nom = nommer(r, e) || 'Route sans nom';
    t.metres += m; t.minutes += minutes(r, e) * part;
    if (r.mode !== 'auto') { if (c > 4) t.sentier! += m; else if (c <= 2) t.principale += m; } else if (c === 0) t.autoroute += m; else if (c <= 2) t.principale += m;
    if (r.attr[e] & 32) t.nonPave += m;
    // Une sortie de moins de 2 km entre deux quartiers ne fait pas deux villes.
    if (ville && c && ville[e] > 0.35) { const w = t.villes!, z = w[w.length - 1], q = ligne[ligne.length >> 1]; if (z && t.metres - dedans < 2000) z.metres += m; else w.push({ lon: q[0] / 1e5, lat: q[1] / 1e5, metres: m }); dedans = t.metres; }
    if (premier?.has(e)) t.commun += m;
    for (const [x, y] of t.ligne.length ? ligne.slice(1) : ligne) t.ligne.push([x / 1e5, y / 1e5]);
    const d = t.etapes[t.etapes.length - 1];
    if (d?.nom === nom) d.metres += m; else t.etapes.push({ nom, metres: m });
    if (r.pont[e]) { const p = ligne[ligne.length >> 1], q = ligne[(ligne.length >> 1) - 1]; t.ponts.push({ lon: (p[0] + q[0]) / 2e5, lat: (p[1] + q[1]) / 2e5, nom, metres: r.pont[e] * 10 }); }
  }
  t.commun = t.metres ? t.commun / t.metres : 0;
  return t;
}

export type Resultat = { trajets: Trajet[] } | { erreur: 'depart' | 'arrivee' | 'aucun' };
/** Jusqu'à `nombre` trajets, le meilleur d'abord. Les routes qui passent dans un blocage sont fermées. */
export function trajets(r: Reseau, de: Pos, a: Pos, style: Style, blocages: Blocage[] = [], nombre = 3, /** Direction où roule l'auto. */ cap: number | null = null): Resultat {
  const poids = r.mode === 'auto' ? POIDS[style as keyof typeof POIDS] ?? POIDS.petites : ACTIF[style === 'court' ? 'court' : 'tranquille'][r.mode];
  const cout = new Float64Array(r.m), bloques: Bloques = new Map();
  for (const b of blocages) autour(r, b, b.rayon, (e, _, i, t) => { const l = bloques.get(e) ?? []; l.push(fraction(r, e, i, t)); bloques.set(e, l); });
  const d = accrocher(r, de), z = accrocher(r, a);
  if (!d) return { erreur: 'depart' };
  if (!z) return { erreur: 'arrivee' };
  const ville = style === 'petites' ? villes(r) : null;
  const contre = cap === null ? null : Math.abs(ecartCap(cap, capSegment(r, d))) > 90 ? 0 : 1;
  for (let e = 0; e < r.m; e++) cout[e] = minutes(r, e) * poids[classe(r, e)] * (style === 'petites' && r.attr[e] & 32 ? 2.2 : 1) * (ville ? 1 + VILLE * ville[e] : 1);
  // Le départ et l'arrivée peuvent être sur une route bloquée plus loin : on garde le coût du morceau libre.
  const reel = new Map([d.e, z.e].map((e) => [e, cout[e]]));
  for (const e of bloques.keys()) cout[e] = Infinity;
  const l: Trajet[] = [];
  let premier: Set<number> | null = null;
  for (let i = 0; i < nombre; i++) {
    const c = chercher(r, cout, d, z, bloques, contre, reel);
    if (!c) break;
    const t = resumer(r, c, premier);
    if (contre !== null && c[0].sens === contre) t.demiTour = true;
    if (!i || t.commun < 0.7) l.push(t);
    premier ??= new Set(c.map((x) => x.e));
    for (const x of c) cout[x.e] *= 2.5;
  }
  return l.length ? { trajets: l } : { erreur: 'aucun' };
}

/** La route la plus proche d'un doigt posé sur la carte. */
export function routeProche(r: Reseau, p: Pos, rayon: number): (Pos & { nom: string }) | null {
  let m: { e: number; d: number; i: number; t: number } | null = null;
  autour(r, p, rayon, (e, d, i, t) => { if (!m || d < m.d) m = { e, d, i, t }; });
  if (!m) return null;
  const { e, i, t } = m as { e: number; i: number; t: number }, g = forme(r, e);
  return { lon: (g[i][0] + (g[i + 1][0] - g[i][0]) * t) / 1e5, lat: (g[i][1] + (g[i + 1][1] - g[i][1]) * t) / 1e5, nom: nommer(r, e) || 'Route sans nom' };
}
