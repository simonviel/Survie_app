import { clePhrase, desceller, ITER, sceller } from './coffre-chiffre';
import { ecrire, effacer } from './db';
import { famille, type Personne, type Special } from './famille';
import { CARBURANTS, redresser, inventaire, MAISON, type Article, type Contenant, type Reglages } from './inventaire';
import { UNITES, type Posologie } from './posologie';
import { VIDE, plan, type Plan } from './plan';
import { chargerPoints, GENRES, points, surPoints, type Point } from './points';
import { pref, setPref, surEcriture } from './prefs';
import type { Bbox, Zone } from './tuiles';

/**
 * Partage de tout ce qui est noté dans l'app avec un autre téléphone. Chaque chose garde l'heure de son dernier
 * changement : à la réception, le plus récent gagne, et ce qui a été effacé d'un côté s'efface de l'autre.
 * Les documents du coffre ne partent jamais par ici.
 */
export interface Etat { articles: Article[]; contenants: Contenant[]; personnes: Personne[]; points: Point[]; plan: Plan | null; animaux: boolean; reglages: Reglages; special: { eau: number; liste: Special[] } }
/** h : empreinte de chaque chose, t : heure de son dernier changement, x : heure où elle a été effacée. */
export interface Suivi { h: Record<string, string>; t: Record<string, number>; x: Record<string, number> }
export type ZoneVoulue = Pick<Zone, 'id' | 'nom' | 'bbox'>;
export interface Paquet { v: 1; de: string; temps: number; foyer: boolean; etat: Partial<Etat>; t: Record<string, number>; x: Record<string, number>; zones: ZoneVoulue[] }
export interface Fusion { etat: Etat; suivi: Suivi; alias: Record<string, string>; nouveaux: number; changes: number; retires: number; zones: ZoneVoulue[] }

const LISTES = { a: 'articles', c: 'contenants', p: 'personnes', i: 'points' } as const;
const SEULS = ['plan', 'animaux', 'reglages', 'special'] as const;
type Lettre = keyof typeof LISTES;

