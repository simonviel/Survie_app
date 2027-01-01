import { CHOSES } from '../content/choses';
import type { Posologie } from './posologie';
import { RAYONS } from '../content/rayons';
import { PETITES } from '../content/petites';
import { normaliser } from './recherche';
import { ageDe, EAU_PAR_JOUR, famille, part, REPAS_PAR_JOUR, type Personne, type Special } from './famille';
import { COUSSINET, SERINGUE, STERI, SURVIE, MATERIEL } from '../content/materiel';
import type { Pos } from './geo';
import { meteo } from './meteo';
import { pref, setPref } from './prefs';
import { saison } from './saison';
import { conseils, systeme } from './systeme';

/** Ce que la maison consomme et vise. */
export interface Foyer { personnes: number; ages: number[]; jours: number; animaux: boolean; eauEnPlus: number; special: Special[] }
/** Ce qu'une maison devrait avoir. */
export interface Essentiel { id: string; nom: string; unite: string; besoin: (f: Foyer) => number; note?: string; si?: (f: Foyer) => boolean; /** Compte aussi dans la nourriture. */ repas?: boolean }
export interface Article { id: string; type: string; nom: string; qte: number; /** AAAA-MM-JJ */ expire?: string; /** Bon pendant tant de jours. « Renouvelé » repart de là. */ duree?: number; /** Contenant où c'est rangé. Absent : à la maison. */ dans?: string;
  /** Nourriture : calories d'un emballage. Absent : noté en repas avant la 0.9. */ kcal?: number;
  /** Ce qui a été saisi, pour le corriger : calories, pour combien de grammes, grammes par emballage. */ etiquette?: { kcal: number; pour?: number; poids?: number };
  /** Demande de l'eau et une cuisson. */ cuire?: boolean;
  /** Eau, essence : litres dans chaque contenant. Absent : la quantité est déjà en litres. */ format?: number;
  /** Volume tel que saisi, pour le corriger. */ volume?: { n: number; unite: UniteVolume };
  /** À quoi sert cette eau. Absent : prête à boire. */ eau?: UsageEau;
  /** Combien on peut en emporter en auto. Absent : tout. 0 : reste à la maison (chauffe-eau, baril). */ emporte?: number;
  /** Traitement de l'eau : litres traités par boîte, filtre ou bouteille, et ce qui a été saisi. */ traite?: number; traitement?: { genre: 'pastilles' | 'filtre' | 'javel'; contenu: number; litres?: number };
  /** Propane, butane : grammes de gaz par bonbonne. */ gaz?: number;
  /** Réchaud : ce qu'il brûle, dit par Simon. Absent : d'après le modèle, et à préciser. */ brule?: Carburant[];
  /** Génératrice : litres d'essence à l'heure. */ conso?: number;
  /** Argent comptant : dollars en tout. */ montant?: number;
  /** Format, pour les piles. */ sorte?: string;
  /** Longueur, capacité ou volume de chacun : l'unité vient de la sorte de chose (mesures.ts). */ taille?: number;
  /** Compté en jours : combien il en part par jour. */ parJour?: number;
  /** Médicament : ce que dit l'étiquette, recopié. */ posologie?: Posologie;
  /** Choisi d'avance pour partir (depart.ts). */ depart?: ('pied' | 'auto')[];
  /** Au congélateur : perdu après 2 jours de panne. */ gel?: boolean }
