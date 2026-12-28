import type { Guide } from '../content/types';

export const normaliser = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

const VIDES = new Set('de du des la le les un une et a au aux en sur dans pour par avec mon ma mes je j l d qui que'.split(' '));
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