const range = (v: unknown): unknown => (Array.isArray(v) ? v.map(range) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, range(x)])) : v);
function empreinte(v: unknown): string {
  const s = JSON.stringify(range(v)) ?? ''; let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
/** Une valeur jamais touchée ne doit pas écraser celle de l'autre téléphone. */
const neuve = (cle: string, v: unknown) => (cle === 'c:' + MAISON && (v as Contenant).nom === 'Maison' && !(v as Contenant).verifie) || (cle === 's:reglages' && (v as Reglages).jours === 3 && !(v as Reglages).ignores.length) || (cle === 's:animaux' && !v) || (cle === 's:special' && !(v as Etat['special']).liste.length);
function toutes(e: Etat): Map<string, unknown> {
  const m = new Map<string, unknown>();
  for (const [l, nom] of Object.entries(LISTES)) for (const o of e[nom as 'articles']) m.set(`${l}:${o.id}`, o);
  for (const s of SEULS) if (e[s] !== null) m.set('s:' + s, e[s]);
  return m;
}
/** Note l'heure de ce qui a changé depuis la dernière fois. */
export function relever(e: Etat, s: Suivi | null, maintenant = Date.now()): Suivi {
  const n: Suivi = { h: {}, t: {}, x: { ...s?.x } }, l = toutes(e);
  for (const [k, v] of l) {
    n.h[k] = empreinte(v);
    // Première fois : on ne sait pas quand ça a été noté. 1 veut dire « avant tout le reste ».
    n.t[k] = s?.h[k] === n.h[k] ? s.t[k] : neuve(k, v) ? 0 : s ? maintenant : 1;
    delete n.x[k];
  }
  for (const k of Object.keys(s?.t ?? {})) if (!l.has(k)) n.x[k] = maintenant;
  return n;
}

const cleNom = (p: Personne) => p.nom.trim().toLocaleLowerCase('fr');
/** Calcule le résultat sans rien enregistrer. */
export function fusionner(ici: Etat, s: Suivi, p: Paquet): Fusion {
  const recu = { ...p.etat }, tr = { ...p.t }, etat: Etat = { ...ici }, n: Suivi = { h: {}, t: { ...s.t }, x: { ...s.x } }, alias: Record<string, string> = {};
  let nouveaux = 0, changes = 0, retires = 0;
  // La même personne notée sur les deux téléphones : on garde un seul identifiant, le même des deux côtés.
  for (const r of recu.personnes ?? []) {
    const m = etat.personnes.find((x) => x.id !== r.id && cleNom(x) === cleNom(r) && !recu.personnes!.some((y) => y.id === x.id));
    if (!m) continue;
    const [garde, perd] = m.id < r.id ? [m.id, r.id] : [r.id, m.id];
    alias[perd] = garde;
    const chez = <T extends { a?: string }>(l: T[]) => l.map((c) => (c.a === perd ? { ...c, a: garde } : c)), nomme = (l: Personne[]) => l.map((x) => (x.id === perd ? { ...x, id: garde } : x));
    if (perd === m.id) { etat.personnes = nomme(etat.personnes); etat.contenants = chez(etat.contenants); n.t['p:' + garde] = n.t['p:' + perd] ?? 1; delete n.t['p:' + perd]; }
    else { recu.personnes = nomme(recu.personnes!); recu.contenants = chez(recu.contenants ?? []); tr['p:' + garde] = tr['p:' + perd] ?? 1; delete tr['p:' + perd]; }
  }
  for (const [l, nom] of Object.entries(LISTES) as [Lettre, (typeof LISTES)[Lettre]][]) {
    const la = new Map((etat[nom] as { id: string }[]).map((o) => [o.id, o]));
    for (const o of (recu[nom] ?? []) as { id: string }[]) {
      const k = `${l}:${o.id}`, t = tr[k] ?? 0, a = la.get(o.id);
      if (a ? t <= (n.t[k] ?? 0) : t <= (n.x[k] ?? -1)) continue;
      if (a && empreinte(a) !== empreinte(o)) changes++; else if (!a) nouveaux++;
      la.set(o.id, o); n.t[k] = t; delete n.x[k];
    }
    for (const [k, t] of Object.entries(p.x)) {
      const id = k.slice(2);
      if (k[0] !== l || id === MAISON) continue;
      if (la.has(id) && t > (n.t[k] ?? 0)) { la.delete(id); delete n.t[k]; retires++; }
      if (!la.has(id)) n.x[k] = Math.max(t, n.x[k] ?? 0);
    }
    (etat as unknown as Record<string, unknown>)[nom] = [...la.values()];
  }
  for (const c of SEULS) {
    const v = recu[c], k = 's:' + c, t = tr[k] ?? 0;
    if (v === undefined || v === null || t <= (n.t[k] ?? -1)) continue;
    if (empreinte(etat[c]) !== empreinte(v)) { if (etat[c] === null) nouveaux++; else changes++; }
    (etat as unknown as Record<string, unknown>)[c] = v; n.t[k] = t;
  }
  // Un sac effacé d'un côté pendant qu'on le remplissait de l'autre : son contenu retourne à la maison, comme partout ailleurs.
  etat.contenants = redresser(etat.contenants);
  const lieux = new Set(etat.contenants.map((c) => c.id));
  etat.articles = etat.articles.map((a) => (a.dans && !lieux.has(a.dans) ? { ...a, dans: MAISON } : a));
  for (const [k, v] of toutes(etat)) n.h[k] = empreinte(v);
  return { etat, suivi: n, alias, nouveaux, changes, retires, zones: p.zones };
}

// ------------------------------------------------------------------ Chiffrement : le code se dit de vive voix, le fichier passe par n'importe où.
const MARQUE = 'SURVIE-PARTAGE:', LETTRES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LIEN = 'survie-partage-1';
export function nouveauCode(): string {
  let c = '';
  // On rejette les tirages qui favoriseraient les premières lettres.
  while (c.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && c.length < 12) c += LETTRES[b % 31];
  return c.match(/.{4}/g)!.join('-');
}
const codePur = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
async function passer(d: Uint8Array, f: CompressionStream | DecompressionStream) { return new Uint8Array(await new Response(new Blob([d as Uint8Array<ArrayBuffer>]).stream().pipeThrough(f as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer()); }
const versB64 = (d: Uint8Array) => { let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

export async function emballer(p: Paquet, code: string): Promise<string> {
  const brut = new TextEncoder().encode(JSON.stringify(p)), petit = typeof CompressionStream === 'function';
  const sel = crypto.getRandomValues(new Uint8Array(16)), s = await sceller(await clePhrase(codePur(code), sel, ITER), petit ? await passer(brut, new CompressionStream('gzip')) : brut, LIEN);
  const o = new Uint8Array(29 + s.d.length); o[0] = petit ? 1 : 0; o.set(sel, 1); o.set(s.iv, 17); o.set(s.d, 29);
  return `${MARQUE}${versB64(o)}\n`;
}
export const estPartage = (t: string) => t.includes(MARQUE);
export async function deballer(t: string, code: string): Promise<Paquet> {
  const m = new RegExp(MARQUE + '\\s*([\\w\\s-]+)').exec(t);
  if (!m) throw new Error('Ce n’est pas un partage de Survie. Copie tout le message, jusqu’au bout, ou choisis le fichier reçu.');
  let o: Uint8Array;
  try { o = Uint8Array.from(atob(m[1].replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); } catch { throw new Error('Ce partage est abîmé ou incomplet. Demande un nouvel envoi.'); }
  let d: Uint8Array;
  try { d = await desceller(await clePhrase(codePur(code), o.slice(1, 17), ITER), { iv: o.slice(17, 29), d: o.slice(29) }, LIEN); } catch { throw new Error('Code incorrect, ou fichier incomplet.'); }
  return nettoyer(JSON.parse(new TextDecoder().decode(o[0] ? await passer(d, new DecompressionStream('gzip')) : d)));
}

/** Pas chiffré : les octets passent d'un écran à une caméra, dans la même pièce. gzip vérifie qu'ils sont arrivés entiers. */
export async function versQr(p: Paquet, code: string): Promise<Uint8Array> {
  const brut = new TextEncoder().encode(JSON.stringify(p)), petit = typeof CompressionStream === 'function', d = petit ? await passer(brut, new CompressionStream('gzip')) : brut;
  const o = new Uint8Array(13 + d.length); o[0] = petit ? 1 : 0; o.set(new TextEncoder().encode(codePur(code).padEnd(12).slice(0, 12)), 1); o.set(d, 13);
  return o;
}
export async function deQr(o: Uint8Array): Promise<{ p: Paquet; code: string }> {
  let v: unknown;
  try { const d = o.slice(13); v = JSON.parse(new TextDecoder().decode(o[0] ? await passer(d, new DecompressionStream('gzip')) : d)); } catch { throw new Error('Lecture incomplète. Recommence.'); }
  return { p: nettoyer(v), code: new TextDecoder().decode(o.slice(1, 13)).trim() };
}

// ------------------------------------------------------------------ Ce qui arrive vient d'ailleurs : seuls les champs connus, à la bonne taille, sont gardés.
type Objet = Record<string, unknown>;
const obj = (v: unknown): Objet => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Objet) : {});
const txt = (v: unknown, n = 80) => (typeof v === 'string' ? v.slice(0, n) : undefined);
const nbr = (v: unknown, max = 1e9) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max ? v : undefined);
const vrai = (v: unknown) => (v === true ? true : undefined);
const parmi = <T extends string>(v: unknown, l: readonly T[]) => l.find((x) => x === v);
const ident = (v: unknown) => (typeof v === 'string' && /^[\w:.-]{1,64}$/.test(v) ? v : undefined);
const lieu = (v: unknown) => { const o = obj(v), lat = nbr(o.lat, 90), lon = nbr(o.lon, 180); return lat === undefined || lon === undefined ? undefined : { lat, lon }; };
const liste = <T>(v: unknown, f: (o: Objet) => T | undefined, max = 5000) => (Array.isArray(v) ? v.slice(0, max).map((x) => f(obj(x))).filter((x): x is T & {} => x !== undefined) : []);
const mots = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 200).map((x) => x.slice(0, 80)) : []);
const sans = <T extends object>(o: T): T => { for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k]; return o; };

