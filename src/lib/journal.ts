import { apport, eauParJour, enVolume, endroit, estNourriture, inventaire, JOURS_CONGELE, joursAvant, kcalParJour, perime, type Article, type Contenant, type Foyer } from './inventaire';
import { pref, setPref } from './prefs';
import { HEURES_JOUR, systeme } from './systeme';

/**
 * Journal de panne : chaque jour, l'app propose quoi prendre, et la personne corrige avant d'enlever de l'inventaire.
 * Rien ne baisse tout seul : entre deux notes, l'app affiche une estimation.
 */
const MS_JOUR = 864e5;
/** Jours du calendrier entre deux moments : minuit compte, pas l'heure. */
const jourDe = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / MS_JOUR; };
export interface Pris { id: string; nom: string; qte: number; /** Tel que noté, avec son unité. */ texte: string }
export interface Journee { t: number; jours: number; pris: Pris[] }
export interface Journal { debut: number; notes: Journee[] }

/** Jours à noter, celui d'aujourd'hui compris. 0 : c'est fait. */
export function joursANoter(debut: number, notes: Journee[], maintenant = Date.now()): number {
  const der = notes.at(-1);
  return Math.max(0, jourDe(maintenant) - (der ? jourDe(der.t) : jourDe(debut) - 1));
}
export const numeroJour = (debut: number, maintenant = Date.now()) => Math.max(1, jourDe(maintenant) - jourDe(debut) + 1);

export type Raison = 'congele' | 'date' | 'fixe' | 'reste' | 'sac';
export interface Proposition { a: Article; /** Dans l'unité montrée : litres pour l'eau, emballages pour la nourriture. */ n: number; raison: Raison }
/** Ce qui se gâte d'abord, puis ce qui ne peut pas partir, puis le reste. Les sacs en dernier : ils servent si on doit partir. */
export function rang(a: Article, maintenant: Date, c?: Contenant): Raison {
  if (c?.genre === 'sac') return 'sac';
  if (a.gel) return 'congele';
  if (a.expire && joursAvant(a.expire, maintenant) <= 60) return 'date';
  return a.emporte === 0 ? 'fixe' : 'reste';
}
const ORDRE: Raison[] = ['congele', 'date', 'fixe', 'reste', 'sac'];
/** Le congelé tient 2 jours, et plus longtemps si la génératrice a de l'essence. */
export const congeleBon = (debut: number, courant: number, maintenant: number) => maintenant - debut < (JOURS_CONGELE + courant) * MS_JOUR;

/** Quoi prendre pour tant de jours. */
export function proposer(articles: Article[], f: Foyer, jours: number, debut: number, maintenant = Date.now(), sac: (a: Article) => Contenant | undefined = () => undefined) {
  const d = new Date(maintenant), bons = articles.filter((a) => a.qte > 0 && !perime(a, d)), s = systeme(articles, f, d);
  const gelOk = congeleBon(debut, s.courant.jours, maintenant), peutCuire = s.feu.bois || s.feu.gaz + s.feu.naphta + s.feu.essence > 0;
  const trier = (l: Article[]) => l.map((a) => ({ a, raison: rang(a, d, sac(a)) })).sort((x, y) => ORDRE.indexOf(x.raison) - ORDRE.indexOf(y.raison) || (x.a.expire ?? '9').localeCompare(y.a.expire ?? '9'));
  const prendre = (l: Article[], besoin: number, entier: boolean): Proposition[] => {
    const r: Proposition[] = [];
    for (const { a, raison } of trier(l)) {
      if (besoin <= 1e-6) break;
      const un = apport(a) / a.qte; if (!(un > 0)) continue;
      // Une boîte ouverte se mange au complet; un gros sac se prend par portion.
      const n = Math.min(a.qte, entier && un < besoin ? Math.ceil(besoin / un - 1e-6) : besoin / un), arrondi = Math.min(a.qte, Math.ceil(n * 100 - 1e-6) / 100);
      r.push({ a, n: enVolume(a.type) ? Math.round(n * (a.format ?? 1) * 10) / 10 : arrondi, raison }); besoin -= n * un;
    }
    return r;
  };
  const eau = (u: string) => bons.filter((a) => a.type === 'eau' && (a.eau ?? 'boire') === u), litres = eauParJour(f) * jours;
  const prete = prendre(eau('boire'), litres, false), eue = prete.reduce((t, p) => t + p.n, 0);
  const manger = bons.filter((a) => estNourriture(a.type) && (!a.gel || gelOk) && (!a.cuire || peutCuire));
  return {
    eau: [...prete, ...(litres - eue > 0.05 ? prendre(eau('traiter'), litres - eue, false) : [])],
    nourriture: prendre(manger, kcalParJour(f) * jours, true),
    /** Congelé qui a dépassé son temps : à trier, pas à manger d'office. */
    aTrier: gelOk ? [] : bons.filter((a) => a.gel),
    /** Réserves qu'on ne sait pas deviner : à noter si on s'en est servi. */
    autres: bons.filter((a) => a.type === 'propane' || a.type === 'essence' || a.type === 'x-naphta' || (a.type === 'traitement' && a.traite)),
    essence: s.courant.generatrice ? HEURES_JOUR : 0,
  };
}

