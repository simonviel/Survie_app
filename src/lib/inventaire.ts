import { ageDe, EAU_PAR_JOUR, famille, part, REPAS_PAR_JOUR, type Personne, type Special } from './famille';
import type { Pos } from './geo';
import { pref, setPref } from './prefs';

/** Ce que la maison consomme et vise. */
export interface Foyer { personnes: number; ages: number[]; jours: number; animaux: boolean; eauEnPlus: number; special: Special[] }
/** Ce qu'une maison devrait avoir. */
export interface Essentiel { id: string; nom: string; unite: string; besoin: (f: Foyer) => number; note?: string; si?: (f: Foyer) => boolean; /** Compte aussi dans la nourriture. */ repas?: boolean }
export interface Article { id: string; type: string; nom: string; qte: number; /** AAAA-MM-JJ */ expire?: string; /** Contenant où c'est rangé. Absent : à la maison. */ dans?: string;
  /** Nourriture : calories d'un emballage. Absent : noté en repas avant la 0.9. */ kcal?: number;
  /** Ce qui a été saisi, pour le corriger : calories, pour combien de grammes, grammes par emballage. */ etiquette?: { kcal: number; pour?: number; poids?: number };
  /** Demande de l'eau et une cuisson. */ cuire?: boolean }
/** Un sac ou un endroit où des choses sont rangées. */
export interface Contenant {
  id: string; genre: 'sac' | 'lieu'; nom: string;
  /** Sac : personne à qui il est. Vide : toute la famille. */ a?: string;
  /** Où il se trouve, en mots. */ ou?: string; pos?: Pos;
  /** Pas à la maison : ne compte pas dans ce qu'on peut tenir chez soi. */ loin?: boolean;
  /** Dernière vérification du contenu. */ verifie: number;
  /** Choses jugées inutiles dans ce sac. */ ignores?: string[];
}
export interface Reglages { personnes: number; jours: number; /** Essentiels que la personne a écartés. */ ignores: string[] }

/** L'eau ne diminue pas avec l'âge : 4 L chacun (Canada.ca), pour boire, cuisiner et se laver. */
export const eauParJour = (f: Foyer) => f.personnes * EAU_PAR_JOUR + f.eauEnPlus;
/** Un adulte peu actif ou modérément actif. Marcher dans le froid en demande davantage. */
export const KCAL_ADULTE = 2200;
export const KCAL_REPAS = KCAL_ADULTE / REPAS_PAR_JOUR;
export const kcalParJour = (f: Foyer) => KCAL_ADULTE * (f.ages.length ? f.ages.reduce((s, a) => s + part(a), 0) : f.personnes);
export const estNourriture = (type: string) => type === 'nourriture' || type.startsWith('repas-');
/** Ce qu'un article apporte, dans l'unité de son besoin : des calories pour la nourriture. */
export const apport = (a: Article) => (estNourriture(a.type) ? a.qte * (a.kcal ?? KCAL_REPAS) : a.qte);
/** Calories d'un emballage. L'étiquette les donne par portion : sans portion ni poids, le chiffre vaut pour l'emballage. */
export const kcalEmballage = (e: { kcal: number; pour?: number; poids?: number }) => Math.round(e.pour && e.poids ? (e.kcal / e.pour) * e.poids : e.kcal);

const un = () => 1, arrondi = (n: number) => Math.ceil(Math.round(n * 100) / 100);
const ESSENTIELS: Essentiel[] = [
  { id: 'eau', nom: 'Eau potable', unite: 'L', besoin: (f) => arrondi(eauParJour(f) * f.jours) },
  { id: 'nourriture', nom: 'Nourriture qui se garde', unite: 'kcal', besoin: (f) => arrondi(kcalParJour(f) * f.jours) },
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
  ...f.special.map((s): Essentiel => ({ id: s.id, nom: s.nom, unite: s.repas ? 'kcal' : s.unite, note: s.note, repas: !!s.repas, besoin: (x) => (s.repas ? arrondi(s.repas * KCAL_REPAS * x.jours) : s.unite === 'jours' ? Math.max(s.fixe!, x.jours) : s.fixe!) })),
  ...ESSENTIELS.filter((e) => !e.si || e.si(f)),
];

