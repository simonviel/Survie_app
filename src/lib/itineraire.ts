import type { Pos } from './geo';

/** Trajets en auto calculés sur le cell, sans réseau. Données : outils/routes. */
export type Style = 'rapide' | 'sans-autoroute' | 'petites';
/** Classes de route : autoroute, voie rapide, route principale (132, 116), secondaire, collectrice, rang, rue. */
const POIDS: Record<Style, number[]> = {
  rapide: [1, 1, 1, 1, 1, 1, 1],
  'sans-autoroute': [30, 8, 1, 1, 1, 1, 1.2],
  petites: [60, 25, 6, 2.5, 1, 1.1, 1.8],
};
/** Une route au-delà de cette distance ne sert pas de départ ni d'arrivée. */
const PORTEE = 3000;

export interface Reseau {
  n: number; m: number; lon: Int32Array; lat: Int32Array; a: Int32Array; b: Int32Array; long: Int32Array; nom: Int32Array;
  debut: Int32Array; glon: Int32Array; glat: Int32Array; attr: Uint8Array; vit: Uint8Array; pont: Uint8Array; noms: string[];
  tete: Int32Array; arcs: Int32Array;
}
export interface Blocage extends Pos { rayon: number }
export interface Trajet {
  metres: number; minutes: number; autoroute: number; principale: number; nonPave: number;
  ligne: [number, number][]; etapes: { nom: string; metres: number }[]; ponts: (Pos & { nom: string; metres: number })[];
  /** Part du chemin partagée avec le premier trajet proposé, de 0 à 1. */
  commun: number;
}

export async function ouvrirReseau(gz: ArrayBuffer): Promise<Reseau> {
  const t = new Uint8Array(gz);
  // Un serveur web peut avoir déjà décompressé le fichier.
  const brut = t[0] === 0x1f && t[1] === 0x8b ? await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : gz;
  const v = new DataView(brut);
  if (v.getUint32(0) !== 0x52544531) throw new Error('Fichier de routes illisible');
  const n = v.getUint32(4, true), m = v.getUint32(8, true), g = v.getUint32(12, true), l = v.getUint32(16, true);
  let o = 20;
  const suite = (k: number) => { const s = new Int32Array(k); let x = 0; for (let i = 0; i < k; i++, o += 4) s[i] = x = (x + v.getInt32(o, true)) | 0; return s; };
  const octets = (k: number) => { const s = new Uint8Array(brut, o, k); o += k; return s; };
  const lon = suite(n), lat = suite(n), a = suite(m), b = suite(m), long = suite(m), nom = suite(m), debut = suite(m + 1), glon = suite(g), glat = suite(g);
  const attr = octets(m), vit = octets(m), pont = octets(m), noms = new TextDecoder().decode(octets(l)).split('\n');
  const tete = new Int32Array(n + 1);
  for (let e = 0; e < m; e++) { if (attr[e] & 8) tete[a[e] + 1]++; if (attr[e] & 16) tete[b[e] + 1]++; }
  for (let i = 0; i < n; i++) tete[i + 1] += tete[i];
  const place = tete.slice(), arcs = new Int32Array(tete[n]);
  for (let e = 0; e < m; e++) { if (attr[e] & 8) arcs[place[a[e]]++] = e * 2; if (attr[e] & 16) arcs[place[b[e]]++] = e * 2 + 1; }
  return { n, m, lon, lat, a, b, long, nom, debut, glon, glat, attr, vit, pont, noms, tete, arcs };
}