const posologie = (o: Objet): Posologie | undefined => {
  const unite = parmi(o.unite, UNITES), n = (v: unknown) => { const x = nbr(v, 1000); return x && x > 0 ? x : undefined; }; if (!unite) return;
  const p = sans<Posologie>({ unite, debut: n(o.debut), suite: n(o.suite), heures: n(o.heures), max: n(o.max), note: txt(o.note, 160) || undefined });
  return Object.keys(p).length > 1 ? p : undefined;
};
const departs = (v: unknown) => (Array.isArray(v) ? (['pied', 'auto'] as const).filter((m) => v.includes(m)) : undefined);
function article(o: Objet): Article | undefined {
  const id = ident(o.id), type = txt(o.type), nom = txt(o.nom), qte = nbr(o.qte, 1e6);
  if (!id || !type || nom === undefined || qte === undefined || qte < 0) return;
  const e = obj(o.etiquette), v = obj(o.volume), r = obj(o.traitement), unite = parmi(v.unite, ['L', 'gal', 'galUS'] as const), genre = parmi(r.genre, ['pastilles', 'filtre', 'javel'] as const);
  return sans<Article>({ id, type, nom, qte, expire: typeof o.expire === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.expire) ? o.expire : undefined, duree: nbr(o.duree, 36500), dans: ident(o.dans), depart: departs(o.depart), kcal: nbr(o.kcal), cuire: vrai(o.cuire), format: nbr(o.format), emporte: nbr(o.emporte), traite: nbr(o.traite), gaz: nbr(o.gaz), brule: Array.isArray(o.brule) ? CARBURANTS.map(([c]) => c).filter((c) => (o.brule as unknown[]).includes(c)) : undefined, conso: nbr(o.conso), montant: nbr(o.montant), sorte: txt(o.sorte, 20), taille: nbr(o.taille), parJour: nbr(o.parJour), gel: vrai(o.gel), posologie: posologie(obj(o.posologie)),
    eau: parmi(o.eau, ['boire', 'traiter', 'laver'] as const), etiquette: nbr(e.kcal) === undefined ? undefined : sans({ kcal: nbr(e.kcal)!, pour: nbr(e.pour), poids: nbr(e.poids) }), volume: unite && nbr(v.n) !== undefined ? { n: nbr(v.n)!, unite } : undefined,
    traitement: genre && nbr(r.contenu) !== undefined ? sans({ genre, contenu: nbr(r.contenu)!, litres: nbr(r.litres) }) : undefined });
}
function contenant(o: Objet): Contenant | undefined {
  const id = ident(o.id), genre = parmi(o.genre, ['sac', 'lieu'] as const), nom = txt(o.nom);
  return id && genre && nom ? sans<Contenant>({ id, genre, nom, a: ident(o.a), dedans: ident(o.dedans), ou: txt(o.ou, 200), pos: lieu(o.pos), loin: vrai(o.loin), verifie: nbr(o.verifie, 1e14) ?? 0, depart: departs(o.depart), ignores: Array.isArray(o.ignores) ? mots(o.ignores) : undefined }) : undefined;
}
const personne = (o: Objet): Personne | undefined => { const id = ident(o.id), nom = txt(o.nom, 30), age = nbr(o.age, 130); return id && nom && age !== undefined && age >= 0 ? { id, nom, age, note: nbr(o.note, 1e14) ?? Date.now() } : undefined; };
const point = (o: Objet): Point | undefined => { const id = ident(o.id), p = lieu(o), genre = parmi(o.genre, Object.keys(GENRES) as Point['genre'][]); return id && p && genre ? { id, nom: txt(o.nom, 40) ?? '', genre, ...p, temps: nbr(o.temps, 1e14) ?? 0 } : undefined; };
function lirePlan(v: unknown): Plan | undefined {
  const o = obj(v); if (!Array.isArray(o.rdv)) return;
  const s = (x: unknown, n = 500) => txt(x, n) ?? '';
  return { rdv: [0, 1, 2].map((i) => { const r = obj((o.rdv as unknown[])[i]); return sans({ texte: s(r.texte, 120), pos: lieu(r.pos) }); }) as Plan['rdv'], hors: s(o.hors, 60), horsTel: s(o.horsTel, 30), contacts: s(o.contacts), enfants: s(o.enfants), consigne: s(o.consigne), radioCanal: s(o.radioCanal, 60), radioHeures: s(o.radioHeures, 120), change: nbr(o.change, 1e14) ?? 0 };
}
const special = (o: Objet): Special | undefined => { const id = txt(o.id), nom = txt(o.nom); return id && nom ? sans<Special>({ id, nom, unite: txt(o.unite, 20) ?? '', fixe: nbr(o.fixe), repas: nbr(o.repas), note: txt(o.note, 200) }) : undefined; };
/** Une horloge en avance sur l'autre téléphone ne doit pas gagner pour toujours. */
const heures = (v: unknown, max: number) => Object.fromEntries(Object.entries(obj(v)).filter(([k, t]) => /^[acpis]:[\w:.-]{1,64}$/.test(k) && nbr(t, 1e14) !== undefined && (t as number) >= 0).slice(0, 20000).map(([k, t]) => [k, Math.min(t as number, max)]));

