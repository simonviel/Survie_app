import type { Picto } from '../content/pictos';
import type { Ton } from '../content/menu';
import { CATEGORIES, categorieDe, rayonDe } from '../content/rayons';
import { aChoisir, aPrendre, CASES, choisi, dansCase, depart, estCase, idDe, part, trouver, type Case, type Moyen, type Objet } from '../lib/depart';
import { endroit, inventaire, type Article, type Contenant } from '../lib/inventaire';
import { entete, html, nb, type Brut } from './html';
import { picto } from './menu';

/** Partir : à pied ou en voiture, puis quoi prendre et où. Rien n'empêche de partir tout de suite. */
interface Lien { redessiner: () => void; aller: (h: string) => void; modeBugout: () => void; ouEst: (c: Contenant) => string; feuille: (c: Brut) => void; fermer: () => void; info: (a: Article) => { t: string; alerte?: boolean }; detail: (a: Article) => Brut }
let l: Lien;
export const brancherDepart = (x: Lien) => { l = x; };

const NOMS: Record<Moyen, [string, Picto]> = { pied: ['À pied', 'a-pied'], auto: ['En voiture', 'en-auto'] };
const CASE: Record<Case, [string, Picto, string]> = {
  pied: ['À pied', 'a-pied', 'Ce que tu portes sur ton dos.'], auto: ['En voiture', 'en-auto', 'Tout ce qui monte dans la voiture, tes sacs compris.'], reste: ['Reste à la maison', 'a-la-maison', 'Touche une chose pour l’emporter.'],
};
/** Les trois cases, en haut de l'inventaire et de chaque case. */
export const cases = (ici?: Case) => html`<nav class="carreaux cases" aria-label="Ce que j’apporte">${CASES.map((c) => { const n = dansCase(c).length; return html`<a class="carreau s-${c}" href="#/depart/ranger/${c}" ${c === ici ? 'aria-current="page"' : ''}>${picto(CASE[c][1])}<b>${CASE[c][0]}</b><small>${n} ${n > 1 ? 'choses' : 'chose'}</small></a>`; })}</nav>`;
/** Les mêmes catégories que la roue de l'inventaire, dans le même ordre. */
const parSorte = (x: Objet[]) => [...(x.some((o) => o.sac) ? [['Sacs', x.filter((o) => o.sac)] as [string, Objet[]]] : []), ...CATEGORIES.map((c) => [c.nom, x.filter((o) => o.a && categorieDe(o.a.type) === c)] as [string, Objet[]]).filter((g) => g[1].length)];
/** Une chose en image : la toucher ouvre sa petite feuille. */
export const tuile = (o: Objet, avecEndroit = true, avecMarque = true) => { const i = image(o), n = o.a && l.info(o.a); return html`<button class="carreau ton-${i.ton}" data-a="depart-ou" data-v="${idDe(o)}">${avecMarque ? marque(o) : ''}${picto(i.p)}<b>${i.n}</b>${n && n.t ? html`<small class="${n.alerte ? 'manque' : ''}">${n.t}</small>` : ''}${avecEndroit ? html`<small>${o.sac ? l.ouEst(o.sac) || 'Endroit à noter' : inventaire.contenant(endroit(o.a))?.nom ?? ''}</small>` : ''}</button>`; };
export const tuilesChoses = (x: Article[]) => parSorte(x.map((a) => ({ a }))).map(([n, y]) => html`<h2>${n}</h2><div class="carreaux">${y.map((o) => tuile(o, false))}</div>`);
function vueRanger(c: Case): Brut {
  const x = dansCase(c);
  return html`${entete('Ce que j’apporte', true)}${cases(c)}<p class="note">${CASE[c][2]}</p>
    ${c === 'reste' ? '' : html`<a class="bouton principal" href="#/depart/${c}/choisir">Ajouter des choses ici</a>`}
    ${x.length ? parSorte(x).map(([n, y]) => html`<h2>${n}</h2><div class="carreaux">${y.map((o) => tuile(o, true, false))}</div>`) : html`<p class="vide">Rien ici.</p>`}`;
}
/** La marque à côté d'un sac ou d'une chose, là où elle est rangée. Rien si elle reste. */
export const marque = (o: Objet) => (o.a && inventaire.sacDe(endroit(o.a)) && !o.a.depart?.length ? '' : choisi(o).length ? html`<span class="apportes">${choisi(o).map((c) => html`<i class="apporte s-${c}" role="img" aria-label="${CASE[c][0]}">${picto(CASE[c][1])}</i>`)}</span>` : '');
/** Sur la page d'un sac : sa case, à changer d'un toucher. */
export const caseDuSac = (sac: Contenant) => { const c = choisi({ sac }); return html`<button class="large" data-a="depart-ou" data-v="c:${sac.id}">${(c.length ? c : (['reste'] as const)).map((x) => picto(CASE[x][1]))}En bugout : ${c.length ? c.map((x) => CASE[x][0].toLocaleLowerCase('fr')).join(' et ') : 'reste à la maison'}</button>`; };
/** Une chose touchée : où elle est rangée, et les trois cases. */
function feuilleOu(id: string) {
  const o = trouver(id); if (!o) { l.fermer(); return; }
  const dansSac = o.a && inventaire.sacDe(endroit(o.a));
  l.feuille(html`<h2 id="chose" data-v="${id}">${image(o).n}</h2>${o.a ? l.detail(o.a) : ''}<div class="reglage"><span>Rangé : ${ou(o)}</span>${o.a && inventaire.contenants.length > 1 ? html`<button data-a="deplacer" data-v="${o.a.id}">Déplacer</button>` : ''}</div>${dansSac ? html`<p class="note">Part avec ${dansSac.nom}.</p>` : ''}<div class="carreaux cases" ${dansSac ? 'hidden' : ''}>${CASES.map((c) => html`<button class="carreau s-${c} a-prendre" data-a="depart-mettre" data-v="${id}" data-c="${c}" aria-pressed="${estCase(o, c)}">${picto(CASE[c][1])}<b>${CASE[c][0]}</b></button>`)}</div>
    ${o.sac ? html`<a class="bouton large" href="#/inventaire/${o.sac.id}">Ouvrir le sac</a>` : html`<button class="large bouton-fiche" data-a="article" data-v="${o.a.id}">Ouvrir la fiche</button>`}`);
}
const estMoyen = (m?: string): m is Moyen => m === 'pied' || m === 'auto';
const image = (o: Objet): { p: Picto; ton: Ton; n: string } => {
  if (o.sac) return { p: 'sacs', ton: 'route', n: o.sac.nom };
  const r = rayonDe(o.a.type); return { p: r.l.find((x) => x[0] === o.a.type)?.[2] ?? r.p, ton: r.ton, n: o.a.nom };
};
const ou = (o: Objet) => (o.sac ? l.ouEst(o.sac) || 'Endroit à noter' : inventaire.chemin(endroit(o.a)));
/** Par endroit, pour ne pas descendre deux fois au sous-sol. */
function groupes<T>(x: T[], cle: (o: T) => string) { const m = new Map<string, T[]>(); for (const o of x) m.set(cle(o), [...(m.get(cle(o)) ?? []), o]); return [...m]; }
const compte = (m: Moyen) => { const n = aPrendre(m).length; return n ? `${n} ${n > 1 ? 'choses' : 'chose'} à prendre` : 'Rien de choisi'; };
const carreau = (o: Objet, a: string, m: Moyen, oui: boolean) => { const i = image(o); return html`<button class="carreau ton-${i.ton} a-prendre" data-a="${a}" data-v="${idDe(o)}" data-m="${m}" aria-pressed="${oui}">${picto(i.p)}<b>${i.n}</b>${o.a && o.a.qte > 1 ? html`<small>× ${nb(o.a.qte)}</small>` : ''}</button>`; };

