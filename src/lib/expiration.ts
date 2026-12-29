import { estNourriture, joursAvant, type Article } from './inventaire';

/** Rappels avant qu'une chose expire (demandé par Simon) : une semaine, 3 jours et 1 jour avant, à 9 h. La nourriture a aussi un avis 30 jours avant, le temps de la manger. */
export const AVANT = [7, 3, 1], HEURE = 9;
export const avantDe = (type: string) => (estNourriture(type) ? [30, ...AVANT] : AVANT);
export interface AvisExpire { /** Moment de l'avis. */ quand: number; /** Ce qui expire : nom et date AAAA-MM-JJ. */ l: { n: string; j: string }[] }

const deux = (n: number) => String(n).padStart(2, '0');
export const enDate = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
/** Aujourd'hui plus tant de jours, au calendrier. */
export const dansJours = (n: number, maintenant = new Date()) => enDate(new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + n));

/** Un seul avis par jour, avec tout ce qui arrive à échéance. */
export function avisExpiration(articles: Article[], maintenant = new Date()): AvisExpire[] {
  const m = new Map<number, AvisExpire['l']>();
  for (const a of articles) {
    if (!a.expire || a.qte <= 0 || joursAvant(a.expire, maintenant) < 1) continue;
    const [an, mo, jo] = a.expire.split('-').map(Number);
    for (const s of avantDe(a.type)) {
      const quand = new Date(an, mo - 1, jo - s, HEURE).getTime();
      if (quand <= maintenant.getTime()) continue;
      const l = m.get(quand) ?? []; m.set(quand, l);
      if (!l.some((x) => x.n === a.nom && x.j === a.expire)) l.push({ n: a.nom, j: a.expire });
    }
  }
  return [...m].sort((x, y) => x[0] - y[0]).map(([quand, l]) => ({ quand, l: l.sort((x, y) => x.j.localeCompare(y.j)) }));
}
/** Remis à neuf aujourd'hui. */
export const renouveler = (a: Article, jours: number, maintenant = new Date()): Article => ({ ...a, duree: jours, expire: dansJours(jours, maintenant) });