const classe = (r: Reseau, e: number) => r.attr[e] & 7;
function minutes(r: Reseau, e: number) {
  return (r.long[e] / 1000 / (r.vit[e] * (r.attr[e] & 32 ? 0.75 : 1) * (classe(r, e) < 2 ? 1 : 0.92))) * 60;
}
/** Points d'un tronçon, de a vers b, en cent-millièmes de degré. */
function forme(r: Reseau, e: number): [number, number][] {
  const p: [number, number][] = [[r.lon[r.a[e]], r.lat[r.a[e]]]];
  for (let i = r.debut[e]; i < r.debut[e + 1]; i++) p.push([r.glon[i], r.glat[i]]);
  p.push([r.lon[r.b[e]], r.lat[r.b[e]]]);
  return p;
}
const M = 1.11195; // mètres par cent-millième de degré de latitude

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
interface Accroche { e: number; d: number; i: number; t: number; f: number }
/** Le point de route le plus proche. Jamais sur une autoroute : on n'y entre pas de sa cour. */
function accrocher(r: Reseau, p: Pos, exclus: Uint8Array): Accroche | null {
  for (const rayon of [300, PORTEE]) {
    let m: Accroche | null = null;
    autour(r, p, rayon, (e, d, i, t) => { if (classe(r, e) > 1 && !exclus[e] && (!m || d < m.d)) m = { e, d, i, t, f: 0 }; });
    if (m) {
      const k = m as Accroche, g = forme(r, k.e), c = Math.cos((p.lat * Math.PI) / 180);
      let avant = 0, tout = 0;
      for (let i = 0; i + 1 < g.length; i++) { const l = Math.hypot((g[i + 1][0] - g[i][0]) * c, g[i + 1][1] - g[i][1]); avant += i < k.i ? l : i === k.i ? l * k.t : 0; tout += l; }
      k.f = tout ? avant / tout : 0;
      return k;
    }
  }
  return null;
}
/** Morceau d'un tronçon entre deux accroches (null : le bout). */
function morceau(r: Reseau, e: number, de: Accroche | null, a: Accroche | null): [number, number][] {
  const g = forme(r, e), pt = (k: Accroche): [number, number] => [g[k.i][0] + (g[k.i + 1][0] - g[k.i][0]) * k.t, g[k.i][1] + (g[k.i + 1][1] - g[k.i][1]) * k.t];
  return [...(de ? [pt(de)] : []), ...g.slice(de ? de.i + 1 : 0, a ? a.i + 1 : g.length), ...(a ? [pt(a)] : [])];
}