export function nettoyer(v: unknown, maintenant = Date.now()): Paquet {
  const o = obj(v), e = obj(o.etat), foyer = o.foyer === true;
  if (o.v !== 1) throw new Error('Ce partage vient d’une version plus récente. Mets d’abord l’app à jour.');
  const r = obj(e.reglages), sp = obj(e.special);
  const etat: Partial<Etat> = { points: liste(e.points, point) };
  // Quelqu'un d'une autre maison ne peut rien changer à l'inventaire ni à la famille.
  if (foyer) Object.assign(etat, sans<Partial<Etat>>({ articles: liste(e.articles, article), contenants: liste(e.contenants, contenant), personnes: liste(e.personnes, personne, 50), plan: lirePlan(e.plan), animaux: typeof e.animaux === 'boolean' ? e.animaux : undefined,
    reglages: nbr(r.jours, 365) && nbr(r.personnes, 100) ? { jours: r.jours as number, personnes: r.personnes as number, ignores: mots(r.ignores) } : undefined, special: Array.isArray(sp.liste) ? { eau: nbr(sp.eau, 100) ?? 0, liste: liste(sp.liste, special, 200) } : undefined }));
  const zones = liste(o.zones, (z): ZoneVoulue | undefined => { const id = ident(z.id), nom = txt(z.nom, 40), b = z.bbox; return id && nom && Array.isArray(b) && b.length === 4 && b.every((n) => nbr(n, 180) !== undefined) && b[0] < b[2] && b[1] < b[3] ? { id, nom, bbox: b as Bbox } : undefined; }, 100);
  return { v: 1, de: txt(o.de, 30) || 'quelqu’un', temps: nbr(o.temps, 1e14) ?? 0, foyer, etat, t: heures(o.t, maintenant), x: foyer ? heures(o.x, maintenant) : {}, zones };
}

