import type { Picto } from '../content/pictos';
import type { Ton } from '../content/menu';
import { rayonDe } from '../content/rayons';
import { aChoisir, aPrendre, depart, idDe, part, type Moyen, type Objet } from '../lib/depart';
import { endroit, inventaire, type Contenant } from '../lib/inventaire';
import { entete, html, nb, type Brut } from './html';
import { grille, picto } from './menu';

/** Partir : à pied ou en voiture, puis quoi prendre et où. Rien n'empêche de partir tout de suite. */
interface Lien { redessiner: () => void; aller: (h: string) => void; modeBugout: () => void; ouEst: (c: Contenant) => string }
let l: Lien;
export const brancherDepart = (x: Lien) => { l = x; };

const NOMS: Record<Moyen, [string, Picto]> = { pied: ['À pied', 'a-pied'], auto: ['En voiture', 'en-auto'] };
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
  if (!estMoyen(m)) return html`<h1 class="question">Tu pars comment?</h1><div class="situations depart">${(['pied', 'auto'] as const).map((x) => html`<a class="situation s-${x}" href="#/depart/${x}">${picto(NOMS[x][1])}<span><b>${NOMS[x][0]}</b><small>${compte(x)}</small></span></a>`)}</div>
    <button class="large" data-a="depart-partir">Je suis déjà en route</button>`;
  const nom = NOMS[m][0].toLocaleLowerCase('fr');
  if (quoi === 'choisir') {
    const x = aChoisir(m);
    return html`${entete(`Ce que j’apporte ${nom}`, true)}<p>Touche ce qui part avec toi. Ce qui est dans un sac choisi part avec le sac.</p>
      ${groupes(x, (o) => (o.sac ? 'Sacs' : rayonDe(o.a.type).nom)).map(([n, y]) => html`<h2>${n}</h2><div class="carreaux">${y.map((o) => carreau(o, 'depart-choisir', m, part(o, m)))}</div>`)}
      ${x.some((o) => o.sac) ? '' : html`<a class="bouton" href="#/sacs">Créer mes sacs</a>`}${x.some((o) => o.a) ? '' : html`<a class="bouton" href="#/inventaire">Noter ce que j’ai</a>`}`;
  }
  const x = aPrendre(m), pris = depart.pris(), n = x.filter((o) => pris.has(idDe(o))).length;
  return html`${entete(NOMS[m][0], true)}
    ${x.length ? html`<p class="note">${n === x.length ? 'Tout est pris.' : `${n} sur ${x.length}. Touche ce que tu as pris.`}</p>` : html`<p class="vide">Rien de choisi pour partir ${nom}.</p>`}
    ${m === 'auto' && x.some((o) => o.a?.type === 'essence') ? html`<p class="alerte">Essence : vide le bidon dans le réservoir avant de partir, moteur éteint. Jamais un bidon avec les passagers : ses vapeurs sont nocives et prennent feu.</p>` : ''}
    ${groupes(x, ou).map(([e, y]) => html`<h2>${e}</h2><div class="carreaux">${y.map((o) => carreau(o, 'depart-pris', m, pris.has(idDe(o))))}</div>`)}
    <div class="deux"><a class="bouton" href="#/depart/${m}/choisir">Changer la liste</a><a class="bouton" href="#/listes/bugout">Avant de sortir</a></div>
    <div class="partir"><button class="principal large" data-a="depart-partir">Partir maintenant</button></div>`;
}
/** Dans « Mes sacs » : préparer les deux listes d'avance. */
export const preparerDepart = () => html`<h2>Quand je pars</h2>${grille((['pied', 'auto'] as const).map((m) => ({ p: NOMS[m][1], n: NOMS[m][0], h: `#/depart/${m}/choisir`, info: compte(m) })), 'route')}`;
export const ACTIONS_DEPART: Record<string, (v: string, e: HTMLElement) => unknown> = {
  'depart-pris': (v) => { depart.prendre(v); l.redessiner(); },
  'depart-choisir': (v, e) => { depart.choisir(v, e.dataset.m as Moyen); l.redessiner(); },
  'depart-partir': () => { depart.partir(); l.modeBugout(); l.aller('#/bugout'); },
};
