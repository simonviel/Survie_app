import { lien, NOMS, type Choix, type IdGuide, type Mode, type Theme, type Ton } from '../content/menu';
import { PICTOS, type Picto } from '../content/pictos';
import { Brut, html } from './html';

export const picto = (p: Picto) => new Brut(`<svg class="picto" viewBox="0 0 48 48" aria-hidden="true">${PICTOS[p]}</svg>`);
/** Le pictogramme et le nom court d'un guide. */
export const choixGuide = (id: string): Choix => ({ p: id as IdGuide, n: NOMS[id as IdGuide], h: `#/guide/${id}` });

const bouton = (c: Choix, classe: string, dedans: Brut, allume = false) => (c.h ? html`<a class="${classe}" href="${c.h}">${dedans}</a>` : html`<button class="${classe}" data-a="${c.a}" data-v="${c.v ?? ''}" aria-pressed="${allume}">${dedans}</button>`);
/** Grille de pictogrammes, trois par rang : remplace les listes de titres. */
export const grille = (l: (Choix & { info?: string; alerte?: boolean })[], ton: Ton) => html`<div class="carreaux">${l.map((c) => bouton(c, `carreau ton-${c.ton ?? ton}`, html`${picto(c.p)}<b>${c.n}</b>${c.info ? html`<small class="${c.alerte ? 'manque' : ''}">${c.info}</small>` : ''}`))}</div>`;

/** Roue : le sujet au centre, ses choix autour. */
export function roue(t: Theme, mode: Mode, allume: (c: Choix) => boolean, badge: (c: Choix) => number): Brut {
  const n = t.choix!.length;
  return html`<div class="cercle ton-${t.ton} n${n}" role="group" aria-label="${t.nom}"><button class="moyeu" data-a="roue-fermer" aria-label="Fermer ${t.nom}">${picto(t.p)}<b>${t.nom}</b></button>
    ${t.choix!.map((c, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0), b = badge(c); return html`<div class="rayon" style="--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)}">${bouton({ ...c, h: lien(c, mode) }, `pastille-roue${c.t ? ' mene' : ''}${c.ton ? ` ton-${c.ton}` : ''}`, html`<i>${picto(c.p)}${b ? html`<b class="pastille">${b}</b>` : ''}</i><span>${c.n}</span>`, allume(c))}</div>`; })}</div>`;
}
