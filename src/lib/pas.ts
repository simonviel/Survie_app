import { distance, type Pos } from './geo';
import { MOYENS, type Moyen } from './mission';

/** Quand dire où je suis, en mission : d'après ce qu'il reste à faire, pas d'après l'horloge.
    3 km à pied : à 2 km, 1 km et 500 m du but, puis tous les 2 km plus loin. À vélo et en auto, les mêmes minutes entre deux envois, donc des endroits plus espacés. */
export function jalons(metres: number, moyen: Moyen = 'pied'): number[] {
  const k = MOYENS[moyen].kmh / 4, rond = k > 1 ? 100 : 10; return aPied(metres / k).map((x) => Math.round((x * k) / rond) * rond);
}
function aPied(metres: number): number[] {
  if (metres < 400) return [];
  if (metres < 1500) return [Math.round(metres / 2)];
  const l = [Math.min(500, metres / 6), Math.min(1000, metres / 3), Math.min(2000, (metres * 2) / 3)];
  while (l.at(-1)! + 2000 < metres - 500) l.push(l.at(-1)! + 2000);
  return l.reverse().map((x) => Math.round(x / 10) * 10);
}
/** Arrêté depuis tant : un silence ne doit pas ressembler à une marche. */
export const IMMOBILE = 20 * 6e4, RAYON = 60, SILENCE = 45 * 6e4, RENDU = 100;
/** Entre deux envois : cinq minutes, plus long à plusieurs, car chaque personne reçoit le sien. */
export const ecart = (gens: number) => Math.max(5, gens * 2) * 6e4;

export interface Suivi { moyen?: Moyen; /** Distance au départ. */ total: number; /** Reste, au dernier envoi. */ reste: number; envoi: number; /** Où et depuis quand je suis au même endroit. */ ancre: Pos & { t: number }; ditArret: boolean; rendu: boolean }
export const suivre = (pos: Pos, but: Pos, t: number, moyen: Moyen = 'pied'): Suivi => { const d = distance(pos, but); return { moyen, total: d, reste: d, envoi: t, ancre: { ...pos, t }, ditArret: false, rendu: d < RENDU }; };
export type Raison = 'jalon' | 'rendu' | 'arret' | 'silence';
/** À chaque position : le nouvel état, et pourquoi envoyer, s'il y a lieu. */
export function avancer(s: Suivi, pos: Pos, but: Pos, t: number, gens: number): { s: Suivi; raison: Raison | null; arret: number } {
  const d = distance(pos, but), bouge = distance(pos, s.ancre) > RAYON, n: Suivi = bouge ? { ...s, ancre: { ...pos, t }, ditArret: false } : { ...s }, arret = Math.floor((t - n.ancre.t) / 6e4);
  if (n.rendu) return { s: n, raison: null, arret };
  const partir = (raison: Raison) => ({ s: { ...n, reste: d, envoi: t, ditArret: n.ditArret || raison === 'arret', rendu: raison === 'rendu' }, raison, arret });
  // Rendu, ça part tout de suite : c'est la nouvelle que tout le monde attend.
  if (d < RENDU) return partir('rendu');
  if (t - s.envoi < ecart(gens)) return { s: n, raison: null, arret };
  if (jalons(s.total, s.moyen).some((j) => d <= j && s.reste > j)) return partir('jalon');
  if (!n.ditArret && t - n.ancre.t >= IMMOBILE) return partir('arret');
  return t - s.envoi >= SILENCE ? partir('silence') : { s: n, raison: null, arret };
}

export interface Position { pos: Pos; /** Quand le GPS l'a relevée. */ quand: number; arret: number }
/** L'arrivée d'après le progrès entre les deux dernières positions. Null si la personne n'avance pas, ou si on n'a qu'un point. */
export function arriveeEstimee(l: Position[], but: Pos): number | null {
  if (l.length < 2) return null;
  const [a, b] = l.slice(-2), da = distance(a.pos, but), db = distance(b.pos, but), dt = b.quand - a.quand;
  if (dt < 6e4 || b.arret || da - db < 50) return null;
  const t = b.quand + (db / (da - db)) * dt; return t - b.quand > 6 * 36e5 ? null : t;
}