export type UsageEau = 'boire' | 'traiter' | 'laver';
export type UniteVolume = 'L' | 'gal' | 'galUS';
/** Au Québec, un chauffe-eau de « 40 gallons » contient 182 L : ce sont des gallons impériaux. */
export const LITRES: Record<UniteVolume, number> = { L: 1, gal: 4.54609, galUS: 3.785412 };
export const enLitres = (v: { n: number; unite: UniteVolume }) => Math.round(v.n * LITRES[v.unite] * 100) / 100;
/** Un sac ou un endroit où des choses sont rangées. */
export interface Contenant {
  id: string; genre: 'sac' | 'lieu'; nom: string;
  /** Sac : personne à qui il est. Vide : toute la famille. */ a?: string;
  /** Où il se trouve, en mots. */ ou?: string; pos?: Pos;
  /** Rangé dans cet autre contenant : une trousse dans un sac, un sac dans l'auto. Il en suit l'endroit et la personne. */ dedans?: string;
  /** Pas à la maison : ne compte pas dans ce qu'on peut tenir chez soi. */ loin?: boolean;
  /** Dernière vérification du contenu. */ verifie: number;
  /** Choses jugées inutiles dans ce sac. */ ignores?: string[];
  /** Part à pied, en voiture. Absent : un sac à la maison part toujours. */ depart?: ('pied' | 'auto')[];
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
export const apport = (a: Article) => (estNourriture(a.type) ? a.qte * (a.kcal ?? KCAL_REPAS) : a.qte * (a.format ?? 1));
/** Ce qui se compte en contenants de tant de litres. */
export const enVolume = (type: string) => type === 'eau' || type === 'essence' || type === 'x-naphta';
/** Le nom par défaut est « Essence ou diesel » : ce n'est du diesel que si c'est écrit seul. */
export const estDiesel = (a: Pick<Article, 'nom'>) => /diesel/i.test(a.nom) && !/essence/i.test(a.nom);
export type Carburant = 'gaz' | 'naphta' | 'essence';
export const CARBURANTS: [Carburant, string][] = [['gaz', 'Propane, cartouche'], ['naphta', 'Naphta'], ['essence', 'Essence d’auto']];
/** D'après les fiches de MSR : le WhisperLite ordinaire ne brûle que le naphta, l'International et l'Universal prennent aussi l'essence. */
export function carburantsDe(nom: string): Carburant[] | undefined {
  const n = normaliser(nom);
  if (/whisper ?lite/.test(n)) return /univers/.test(n) ? ['gaz', 'naphta', 'essence'] : /inter/.test(n) ? ['naphta', 'essence'] : ['naphta'];
  return /\bxgk|dragon ?fly|dual fuel/.test(n) ? ['naphta', 'essence'] : /jet ?boil|pocket ?rocket|wind ?burner|butane|propane|\bbbq|barbecue/.test(n) ? ['gaz'] : undefined;
}
/** Poids en kilos, quand on le connaît. L'eau pèse 1 kg par litre, l'essence environ 0,75. */
export const poids = (a: Article): number | null => (a.type === 'eau' ? apport(a) : a.type === 'essence' || a.type === 'x-naphta' ? apport(a) * 0.75 : a.gaz ? (a.qte * a.gaz) / 1000 : a.etiquette?.poids ? (a.qte * a.etiquette.poids) / 1000 : null);
/** Un seul contenant trop lourd pour être porté : proposé comme fixe. */
export const TROP_LOURD_KG = 25;
/** Un congélateur plein garde le froid environ 48 h (Santé Canada). */
export const JOURS_CONGELE = 2;
/** La part qu'on peut mettre dans l'auto : rien de fixe, rien de congelé, rien de périmé. */
export const emportables = (l: Article[]): Article[] => l.filter((a) => !a.gel).map((a) => ({ ...a, qte: Math.min(a.qte, a.emporte ?? a.qte) })).filter((a) => a.qte > 0);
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
  { id: 'piles', nom: 'Piles de rechange', unite: 'piles', besoin: un },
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

/** Utile à noter, sans être un manque si on n'en a pas. */
const DIVERS: Essentiel[] = ([['essence', 'Essence ou diesel', 'L'], ['propane', 'Propane ou butane', 'bonbonnes'], ['bois', 'Bois de chauffage', 'cordes'], ['generatrice', 'Génératrice', ''], ['rechaud', 'Réchaud ou poêle de camping', ''], ['abri', 'Tente ou bâche', ''], ['outils', 'Outils', '']] as const).map(([id, nom, unite]) => ({ id, nom, unite, besoin: () => 0 }));

/** Le matériel que les guides nomment, en types fixes : la fiche le retrouve à coup sûr. */
const DES_GUIDES: Essentiel[] = MATERIEL.filter((m) => !m.connu).map((m) => ({ id: `mat-${m.id}`, nom: m.nom, unite: '', besoin: () => 0 }));

const DES_GROUPES: Essentiel[] = [...CHOSES, { id: 'mat-fievre', nom: 'Fièvre, douleur' }, ...RAYONS.map((r) => ({ id: 'autre-' + r.id, nom: `Autre chose : ${r.nom}` })), { id: 'autre-pharmacie', nom: 'Autre chose : Pharmacie' }].map(({ id, nom }) => ({ id, nom, unite: '', besoin: () => 0 }));

const MS_JOUR = 864e5;
/** Nombre de jours avant la date, compté en jours du calendrier local. Négatif si c'est passé. */
export function joursAvant(date: string, maintenant = new Date()): number {
  const [a, m, j] = date.split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())) / MS_JOUR);
}
export const perime = (a: Article, maintenant?: Date) => !!a.expire && joursAvant(a.expire, maintenant) < 0;

