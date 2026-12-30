import { PbfReader, PbfWriter } from 'pbf';
import { PMTiles } from 'pmtiles';
import { pref, setPref } from './prefs';

/** Maisons et numéros civiques. OpenStreetMap en a peu hors des grandes villes; Overture Maps y ajoute les bâtiments repérés par Microsoft et les adresses du Québec. */
const DEPOT = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com';
export const Z_MAISONS = 14;

/** Overture efface chaque version après 60 jours : on demande laquelle est la plus récente. */
export function derniere(liste: string): string | undefined { return [...liste.matchAll(/<Prefix>tiles\/([\w.-]+)\/<\/Prefix>/g)].map((m) => m[1]).sort().at(-1); }
let archives: Promise<{ bati: PMTiles; adresses: PMTiles }> | null = null;
function ouvrir() {
  archives ??= (async () => {
    let v = pref<{ v: string; t: number } | null>('overture', null);
    if (!v || Date.now() - v.t > 7 * 864e5) {
      const r = await fetch(`${DEPOT}/?list-type=2&delimiter=/&prefix=tiles/`, { signal: AbortSignal.timeout(20000) }), n = r.ok ? derniere(await r.text()) : undefined;
      if (n) setPref('overture', (v = { v: n, t: Date.now() }));
    }
    if (!v) throw new Error('Maisons : aucune version trouvée');
    const a = (nom: string) => new PMTiles(`${DEPOT}/tiles/${v.v}/${nom}.pmtiles`);
    return { bati: a('buildings'), adresses: a('addresses') };
  })().catch((e) => { archives = null; throw e; });
  return archives;
}

interface Forme { type: number; geo: Uint8Array; num?: string }
/** Lit une couche et ne garde que les formes, et le numéro civique. */
export function alleger(tuile: Uint8Array, couche: string, avecNumero: boolean): { etendue: number; l: Forme[] } {
  const sortie = { etendue: 4096, l: [] as Forme[] };
  new PbfReader(tuile).readFields((tag, _r, p) => {
    if (tag !== 3) return;
    const cles: string[] = [], vals: (string | undefined)[] = [], brut: { type: number; geo?: Uint8Array; tags: number[] }[] = []; let nom = '', etendue = 4096;
    p.readMessage((t, _x, q) => {
      if (t === 1) nom = q.readString();
      else if (t === 5) etendue = q.readVarint();
      else if (t === 3) cles.push(q.readString());
      else if (t === 4) vals.push(q.readMessage((u, o: { v?: string }, w) => { if (u === 1) o.v = w.readString(); }, {} as { v?: string }).v);
      else if (t === 2) brut.push(q.readMessage((u, o, w) => { if (u === 2) o.tags = w.readPackedVarint(); else if (u === 3) o.type = w.readVarint(); else if (u === 4) o.geo = w.readBytes(); }, { type: 0, tags: [] } as { type: number; geo?: Uint8Array; tags: number[] }));
    }, null);
    if (nom !== couche) return;
    sortie.etendue = etendue;
    const cn = cles.indexOf('number'), vus = new Set<string>();
    for (const f of brut) {
      if (!f.geo) continue;
      if (!avecNumero) { sortie.l.push({ type: f.type, geo: f.geo }); continue; }
      const i = f.tags.findIndex((x, k) => k % 2 === 0 && x === cn), num = i < 0 ? undefined : vals[f.tags[i + 1]];
      // Un immeuble a une adresse par logement au même endroit : une seule suffit.
      const cle = `${num} ${f.geo.join()}`; if (!num || vus.has(cle)) continue;
      vus.add(cle); sortie.l.push({ type: f.type, geo: f.geo, num });
    }
  }, null);
  return sortie;
}
/** Une tuile à deux couches : « bati » et « adresse ». */
export function assembler(bati?: Uint8Array, adresses?: Uint8Array): ArrayBuffer {
  const p = new PbfWriter();
  for (const [nom, d, num] of [['bati', bati && alleger(bati, 'building', false), false], ['adresse', adresses && alleger(adresses, 'address', true), true]] as const) {
    if (!d || !d.l.length) continue;
    p.writeMessage(3, (_: null, w: PbfWriter) => {
      w.writeStringField(1, nom);
      const nums = num ? [...new Set(d.l.map((f) => f.num!))] : [], rang = new Map(nums.map((n, i) => [n, i]));
      for (const f of d.l) w.writeMessage(2, (_o: null, x: PbfWriter) => { if (f.num) x.writePackedVarint(2, [0, rang.get(f.num)!]); x.writeVarintField(3, f.type); x.writeBytesField(4, f.geo); }, null);
      if (num) w.writeStringField(3, 'n');
      for (const n of nums) w.writeMessage(4, (_o: null, x: PbfWriter) => x.writeStringField(1, n), null);
      w.writeVarintField(5, d.etendue); w.writeVarintField(15, 2);
    }, null);
  }
  const u = p.finish(); return u.slice().buffer as ArrayBuffer;
}
/** Vide s'il n'y a aucune maison dans ce carré. */
export async function chercherMaisons(x: number, y: number, signal?: AbortSignal): Promise<ArrayBuffer> {
  const a = await ouvrir();
  // Une archive coupée en plein en-tête reste brisée : on repart à neuf au prochain essai.
  const [b, n] = await Promise.all([a.bati.getZxy(Z_MAISONS, x, y, signal), a.adresses.getZxy(Z_MAISONS, x, y, signal)]).catch((e) => { archives = null; throw e; });
  return assembler(b && new Uint8Array(b.data), n && new Uint8Array(n.data));
}