/** Ce que la personne a noté devient une baisse, jamais plus que ce qu'il y a. */
export function baisser(articles: Article[], saisie: Record<string, number>, texte: (a: Article, n: number) => string): { articles: Article[]; pris: Pris[] } {
  const pris: Pris[] = [];
  const l = articles.map((a) => {
    const n = saisie[a.id]; if (!n || n <= 0) return a;
    const unites = Math.min(a.qte, enVolume(a.type) ? n / (a.format ?? 1) : a.type === 'traitement' && a.traite ? n / a.traite : n), qte = Math.round((a.qte - unites) * 1e4) / 1e4;
    pris.push({ id: a.id, nom: a.nom, qte: a.qte - qte, texte: texte(a, n) });
    return { ...a, qte };
  });
  return { articles: l, pris };
}
export const remettre = (articles: Article[], pris: Pris[]) => articles.map((a) => { const p = pris.filter((x) => x.id === a.id).reduce((s, x) => s + x.qte, 0); return p ? { ...a, qte: Math.round((a.qte + p) * 1e4) / 1e4 } : a; });

export const journal = {
  /** Une nouvelle panne commence un nouveau journal. */
  lire(debut: number): Journal { const j = pref<Journal | null>('journal', null); return j && Math.abs(j.debut - debut) < 60_000 ? j : { debut, notes: [] }; },
  dernier: () => pref<Journal | null>('journal', null),
  aNoter: (debut: number) => joursANoter(debut, journal.lire(debut).notes),
  proposer(debut: number) {
    const loin = (a: Article) => inventaire.contenant(endroit(a));
    return proposer(inventaire.articles.filter((a) => !inventaire.auLoin(endroit(a))), inventaire.foyer(), Math.max(1, journal.aNoter(debut)), debut, Date.now(), loin);
  },
  noter(debut: number, saisie: Record<string, number>, texte: (a: Article, n: number) => string) {
    const j = journal.lire(debut), r = baisser(inventaire.articles, saisie, texte);
    inventaire.articles = r.articles; setPref('inventaire', r.articles);
    setPref('journal', { ...j, notes: [...j.notes, { t: Date.now(), jours: journal.aNoter(debut), pris: r.pris }].slice(-120) });
  },
  annuler(debut: number) {
    const j = journal.lire(debut), n = j.notes.at(-1); if (!n) return;
    inventaire.articles = remettre(inventaire.articles, n.pris); setPref('inventaire', inventaire.articles);
    setPref('journal', { ...j, notes: j.notes.slice(0, -1) });
  },
  /** Jours qui restent : l'inventaire moins les jours complets pas encore notés. */
  reste(debut: number) {
    const b = inventaire.bilan(), n = Math.max(0, journal.aNoter(debut) - 1);
    return { eau: Math.max(0, b.eau - n), nourriture: Math.max(0, b.nourriture - n), estime: n };
  },
};