/** À remplacer : 60 jours avant, mais dans le dernier quart pour ce qui dure peu. Un bidon d'essence neuf n'est pas déjà à remplacer. */
export const bientotPerime = (a: Article, maintenant?: Date) => !!a.expire && joursAvant(a.expire, maintenant) <= (a.duree ? Math.min(60, Math.max(7, Math.round(a.duree / 4))) : 60);

export interface Ligne { e: Essentiel; a: number; besoin: number; etat: 'ok' | 'partiel' | 'manque' }
export interface Bilan { lignes: Ligne[]; manquants: Ligne[]; eau: number; nourriture: number; bientot: Article[];
  /** Litres à traiter avant de boire, et litres pour laver ou la toilette : pas dans les jours d'eau. */ aTraiter: number; laver: number }

/** Ce qui est périmé ne compte pas dans les réserves. */
export function bilan(articles: Article[], f: Foyer, ignores: string[] = [], maintenant = new Date(), liste = essentielsDe(f)): Bilan {
  const compte = (a: Article, type: string) => a.type === type || (type === 'nourriture' && a.type.startsWith('repas-'));
  const bons = articles.filter((a) => !perime(a, maintenant)), somme = (l: Article[]) => l.reduce((s, a) => s + apport(a), 0);
  const eau = (u: UsageEau) => somme(bons.filter((a) => a.type === 'eau' && (a.eau ?? 'boire') === u));
  const total = (type: string) => {
    if (type === 'eau') return eau('boire');
    const l = bons.filter((a) => compte(a, type));
    return type === 'nourriture' ? somme(l.filter((a) => !a.gel)) + Math.min(somme(l.filter((a) => a.gel)), kcalParJour(f) * JOURS_CONGELE) : somme(l);
  };
  const lignes = liste.filter((e) => !ignores.includes(e.id)).map((e): Ligne => {
    const a = total(e.id), besoin = e.besoin(f);
    return { e, a, besoin, etat: a >= besoin - 1e-6 ? 'ok' : a > 0 ? 'partiel' : 'manque' };
  });
  return {
    lignes, manquants: lignes.filter((l) => l.etat !== 'ok'),
    eau: Math.floor(total('eau') / eauParJour(f)),
    nourriture: kcalParJour(f) ? Math.floor(total('nourriture') / kcalParJour(f) + 1e-6) : 0,
    aTraiter: eau('traiter'), laver: eau('laver'),
    bientot: articles.filter((a) => a.qte > 0 && bientotPerime(a, maintenant)).sort((a, b) => a.expire!.localeCompare(b.expire!)),
  };
}

/** Jours tenus dehors avec les sacs seuls. L'eau compte pour boire seulement. */
export function tenirAvecSacs(articles: Article[], f: Foyer, maintenant = new Date(), froid = false) {
  const o = { froid, eauJour: f.personnes * EAU_A_BOIRE + f.eauEnPlus }, s = systeme(articles, f, maintenant, o);
  return { eau: s.eau.jours, nourriture: s.nourriture.jours, sansCuisson: systeme(articles.filter((a) => !a.cuire), f, maintenant, o).nourriture.jours, /** Dans les sacs mais crue, faute de feu. */ joursCrus: s.nourriture.joursCrus, /** Litres que pastilles et filtre peuvent encore traiter en chemin. */ enRoute: Math.floor(s.eau.capacite - s.eau.traites) };
}

/** Partir en auto : les sacs et ce qui se déplace. `kg` : ce dont le poids est connu; `sansPoids` : le reste. */
export function tenirEnAuto(articles: Article[], f: Foyer, maintenant = new Date(), froid = false) {
  const l = emportables(articles).filter((a) => a.type !== 'bois' && !perime(a, maintenant) && (a.eau ?? 'boire') === 'boire');
  return { ...tenirAvecSacs(l, f, maintenant, froid), kg: Math.round(l.reduce((s, a) => s + (poids(a) ?? 0), 0)), sansPoids: l.filter((a) => estNourriture(a.type) && poids(a) === null).length };
}

