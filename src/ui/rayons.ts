import { ALIMENTS } from '../content/aliments';
import { USAGES } from '../content/usages';
import { chose } from '../content/choses';
import { MATERIEL } from '../content/materiel';
import { AUSSI, PETITES } from '../content/petites';
import { CATEGORIES, GRANDS, imageDe, RAYONS, rayonDe, type Rayon } from '../content/rayons';
import { inventaire, type Bilan, type Ligne } from '../lib/inventaire';
import { mesureDe, totalDe } from '../lib/mesures';
import { motsDe, normaliser, presque } from '../lib/recherche';
import { html, ico, type Brut } from './html';

import { grille, picto } from './menu';

const nb = (n: number) => n.toLocaleString('fr-CA', { maximumFractionDigits: 1 });
const dispo = () => { const t = inventaire.types().map((e) => e.id); return RAYONS.filter((r) => !r.si || r.si.some((x) => t.includes(x))); };
type Chose = { type: string; nom: string; p: Rayon['p']; r: Rayon };
/** Ce qu'un groupe contient, besoins particuliers de la famille compris. */
function choses(r: Rayon, b?: Bilan): Chose[] {
  const connus = new Set([...PETITES.map((x) => x.id), ...RAYONS.flatMap((x) => x.l.map((y) => y[0]))]), autres = [...inventaire.essentiels(), ...(b?.lignes.map((l) => l.e) ?? [])].filter((e, i, t) => !connus.has(e.id) && rayonDe(e.id) === r && t.findIndex((x) => x.id === e.id) === i);
  return [...r.l.filter(([t]) => t !== 'animaux' || inventaire.foyer().animaux || inventaire.articles.some((a) => a.type === t)).map(([type, nom, p]) => ({ type, nom, p, r })), ...autres.map((e) => ({ type: e.id, nom: e.nom, p: r.p, r }))];
}
/** Moins courant : dans la recherche, et derrière « Plus de choses ». */
const petites = (r: Rayon): Chose[] => PETITES.filter((c) => c.groupe === r.id).map((c) => ({ type: c.id, nom: c.nom, p: c.p, r }));
const manque = (l: Ligne) => (l.etat === 'manque' && l.besoin === 1 ? 'Manque' : `${nb(l.a)} sur ${nb(l.besoin)}${l.e.unite ? ' ' + l.e.unite : ''}`);
function tuiles(l: Chose[], dans: string, b?: Bilan) {
  return grille(l.map((c) => {
    const m = b?.manquants.find((x) => x.e.id === c.type), ici = inventaire.dans(dans).filter((a) => a.type === c.type && a.qte > 0), la = totalDe(c.type, ici);
    return { p: c.p, n: c.nom, a: 'ajout-type', v: c.type, ton: c.r.ton, ...(m ? { info: manque(m), alerte: true } : la ? { info: la } : ici.length ? { info: 'Périmé', alerte: true } : {}) };
  }), 'outil');
}
/** Les cases d'un niveau : les groupes, ou une grande case à leur place. */
const cases = (dans?: string) => { const l = dispo().filter((r) => !dans || r.dans === dans); return dans ? l : [...new Map(l.map((r) => { const g = GRANDS.find((x) => x.id === r.dans) ?? r; return [g.id, g] as const; })).values()]; };
/** Tous les groupes, et ce qui manque dans chacun. `seulement` : ceux où il manque quelque chose. */
export const grilleRayons = (b?: Bilan, seulement = false, dans?: string): Brut => grille(cases(dans).map((r) => ({ r, n: b?.manquants.filter((l) => { const x = rayonDe(l.e.id); return x.id === r.id || x.dans === r.id; }).length ?? 0 })).filter((x) => x.n || !seulement)
  .map(({ r, n }) => ({ p: r.p, n: r.nom, a: 'ajout-rayon', v: r.id, ton: r.ton, ...(n ? { info: n > 1 ? `${n} manquent` : '1 manque', alerte: true } : {}) })), 'outil');

/** Les cases d'une catégorie qui servent à cette famille, et combien de choses y manquent. */
export const casesDe = (cat: string, b?: Bilan) => { const c = CATEGORIES.find((x) => x.id === cat)!; return cases().filter((r) => c.r.includes(r.id)).map((r) => ({ r, n: b?.manquants.filter((l) => { const x = rayonDe(l.e.id); return (x.dans ?? x.id) === r.id; }).length ?? 0 })); };

const accueil = (b?: Bilan) => html`${grilleRayons(b)}<button class="large" data-a="ajout-libre">Autre chose</button>`;

