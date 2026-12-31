import { endroit, inventaire, type Article, type Contenant } from './inventaire';
import { pref, setPref } from './prefs';

/** Partir : à pied ou en voiture, et ce qui part dans chaque cas. Choisi d'avance dans l'inventaire. */
export type Moyen = 'pied' | 'auto';
export const MOYENS: Moyen[] = ['pied', 'auto'];
export type Objet = { sac: Contenant; a?: undefined } | { a: Article; sac?: undefined };
interface Etat { /** Quand il est parti. */ parti?: number; /** Début des coches. */ t?: number; pris?: string[] }
const HEURE = 36e5;

/** Sans choix fait, chaque sac rangé à la maison part, et rien d'autre. */
export const part = (o: Objet, m: Moyen) => (o.sac ? o.sac.depart?.includes(m) ?? !inventaire.auLoin(o.sac.id) : !!o.a.depart?.includes(m));
export const idDe = (o: Objet) => (o.sac ? `c:${o.sac.id}` : `a:${o.a.id}`);
/** Tout ce qu'on peut choisir : les sacs, puis les choses qui se transportent. */
export const choix = (): Objet[] => [...inventaire.grandsSacs().map((sac) => ({ sac })), ...inventaire.articles.filter((a) => a.qte > 0 && a.emporte !== 0).map((a) => ({ a }))];
/** Une chose rangée dans un sac qui part n'est pas nommée deux fois. */
const suit = (o: Objet, m: Moyen) => { const s = o.a && inventaire.sacDe(endroit(o.a)); return !!s && part({ sac: s }, m); };
export const aPrendre = (m: Moyen) => choix().filter((o) => part(o, m) && !suit(o, m));
export const aChoisir = (m: Moyen) => choix().filter((o) => !suit(o, m));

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
  choisir(id: string, m: Moyen) {
    const o = choix().find((x) => idDe(x) === id); if (!o) return;
    const l = MOYENS.filter((x) => (x === m ? !part(o, x) : part(o, x)));
    if (o.sac) inventaire.garderContenant({ ...o.sac, depart: l }, o.sac.id); else inventaire.enregistrer({ ...o.a, depart: l }, o.a.id);
  },
};
