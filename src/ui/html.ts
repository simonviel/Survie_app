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
  goutte: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  coeur: 'M12 20C5 15 3 12 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 3-2 6-9 11zM6.500 11h2.500l2-2.500 2 4.500 1.500-2h3',
  gorge: 'M12 2.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM3 21c1-5 4-7.500 7.500-8.500M21 21c-1-5-4-7.500-7.500-8.500M8.500 12l3.500 2.500 3.500-2.500M9 17v4M15 17v4',
  gaz: 'M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 18zM12 9.500v3.500M12 15.500h.01',
  soleil: 'M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100',
  froid: 'M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 4l3 3 3-3M9 20l3-3 3 3',
  verre: 'M6 3h12l-2 18H8zM7 13c2-1.500 3 1.500 5 0s3-1 4.700 0',
  flamme: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z',
  manger: 'M6 3v6a2.500 2.500 0 0 0 5 0V3M8.500 3v18M17 3c-2 1-3 4-3 9h3zM17 12v9',
  eclair: 'M13 2 5 14h6l-1 8 8-12h-6z',
  abri: 'M2 20h20L12 4zM12 11l-4 9M12 11l4 9',
  vagues: 'M4 12 12 5l8 7M7 10v4M17 10v4M2 17c2-1.500 3.300-1.500 5 0s3.300 1.500 5 0 3.300-1.500 5 0 3.300 1.500 5 0M2 21c2-1.500 3.300-1.500 5 0s3.300 1.500 5 0 3.300-1.500 5 0 3.300 1.500 5 0',
  arbre: 'M9 3 4 11h3l-4 7h12l-4-7h3zM9 18v4M18 11c.6 2.200 3 3.500 3 6.500a3 3 0 0 1-6 0',
  tornade: 'M3 4h18M5 8h14M7 12h10M10 16h6M11 20h3',
  seisme: 'M2 12h4l2-6 3 13 3-16 3 13 2-4h3',
  pente: 'M2 5h6l12 15H2zM13 5l2 3M18 8l1.500 3M12 9.500h.01M20 14h.01',
  son: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6a8 8 0 0 1 0 12',
  sac: 'M6 21V9a6 6 0 0 1 12 0v12zM9.500 3.500V2h5v1.500M9 21v-6h6v6M9 10h6',
  danger: 'M12 3.500 2.500 20.500h19zM12 10v5M12 17.700h.01',
  boussole: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM16 8l-2.500 5.500L8 16l2.500-5.500z',
};
export const ico = (n: string, plein = false) => new Brut(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="${plein ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${D[n]}"/></svg>`);

export const entete = (titre: string, retour = false) => html`<div class="titre">${retour ? html`<button class="rond" data-a="retour" aria-label="Retour">${ico('retour')}</button>` : ''}<h1>${titre}</h1></div>`;

export const nb = (n: number) => n.toLocaleString('fr-CA', { maximumFractionDigits: 2 }).replace(/[\u00a0\u202f]/g, '\u00a0');
export const enJours = (n: number) => `${n} ${n > 1 ? 'jours' : 'jour'}`;
export const jaugeJours = (nom: string, j: number, but: number) => html`<li class="${j >= but ? '' : 'court'}"><span>${nom}</span><b>${enJours(j)}</b><i style="--p:${Math.min(1, j / but)}"></i></li>`;
export const jusquau = (j: number) => { const d = new Date(); d.setDate(d.getDate() + j); return d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }); };