// ------------------------------------------------------------------ Branchement sur l'app
const etatActuel = (): Etat => ({ articles: inventaire.articles, contenants: inventaire.contenants, personnes: famille.personnes, points, plan: plan.existe() ? plan.lire() : null, animaux: famille.animaux, reglages: inventaire.reglages, special: famille.special });
async function poser(e: Etat) {
  inventaire.articles = e.articles; inventaire.contenants = e.contenants; inventaire.reglages = e.reglages;
  famille.personnes = e.personnes; famille.animaux = e.animaux; famille.special = e.special;
  setPref('inventaire', e.articles); setPref('contenants', e.contenants); setPref('inventaireReglages', e.reglages);
  setPref('famille', e.personnes); setPref('familleAnimaux', e.animaux); setPref('familleSpecial', e.special);
  if (e.plan) setPref('plan', e.plan); else if (plan.existe()) setPref('plan', { ...VIDE, change: undefined });
  const la = new Set(e.points.map((p) => p.id));
  await effacer('points', points.filter((p) => !la.has(p.id)).map((p) => p.id));
  for (const p of e.points) await ecrire('points', p);
  await chargerPoints();
}
const SUIVIES = new Set(['inventaire', 'contenants', 'inventaireReglages', 'famille', 'familleAnimaux', 'familleSpecial', 'plan']);
let enPause = true;
const noter = () => { if (!enPause) setPref('suivi', relever(etatActuel(), pref<Suivi | null>('suivi', null))); };

