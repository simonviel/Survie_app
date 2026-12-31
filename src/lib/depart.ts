import { endroit, inventaire, type Article, type Contenant } from './inventaire';
import { pref, setPref } from './prefs';

/** Partir : à pied ou en voiture, et ce qui part dans chaque cas. Choisi d'avance dans l'inventaire. */
export type Moyen = 'pied' | 'auto';
export const MOYENS: Moyen[] = ['pied', 'auto'];
export type Objet = { sac: Contenant; a?: undefined } | { a: Article; sac?: undefined };
interface Etat { /** Quand il est parti. */ parti?: number; /** Début des coches. */ t?: number; pris?: string[] }
const HEURE = 36e5;

/** Trois cases. Ce qui part à pied part aussi en voiture; le reste reste. */
export type Case = Moyen | 'reste';
export const CASES: Case[] = ['pied', 'auto', 'reste'];
export const caseDe = (d?: Moyen[]): Case => (d?.includes('pied') ? 'pied' : d?.includes('auto') ? 'auto' : 'reste');
/** `auto` est gardé sous `pied` : enlevée du sac à dos, la chose retourne dans la voiture. */
export const enCase = (c: Case, d?: Moyen[]): Moyen[] => (c === 'reste' ? [] : c === 'auto' ? ['auto'] : d?.includes('auto') ? ['pied', 'auto'] : ['pied']);
/** Sans choix fait, chaque sac rangé à la maison part à pied, et rien d'autre ne part. */
const choisi = (o: Objet): Moyen[] => (o.sac ? o.sac.depart ?? (inventaire.auLoin(o.sac.id) ? [] : ['pied', 'auto']) : o.a.depart ?? []);
export const caseObjet = (o: Objet) => caseDe(choisi(o));
export const part = (o: Objet, m: Moyen) => (m === 'pied' ? caseObjet(o) === 'pied' : caseObjet(o) !== 'reste');
export const idDe = (o: Objet) => (o.sac ? `c:${o.sac.id}` : `a:${o.a.id}`);
/** Tout ce qu'on peut choisir : les sacs, puis les choses qui se transportent. */
export const choix = (): Objet[] => [...inventaire.grandsSacs().map((sac) => ({ sac })), ...inventaire.articles.filter((a) => a.qte > 0 && a.emporte !== 0).map((a) => ({ a }))];
/** Une chose rangée dans un sac qui part n'est pas nommée deux fois. */
const suit = (o: Objet, m: Moyen) => { const s = o.a && inventaire.sacDe(endroit(o.a)); return !!s && part({ sac: s }, m); };
export const aPrendre = (m: Moyen) => choix().filter((o) => part(o, m) && !suit(o, m));
/** Ce qui part à pied vient déjà en voiture : pas à choisir une deuxième fois. */
export const aChoisir = (m: Moyen) => choix().filter((o) => !suit(o, m) && !(m === 'auto' && caseObjet(o) === 'pied'));
const fixes = (): Objet[] => inventaire.articles.filter((a) => a.qte > 0 && a.emporte === 0).map((a) => ({ a }));
/** Chaque chose dans une seule case. Rangée dans un sac, elle suit le sac, sauf si elle part de plus de façons que lui. */
export const dansCase = (c: Case): Objet[] => (c === 'reste' ? [...choix(), ...fixes()].filter((o) => caseObjet(o) === 'reste' && !(o.a && inventaire.sacDe(endroit(o.a)))) : aPrendre(c).filter((o) => caseObjet(o) === c));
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
  choisir(id: string, m: Moyen) {
    const o = trouver(id); if (!o) return;
    garder(o, !part(o, m) ? enCase(m, choisi(o)) : m === 'pied' ? choisi(o).filter((x) => x === 'auto') : []);
  },
  mettre(id: string, c: Case) { const o = trouver(id); if (o) garder(o, enCase(c, choisi(o))); },
};
