/**
 * Chiffrement du coffre. Une clé au hasard chiffre les documents (AES-256-GCM); la phrase
 * secrète ne chiffre que cette clé, pour pouvoir changer de phrase sans tout refaire.
 */
export interface Serrure { id: '_serrure'; v: 1; iter: number; sel: Uint8Array; iv: Uint8Array; cle: Uint8Array }
export interface Scelle { iv: Uint8Array; d: Uint8Array }
export interface Fiche { nom: string; type: string; taille: number; temps: number }
export interface Piece { id: string; fiche: Scelle; contenu: Scelle }
type Octets = Uint8Array<ArrayBuffer>;

export const ITER = 600_000; // recommandation OWASP pour PBKDF2-SHA256
const hasard = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const texte = (t: string) => new TextEncoder().encode(t) as Octets;
/** Le même accent peut se taper de deux façons selon le clavier. */
const normaliser = (p: string) => p.normalize('NFKC').trim();

export async function clePhrase(phrase: string, sel: Uint8Array, iterations: number) {
  const k = await crypto.subtle.importKey('raw', texte(normaliser(phrase)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel as Octets, iterations }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const importer = (brut: Uint8Array) => crypto.subtle.importKey('raw', brut as Octets, 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function sceller(k: CryptoKey, d: Uint8Array, lien: string): Promise<Scelle> {
  const iv = hasard(12);
  return { iv, d: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: texte(lien) }, k, d as Octets)) };
}
export async function desceller(k: CryptoKey, s: Scelle, lien: string): Promise<Octets> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: s.iv as Octets, additionalData: texte(lien) }, k, s.d as Octets));
}
async function serrure(phrase: string, brut: Uint8Array): Promise<Serrure> {
  const sel = hasard(16), { iv, d } = await sceller(await clePhrase(phrase, sel, ITER), brut, 'serrure');
  return { id: '_serrure', v: 1, iter: ITER, sel, iv, cle: d };
}
async function cleBrute(phrase: string, s: Serrure) {
  try { return await desceller(await clePhrase(phrase, s.sel, s.iter), { iv: s.iv, d: s.cle }, 'serrure'); }
  catch { throw new Error('Phrase secrète incorrecte.'); }
}

export async function creer(phrase: string) { const brut = hasard(32); return { serrure: await serrure(phrase, brut), cle: await importer(brut) }; }
export const deverrouiller = async (phrase: string, s: Serrure) => importer(await cleBrute(phrase, s));
export const changerPhrase = async (ancienne: string, nouvelle: string, s: Serrure) => serrure(nouvelle, await cleBrute(ancienne, s));

export async function fermerPiece(k: CryptoKey, id: string, f: Fiche, contenu: Uint8Array): Promise<Piece> {
  return { id, fiche: await sceller(k, texte(JSON.stringify(f)), id + ':fiche'), contenu: await sceller(k, contenu, id + ':contenu') };
}
export const lireFiche = async (k: CryptoKey, p: Piece) => JSON.parse(new TextDecoder().decode(await desceller(k, p.fiche, p.id + ':fiche'))) as Fiche;
export const lireContenu = (k: CryptoKey, p: Piece) => desceller(k, p.contenu, p.id + ':contenu');

/** Vide si la phrase est assez longue. Quatre mots au hasard valent mieux qu'un mot compliqué. */
export function defautPhrase(p: string): string {
  const n = normaliser(p);
  if ([...n].length < 14) return 'Trop courte. Prends au moins 14 caractères, par exemple quatre mots sans lien.';
  if (new Set(n).size < 6) return 'Trop facile à deviner. Varie les lettres.';
  return '';
}

// ------------------------------------------------------------------ Sauvegarde : une ligne JSON par élément, déjà chiffré.
const ENTETE = 'survie-coffre-1';
function b64(d: Uint8Array): string { let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(s); }
const deB64 = (t: unknown) => { if (typeof t !== 'string') throw 0; return Uint8Array.from(atob(t), (c) => c.charCodeAt(0)); };
const emballer = (s: Scelle) => [b64(s.iv), b64(s.d)];
const deballer = (t: unknown): Scelle => { if (!Array.isArray(t)) throw 0; return { iv: deB64(t[0]), d: deB64(t[1]) }; };

export const ligneSerrure = (s: Serrure) => JSON.stringify({ format: ENTETE, iter: s.iter, sel: b64(s.sel), iv: b64(s.iv), cle: b64(s.cle) }) + '\n';
export const lignePiece = (p: Piece) => JSON.stringify({ id: p.id, fiche: emballer(p.fiche), contenu: emballer(p.contenu) }) + '\n';
/** Le nombre d'éléments ferme le fichier : une sauvegarde coupée en route est détectée. */
export const ligneFin = (n: number) => JSON.stringify({ fin: n }) + '\n';

export function lireSauvegarde(t: string): { serrure: Serrure; pieces: Piece[] } {
  let s: Serrure, pieces: Piece[], fin: unknown;
  try {
    const l = t.trimEnd().split('\n').map((x) => JSON.parse(x)), e = l.shift();
    if (e.format !== ENTETE || !Number.isInteger(e.iter) || e.iter < 100_000 || e.iter > 10_000_000) throw 0;
    s = { id: '_serrure', v: 1, iter: e.iter, sel: deB64(e.sel), iv: deB64(e.iv), cle: deB64(e.cle) };
    fin = l.pop()?.fin;
    pieces = l.map((p) => { if (typeof p.id !== 'string' || !/^[\w-]{8,64}$/.test(p.id)) throw 0; return { id: p.id, fiche: deballer(p.fiche), contenu: deballer(p.contenu) }; });
  } catch { throw new Error('Ce fichier n’est pas une sauvegarde du coffre, ou il est abîmé.'); }
  if (fin !== pieces.length) throw new Error('Cette sauvegarde est incomplète.');
  return { serrure: s, pieces };
}