type Bout = { e: number; sens: 0 | 1; part: number; ligne: [number, number][] };
function chercher(r: Reseau, cout: Float64Array, d: Accroche, z: Accroche): Bout[] | null {
  const permis = (e: number, sens: number) => r.attr[e] & (sens ? 16 : 8);
  if (d.e === z.e && permis(d.e, d.f <= z.f ? 0 : 1)) {
    const l = d.f <= z.f ? morceau(r, d.e, d, z) : morceau(r, d.e, z, d).reverse();
    return [{ e: d.e, sens: d.f <= z.f ? 0 : 1, part: Math.abs(z.f - d.f), ligne: l }];
  }
  const { n, a, b, tete, arcs } = r, dist = new Float64Array(n).fill(Infinity), par = new Int32Array(n).fill(-1), fait = new Uint8Array(n);
  // Tas binaire; les doublons périmés sont sautés à la sortie.
  let tc = new Float64Array(1 << 16), tn = new Int32Array(1 << 16), k = 0;
  const pousser = (c: number, x: number) => {
    if (k === tn.length) { const c2 = new Float64Array(k * 2), n2 = new Int32Array(k * 2); c2.set(tc); n2.set(tn); tc = c2; tn = n2; }
    let i = k++;
    while (i) { const p = (i - 1) >> 1; if (tc[p] <= c) break; tc[i] = tc[p]; tn[i] = tn[p]; i = p; }
    tc[i] = c; tn[i] = x;
  };
  const semer = (x: number, c: number) => { if (c < dist[x]) { dist[x] = c; par[x] = -2; pousser(c, x); } };
  if (permis(d.e, 0)) semer(b[d.e], (1 - d.f) * cout[d.e]);
  if (permis(d.e, 1)) semer(a[d.e], d.f * cout[d.e]);
  let mieux = Infinity, fin = -1;
  while (k) {
    const c = tc[0], x = tn[0], cl = tc[--k], xl = tn[k];
    let i = 0;
    for (;;) { let q = 2 * i + 1; if (q >= k) break; if (q + 1 < k && tc[q + 1] < tc[q]) q++; if (tc[q] >= cl) break; tc[i] = tc[q]; tn[i] = tn[q]; i = q; }
    tc[i] = cl; tn[i] = xl;
    if (fait[x]) continue;
    if (c >= mieux) break;
    fait[x] = 1;
    if (x === a[z.e] && permis(z.e, 0) && c + z.f * cout[z.e] < mieux) { mieux = c + z.f * cout[z.e]; fin = x; }
    if (x === b[z.e] && permis(z.e, 1) && c + (1 - z.f) * cout[z.e] < mieux) { mieux = c + (1 - z.f) * cout[z.e]; fin = x; }
    for (let j = tete[x]; j < tete[x + 1]; j++) {
      const arc = arcs[j], e = arc >> 1, y = arc & 1 ? a[e] : b[e], w = c + cout[e];
      if (w < dist[y]) { dist[y] = w; par[y] = arc; pousser(w, y); }
    }
  }
  if (fin < 0 || !Number.isFinite(mieux)) return null;
  const l: Bout[] = [];
  let x = fin;
  while (par[x] !== -2) { const arc = par[x], e = arc >> 1, s = (arc & 1) as 0 | 1, g = forme(r, e); l.push({ e, sens: s, part: 1, ligne: s ? g.reverse() : g }); x = s ? b[e] : a[e]; }
  l.reverse();
  const s0: 0 | 1 = x === b[d.e] && permis(d.e, 0) && dist[x] === (1 - d.f) * cout[d.e] ? 0 : 1;
  l.unshift({ e: d.e, sens: s0, part: s0 ? d.f : 1 - d.f, ligne: s0 ? morceau(r, d.e, null, d).reverse() : morceau(r, d.e, d, null) });
  const s1: 0 | 1 = fin === a[z.e] && permis(z.e, 0) && Math.abs(dist[fin] + z.f * cout[z.e] - mieux) < 1e-9 ? 0 : 1;
  l.push({ e: z.e, sens: s1, part: s1 ? 1 - z.f : z.f, ligne: s1 ? morceau(r, z.e, z, null).reverse() : morceau(r, z.e, null, z) });
  return l;
}

function resumer(r: Reseau, l: Bout[], premier: Set<number> | null): Trajet {
  const t: Trajet = { metres: 0, minutes: 0, autoroute: 0, principale: 0, nonPave: 0, ligne: [], etapes: [], ponts: [], commun: 0 };
  for (const { e, part, ligne } of l) {
    const m = r.long[e] * part, c = classe(r, e), nom = r.noms[r.nom[e]] || 'Route sans nom';
    t.metres += m; t.minutes += minutes(r, e) * part;
    if (c === 0) t.autoroute += m; else if (c <= 2) t.principale += m;
    if (r.attr[e] & 32) t.nonPave += m;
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
export function trajets(r: Reseau, de: Pos, a: Pos, style: Style, blocages: Blocage[] = [], nombre = 3): Resultat {
  const ferme = new Uint8Array(r.m), cout = new Float64Array(r.m);
  for (const b of blocages) autour(r, b, b.rayon, (e) => { ferme[e] = 1; });
  const d = accrocher(r, de, ferme), z = accrocher(r, a, ferme);
  if (!d) return { erreur: 'depart' };
  if (!z) return { erreur: 'arrivee' };
  for (let e = 0; e < r.m; e++) cout[e] = ferme[e] ? Infinity : minutes(r, e) * POIDS[style][classe(r, e)] * (style === 'petites' && r.attr[e] & 32 ? 1.3 : 1);
  const l: Trajet[] = [];
  let premier: Set<number> | null = null;
  for (let i = 0; i < nombre; i++) {
    const c = chercher(r, cout, d, z);
    if (!c) break;
    const t = resumer(r, c, premier);
    if (!i || t.commun < 0.7) l.push(t);
    premier ??= new Set(c.map((x) => x.e));
    for (const x of c) cout[x.e] *= 2.5;
  }
  return l.length ? { trajets: l } : { erreur: 'aucun' };
}
