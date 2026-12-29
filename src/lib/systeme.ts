/**
 * Les réserves dépendent les unes des autres : l'eau à traiter demande des pastilles ou du feu, la nourriture sèche demande du gaz,
 * le congelé demande une génératrice et de l'essence. Ce module calcule ce qui est vraiment utilisable, et ce qui aiderait le plus.
 */
import { apport, cuisson, eauParJour, estNourriture, JOURS_CONGELE, kcalParJour, perime, type Article, type Foyer } from './inventaire';

/** Grammes de gaz dans une bonbonne dont la taille n'est pas notée : la petite verte. */
export const GAZ_PETITE = 465;
/** Faire bouillir 1 L et le garder une minute à gros bouillons, dehors par temps doux. */
export const GAZ_LITRE = 21;
/** Le froid et le vent font au moins doubler la dépense. */
export const FACTEUR_FROID = 2;
/** De quoi garder un congélateur et un frigo froids en ouvrant peu. */
export const HEURES_JOUR = 4;
/** Eau de Javel : 4 gouttes (0,2 ml) par litre d'eau trouble ou froide, donc 5 000 L par litre. Prudent : l'eau claire en demande la moitié. */
export const LITRES_PAR_JAVEL = 5000;
/** Consommation d'une génératrice non précisée, en litres à l'heure. */
export const CONSO = 2;

export type Genre = 'pastilles' | 'filtre' | 'javel';
/** Litres traités par boîte, filtre ou bouteille. */
export const traiteParUnite = (g: Genre, contenu: number, litres = 1) => (g === 'pastilles' ? contenu * litres : g === 'javel' ? contenu * LITRES_PAR_JAVEL : contenu);

export interface Options { froid?: boolean; /** Litres consommés par jour. Absent : 4 L par personne. */ eauJour?: number; /** Jours déjà passés sans courant : le congelé a fondu d'autant. */ ecoule?: number }
export interface Systeme {
  eau: { jours: number; prete: number; aTraiter: number; /** Traités sans feu. */ traites: number; bouillis: number; /** Rien pour les rendre potables. */ perdus: number; capacite: number };
  nourriture: { jours: number; kcal: number; /** Kcal sèches qui restent crues, faute de gaz. */ crues: number; joursCrus: number };
  feu: { gaz: number; bois: boolean; besoin: number; joursCuisson: number };
  courant: { heures: number; jours: number; litres: number; generatrice: boolean };
  /** À préciser pour un calcul juste. */ flous: Article[];
}
const somme = (l: Article[], f: (a: Article) => number) => l.reduce((s, a) => s + f(a), 0);

