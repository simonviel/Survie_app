import { endroit, inventaire, type Article, type Contenant } from './inventaire';
import { pref, setPref } from './prefs';

/** Partir : à pied ou en voiture, et ce qui part dans chaque cas. Choisi d'avance dans l'inventaire. */
export type Moyen = 'pied' | 'auto';
export const MOYENS: Moyen[] = ['pied', 'auto'];
export type Objet = { sac: Contenant; a?: undefined } | { a: Article; sac?: undefined };
interface Etat { /** Quand il est parti. */ parti?: number; /** Début des coches. */ t?: number; pris?: string[] }
const HEURE = 36e5;

/** À pied et en voiture se marquent séparément, et ensemble si on veut (demandé par Simon). Aucun des deux : ça reste. */
export type Case = Moyen | 'reste';
export const CASES: Case[] = ['pied', 'auto', 'reste'];
/** Toucher un bouton. Ce qu'on porte à pied, on l'aurait aussi dans la voiture : « À pied » allume les deux, et la voiture s'éteint à part. */
export const toucher = (c: Case, d: Moyen[] = []): Moyen[] => (c === 'reste' ? [] : d.includes(c) ? d.filter((x) => x !== c) : c === 'pied' ? ['pied', 'auto'] : MOYENS.filter((x) => x === c || d.includes(x)));
/** Sans choix fait, chaque sac rangé à la maison part des deux façons, et rien d'autre ne part. */
export const choisi = (o: Objet): Moyen[] => (o.sac ? o.sac.depart ?? (inventaire.auLoin(o.sac.id) ? [] : ['pied', 'auto']) : o.a.depart ?? []);
export const estCase = (o: Objet, c: Case) => (c === 'reste' ? !choisi(o).length : choisi(o).includes(c));
export const part = (o: Objet, m: Moyen) => estCase(o, m);
export const idDe = (o: Objet) => (o.sac ? `c:${o.sac.id}` : `a:${o.a.id}`);
/** Tout ce qu'on peut choisir : les sacs, puis les choses qui se transportent. */
export const choix = (): Objet[] => [...inventaire.grandsSacs().map((sac) => ({ sac })), ...inventaire.articles.filter((a) => a.qte > 0 && a.emporte !== 0).map((a) => ({ a }))];
/** Une chose rangée dans un sac qui part n'est pas nommée deux fois. */
const suit = (o: Objet, m: Moyen) => { const s = o.a && inventaire.sacDe(endroit(o.a)); return !!s && part({ sac: s }, m); };
export const aPrendre = (m: Moyen) => choix().filter((o) => part(o, m) && !suit(o, m));
export const aChoisir = (m: Moyen) => choix().filter((o) => !suit(o, m));
const fixes = (): Objet[] => inventaire.articles.filter((a) => a.qte > 0 && a.emporte === 0).map((a) => ({ a }));
/** Une chose peut être dans deux cases. Rangée dans un sac, elle suit le sac. */
export const dansCase = (c: Case): Objet[] => (c === 'reste' ? [...choix(), ...fixes()].filter((o) => estCase(o, 'reste') && !(o.a && inventaire.sacDe(endroit(o.a)))) : aPrendre(c));
export const trouver = (id: string): Objet | undefined => { const n = id.slice(2), a = inventaire.articles.find((x) => x.id === n), sac = inventaire.contenant(n); return id.startsWith('a:') ? a && { a } : sac && { sac }; };

/** Mettre une chose fixe dans une case qui part, c'est dire qu'elle se transporte. */
const garder = (o: Objet, depart: Moyen[]) => { if (o.sac) inventaire.garderContenant({ ...o.sac, depart }, o.sac.id); else inventaire.enregistrer({ ...o.a, depart, emporte: depart.length && !o.a.emporte ? undefined : o.a.emporte }, o.a.id); };
const lire = () => pref<Etat>('depart', {});
export const depart = {
  /** Parti depuis moins d'un jour : Bugout ouvre tout de suite l'écran de route. */
  enRoute: (maintenant = Date.now()) => { const p = lire().parti; return !!p && maintenant - p < 24 * HEURE && p <= maintenant; },
  partir: () => setPref('depart', { parti: Date.now() } satisfies Etat),
  /** Les coches d'un vieux départ ne reviennent pas. */
  pris: (maintenant = Date.now()) => { const e = lire(); return new Set(e.t && maintenant - e.t < 12 * HEURE ? e.pris : []); },
  prendre(id: string) {
    const s = depart.pris(), e = lire(); if (!s.delete(id)) s.add(id);
    setPref('depart', { ...e, t: s.size > 1 && e.t ? e.t : Date.now(), pris: [...s] } satisfies Etat);
  },
  toucher(id: string, c: Case) { const o = trouver(id); if (o) garder(o, toucher(c, choisi(o))); },
};
/** Jusqu'à la 0.67, « À pied » seul voulait dire les deux. */
export const lesDeux = <T extends { depart?: Moyen[] }>(x: T): T => (x.depart?.length === 1 && x.depart[0] === 'pied' ? { ...x, depart: ['pied', 'auto'] } : x);
if (!pref('departDeux', false)) {
  if (inventaire.articles.some((a) => lesDeux(a) !== a)) { inventaire.articles = inventaire.articles.map(lesDeux); setPref('inventaire', inventaire.articles); }
  if (inventaire.contenants.some((c) => lesDeux(c) !== c)) { inventaire.contenants = inventaire.contenants.map(lesDeux); setPref('contenants', inventaire.contenants); }
  setPref('departDeux', true);
}