/** Eau (L par kg sec) et minutes de feu, trempage compris pour les légumineuses. Riz, pâtes et haricots : fiches du Nunavut; lentilles : Santé Nouvelle-Écosse; le reste : modes d'emploi courants. */
const CUISSON: [RegExp, number, number][] = [
  [/soupe/, 14, 10], [/brun|sauvage/, 2.7, 45], [/couscous|boulgour/, 2, 5], [/instantan|ramen/, 5.5, 3], [/nouille|pate|spaghetti|macaroni|vermicelle/, 7, 10], [/riz/, 2.7, 20],
  [/lentille/, 2.7, 35], [/haricot|feve|pois|legumineuse/, 10, 50], [/gruau|avoine/, 5, 5], [/orge/, 4, 45], [/farine|crepe|bannique/, 0.7, 15], [/patate|pomme/, 1, 20],
];
const sansAccent = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const cuissonDe = (nom: string) => { const n = sansAccent(nom), c = CUISSON.find(([r]) => r.test(n)); return { eau: c?.[1] ?? 3, minutes: c?.[2] ?? 20 }; };
/** Réchaud au gaz, casserole couverte, par temps doux : 14 g par litre en laboratoire (MSR), 20 g dehors. Feu doux : environ 1 g par minute. */
const G_BOUILLIR = 20, G_MINUTE = 1, KCAL_G = 3.6;
/** Ce qu'une personne peut manger de sec à un repas, en grammes : fixe le nombre de chaudrons. */
const G_REPAS = 200;
/** L'eau et le gaz pour cuire la nourriture sèche, pour l'objectif au plus. */
export interface Cuisson { jours: number; eau: number; eauParPersonne: number; gaz: number; /** Au moins une façon de cuire est notée. */ moyen: boolean }
export function cuisson(articles: Article[], f: Foyer, maintenant = new Date()): Cuisson | null {
  const l = articles.filter((a) => a.cuire && a.qte > 0 && estNourriture(a.type) && !perime(a, maintenant)), kcal = l.reduce((s, a) => s + apport(a), 0), parJour = kcalParJour(f);
  if (!kcal || !parJour) return null;
  const jours = Math.min(kcal / parJour, f.jours), part = (jours * parJour) / kcal;
  let eau = 0, gaz = 0;
  for (const a of l) {
    const kg = (poids(a) ?? apport(a) / KCAL_G / 1000) * part, c = cuissonDe(a.nom);
    eau += kg * c.eau; gaz += kg * c.eau * G_BOUILLIR + ((kg * 1000) / (G_REPAS * f.personnes)) * c.minutes * G_MINUTE;
  }
  return { jours, eau, eauParPersonne: eau / Math.max(1, jours) / f.personnes, gaz, moyen: articles.some((a) => a.qte > 0 && ['rechaud', 'bois', 'propane'].includes(a.type)) };
}

const froidDehors = () => saison(new Date(), meteo.de('ici')) === 'froid';
/** Jours de panne en cours. */
const ecoule = () => { const d = pref<number | null>('debutPanne', null); return d ? Math.max(0, Date.now() - d) / MS_JOUR : 0; };
const aLaMaison = () => [...inventaire.articles, ...inventaire.trousses()].filter((a) => !inventaire.auLoin(endroit(a)));
/** Le bilan, corrigé par ce qui est vraiment utilisable : eau qu'on peut traiter, nourriture qu'on peut cuire. */
export function bilanReel(articles: Article[], f: Foyer, ignores: string[] = [], maintenant = new Date(), froid = false, ecoule = 0): Bilan {
  const b = bilan(articles, f, ignores, maintenant), s = systeme(articles, f, maintenant, { froid, ecoule });
  const reel: Record<string, number> = { eau: Math.round((s.eau.prete + s.eau.traites + s.eau.bouillis) * 10) / 10, nourriture: Math.floor(s.nourriture.kcal) };
  const lignes = b.lignes.map((l): Ligne => {
    if (l.e.id === 'traitement' && l.a && s.eau.perdus >= 1 && s.eau.jours < f.jours) return { ...l, etat: 'partiel' };
    const a = reel[l.e.id]; return a === undefined ? l : { ...l, a, etat: a >= l.besoin ? 'ok' : a > 0 ? 'partiel' : 'manque' };
  });
  return { ...b, lignes, manquants: lignes.filter((l) => l.etat !== 'ok'), eau: s.eau.jours, nourriture: s.nourriture.jours };
}