/** Ce qu'on tape : les choses des groupes, puis les aliments, puis le nom tel quel. */
export function trouverAjout(q: string, dans: string, b?: Bilan, changer = false): Brut {
  const mots = motsDe(q); if (!mots.length) return accueil(b);
  const a = (t: string) => { const s = ' ' + normaliser(t); return mots.every((m) => s.includes(' ' + m)); };
  const dit = (c: Chose) => `${c.nom} ${inventaire.essentiel(c.type)?.nom ?? ''} ${chose(c.type)?.mots ?? ''} ${AUSSI[c.type] ?? ''}${c.r.dans ? ` ${c.r.nom} ${c.r.mots}` : ''}`, toutes = RAYONS.flatMap((r) => [...choses(r, b), ...petites(r)]).filter((c) => !changer || c.type !== 'nourriture');
  // D'abord ce qui porte ce nom, puis ce qu'une marque ou un autre mot désigne.
  const rang = (c: Chose) => { const n = motsDe(c.nom); return mots.reduce((t, m) => t + (n.includes(m) ? 3 : n.some((x) => x.startsWith(m)) ? 1 : 0), +n[0].startsWith(mots[0])); };
  const justes = toutes.filter((c) => { const inv = chose(c.type) ? undefined : MATERIEL.find((m) => c.type === `mat-${m.id}` || m.types?.includes(c.type))?.inv; return a(dit(c)) || !!inv?.test(normaliser(q)); }).sort((x, y) => rang(y) - rang(x));
  const f = changer ? [] : ALIMENTS.filter((x) => a(`${x.nom} ${x.mots}`)).slice(0, 5);
  // Rien de juste : peut-être une faute de frappe.
  const l = justes.length || f.length ? justes : toutes.filter((c) => { const w = normaliser(dit(c)).split(' '); return mots.every((m) => w.some((x) => x.startsWith(m) || presque(m, x))); });
  return html`${l.length ? tuiles(l.slice(0, 9), dans, b) : ''}${f.length ? html`<ul class="liste">${f.map((x) => html`<li><button class="ligne" data-a="ajout-aliment" data-v="${x.id}"><span>${x.nom}<small>Nourriture</small></span></button></li>`)}</ul>` : ''}
    <button class="large" data-a="ajout-libre">Ajouter « ${q.trim()} »</button>`;
}
export function vueAjout(rayon: string, dans: string, b?: Bilan, changer = false): Brut {
  const g = GRANDS.find((x) => x.id === rayon), r = RAYONS.find((x) => x.id === rayon);
  if (g) return html`<div class="rayon-tete"><button class="rond" data-a="ajout" aria-label="Tous les groupes">${ico('retour')}</button><h2>${g.nom} : pour quoi?</h2></div>${grilleRayons(b, false, g.id)}`;
  if (r) return html`<div class="rayon-tete"><button class="rond" data-a="${r.dans ? 'ajout-retour' : 'ajout'}" data-v="${r.dans ?? ''}" aria-label="Retour">${ico('retour')}</button><h2>${r.nom}</h2></div>${tuiles(choses(r, b).filter((c) => !changer || c.type !== 'nourriture'), dans, b)}${petites(r).length ? html`<button class="large" data-a="ajout-rayon" data-v="${r.id}+">Plus de choses</button>` : ''}<button class="large" data-a="ajout-libre" data-v="autre-${r.id}">Autre chose dans ce groupe</button>`;
  const plus = rayon.endsWith('+') && RAYONS.find((x) => x.id === rayon.slice(0, -1));
  if (plus) return html`<div class="rayon-tete"><button class="rond" data-a="ajout-rayon" data-v="${plus.id}" aria-label="Retour">${ico('retour')}</button><h2>${plus.nom}</h2></div>${tuiles(petites(plus), dans, b)}<button class="large" data-a="ajout-libre" data-v="autre-${plus.id}">Autre chose dans ce groupe</button>`;
  const ou = inventaire.contenants.length > 1 ? inventaire.contenant(dans)?.nom : '';
  return html`<h2>${changer ? 'C’est quoi?' : ou ? `Ajouter : ${ou}` : 'Ajouter'}</h2><input id="cherche-ajout" type="search" placeholder="Advil, riz, lampe" aria-label="Chercher quoi ajouter" autocomplete="off"><div id="rayons">${accueil(b)}</div>`;
}
/** L'image et le nom de ce qui est choisi, avec de quoi changer. */
export function choisi(type: string): Brut {
  const r = rayonDe(type), n = inventaire.essentiel(type), enJours = !!mesureDe(type).parJour, u = USAGES[type];
  return html`<input type="hidden" name="type" value="${type}"><button type="button" class="choisi" data-a="ajout-changer">${type ? html`<i class="ton-${r.ton}">${picto(imageDe(type))}</i>` : ''}<span><b>${n?.nom ?? 'Autre chose'}</b>${n?.unite && !enJours ? html`<small>Compté en ${n.unite === 'L' ? 'litres' : n.unite}</small>` : ''}</span><small>Changer</small></button>${u ? html`<div class="usage"><p><b>Sert à</b>${u.sert}</p>${u.pas ? html`<p class="pas"><b>Pas pour</b>${u.pas}</p>` : ''}<small>D’après : ${u.source}</small></div>` : ''}`;
}