export function vueDepart(m?: string, quoi?: string): Brut {
  if (m === 'ranger') return vueRanger(CASES.find((c) => c === quoi) ?? 'pied');
  if (!estMoyen(m)) return html`<h1 class="question">Tu pars comment?</h1><div class="situations depart">${(['pied', 'auto'] as const).map((x) => html`<a class="situation s-${x}" href="#/depart/${x}">${picto(NOMS[x][1])}<span><b>${NOMS[x][0]}</b><small>${compte(x)}</small></span></a>`)}</div>
    <button class="large" data-a="depart-partir">Je suis déjà en route</button>`;
  const nom = NOMS[m][0].toLocaleLowerCase('fr');
  if (quoi === 'choisir') {
    const x = aChoisir(m);
    return html`${entete(`Ce que j’apporte ${nom}`, true)}<p>Touche ce qui part avec toi. Ce qui est dans un sac choisi part avec le sac.</p>
      ${parSorte(x).map(([n, y]) => html`<h2>${n}</h2><div class="carreaux">${y.map((o) => carreau(o, 'depart-choisir', m, part(o, m)))}</div>`)}
      ${x.some((o) => o.sac) ? '' : html`<a class="bouton" href="#/sacs">Créer mes sacs</a>`}${x.some((o) => o.a) ? '' : html`<a class="bouton" href="#/inventaire">Noter ce que j’ai</a>`}`;
  }
  const x = aPrendre(m), pris = depart.pris(), n = x.filter((o) => pris.has(idDe(o))).length;
  return html`${entete(NOMS[m][0], true)}
    ${x.length ? html`<p class="note">${n === x.length ? 'Tout est pris.' : `${n} sur ${x.length}. Touche ce que tu as pris.`}</p>` : html`<p class="vide">Rien de choisi pour partir ${nom}.</p>`}
    ${m === 'auto' && x.some((o) => o.a?.type === 'essence') ? html`<p class="alerte">Essence : vide le bidon dans le réservoir avant de partir, moteur éteint. Jamais un bidon avec les passagers : ses vapeurs sont nocives et prennent feu.</p>` : ''}
    ${groupes(x, ou).map(([e, y]) => html`<h2>${e}</h2><div class="carreaux">${y.map((o) => carreau(o, 'depart-pris', m, pris.has(idDe(o))))}</div>`)}
    <div class="deux"><a class="bouton" href="#/depart/ranger/${m}">Changer la liste</a><a class="bouton" href="#/listes/bugout">Avant de sortir</a></div>
    <div class="partir"><button class="principal large" data-a="depart-partir">Partir maintenant</button></div>`;
}
/** La quantité vient de changer : la petite feuille le montre. */
export const majFeuilleOu = () => { const c = document.querySelector<HTMLElement>('#feuille:not([hidden]) #chose'); if (c) feuilleOu(c.dataset.v!); };
export const ACTIONS_DEPART: Record<string, (v: string, e: HTMLElement) => unknown> = {
  'depart-pris': (v) => { depart.prendre(v); l.redessiner(); },
  'depart-choisir': (v, e) => { depart.toucher(v, e.dataset.m as Moyen); l.redessiner(); },
  'depart-ou': (v) => feuilleOu(v),
  'depart-mettre': (v, e) => { depart.toucher(v, e.dataset.c as Case); l.redessiner(); majFeuilleOu(); },
  'depart-partir': () => { depart.partir(); l.modeBugout(); l.aller('#/bugout'); },
};
