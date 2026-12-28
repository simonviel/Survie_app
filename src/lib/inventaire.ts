import { pref, setPref } from './prefs';

/** Ce qu'une maison devrait avoir. Le besoin dépend du nombre de personnes et de jours visés. */
export interface Essentiel { id: string; nom: string; unite: string; besoin: (personnes: number, jours: number) => number; note?: string }
export interface Article { id: string; type: string; nom: string; qte: number; /** AAAA-MM-JJ */ expire?: string }
export interface Reglages { personnes: number; jours: number; /** Essentiels que la personne a écartés. */ ignores: string[] }

/** Canada.ca conseille 4 L par jour (boire, cuisiner, se laver); Québec.ca compte 2 L, seulement pour boire. */
export const EAU_PAR_JOUR = 4;
export const REPAS_PAR_JOUR = 3;

const un = () => 1, chacun = (p: number) => p;
export const ESSENTIELS: Essentiel[] = [
  { id: 'eau', nom: 'Eau potable', unite: 'L', besoin: (p, j) => p * j * EAU_PAR_JOUR, note: '4 L par personne par jour' },
  { id: 'nourriture', nom: 'Nourriture qui se garde', unite: 'repas', besoin: (p, j) => p * j * REPAS_PAR_JOUR, note: '3 repas par personne par jour' },
  { id: 'medicaments', nom: 'Médicaments essentiels', unite: 'jours', besoin: (_, j) => Math.max(14, j), note: 'Au moins 2 semaines d’avance' },
  { id: 'soins', nom: 'Trousse de premiers soins', unite: '', besoin: un },
  { id: 'traitement', nom: 'Filtre, pastilles ou eau de Javel pour traiter l’eau', unite: '', besoin: un },
  { id: 'lampe', nom: 'Lampe frontale ou de poche', unite: '', besoin: un },
  { id: 'piles', nom: 'Piles de rechange', unite: 'jeux', besoin: un },
  { id: 'radio', nom: 'Radio à piles ou à manivelle', unite: '', besoin: un },
  { id: 'batterie', nom: 'Pile externe et câbles pour le cell', unite: '', besoin: un },
  { id: 'feu', nom: 'Briquet ou allumettes', unite: '', besoin: un },
  { id: 'co', nom: 'Avertisseur de monoxyde de carbone à piles', unite: '', besoin: un },
  { id: 'ouvre-boite', nom: 'Ouvre-boîte manuel', unite: '', besoin: un },
  { id: 'couverture', nom: 'Couverture chaude ou sac de couchage', unite: '', besoin: chacun, note: '1 par personne' },
  { id: 'argent', nom: 'Argent comptant en petites coupures', unite: '', besoin: un },
  { id: 'papiers', nom: 'Copies des papiers importants', unite: '', besoin: un },
];
export const essentiel = (id: string) => ESSENTIELS.find((e) => e.id === id);

const MS_JOUR = 864e5;
/** Nombre de jours avant la date, compté en jours du calendrier local. Négatif si c'est passé. */
export function joursAvant(date: string, maintenant = new Date()): number {
  const [a, m, j] = date.split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())) / MS_JOUR);
}
export const perime = (a: Article, maintenant?: Date) => !!a.expire && joursAvant(a.expire, maintenant) < 0;

export interface Ligne { e: Essentiel; a: number; besoin: number; etat: 'ok' | 'partiel' | 'manque' }
export interface Bilan { lignes: Ligne[]; manquants: Ligne[]; eau: number; nourriture: number; bientot: Article[] }

/** Ce qui est périmé ne compte pas dans les réserves. */
export function bilan(articles: Article[], r: Reglages, maintenant = new Date()): Bilan {
  const total = (type: string) => articles.filter((a) => a.type === type && !perime(a, maintenant)).reduce((s, a) => s + a.qte, 0);
  const lignes = ESSENTIELS.filter((e) => !r.ignores.includes(e.id)).map((e): Ligne => {
    const a = total(e.id), besoin = e.besoin(r.personnes, r.jours);
    return { e, a, besoin, etat: a >= besoin ? 'ok' : a > 0 ? 'partiel' : 'manque' };
  });
  return {
    lignes, manquants: lignes.filter((l) => l.etat !== 'ok'),
    eau: Math.floor(total('eau') / (r.personnes * EAU_PAR_JOUR)),
    nourriture: Math.floor(total('nourriture') / (r.personnes * REPAS_PAR_JOUR)),
    bientot: articles.filter((a) => a.qte > 0 && a.expire && joursAvant(a.expire, maintenant) <= 60).sort((a, b) => a.expire!.localeCompare(b.expire!)),
  };
}

/** « 1,5 » ou « 1.5 »; null si ce n'est pas une quantité. */
export function lireQuantite(t: string): number | null {
  const n = Number(t.trim().replace(',', '.'));
  return t.trim() && Number.isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : null;
}

export const inventaire = {
  articles: pref<Article[]>('inventaire', []),
  reglages: pref<Reglages>('inventaireReglages', { personnes: 1, jours: 3, ignores: [] }),
  bilan: () => bilan(inventaire.articles, inventaire.reglages),
  enregistrer(a: Omit<Article, 'id'>, id?: string) {
    const n = { ...a, id: id || crypto.randomUUID() };
    inventaire.articles = id ? inventaire.articles.map((x) => (x.id === id ? n : x)) : [...inventaire.articles, n];
    setPref('inventaire', inventaire.articles);
  },
  changer(id: string, delta: number) {
    inventaire.articles = inventaire.articles.map((a) => (a.id === id ? { ...a, qte: Math.max(0, Math.round((a.qte + delta) * 100) / 100) } : a));
    setPref('inventaire', inventaire.articles);
  },
  effacer(id: string) { inventaire.articles = inventaire.articles.filter((a) => a.id !== id); setPref('inventaire', inventaire.articles); },
  regler(r: Partial<Reglages>) { inventaire.reglages = { ...inventaire.reglages, ...r }; setPref('inventaireReglages', inventaire.reglages); },
};