/** Ce qui part. La santé et l'argent comptant seulement si on le demande. */
export const pourEnvoi = (e: Etat, o: Omit<Choix, 'nom' | 'zones'>): Partial<Etat> => (o.foyer ? { ...e, articles: o.argent ? e.articles : e.articles.filter((a) => a.type !== 'argent'), special: o.sante ? e.special : undefined } : { points: e.points.filter((p) => p.genre !== 'cache') });
export interface Choix { nom: string; foyer: boolean; sante: boolean; /** Argent comptant : montants et endroits. */ argent?: boolean; zones: Zone[] }
export const partage = {
  /** Mon nom, tel que vu par la personne qui reçoit. */
  nom: () => pref('partageNom', ''),
  /** Même code à chaque échange dans la maison : on ne le tape qu'une fois. */
  codeFoyer: () => pref('codeFoyer', ''),
  zonesVoulues: () => pref<ZoneVoulue[]>('zonesVoulues', []),
  /** À appeler une fois les points chargés, sinon ils passeraient pour effacés. */
  suivre() { enPause = false; noter(); surEcriture.add((c) => { if (SUIVIES.has(c)) noter(); }); surPoints.f = noter; },
  composer(o: Choix): { p: Paquet; code: string } {
    setPref('partageNom', o.nom); noter();
    const e = etatActuel(), s = pref<Suivi>('suivi', { h: {}, t: {}, x: {} });
    let code = o.foyer ? this.codeFoyer() : nouveauCode();
    if (!code) setPref('codeFoyer', (code = nouveauCode()));
    const etat = pourEnvoi(e, o);
    const t = o.foyer ? s.t : Object.fromEntries(etat.points!.map((p) => ['i:' + p.id, s.t['i:' + p.id] ?? 1]));
    return { code, p: { v: 1, de: o.nom, temps: Date.now(), foyer: o.foyer, etat, t, x: o.foyer ? s.x : {}, zones: o.foyer ? o.zones.map(({ id, nom, bbox }) => ({ id, nom, bbox })) : [] } };
  },
  async preparer(o: Choix): Promise<{ texte: string; code: string }> {
    const { p, code } = this.composer(o);
    return { texte: await emballer(p, code), code };
  },
  /** Pour l'autre téléphone, placé devant celui-ci. Le code de la maison suit, pour les prochains fichiers. */
  async preparerQr(o: Choix): Promise<Uint8Array> { const { p, code } = this.composer(o); return versQr(p, o.foyer ? code : ''); },
  async lireQr(d: Uint8Array): Promise<{ p: Paquet; f: Fusion }> { const { p, code } = await deQr(d); return this.voir(p, code); },
  async lire(t: string, code: string): Promise<{ p: Paquet; f: Fusion }> {
    return this.voir(await deballer(t, code), code);
  },
  /** Ce que la réception changerait, sans rien changer encore. */
  voir(p: Paquet, code: string): { p: Paquet; f: Fusion } {
    noter();
    if (p.foyer && codePur(code).length === 12) setPref('codeFoyer', codePur(code).match(/.{1,4}/g)!.join('-'));
    return { p, f: fusionner(etatActuel(), pref<Suivi>('suivi', { h: {}, t: {}, x: {} }), p) };
  },
  async appliquer(p: Paquet, f: Fusion, zones: Zone[]) {
    setPref('avantPartage', { de: p.de, temps: Date.now(), etat: etatActuel(), suivi: pref('suivi', null) });
    enPause = true;
    try {
      await poser(f.etat); setPref('suivi', f.suivi);
      setPref('personnesAlias', { ...pref<Record<string, string>>('personnesAlias', {}), ...f.alias });
      const j = new Set(zones.map((z) => z.id)); setPref('zonesVoulues', p.zones.filter((z) => !j.has(z.id)));
    } finally { enPause = false; }
  },
  dernier: () => pref<{ de: string; temps: number } | null>('avantPartage', null),
  /** Remet tout comme avant la dernière réception. */
  async annuler() {
    const a = pref<{ etat: Etat; suivi: Suivi } | null>('avantPartage', null); if (!a) return;
    enPause = true;
    try { await poser(a.etat); setPref('suivi', a.suivi); setPref('avantPartage', null); setPref('zonesVoulues', []); } finally { enPause = false; }
  },
  oublierZone(id: string) { setPref('zonesVoulues', this.zonesVoulues().filter((z) => z.id !== id)); },
};
