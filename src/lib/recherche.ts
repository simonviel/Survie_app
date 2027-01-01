import type { Guide } from '../content/types';

export const normaliser = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

/** « polisporin » trouve « Polysporin » : une faute par mot de 5 lettres et plus, deux à partir de 9. */
export function presque(m: string, w: string): boolean {
  const max = m.length >= 9 ? 2 : m.length >= 5 ? 1 : 0; if (!max || m[0] !== w[0]) return false;
  const d = (b: string) => { let l = [...Array(b.length + 1).keys()]; for (let i = 1; i <= m.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (m[i - 1] === b[j - 1] ? 0 : 1)); l = n; } return l[b.length]; };
  return d(w) <= max || (w.length > m.length && d(w.slice(0, m.length)) <= max);
}

const VIDES = new Set('de du des la le les un une et a au aux en sur dans pour par avec mon ma mes je j l d qui que'.split(' '));
/** Ce qu'on tape pour trouver une chose : « pate a dent » cherche « pate » et « dent », et le pluriel trouve le singulier. */
export const motsDe = (q: string) => { const l = normaliser(q).split(' ').filter(Boolean), m = l.filter((x) => !VIDES.has(x)); return (m.length ? m : l).map((x) => (x.length > 4 ? x.replace(/[sx]$/, '') : x)); };
const racine = (m: string) => (m.length > 4 ? m.replace(/(s|x|er|ee|es)$/, '') : m);

/** Tous les mots doivent se trouver quelque part; le titre compte plus que le texte. */
export function chercher(guides: Guide[], q: string): Guide[] {
  const mots = normaliser(q).split(' ').filter((m) => m && !VIDES.has(m)).map(racine);
  if (!mots.length) return [];
  const notes: [number, Guide][] = [];
  for (const g of guides) {
    const titre = ' ' + normaliser(g.titre), cles = ' ' + normaliser(g.mots);
    const corps = ' ' + normaliser([g.quand, ...g.etapes, ...(g.eviter ?? []), ...(g.savoir ?? [])].join(' '));
    let note = 0;
    for (const m of mots) {
      const n = titre.includes(' ' + m) ? 10 : cles.includes(' ' + m) ? 6 : corps.includes(' ' + m) ? 1 : 0;
      if (!n) { note = 0; break; }
      note += n;
    }
    if (note) notes.push([note, g]);
  }
  return notes.sort((a, b) => b[0] - a[0]).map((n) => n[1]);
}