/** Vérifier un sac tous les 6 mois : piles, dates, vêtements de saison. */
export function prochaineVerif(c: Contenant): number { const d = new Date(c.verifie), j = d.getDate(); d.setMonth(d.getMonth() + 6); if (d.getDate() !== j) d.setDate(0); return d.getTime(); }

/** Du contenant jusqu'au plus grand qui le contient. Un lien brisé ou en rond s'arrête là. */
export function chaine(l: Contenant[], id: string): Contenant[] {
  const r: Contenant[] = []; let c = l.find((x) => x.id === id);
  while (c && !r.includes(c)) { r.push(c); const d: string | undefined = c.dedans; c = d ? l.find((x) => x.id === d) : undefined; }
  return r;
}
/** Peut-on mettre `c` dans `vers` ? Jamais dans lui-même ni dans ce qu'il contient; un lieu ne va pas dans un sac. */
export const peutAller = (l: Contenant[], c: Pick<Contenant, 'genre'> & { id?: string }, vers: Contenant) =>
  c.id !== MAISON && vers.id !== MAISON && !(c.genre === 'lieu' && vers.genre === 'sac') && !chaine(l, vers.id).some((x) => x.id === c.id);
/** Après un partage : défait les liens brisés ou en rond, pareil sur chaque téléphone. */
export function redresser(l: Contenant[]): Contenant[] {
  let r = l;
  for (const { id } of [...l].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const c = r.find((x) => x.id === id)!; if (!c.dedans) continue;
    const v = r.find((x) => x.id === c.dedans);
    if (!v || !peutAller(r, c, v)) r = r.map((x) => { if (x !== c) return x; const { dedans: _, ...y } = x; return y; });
  }
  return r;
}
const TROUSSE = /premiers? (soins|secours)|first aid/;

/** Déplace une quantité. Ce qui est pareil au même endroit se regroupe. */
export function deplacer(l: Article[], id: string, vers: string, qte: number, neuf = () => crypto.randomUUID() as string): Article[] {
  const a = l.find((x) => x.id === id);
  if (!a || endroit(a) === vers || qte <= 0) return l;
  const memes = (x: Article) => (['type', 'nom', 'expire', 'kcal', 'format', 'eau', 'gel', 'sorte', 'taille', 'parJour'] as const).every((k) => x[k] === a[k]);
  if (a.montant !== undefined) {
    // De l'argent : c'est le montant qui se partage, pas l'enveloppe.
    const m = Math.min(qte, a.montant), r = Math.round((a.montant - m) * 100) / 100, la = l.find((x) => endroit(x) === vers && memes(x) && x.montant !== undefined);
    const reste = r > 0 ? l.map((x) => (x === a ? { ...a, montant: r } : x)) : l.filter((x) => x !== a);
    return la ? reste.map((x) => (x === la ? { ...la, montant: Math.round((la.montant! + m) * 100) / 100 } : x)) : [...reste, { ...a, montant: m, id: r > 0 ? neuf() : a.id, dans: vers }];
  }
  const n = Math.min(qte, a.qte), jumeau = l.find((x) => endroit(x) === vers && memes(x));
  const arrondir = (x: number) => Math.round(x * 100) / 100, reste = arrondir(a.qte - n);
  // Ce qui part est d'abord ce qui se transporte; le reste garde ce qui lui revient.
  const mobile = a.emporte === undefined ? undefined : Math.min(n, a.emporte), avec = (x: Article, q: number, m?: number): Article => { const { emporte: _, ...y } = x; return { ...y, qte: q, ...(m === undefined || m >= q ? {} : { emporte: arrondir(m) }) }; };
  const r = reste > 0 ? l.map((x) => (x === a ? avec(a, reste, mobile === undefined ? undefined : a.emporte! - mobile) : x)) : l.filter((x) => x !== a);
  return jumeau ? r.map((x) => (x === jumeau ? avec(x, arrondir(x.qte + n), (x.emporte ?? x.qte) + (mobile ?? n)) : x)) : [...r, { ...avec(a, n, mobile), id: reste > 0 ? neuf() : a.id, dans: vers }];
}

