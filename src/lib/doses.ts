import { enUnites, type Posologie } from './posologie';

/** Carnet de doses, gardé dans le coffre chiffré. L'app ne propose aucune dose : elle compte ce que la personne a écrit, d'après l'étiquette ou l'ordonnance. */
export interface Dose { id: string; a: string; nom: string; dose: string; /** Heures minimales entre deux prises. */ heures: number; /** Prises au plus en 24 heures. 0 : pas noté. */ max: number; prises: number[];
  /** Depuis la 0.52 : l'étiquette recopiée, et combien a été pris à chaque fois, dans le même ordre que `prises`. Le maximum se compte alors en pilules, pas en prises. */ poso?: Posologie; q?: number[] }
const H = 36e5, JOUR = 24 * H;
export const dernieres24 = (d: Dose, maintenant = Date.now()) => d.prises.filter((t) => maintenant - t < JOUR).length;
/** Ce qui a été pris dans les 24 heures avant `t`, en pilules. */
export const total24 = (d: Dose, t = Date.now()) => d.prises.reduce((s, x, i) => (x <= t && t - x < JOUR ? s + (d.q?.[i] ?? 0) : s), 0);
/** Combien l'étiquette dit de prendre maintenant : la première prise si rien n'a été pris depuis 24 heures. */
export const combien = (d: Dose, t = Date.now()) => (dernieres24(d, t) ? (d.poso?.suite ?? d.poso?.debut) : (d.poso?.debut ?? d.poso?.suite)) ?? 0;
/** Vrai si `n` de plus à `t` ferait passer un moment de 24 heures au-dessus du maximum. Une prise notée en retard compte aussi celles d'après. */
export const depasse = (d: Dose, n: number, t = Date.now()) => { const m = d.poso?.max; if (!m) return false; const x = prendre(d, t, n); return x.prises.some((y) => y >= t && y - t < JOUR && total24(x, y) > m + 1e-9); };
/** « 5 pilules en 24 heures, 8 au plus » */
export const dire24 = (d: Dose, t = Date.now()) => (d.poso ? `${enUnites(total24(d, t), d.poso.unite)} en 24 heures${d.poso.max ? `, ${enUnites(d.poso.max, d.poso.unite)} au plus` : ''}` : `${dernieres24(d, t)} en 24 heures`);
export const direMax = (d: Dose) => (d.poso?.max ? enUnites(d.poso.max, d.poso.unite) : String(d.max));
/** Premier moment où une prise de plus tient sous le maximum. 0 : maintenant. */
function libre(d: Dose, t: number): number {
  const { max, suite, debut } = d.poso!, n = suite ?? debut ?? 0; if (!max || total24(d, t) + n <= max + 1e-9) return 0;
  return d.prises.map((x) => x + JOUR).filter((x) => x > t).sort((a, b) => a - b).find((x) => total24(d, x) + n <= max + 1e-9) ?? 0;
}
/** Moment où la prochaine prise est permise. null : jamais prise, ou déjà permise. */
export function prochaine(d: Dose, maintenant = Date.now()): { quand: number; raison: 'intervalle' | 'max' } | null {
  const p = [...d.prises].sort((a, b) => a - b), der = p.at(-1); if (der === undefined) return null;
  const i = der + d.heures * H, m = d.poso ? libre(d, maintenant) : d.max && p.length >= d.max ? p[p.length - d.max] + JOUR : 0, quand = Math.max(i, m);
  return quand > maintenant ? { quand, raison: m > i ? 'max' : 'intervalle' } : null;
}
/** On garde 60 prises par médicament : assez pour montrer au médecin. */
export const prendre = (d: Dose, t = Date.now(), n = 0): Dose => {
  if (!d.poso) return { ...d, prises: [...d.prises, t].sort((a, b) => a - b).slice(-60) };
  const l = [...d.prises.map((x, i) => [x, d.q?.[i] ?? 0]), [t, n]].sort((a, b) => a[0] - b[0]).slice(-60);
  return { ...d, prises: l.map((x) => x[0]), q: l.map((x) => x[1]) };
};
export const oublier = (d: Dose): Dose => ({ ...d, prises: d.prises.slice(0, -1), ...(d.q ? { q: d.q.slice(0, -1) } : {}) });
/** Les prochains moments permis, sans dire de quoi ni pour qui : seul ça sort du coffre, pour l'avis. */
export const prochainesPermises = (l: Dose[], t = Date.now()) => [...new Set(l.flatMap((d) => prochaine(d, t)?.quand ?? []))].sort((a, b) => a - b);
