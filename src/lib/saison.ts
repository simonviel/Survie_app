import type { Meteo } from './meteo';

/** Ce que le temps dehors rend probable. Sert à l'ordre des urgences, jamais à en cacher une. */
export type Saison = 'froid' | 'doux' | 'chaud';
const FRAIS_MS = 12 * 3600e3;

/** La température du dernier relevé si elle a moins de 12 h, sinon le mois (Québec). */
export function saison(quand: Date, m: Pick<Meteo, 'temp' | 'recu'> | null = null): Saison {
  const age = m ? quand.getTime() - m.recu : Infinity;
  if (m?.temp !== undefined && age >= 0 && age < FRAIS_MS) return m.temp >= 25 ? 'chaud' : m.temp <= 5 ? 'froid' : 'doux';
  const mois = quand.getMonth() + 1;
  return mois >= 11 || mois <= 3 ? 'froid' : mois >= 6 && mois <= 8 ? 'chaud' : 'doux';
}
