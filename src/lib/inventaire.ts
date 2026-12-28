import { ageDe, EAU_PAR_JOUR, famille, part, REPAS_PAR_JOUR, type Special } from './famille';
import { pref, setPref } from './prefs';

/** Ce que la maison consomme et vise. */
export interface Foyer { personnes: number; ages: number[]; jours: number; animaux: boolean; eauEnPlus: number; special: Special[] }
/** Ce qu'une maison devrait avoir. */
export interface Essentiel { id: string; nom: string; unite: string; besoin: (f: Foyer) => number; note?: string; si?: (f: Foyer) => boolean; /** Compte aussi dans la nourriture. */ repas?: boolean }
export interface Article { id: string; type: string; nom: string; qte: number; /** AAAA-MM-JJ */ expire?: string }
export interface Reglages { personnes: number; jours: number; /** Essentiels que la personne a écartés. */ ignores: string[] }

/** L'eau ne diminue pas avec l'âge : 4 L chacun (Canada.ca), pour boire, cuisiner et se laver. */
export const eauParJour = (f: Foyer) => f.personnes * EAU_PAR_JOUR + f.eauEnPlus;
/** En repas d'adulte. */
export const repasParJour = (f: Foyer) => REPAS_PAR_JOUR * (f.ages.length ? f.ages.reduce((s, a) => s + part(a), 0) : f.personnes);

const un = () => 1, arrondi = (n: number) => Math.ceil(Math.round(n * 100) / 100);
const ESSENTIELS: Essentiel[] = [
  { id: 'eau', nom: 'Eau potable', unite: 'L', besoin: (f) => arrondi(eauParJour(f) * f.jours) },
  { id: 'nourriture', nom: 'Nourriture qui se garde', unite: 'repas', besoin: (f) => arrondi(repasParJour(f) * f.jours) },
  { id: 'lait', nom: 'Lait maternisé prêt à servir', unite: 'jours', si: (f) => f.ages.some((a) => a < 1), besoin: (f) => f.jours * f.ages.filter((a) => a < 1).length },
  { id: 'couches', nom: 'Couches et lingettes', unite: 'jours', si: (f) => f.ages.some((a) => a < 3), besoin: (f) => f.jours * f.ages.filter((a) => a < 3).length },
  { id: 'animaux', nom: 'Nourriture pour les animaux', unite: 'jours', si: (f) => f.animaux, besoin: (f) => f.jours },
  { id: 'medicaments', nom: 'Médicaments essentiels', unite: 'jours', si: (f) => !f.special.some((s) => s.id.startsWith('med')), besoin: (f) => Math.max(14, f.jours), note: 'Au moins 2 semaines d’avance' },
  { id: 'soins', nom: 'Trousse de premiers soins', unite: '', besoin: un },
  { id: 'traitement', nom: 'Filtre, pastilles ou eau de Javel pour traiter l’eau', unite: '', besoin: un },
  { id: 'lampe', nom: 'Lampe frontale ou de poche', unite: '', besoin: un },
  { id: 'piles', nom: 'Piles de rechange', unite: 'jeux', besoin: un },
  { id: 'radio', nom: 'Radio à piles ou à manivelle', unite: '', besoin: un },
  { id: 'batterie', nom: 'Pile externe et câbles pour le cell', unite: '', besoin: un },
  { id: 'feu', nom: 'Briquet ou allumettes', unite: '', besoin: un },
  { id: 'co', nom: 'Avertisseur de monoxyde de carbone à piles', unite: '', besoin: un },
  { id: 'ouvre-boite', nom: 'Ouvre-boîte manuel', unite: '', besoin: un },
  { id: 'couverture', nom: 'Couverture chaude ou sac de couchage', unite: '', besoin: (f) => f.personnes, note: '1 par personne' },
  { id: 'argent', nom: 'Argent comptant en petites coupures', unite: '', besoin: un },
  { id: 'papiers', nom: 'Copies des papiers importants', unite: '', besoin: un },
];
/** La liste qui vaut pour cette maison, besoins particuliers compris. */
export const essentielsDe = (f: Foyer): Essentiel[] => [
  ...f.special.map((s): Essentiel => ({ id: s.id, nom: s.nom, unite: s.unite, note: s.note, repas: !!s.repas, besoin: (x) => (s.repas ? arrondi(s.repas * x.jours) : s.unite === 'jours' ? Math.max(s.fixe!, x.jours) : s.fixe!) })),
  ...ESSENTIELS.filter((e) => !e.si || e.si(f)),
];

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
export function bilan(articles: Article[], f: Foyer, ignores: string[] = [], maintenant = new Date()): Bilan {
  const liste = essentielsDe(f), compte = (a: Article, type: string) => a.type === type || (type === 'nourriture' && a.type.startsWith('repas-'));
  const total = (type: string) => articles.filter((a) => compte(a, type) && !perime(a, maintenant)).reduce((s, a) => s + a.qte, 0);
  const lignes = liste.filter((e) => !ignores.includes(e.id)).map((e): Ligne => {
    const a = total(e.id), besoin = e.besoin(f);
    return { e, a, besoin, etat: a >= besoin ? 'ok' : a > 0 ? 'partiel' : 'manque' };
  });
  return {
    lignes, manquants: lignes.filter((l) => l.etat !== 'ok'),
    eau: Math.floor(total('eau') / eauParJour(f)),
    nourriture: repasParJour(f) ? Math.floor(total('nourriture') / repasParJour(f) + 1e-9) : 0,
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
  foyer(): Foyer {
    const r = inventaire.reglages, l = famille.personnes;
    return { personnes: l.length || r.personnes, ages: l.map((p) => ageDe(p)), jours: r.jours, animaux: famille.animaux, eauEnPlus: famille.special.eau, special: famille.special.liste };
  },
  essentiels: () => essentielsDe(inventaire.foyer()),
  essentiel: (id: string) => inventaire.essentiels().find((e) => e.id === id) ?? ESSENTIELS.find((e) => e.id === id),
  bilan: () => bilan(inventaire.articles, inventaire.foyer(), inventaire.reglages.ignores),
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