/** Ce qu'un sac d'évacuation devrait contenir. Québec.ca, trousse d'urgence, plus les listes de départ de l'app. */
export const JOURS_SAC = 3;
/** En marchant, seulement l'eau à boire : la moitié des 4 L de la maison. */
export const EAU_A_BOIRE = 2;
const DU_SAC: Essentiel[] = [
  { id: 'eau', nom: 'Eau potable', unite: 'L', besoin: (f) => (f.personnes * EAU_A_BOIRE + f.eauEnPlus) * JOURS_SAC, note: 'Pour boire seulement. Moins si tu connais l’eau sur ta route et que tu as un filtre' },
  { id: 'nourriture', nom: 'Nourriture qui se garde', unite: 'kcal', besoin: (f) => arrondi(kcalParJour(f) * JOURS_SAC), note: 'Sans cuisson' },
  ...ESSENTIELS.filter((e) => ['lait', 'couches'].includes(e.id)).map((e) => ({ ...e, besoin: (f: Foyer) => e.besoin({ ...f, jours: JOURS_SAC }) })),
  ...ESSENTIELS.filter((e) => ['traitement', 'soins', 'lampe', 'piles', 'batterie', 'feu', 'couverture'].includes(e.id)),
  ...ESSENTIELS.filter((e) => e.id === 'medicaments'),
  { id: 'vetements', nom: 'Vêtements chauds et bas de rechange', unite: '', besoin: (f) => f.personnes },
  { id: 'pluie', nom: 'Imperméable ou bâche', unite: '', besoin: un },
  { id: 'sifflet', nom: 'Sifflet', unite: '', besoin: un },
  { id: 'couteau', nom: 'Couteau ou outil multiple', unite: '', besoin: un },
  ...ESSENTIELS.filter((e) => ['argent', 'papiers'].includes(e.id)),
];
/** Ce qu'il faut dans un sac. `special` : besoins de santé de la personne, connus seulement quand le coffre est ouvert. */
export const essentielsSac = (f: Foyer, special: Special[] = []): Essentiel[] => [
  ...special.map((s): Essentiel => ({ id: s.id, nom: s.nom, unite: s.repas ? 'kcal' : s.unite, repas: !!s.repas, besoin: () => (s.repas ? arrondi(s.repas * KCAL_REPAS * JOURS_SAC) : s.fixe!), note: s.note })),
  ...DU_SAC.filter((e) => !e.si || e.si(f)),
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
export function bilan(articles: Article[], f: Foyer, ignores: string[] = [], maintenant = new Date(), liste = essentielsDe(f)): Bilan {
  const compte = (a: Article, type: string) => a.type === type || (type === 'nourriture' && a.type.startsWith('repas-'));
  const total = (type: string) => articles.filter((a) => compte(a, type) && !perime(a, maintenant)).reduce((s, a) => s + apport(a), 0);
  const lignes = liste.filter((e) => !ignores.includes(e.id)).map((e): Ligne => {
    const a = total(e.id), besoin = e.besoin(f);
    return { e, a, besoin, etat: a >= besoin - 1e-6 ? 'ok' : a > 0 ? 'partiel' : 'manque' };
  });
  return {
    lignes, manquants: lignes.filter((l) => l.etat !== 'ok'),
    eau: Math.floor(total('eau') / eauParJour(f)),
    nourriture: kcalParJour(f) ? Math.floor(total('nourriture') / kcalParJour(f) + 1e-6) : 0,
    bientot: articles.filter((a) => a.qte > 0 && a.expire && joursAvant(a.expire, maintenant) <= 60).sort((a, b) => a.expire!.localeCompare(b.expire!)),
  };
}

/** Jours tenus dehors avec les sacs seuls. L'eau compte pour boire seulement. */
export function tenirAvecSacs(articles: Article[], f: Foyer, maintenant = new Date()) {
  const b = bilan(articles, f, [], maintenant), eau = b.lignes.find((l) => l.e.id === 'eau')!.a;
  return { eau: Math.floor(eau / (f.personnes * EAU_A_BOIRE + f.eauEnPlus) + 1e-9), nourriture: b.nourriture, sansCuisson: bilan(articles.filter((a) => !a.cuire), f, [], maintenant).nourriture };
}

/** Vérifier un sac tous les 6 mois : piles, dates, vêtements de saison. */
export function prochaineVerif(c: Contenant): number { const d = new Date(c.verifie), j = d.getDate(); d.setMonth(d.getMonth() + 6); if (d.getDate() !== j) d.setDate(0); return d.getTime(); }

/** Déplace une quantité. Ce qui est pareil au même endroit se regroupe. */
export function deplacer(l: Article[], id: string, vers: string, qte: number, neuf = () => crypto.randomUUID() as string): Article[] {
  const a = l.find((x) => x.id === id);
  if (!a || endroit(a) === vers || qte <= 0) return l;
  const n = Math.min(qte, a.qte), jumeau = l.find((x) => endroit(x) === vers && x.type === a.type && x.nom === a.nom && x.expire === a.expire && x.kcal === a.kcal);
  const arrondir = (x: number) => Math.round(x * 100) / 100, reste = arrondir(a.qte - n);
  const r = reste > 0 ? l.map((x) => (x === a ? { ...a, qte: reste } : x)) : l.filter((x) => x !== a);
  return jumeau ? r.map((x) => (x === jumeau ? { ...x, qte: arrondir(x.qte + n) } : x)) : [...r, { ...a, id: reste > 0 ? neuf() : a.id, qte: n, dans: vers }];
}

/** « 1,5 » ou « 1.5 »; null si ce n'est pas une quantité. */
export function lireQuantite(t: string): number | null {
  const n = Number(t.trim().replace(',', '.'));
  return t.trim() && Number.isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : null;
}

export const MAISON = 'maison';
export const endroit = (a: Article) => a.dans ?? MAISON;
export const inventaire = {
  /** La maison existe toujours : ce qui était noté avant les sacs y est rangé. */
  contenants: pref<Contenant[]>('contenants', [{ id: MAISON, genre: 'lieu', nom: 'Maison', verifie: 0 }]),
  articles: pref<Article[]>('inventaire', []),
  reglages: pref<Reglages>('inventaireReglages', { personnes: 1, jours: 3, ignores: [] }),
  foyer(): Foyer {
    const r = inventaire.reglages, l = famille.personnes;
    return { personnes: l.length || r.personnes, ages: l.map((p) => ageDe(p)), jours: r.jours, animaux: famille.animaux, eauEnPlus: famille.special.eau, special: famille.special.liste };
  },
  essentiels: () => essentielsDe(inventaire.foyer()),
  essentiel: (id: string) => inventaire.essentiels().find((e) => e.id === id) ?? ESSENTIELS.find((e) => e.id === id) ?? DU_SAC.find((e) => e.id === id),
  /** Tout ce qu'on peut choisir en ajoutant un article. */
  types: () => { const l = inventaire.essentiels(); return [...l, ...DU_SAC.filter((d) => !l.some((e) => e.id === d.id) && !d.si)]; },
  contenant: (id: string) => inventaire.contenants.find((c) => c.id === id),
  sacs: () => inventaire.contenants.filter((c) => c.genre === 'sac'),
  lieux: () => inventaire.contenants.filter((c) => c.genre === 'lieu'),
  dans: (id: string) => inventaire.articles.filter((a) => endroit(a) === id),
  /** À la maison : tout ce qui n'est pas rangé au loin, sacs compris. */
  bilan: () => bilan(inventaire.articles.filter((a) => !inventaire.contenant(endroit(a))?.loin), inventaire.foyer(), inventaire.reglages.ignores),
  tenirAvecSacs: () => tenirAvecSacs(inventaire.articles.filter((a) => inventaire.contenant(endroit(a))?.genre === 'sac'), inventaire.foyer()),
  aRemplacer: () => bilan(inventaire.articles, inventaire.foyer()).bientot,
  aVerifier: (maintenant = Date.now()) => inventaire.sacs().filter((c) => prochaineVerif(c) <= maintenant),
  proprietaire: (c: Contenant): Personne | undefined => famille.personnes.find((p) => p.id === c.a),
  /** `special` : besoins de la personne, lus dans le coffre ouvert. */
  bilanSac(c: Contenant, special?: { eau: number; liste: Special[] }) {
    const p = inventaire.proprietaire(c), tous = inventaire.foyer();
    const f: Foyer = p ? { ...tous, personnes: 1, ages: [ageDe(p)], eauEnPlus: special?.eau ?? 0, special: special?.liste ?? [] } : { ...tous, special: special?.liste ?? [] };
    return bilan(inventaire.dans(c.id), f, c.ignores, undefined, essentielsSac(f, special?.liste));
  },
  garderContenant(c: Omit<Contenant, 'id'>, id?: string): string {
    const n = { ...c, id: id || crypto.randomUUID() };
    inventaire.contenants = id ? inventaire.contenants.map((x) => (x.id === id ? n : x)) : [...inventaire.contenants, n];
    setPref('contenants', inventaire.contenants);
    return n.id;
  },
  /** Le contenu n'est jamais perdu : il retourne à la maison. */
  effacerContenant(id: string) {
    if (id === MAISON) return;
    inventaire.articles = inventaire.articles.map((a) => (endroit(a) === id ? { ...a, dans: MAISON } : a));
    inventaire.contenants = inventaire.contenants.filter((c) => c.id !== id);
    setPref('inventaire', inventaire.articles); setPref('contenants', inventaire.contenants);
  },
  deplacer(id: string, vers: string, qte: number) { inventaire.articles = deplacer(inventaire.articles, id, vers, qte); setPref('inventaire', inventaire.articles); },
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
