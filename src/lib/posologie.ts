import { chose } from '../content/choses';
import type { Article } from './inventaire';

/** Ce que l'étiquette dit de prendre, recopié par la personne (demandé par Simon : « 2 pilules, puis 1 aux x heures »). L'app ne propose et ne vérifie aucune dose. Jamais pour qui : l'inventaire n'est pas chiffré. */
export interface Posologie { unite: Unite; /** Première prise, si elle diffère. */ debut?: number; /** Chaque prise ensuite. */ suite?: number; /** Heures au moins entre deux prises. */ heures?: number; /** Au plus en 24 heures, dans la même unité. */ max?: number; note?: string }
export const UNITES = ['pilule', 'ml', 'bouffée', 'goutte', 'dose'] as const;
export type Unite = (typeof UNITES)[number];
const AUTRES = new Set(['medicaments', 'x-rhume', 'x-pompe', 'mat-aspirine', 'autre-douleur', 'autre-ventre', 'autre-medicaments']);
/** Les choses qui ont une posologie. `med…` : médicaments écrits dans « Ma famille ». */
export const aPosologie = (type: string) => AUTRES.has(type) || !!chose(type)?.pilules || type.startsWith('med');
export const uniteDe = (type: string): Unite => (type === 'x-rhume' ? 'ml' : type === 'x-pompe' ? 'bouffée' : 'pilule');

const nb = (n: number) => n.toLocaleString('fr-CA', { maximumFractionDigits: 2 }).replace(/[\u00a0\u202f]/g, '\u00a0');
export const enUnites = (n: number, u: Unite) => `${nb(n)}\u00a0${u}${n >= 2 && u !== 'ml' ? 's' : ''}`;
/** « 2 pilules, puis 1 » */
export const direPrise = (p: Posologie) => { const { debut: d, suite: s, unite: u } = p; return d && s && d !== s ? `${enUnites(d, u)}, puis ${nb(s)}` : d || s ? enUnites((s ?? d)!, u) : ''; };
/** « 2 pilules, puis 1, au moins 4 h entre deux prises, 8 pilules au plus en 24 h. Après chaque selle molle » */
export const direPosologie = (p: Posologie) => [[direPrise(p), p.heures ? `au moins ${nb(p.heures)}\u00a0h entre deux prises` : '', p.max ? `${enUnites(p.max, p.unite)} au plus en 24\u00a0h` : ''].filter(Boolean).join(', ').replace(/^./, (c) => c.toLocaleUpperCase('fr')), p.note ?? ''].filter(Boolean).join('. ');
/** Le carnet compte des prises, l'étiquette des pilules. Même dose à chaque fois : une division. Première dose plus forte : on ne devine pas, null. */
export const prisesParJour = (p: Posologie) => { const s = p.suite ?? p.debut; return p.max && s && (!p.debut || p.debut === s) ? Math.floor(p.max / s) || null : null; };

/** Lit le formulaire. Une chaîne : ce qui ne va pas. undefined : rien d'écrit. */
export function lirePosologie(d: Record<string, string>, lire: (t: string) => number | null | undefined): Posologie | string | undefined {
  const r: Partial<Posologie> = {};
  for (const [c, nom] of [['debut', 'la première prise'], ['suite', 'les prises suivantes'], ['heures', 'les heures'], ['max', 'le maximum']] as const) {
    const t = (d['poso-' + c] ?? '').trim(); if (!t) continue;
    const n = lire(t); if (!n || !(n > 0) || n > 1000) return `Posologie : écris ${nom} avec un seul chiffre, par exemple 4.`;
    r[c] = n;
  }
  const note = (d['poso-note'] ?? '').trim().slice(0, 160); if (note) r.note = note;
  if (!Object.keys(r).length) return undefined;
  if (r.max && Math.max(r.debut ?? 0, r.suite ?? 0) > r.max) return 'Posologie : le maximum en 24 heures est plus petit qu’une prise. Relis l’étiquette.';
  return { unite: UNITES.find((u) => u === d['poso-unite']) ?? 'pilule', ...r };
}
/** Médicaments de l'inventaire dont la posologie peut servir au carnet, sans doublon. */
export const avecPosologie = (l: Article[]) => l.filter((a, i) => a.posologie && aPosologie(a.type) && l.findIndex((b) => b.posologie && b.nom === a.nom && JSON.stringify(b.posologie) === JSON.stringify(a.posologie)) === i);
