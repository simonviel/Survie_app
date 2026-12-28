/** Gabarit HTML qui échappe tout par défaut : noms et messages reçus par radio viennent d'inconnus. */
export class Brut { constructor(readonly s: string) {} toString() { return this.s; } }
const ech = (v: unknown): string => {
  if (v instanceof Brut) return v.s;
  if (Array.isArray(v)) return v.map(ech).join('');
  if (v === null || v === undefined || v === false) return '';
  return String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
};
export const html = (t: TemplateStringsArray, ...v: unknown[]) => new Brut(t.reduce((a, s, i) => a + s + (i < v.length ? ech(v[i]) : ''), ''));

const D: Record<string, string> = {
  accueil: 'M3 11 12 4l9 7M6 9v11h12V9M10 20v-6h4v6',
  guides: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  carte: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  messages: 'M4 5h16v11H9l-5 4z',
  urgence: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
  retour: 'M15 5l-7 7 7 7',
  suite: 'M9 5l7 7-7 7',
  position: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
  point: 'M12 21c5-6 7-9 7-12a7 7 0 1 0-14 0c0 3 2 6 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  telecharger: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  envoyer: 'M4 12 20 4l-5 16-4-7z',
  fermer: 'M6 6l12 12M18 6 6 18',
  coche: 'M5 12l5 5 9-11',
  fleche: 'M12 2 19 21l-7-4-7 4z',
};
export const ico = (n: string, plein = false) => new Brut(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="${plein ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${D[n]}"/></svg>`);