export function systeme(articles: Article[], f: Foyer, maintenant = new Date(), o: Options = {}): Systeme {
  const l = articles.filter((a) => a.qte > 0 && !perime(a, maintenant)), de = (t: string) => l.filter((a) => a.type === t);
  const froid = o.froid ? FACTEUR_FROID : 1, eauJour = o.eauJour ?? eauParJour(f), kcalJour = kcalParJour(f), bois = de('bois').length > 0;
  let gaz = somme(de('propane'), (a) => a.qte * (a.gaz ?? GAZ_PETITE));
  const gazTotal = gaz, eau = (u: string) => somme(de('eau').filter((a) => (a.eau ?? 'boire') === u), apport);
  // L'eau d'abord : pastilles et filtre, puis le feu, seulement ce qu'il faut pour l'objectif.
  const prete = eau('boire'), aTraiter = eau('traiter'), capacite = somme(de('traitement'), (a) => a.qte * (a.traite ?? 0)), traites = Math.min(aTraiter, capacite);
  let bouillis = 0;
  const bouillir = (litres: number) => { const n = Math.max(0, bois ? litres : Math.min(litres, gaz / (GAZ_LITRE * froid))); bouillis += n; if (!bois) gaz -= n * GAZ_LITRE * froid; };
  bouillir(Math.min(aTraiter - traites, Math.max(0, f.jours * eauJour - prete - traites)));
  // Ensuite la cuisson pour l'objectif, puis le reste de l'eau, puis le reste de la nourriture.
  const mange = l.filter((a) => estNourriture(a.type)), secs = mange.filter((a) => a.cuire && !a.gel), sec = somme(secs, apport);
  const tout = cuisson(secs, { ...f, jours: Infinity }, maintenant), parKcal = tout && sec ? (tout.gaz * froid) / sec : 0;
  let cuites = 0;
  const cuire = (k: number) => { const n = Math.max(0, bois ? k : Math.min(k, parKcal ? gaz / parKcal : 0)); cuites += n; if (!bois) gaz -= n * parKcal; };
  const pretes = somme(mange.filter((a) => !a.gel && !a.cuire), apport);
  cuire(Math.min(sec, Math.max(0, f.jours * kcalJour - pretes)));
  bouillir(aTraiter - traites - bouillis);
  cuire(sec - cuites);
  const generatrices = de('generatrice'), litres = somme(de('essence'), apport), conso = generatrices.length ? Math.min(...generatrices.map((a) => a.conso ?? CONSO)) : 0;
  const heures = conso ? litres / conso : 0, jours = heures / HEURES_JOUR;
  const gele = Math.min(somme(mange.filter((a) => a.gel), apport), kcalJour * Math.max(0, JOURS_CONGELE + jours - (o.ecoule ?? 0)));
  const kcal = pretes + cuites + gele, j = (n: number, d: number) => (d ? Math.floor(n / d + 1e-6) : 0);
  return {
    eau: { jours: j(prete + traites + bouillis, eauJour), prete, aTraiter, traites, bouillis, perdus: Math.max(0, aTraiter - traites - bouillis), capacite },
    nourriture: { jours: j(kcal, kcalJour), kcal, crues: sec - cuites, joursCrus: j(sec - cuites, kcalJour) },
    feu: { gaz: gazTotal, bois, besoin: sec * parKcal, joursCuisson: kcalJour ? cuites / kcalJour : 0 },
    courant: { heures, jours, litres, generatrice: generatrices.length > 0 },
    flous: [...de('traitement').filter((a) => a.traite === undefined), ...de('propane').filter((a) => a.gaz === undefined), ...(litres || mange.some((a) => a.gel) ? generatrices.filter((a) => a.conso === undefined) : [])],
  };
}

export interface Conseil { nom: string; type: string; /** Jours gagnés, jusqu'à l'objectif. */ eau: number; nourriture: number }
type Ajout = [nom: string, a: Partial<Article>];
const AJOUTS: Ajout[] = [
  ['50 pastilles de 1 L', { type: 'traitement', traite: 50 }], ['Un filtre bon pour 1 000 L', { type: 'traitement', traite: 1000 }], ['Une cruche d’eau de 18,9 L', { type: 'eau', format: 18.9 }],
  ['Une petite bonbonne de gaz de 465 g', { type: 'propane', gaz: 465 }], ['Une bonbonne de BBQ de 9 kg', { type: 'propane', gaz: 9000 }], ['Un bidon d’essence de 20 L', { type: 'essence', format: 20 }],
  ['1 kg de beurre d’arachide', { type: 'nourriture', kcal: 5890 }], ['2 kg de riz blanc', { type: 'nourriture', nom: 'Riz blanc, sec', kcal: 7300, cuire: true, etiquette: { kcal: 365, pour: 100, poids: 2000 } }],
];
/** Chaque achat est essayé dans le calcul complet : le gain tient compte de tout le reste. Le maillon faible d'abord. */
export function conseils(articles: Article[], f: Foyer, maintenant = new Date(), o: Options = {}): Conseil[] {
  const jours = (l: Article[]) => { const s = systeme(l, f, maintenant, o); return { eau: (s.eau.prete + s.eau.traites + s.eau.bouillis) / (o.eauJour ?? eauParJour(f)), nourriture: kcalParJour(f) ? s.nourriture.kcal / kcalParJour(f) : 0 }; };
  const a = jours(articles), faibles = (['eau', 'nourriture'] as const).filter((p) => a[p] < f.jours).sort((x, y) => a[x] - a[y]);
  const l = AJOUTS.map(([nom, x]): Conseil => {
    const b = jours([...articles, { id: '+', nom, qte: 1, type: '', ...x } as Article]), gain = (p: 'eau' | 'nourriture') => Math.max(0, Math.min(b[p], f.jours) - Math.min(a[p], f.jours));
    return { nom, type: x.type!, eau: gain('eau'), nourriture: gain('nourriture') };
  });
  // Trois pour le maillon faible, puis deux pour l'autre; un produit utile aux deux n'apparaît qu'une fois.
  return [...new Set(faibles.flatMap((p, i) => l.filter((c) => c[p] >= 0.25).sort((x, y) => y[p] - x[p]).slice(0, i ? 2 : 3)))];
}