/** « 1,5 » ou « 1.5 »; null si ce n'est pas une quantité. */
/** « 26 800 » se relit comme l'app l'écrit, avec ses espaces insécables. */
export function lireQuantite(t: string): number | null {
  t = t.replace(/\s/g, ''); const n = Number(t.replace(',', '.'));
  return t && Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : null;
}

/** Le nom dit mieux que la case où ranger : du plus précis au plus général. Seul le classement change, jamais le nom ni la quantité. */
const SOINS: [RegExp, string][] = [[/hemostat|quick ?clot|quikclot|celox/, 'x-hemostatique'], [STERI, 'x-steri'], [/compressif|israelien/, 'x-pression'], [/tensor|bandages? elastique/, 'x-tensor'], [/compeed|moleskin|pour ampoule/, 'x-ampoule'], [/burnshield|pour brulure/, 'x-brulure'], [/^(gazes?|compresses?)\b(?! (froide|chaude))/, 'x-gaze'], [COUSSINET, 'x-gaze']];
const LIBRES: [RegExp, string][] = [[SERINGUE, 'x-seringue'], [/garrot|tourniquet/, 'mat-garrot'], [/polysporin/, 'x-onguent'], [/band ?aid|^pansements?$/, 'mat-pansement'], [/^(advil|motrin|ibuprofene)/, 'x-ibuprofene'], [/^(tylenol|acetaminophene|tempra)/, 'x-acetaminophene'], [/^(benadryl|reactine|claritin|aerius)/, 'x-allergie'], [/^gravol/, 'x-nausee'], [/^imodium/, 'x-diarrhee'], [/^(tums|gaviscon)/, 'x-estomac'], [/^epi ?pen/, 'mat-epinephrine'], [/^(naloxone|narcan)/, 'mat-naloxone']];
/** Noté sous « Autre chose » avant que la chose ait sa case : seulement si le nom est exactement le sien. */
const EXACTS = new Map(PETITES.flatMap((c) => [c.nom, ...c.nom.split(','), ...c.mots.split(',')].map((m) => [normaliser(m), c.id] as const)));
export const reclasser = (a: Article): Article => {
  const libre = !a.type || a.type.startsWith('autre-'), n = normaliser(a.nom);
  if ((libre || a.type === 'couverture') && SURVIE.test(n)) return { ...a, type: 'x-survie' };
  if (a.type === 'x-dents' && /pate a dents?|dentifrice/.test(n) && !/brosse/.test(n)) return { ...a, type: 'x-dentifrice' };
  const exact = libre && (EXACTS.get(n) ?? EXACTS.get(n.replace(/s\b/g, ''))); if (exact) return { ...a, type: exact };
  if ((!libre && !['mat-pansement', 'mat-bandage', 'x-brulure', 'x-gaze'].includes(a.type)) || /trousse/.test(n) || n === 'pansements pour brulures et ampoules') return a;
  const vers = (SOINS.find(([r]) => r.test(n)) ?? (libre ? LIBRES.find(([r]) => r.test(n)) : undefined))?.[1];
  return vers && vers !== a.type ? { ...a, type: vers } : a;
};
export const MAISON = 'maison';
export const endroit = (a: Article) => a.dans ?? MAISON;
export const inventaire = {
  /** La maison existe toujours : ce qui était noté avant les sacs y est rangé. */
  contenants: pref<Contenant[]>('contenants', [{ id: MAISON, genre: 'lieu', nom: 'Maison', verifie: 0 }]),
  /** Noté avant que la chose ait sa case : elle y va toute seule. */
  articles: pref<Article[]>('inventaire', []).map(reclasser),
  reglages: pref<Reglages>('inventaireReglages', { personnes: 1, jours: 3, ignores: [] }),
  foyer(): Foyer {
    const r = inventaire.reglages, l = famille.personnes;
    return { personnes: l.length || r.personnes, ages: l.map((p) => ageDe(p)), jours: r.jours, animaux: famille.animaux, eauEnPlus: famille.special.eau, special: famille.special.liste };
  },
  essentiels: () => essentielsDe(inventaire.foyer()),
  essentiel: (id: string) => inventaire.essentiels().find((e) => e.id === id) ?? ESSENTIELS.find((e) => e.id === id) ?? DU_SAC.find((e) => e.id === id) ?? DIVERS.find((e) => e.id === id) ?? DES_GUIDES.find((e) => e.id === id) ?? DES_GROUPES.find((e) => e.id === id),
  /** Tout ce qu'on peut choisir en ajoutant un article. */
  types: () => { const l = inventaire.essentiels(); return [...l, ...DU_SAC.filter((d) => !l.some((e) => e.id === d.id) && !d.si), ...DIVERS]; },
  desGuides: DES_GUIDES,
  contenant: (id: string) => inventaire.contenants.find((c) => c.id === id),
  sacs: () => inventaire.contenants.filter((c) => c.genre === 'sac'),
  lieux: () => inventaire.contenants.filter((c) => c.genre === 'lieu'),
  dans: (id: string) => inventaire.articles.filter((a) => endroit(a) === id),
  chaine: (id: string) => chaine(inventaire.contenants, id),
  /** « Trousse, dans Sac d'Alex ». */
  chemin: (id: string) => inventaire.chaine(id).map((c) => c.nom).join(', dans ') || 'Maison',
  /** Le sac qu'on prend sur le dos : le plus grand sac autour de ce contenant. */
  sacDe: (id: string) => inventaire.chaine(id).filter((c) => c.genre === 'sac').at(-1),
  auLoin: (id: string) => inventaire.chaine(id).some((c) => c.loin),
  /** Contenants rangés directement dans celui-ci. */
  contenus: (id: string) => inventaire.contenants.filter((c) => c.dedans === id && c.id !== id),
  /** Sacs qui ne sont pas dans un autre sac. */
  grandsSacs: () => inventaire.sacs().filter((c) => inventaire.sacDe(c.id) === c),
  grandsLieux: () => inventaire.lieux().filter((c) => inventaire.chaine(c.id).length === 1),
  /** Tout ce qui part si on prend ce contenant, trousses comprises. */
  tout: (id: string) => inventaire.articles.filter((a) => inventaire.chaine(endroit(a)).some((c) => c.id === id)),
  peutAller: (c: Pick<Contenant, 'genre'> & { id?: string }) => inventaire.contenants.filter((v) => peutAller(inventaire.contenants, c, v)),
  /** Un contenant « premiers soins » qui n'est pas vide compte comme une trousse de premiers soins. */
  trousses: (): Article[] => inventaire.contenants.filter((c) => TROUSSE.test(normaliser(c.nom)) && inventaire.tout(c.id).some((a) => a.qte > 0)).map((c) => ({ id: 'contenant:' + c.id, type: 'soins', nom: c.nom, qte: 1, dans: c.id })),
  /** À la maison : tout ce qui n'est pas rangé au loin, sacs compris. */
  bilan: () => bilanReel(aLaMaison(), inventaire.foyer(), inventaire.reglages.ignores, undefined, froidDehors(), ecoule()),
  /** `plus` : un article pas encore enregistré, pour voir ce qu'il changerait. */
  systeme: (plus?: Article) => systeme([...aLaMaison().filter((a) => a.id !== plus?.id), ...(plus ? [plus] : [])], inventaire.foyer(), undefined, { froid: froidDehors(), ecoule: ecoule() }),
  conseils: () => conseils(aLaMaison(), inventaire.foyer(), undefined, { froid: froidDehors(), ecoule: ecoule() }),
  froid: froidDehors,
  tenirAvecSacs: () => tenirAvecSacs(inventaire.articles.filter((a) => inventaire.contenant(endroit(a))?.genre === 'sac'), inventaire.foyer(), undefined, froidDehors()),
  /** Il a dit quelque part ce qui part : on ne compte plus que ça, et les sacs. */
  depart: () => inventaire.articles.some((a) => a.depart?.length),
  tenirEnAuto: () => { const choisi = inventaire.depart(); return tenirEnAuto(aLaMaison().filter((a) => { const s = inventaire.sacDe(endroit(a)); return !choisi || a.depart?.includes('auto') || (s && (!s.depart || s.depart.includes('auto'))); }), inventaire.foyer(), undefined, froidDehors()); },
  cuisson: () => cuisson(aLaMaison().filter((a) => !a.gel), inventaire.foyer()),
  aRemplacer: () => bilan(inventaire.articles, inventaire.foyer()).bientot,
  /** Une trousse se vérifie avec le sac qui la contient. */
  aVerifier: (maintenant = Date.now()) => inventaire.grandsSacs().filter((c) => prochaineVerif(c) <= maintenant),
  proprietaire: (c: Contenant): Personne | undefined => famille.personnes.find((p) => p.id === (inventaire.sacDe(c.id) ?? c).a),
  /** `special` : besoins de la personne, lus dans le coffre ouvert. */
  bilanSac(c: Contenant, special?: { eau: number; liste: Special[] }) {
    const p = inventaire.proprietaire(c), tous = inventaire.foyer();
    const f: Foyer = p ? { ...tous, personnes: 1, ages: [ageDe(p)], eauEnPlus: special?.eau ?? 0, special: special?.liste ?? [] } : { ...tous, special: special?.liste ?? [] };
    return bilan([...inventaire.tout(c.id), ...inventaire.trousses().filter((t) => inventaire.chaine(t.dans!).some((x) => x.id === c.id))], f, c.ignores, undefined, essentielsSac(f, special?.liste));
  },
  garderContenant(c: Omit<Contenant, 'id'>, id?: string): string {
    const n: Contenant = { ...c, id: id || crypto.randomUUID() }; n.depart ??= id ? inventaire.contenant(id)?.depart : undefined;
    inventaire.contenants = id ? inventaire.contenants.map((x) => (x.id === id ? n : x)) : [...inventaire.contenants, n];
    setPref('contenants', inventaire.contenants);
    return n.id;
  },
  /** Met un contenant dans un autre; sans `vers`, il en sort et reprend sa place à la maison. */
  ranger(id: string, vers?: string) {
    const c = inventaire.contenant(id), v = vers ? inventaire.contenant(vers) : undefined;
    if (!c || (v && !peutAller(inventaire.contenants, c, v))) return;
    inventaire.garderContenant({ ...c, dedans: v?.id }, id);
  },
  verifier(id: string) {
    inventaire.contenants = inventaire.contenants.map((c) => (inventaire.chaine(c.id).some((x) => x.id === id) ? { ...c, verifie: Date.now() } : c));
    setPref('contenants', inventaire.contenants);
  },
  /** Une trousse notée comme une seule chose devient un contenant, au même endroit. */
  ouvrirTrousse(a: Article): string {
    const ici = inventaire.contenant(endroit(a)), nom = TROUSSE.test(normaliser(a.nom)) ? a.nom : `${a.nom} (premiers soins)`;
    const id = inventaire.garderContenant({ genre: 'sac', nom, dedans: ici && ici.id !== MAISON ? ici.id : undefined, verifie: Date.now() });
    // Une date notée sur la trousse reste suivie.
    if (a.expire) inventaire.enregistrer({ ...a, nom: 'Contenu d’origine', dans: id }, a.id);
    else if (a.qte > 1) inventaire.changer(a.id, -1); else inventaire.effacer(a.id);
    return id;
  },
  /** Le contenu n'est jamais perdu : il va dans le contenant du dessus, sinon à la maison. */
  effacerContenant(id: string) {
    if (id === MAISON) return;
    const dessus = inventaire.chaine(id)[1]?.id;
    inventaire.articles = inventaire.articles.map((a) => (endroit(a) === id ? { ...a, dans: dessus ?? MAISON } : a));
    inventaire.contenants = inventaire.contenants.filter((c) => c.id !== id).map((c) => (c.dedans === id ? { ...c, dedans: dessus } : c));
    setPref('inventaire', inventaire.articles); setPref('contenants', inventaire.contenants);
  },
  deplacer(id: string, vers: string, qte: number) {
    const l = deplacer(inventaire.articles, id, vers, qte);
    // Dans un sac, tout part avec le sac.
    inventaire.articles = inventaire.contenant(vers)?.genre === 'sac' ? l.map((a) => (endroit(a) === vers && a.emporte !== undefined ? { ...a, emporte: undefined } : a)) : l;
    setPref('inventaire', inventaire.articles);
  },
  enregistrer(a: Omit<Article, 'id'>, id?: string) {
    const n: Article = { ...a, id: id || crypto.randomUUID() }; n.depart ??= id ? inventaire.articles.find((x) => x.id === id)?.depart : undefined;
    if (inventaire.contenant(endroit(n))?.genre === 'sac') n.emporte = undefined;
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
