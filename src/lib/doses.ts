/** Carnet de doses, gardé dans le coffre chiffré. L'app ne propose aucune dose : elle compte ce que la personne a écrit, d'après l'étiquette ou l'ordonnance. */
export interface Dose { id: string; a: string; nom: string; dose: string; /** Heures minimales entre deux prises. */ heures: number; /** Prises au plus en 24 heures. 0 : pas noté. */ max: number; prises: number[] }
const H = 36e5, JOUR = 24 * H;
export const dernieres24 = (d: Dose, maintenant = Date.now()) => d.prises.filter((t) => maintenant - t < JOUR).length;
/** Moment où la prochaine prise est permise. null : jamais prise, ou déjà permise. */
export function prochaine(d: Dose, maintenant = Date.now()): { quand: number; raison: 'intervalle' | 'max' } | null {
  const p = [...d.prises].sort((a, b) => a - b), der = p.at(-1); if (der === undefined) return null;
  const i = der + d.heures * H, m = d.max && p.length >= d.max ? p[p.length - d.max] + JOUR : 0, quand = Math.max(i, m);
  return quand > maintenant ? { quand, raison: m > i ? 'max' : 'intervalle' } : null;
}
/** On garde 60 prises par médicament : assez pour montrer au médecin. */
export const prendre = (d: Dose, t = Date.now()): Dose => ({ ...d, prises: [...d.prises, t].sort((a, b) => a - b).slice(-60) });
export const oublier = (d: Dose): Dose => ({ ...d, prises: d.prises.slice(0, -1) });
