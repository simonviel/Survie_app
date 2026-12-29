import { distance } from './geo';
import { demiTour } from './marche';
import type { PointTrace } from './trace';

/** Ce qui oblige à revenir : le premier des trois l'emporte. */
export type Cause = 'noirceur' | 'retour' | 'batterie';
export interface Batterie { t: number; /** De 0 à 1. */ niveau: number }
export interface Limite { h: number; cause: Cause; /** L'heure où il faut être revenu, ou ce qui manque alors. */ fin: number }
export const MARGE = 30 * 6e4, RESERVE = 0.15;

/** L'heure où il ne restera que la réserve, à l'usage mesuré depuis le départ. Null avant 20 minutes ou 3 % : trop tôt pour dire. */
export function finBatterie(depart: Batterie | null, la: Batterie | null): number | null {
  if (!depart || !la || la.t - depart.t < 20 * 6e4 || depart.niveau - la.niveau < 0.03) return null;
  return la.t + ((la.niveau - RESERVE) / (depart.niveau - la.niveau)) * (la.t - depart.t);
}
/** Le temps de refaire le chemin, sans compter les arrêts : sous 1,5 km/h, on était arrêté. */
export function dureeRetour(l: PointTrace[], reste: number): number | null {
  let m = 0, t = 0;
  for (let i = 1; i < l.length; i++) { const d = distance({ lat: l[i - 1][1], lon: l[i - 1][2] }, { lat: l[i][1], lon: l[i][2] }); m += d; t += Math.min(l[i][0] - l[i - 1][0], (d / 0.42) * 1000); }
  return m < 100 ? null : (reste / m) * t;
}
/** En chemin, il faut garder autant de temps pour revenir que pour aller. Sur place, seulement la durée du retour, plus un cinquième. */
export function limiteTour(o: { depart: number; noir: number | null; retour: number | null; batterie: number | null; /** Durée du retour, une fois rendu. Null en chemin. */ duree: number | null }): Limite | null {
  const l: Limite[] = [], ajouter = (cause: Cause, fin: number | null, marge = 0) => { if (fin !== null) l.push({ cause, fin, h: o.duree === null ? demiTour(o.depart, fin, marge) : fin - marge - o.duree * 1.2 }); };
  // Parti à la noirceur : elle ne dit plus quand revenir.
  if (o.noir !== null && o.depart < o.noir - MARGE) ajouter('noirceur', o.noir, MARGE);
  ajouter('retour', o.retour); ajouter('batterie', o.batterie);
  return l.length ? l.reduce((a, b) => (b.h < a.h ? b : a)) : null;
}
/** Minutes à pied jusqu'à l'objectif, avec un tiers de plus que la ligne droite. */
export const minutesAPied = (metres: number) => Math.max(1, Math.round((metres * 1.33) / (4000 / 60)));
/** Parmi les boutons offerts, le premier qui suffit. */
export const choixEta = (minutes: number, l: number[]) => l.find((x) => x >= minutes) ?? l.at(-1)!;
