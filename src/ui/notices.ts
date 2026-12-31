import { A_NOTICE, aNotice, APPAREILS, nomComplet, proposerAppareils, reconnaitre, type Appareil, type Notice } from '../content/appareils';
import { notices, type Garde } from '../lib/notices';
import type { Article } from '../lib/inventaire';
import { Brut, entete, html, ico, nb } from './html';

const mo = (o: number) => `${nb(Math.max(0.1, Math.round(o / 104857.6) / 10))} Mo`;
const hote = (u?: string) => { try { return new URL(u!).hostname.replace(/^www\./, ''); } catch { return ''; } };
/** Qui publie le guide : l'adresse seule ne dit rien quand le fabricant passe par un hébergeur. */
const source = (a: Appareil) => (a.marque === 'Autre' ? 'par Elecrow' : `par ${a.marque}`);
export const appareilDe = (a: Partial<Article>) => (aNotice(a.type ?? '') ? reconnaitre(a.nom ?? '', a.type!) : undefined);
/** Une radio MeshCore inconnue a au moins le guide de l'app. */
export const offreDe = (a: Partial<Article>) => appareilDe(a) ?? (a.type === 'x-meshcore' ? APPAREILS.find((x) => x.id === 'meshcore') : undefined);

export const puces = (q: string, type: string) => { const l = proposerAppareils(q, type).filter((a) => nomComplet(a) !== q.trim()); return l.length ? html`<span>C’est celui-ci?</span>${l.map((a) => html`<button type="button" data-a="notice-modele" data-v="${nomComplet(a)}">${nomComplet(a)}</button>`)}` : html``; };
const lire = (g: Garde) => html`<a class="bouton large lire-notice" href="#/notice/${g.id}">Lire le guide${g.nom ? ` : ${g.nom}` : ''}</a>`;
/** En haut de la fiche d'un appareil. */
export function blocNotices(a: Article): Brut {
  if (!aNotice(a.type)) return html``;
  const l = notices.de(a, offreDe(a));
  return html`<div class="pile" id="notices-article">${l.map(lire)}<button class="${l.length || !A_NOTICE.has(a.type) ? 'discret' : 'large'}" data-a="notice" data-v="${a.id}">${l.length ? 'Ajouter un autre guide' : A_NOTICE.has(a.type) ? 'Trouver le guide d’utilisation' : 'Garder son guide d’utilisation'}</button></div>`;
}
export function vueTrouver(a: Article, enLigne: boolean, voulue: (ap: Appareil, n: Notice) => boolean): Brut {
  const ap = offreDe(a), connu = appareilDe(a), l = ap ? notices.manquantes(ap) : [];
  return html`<h2>Guide d’utilisation</h2><p class="note">${a.nom}</p>${ap && l.length ? html`<p>Guide officiel${connu && connu.id !== 'meshcore' ? html` de <b>${nomComplet(connu)}</b>. Vérifie que c’est le modèle écrit sur l’appareil.` : ' de l’app MeshCore.'}</p>
    ${l.map((n) => html`<div class="notice-offre"><p>${n.nom ? html`<b>${n.nom}</b> ` : ''}${n.langue}, publié ${source(ap)}.</p>${n.note ? html`<p class="note">${n.note}</p>` : ''}${notices.disponible
      ? voulue(ap, n) ? html`<p class="note">Il se téléchargera dès qu’il y a du réseau.</p>` : html`<button class="principal large" data-a="notice-prendre" data-v="${a.id}" data-c="${ap.notices.indexOf(n)}">${enLigne ? 'Télécharger' : 'Télécharger au retour du réseau'}</button>`
      : html`<a class="bouton principal" href="${n.url}" target="_blank" rel="noopener">Ouvrir chez le fabricant</a>`}</div>`)}` : ap && connu ? html`<p>Tu as déjà le guide officiel.</p>` : ''}
    ${!connu ? html`<p>Je n’ai pas le guide officiel de ce modèle. Cherche-le : les modèles voisins se ressemblent, compare le nom exact.</p>` : ''}
    ${notices.disponible && enLigne ? html`<button class="large" data-a="notice-chercher" data-v="${a.id}">Chercher en ligne</button>` : ''}<button class="large" data-a="notice-fichier" data-v="${a.id}">J’ai déjà le PDF</button>`;
}
export function vueNotice(id?: string): Brut {
  const g = notices.liste.find((x) => x.id === id);
  if (!g) return html`${entete('Guide d’utilisation', true)}<p class="vide">Ce guide n’est plus sur ce téléphone.</p>`;
  return html`${entete(titreNotice(g), true)}${g.doute ? html`<p class="alerte">Le modèle n’est pas écrit dans ce document. Compare avec ton appareil avant de t’y fier.</p>` : ''}${g.note ? html`<p class="note">${g.note}</p>` : ''}
    <form id="notice-page">${g.fr ? html`<button type="button" data-a="notice-page" data-v="${g.fr}">Français</button>` : ''}<button type="button" data-a="notice-grand" aria-pressed="false">Agrandir</button><input name="n" inputmode="numeric" maxlength="3" required aria-label="Page" placeholder="Page"><button>Aller</button></form>
    <div id="notice" data-id="${g.id}" data-fr="${g.fr ?? ''}"><p class="note">Ouverture…</p></div>
    <p class="note">${[g.langue, mo(g.octets), hote(g.url)].filter(Boolean).join(', ')}</p><button class="discret" data-a="notice-effacer" data-v="${g.id}">Effacer ce guide</button>`;
}
export const titreNotice = (g: Garde) => { const a = APPAREILS.find((x) => x.id === g.appareil); return a ? `${nomComplet(a)}${g.nom ? `, ${g.nom.toLocaleLowerCase('fr').replace('meshcore', 'MeshCore')}` : ''}` : g.nom; };
/** Tous les guides gardés, dans la page des livres. */
export const listeNotices = () => (notices.liste.length ? html`<h2>Guides d’utilisation</h2><ul class="liste">${notices.liste.map((g) => html`<li><a class="ligne" href="#/notice/${g.id}"><span><b>${titreNotice(g)}</b><small>${mo(g.octets)}</small></span>${ico('suite')}</a></li>`)}</ul>` : '');
