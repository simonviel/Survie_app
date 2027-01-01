import type { Categorie } from './types';
import type { Picto } from './pictos';

/** Les situations de l'écran d'ouverture. */
export type Mode = 'preparation' | 'panne' | 'bugout' | 'mission';
export const SITUATIONS: { id: Mode; nom: string; sous: string }[] = [
  { id: 'preparation', nom: 'Préparation', sous: 'Rien ne presse' },
  { id: 'panne', nom: 'Panne', sous: 'Je suis à la maison' },
  { id: 'bugout', nom: 'Bugout', sous: 'Je pars, je suis en route' },
  { id: 'mission', nom: 'En mission', sous: 'J’y vais et je reviens' },
];

/** Un bouton : une page (h) ou un geste immédiat (a). Le guide se nomme tout seul. */
export interface Choix { p: Picto; n: string; h?: string; a?: string; v?: string; mots?: string; /** Sa propre couleur, si la roue en a plusieurs. */ ton?: Ton; /** Ouvre une autre roue. */ t?: Theme }
/** Une couleur par sujet, la même partout. */
export type Ton = 'eau' | 'manger' | 'feu' | 'courant' | 'hygiene' | 'soins' | 'outil' | 'reserve' | 'route' | 'lien' | 'savoir' | 'papier';
export interface Theme { id: string; nom: string; p: Picto; ton: Ton; h?: string; choix?: Choix[]; mots?: string }

/** Deux mots, trois au plus : le pictogramme fait le reste. Le titre complet est dans le guide. */
export const NOMS = {
  rcr: 'Ne respire plus', etouffement: 'S’étouffe', hemorragie: 'Saigne beaucoup', inconscient: 'Inconscient', 'crise-cardiaque': 'Crise cardiaque', avc: 'AVC', allergie: 'Allergie grave',
  plaie: 'Plaie', bandages: 'Bandages', brulure: 'Brûlure', hypothermie: 'Gelé, confus', engelure: 'Engelure', 'eau-froide': 'Eau glacée', 'coup-chaleur': 'Coup de chaleur', deshydratation: 'Déshydraté',
  fracture: 'Fracture', 'tete-dos': 'Tête, cou, dos', convulsions: 'Convulsions', diabete: 'Diabète', surdose: 'Surdose', monoxyde: 'Monoxyde', empoisonnement: 'Poison', tique: 'Tique, piqûre',
  asthme: 'Asthme', choc: 'Pâle et moite', 'poitrine-ventre': 'Poitrine, ventre', 'membre-coupe': 'Doigt coupé', electrisation: 'Choc électrique', oeil: 'Œil', dent: 'Dent arrachée', biberons: 'Biberon, couche', coudre: 'Recoudre',
  fievre: 'Fièvre, grippe', gastro: 'Gastro', medicaments: 'Médicaments',
  'eau-traiter': 'Rendre potable', 'eau-trouver': 'Trouver de l’eau',
  frigo: 'Frigo, congélo', cuisiner: 'Cuire sans gaz', plantes: 'Plantes', peche: 'Pêcher', collet: 'Collet',
 feu: 'Faire un feu', abri: 'Abri', 'soleil-main': 'Lumière restante', 'abri-neige': 'Abri de neige',
 
  'couper-services': 'Tout couper', tuyaux: 'Tuyaux gelés', toit: 'Toit percé', 'auto-panne': 'Auto en panne', 'petit-moteur': 'Petit moteur', 'scie-chaine': 'Scie à chaîne',
  affuter: 'Affûter', noeuds: 'Nœuds',
  latrine: 'Toilette, latrine',
  signaux: 'Se faire trouver', boussole: 'Sans GPS',
  incendie: 'Feu de maison', inondation: 'Inondation', 'feu-foret': 'Feu de forêt', deversement: 'Fuite toxique', tornade: 'Tornade', seisme: 'Séisme', tempete: 'Tempête d’hiver',
} satisfies Partial<Record<Picto, string>>;
export type IdGuide = keyof typeof NOMS;
const g = (...ids: IdGuide[]): Choix[] => ids.map((i) => ({ p: i, n: NOMS[i], h: `#/guide/${i}` }));

const SACS: Choix = { p: 'sacs', n: 'Mes sacs', h: '#/sacs', mots: 'bugout bag trousse' };
const MODES_EMPLOI: Choix = { p: 'livres', n: 'Modes d’emploi', h: '#/livres', mots: 'guide d’utilisation manuel walkie radio génératrice cb' };
const LIEUX: Choix = { p: 'lieux', n: 'Hôpital, refuge', h: '#/lieux', mots: 'lieux utiles essence pharmacie' };
const TRAJET: Choix = { p: 'trajet', n: 'Mes pas', h: '#/trajet', mots: 'trajet retour revenir sur mes pas' };
const PLAN: Choix = { p: 'plan', n: 'Point de rencontre', h: '#/plan', mots: 'plan familial ralliement rendez-vous' };
const PROCHES: Choix = { p: 'proches', n: 'Mes proches', h: '#/proches', mots: 'partage setup position conjointe' };
const ROUTE: Choix = { p: 'petites-routes', n: 'Petites routes', h: '#/route', mots: 'trajet auto itinéraire navigation guidage éviter autoroute pont bloqué détour' };
const VEHICULES: Choix = { p: 'vehicules', n: 'Mes véhicules', h: '#/vehicules', mots: 'auto camion essence consommation réservoir plein autonomie bidon litres' };
const A_PIED: Choix = { p: 'tranquille', n: 'Trajet à pied', h: '#/route/pied', mots: 'sentier piste marche vélo itinéraire guidage chemin' };
const VISEE: Choix = { p: 'visee', n: 'Situer un point', h: '#/outils/visee', mots: 'trianguler fumée tour' };
const JE_SUIS: Choix = { p: 'envoyer-position', n: 'Envoyer où je suis', a: 'envoyer-position', mots: 'position gps coordonnées' };

const DETRESSE: Choix = { p: 'detresse', n: 'Détresse', h: '#/proches/detresse', mots: 'sos secours aide urgence blessé coincé meshcore radio' };

const vers = (t: Theme): Choix => ({ p: t.p, n: t.nom, t });

// ------------------------------------------------------------------ Les grandes roues
// Demandé par Simon : peu de grandes catégories, les mêmes partout, et une roue de 3 à 7 choix. Une bulle ouvre un guide ou une roue plus précise.
const ABRITER: Theme = { id: 'abriter', nom: 'M’abriter', p: 'feu-abri', ton: 'feu', choix: g('abri', 'feu', 'abri-neige', 'noeuds') };
const NOURRIR: Theme = { id: 'nourrir', nom: 'Manger, boire', p: 'nourriture', ton: 'manger', choix: g('eau-trouver', 'eau-traiter', 'plantes', 'peche', 'collet', 'cuisiner', 'frigo') };
const REPERER: Theme = { id: 'reperer', nom: 'Me repérer', p: 'orientation', ton: 'savoir', choix: [{ p: 'perdu', n: 'Perdu', h: '#/guide/signaux', mots: 'égaré forêt' }, ...g('boussole', 'soleil-main'), TRAJET, VISEE, LIEUX] };

/** Trop pour une roue : cette bulle ouvre la page Urgence, où tout est à un toucher. */
const VIE: Theme = { id: 'vie', nom: 'Vie en jeu', p: 'urgence', ton: 'soins', h: '#/urgence', choix: g('rcr', 'hemorragie', 'etouffement', 'inconscient', 'crise-cardiaque', 'avc', 'allergie', 'asthme', 'choc', 'electrisation', 'surdose', 'monoxyde') };
const BLESSE: Theme = { id: 'blesse', nom: 'Blessé', p: 'blesse', ton: 'soins', choix: g('plaie', 'bandages', 'fracture', 'brulure', 'tete-dos', 'poitrine-ventre', 'membre-coupe') };
const VISAGE: Theme = { id: 'visage', nom: 'Œil, dent, tique', p: 'visage', ton: 'soins', choix: g('oeil', 'dent', 'tique') };
const FROID: Theme = { id: 'froid', nom: 'Froid, chaleur', p: 'gr-douleur', ton: 'soins', choix: g('hypothermie', 'engelure', 'eau-froide', 'coup-chaleur', 'deshydratation') };
const MALADE: Theme = { id: 'malade', nom: 'Malade', p: 'etat-malade', ton: 'soins', choix: g('fievre', 'gastro', 'medicaments', 'diabete', 'convulsions', 'empoisonnement') };
const SOIGNER: Theme = { id: 'soigner', nom: 'Me soigner', p: 'soins', ton: 'soins', choix: [vers(VIE), vers(BLESSE), vers(MALADE), vers(FROID), vers(VISAGE), { p: 'doses', n: 'Carnet de doses', h: '#/famille', mots: 'dose médicament heure' }] };

const REPARER: Theme = { id: 'reparer', nom: 'Entretenir, réparer', p: 'reparation', ton: 'outil', choix: [{ ...g('coudre')[0]!, n: 'Tissu' }, { ...g('affuter')[0]!, n: 'Lame' }, { ...MODES_EMPLOI, p: 'i-walkie', n: 'Électronique' }, { ...g('auto-panne')[0]!, n: 'Auto' }, ...g('petit-moteur', 'scie-chaine')] };
const SINISTRES: Choix = { p: 'sinistres', n: 'Sinistres', h: '#/sinistres', mots: 'feu inondation tempête' };
const MAISON: Theme = { id: 'maison', nom: 'À la maison', p: 'accueil', ton: 'eau', choix: [...g('couper-services', 'tuyaux', 'toit', 'latrine', 'biberons', 'monoxyde'), SINISTRES] };
/** Les mêmes roues, mises à plat dans la page Chercher. */
export const GROUPES: Theme[] = [ABRITER, NOURRIR, SOIGNER, REPARER, REPERER, MAISON];

const MARCHER: Theme = { id: 'marcher', nom: 'Marcher', p: 'marcher', ton: 'reserve', choix: [
  { p: 'marche', n: 'Combien de temps', h: '#/outils/marche', mots: 'durée à pied' }, { p: 'demi-tour', n: 'Avant la noirceur', h: '#/outils/demi-tour', mots: 'demi-tour coucher soleil' }, { p: 'pente', n: 'Pente', h: '#/outils/pente', mots: 'avalanche inclinaison' }, A_PIED, TRAJET] };
const SIGNALER: Theme = { id: 'signaler', nom: 'À l’aide', p: 'sirene', ton: 'soins', choix: [
  { p: 'lampe-sos', n: 'Lampe SOS', a: 'lampe', v: 'sos' }, { p: 'sifflet', n: 'Sifflet', a: 'sifflet' }, { p: 'lumiere', n: 'Lampe', a: 'lampe', v: 'fixe' }, { ...DETRESSE, n: 'Par radio' }, JE_SUIS, ...g('signaux')] };
const RESERVES: Theme = { id: 'inventaire', nom: 'Inventaire', p: 'reserve', ton: 'reserve', h: '#/inventaire', mots: 'réserves nourriture eau calories' };

/** Manger, Soigner et Entretenir restent au même endroit, sur le dernier rang. */
export const THEMES: Record<Mode, Theme[]> = {
  preparation: [
    RESERVES, { id: 'sacs', nom: 'Mes sacs', p: 'sacs', ton: 'route', h: '#/sacs' },
    { id: 'famille', nom: 'Famille', p: 'famille', ton: 'lien', choix: [
      { p: 'qui-vit-ici', n: 'Qui vit ici', h: '#/famille', mots: 'ma famille enfants âges besoins' }, PLAN, { p: 'papiers', n: 'Papiers', h: '#/coffre', mots: 'coffre passeport identité documents mot de passe' }, { p: 'partager', n: 'Partager mon setup', h: '#/proches/envoyer', mots: 'qr messenger conjointe' },
      { p: 'etat-ok', n: 'Mes nouvelles', h: '#/proches/etat', mots: 'mon état statut position auto partager ma position' }, { p: 'fiche', n: 'Ma fiche', h: '#/fiche', mots: 'fiche médicale groupe sanguin allergies' }, { p: 'appel', n: 'Faire l’appel', h: '#/proches/appel', mots: 'état de tout le monde comment vas-tu groupe' }] },
    { id: 'cartes', nom: 'Cartes', p: 'carte', ton: 'eau', choix: [
      { p: 'zones', n: 'Télécharger', h: '#/carte/zones', mots: 'carte hors ligne zone' }, { p: 'ajouter', n: 'Ajouter un point', h: '#/carte/ajouter' }, ROUTE, LIEUX, TRAJET, vers(REPERER)] },
    MAISON, ABRITER, NOURRIR, SOIGNER, REPARER,
  ],
  panne: [RESERVES, { id: 'journal', nom: 'Repas du jour', p: 'journal', ton: 'hygiene', h: '#/journal', mots: 'journal de panne quoi manger' }, { id: 'nouvelles', nom: 'Météo, radio', p: 'radio', ton: 'lien', h: '#/radio' }, { id: 'sinistres', nom: 'Sinistres', p: 'sinistres', ton: 'soins', h: '#/sinistres' }, MAISON, ABRITER, NOURRIR, SOIGNER, REPARER],
  bugout: [
    { id: 'partir', nom: 'Partir', p: 'bugout', ton: 'route', choix: [{ p: 'liste', n: 'Quoi emporter', h: '#/depart', mots: 'liste départ checklist à pied en voiture je pars' }, SACS, ...g('couper-services'), { p: 'on-part', n: 'On part', h: '#/proches/partir', mots: 'avertir point de rencontre b plan familial conjointe meshcore' }, PLAN, { p: 'papiers', n: 'Mes papiers', h: '#/coffre', mots: 'coffre' }, LIEUX] },
    MARCHER, SIGNALER,
    { id: 'auto', nom: 'Auto', p: 'auto-theme', ton: 'outil', choix: [ROUTE, VEHICULES, ...g('auto-panne'), { ...LIEUX, n: 'Essence, garage' }] },
    REPERER, ABRITER, NOURRIR, SOIGNER, REPARER,
  ],
  // En mission, l'écran porte déjà la direction, les autres et les dangers : six carreaux suffisent.
  mission: [MARCHER, SIGNALER, REPERER, ABRITER, NOURRIR, SOIGNER],
};
/** Toutes les roues, celles du dedans comprises. */
const dedans = (l: Theme[]): Theme[] => l.flatMap((t) => [t, ...dedans((t.choix ?? []).flatMap((c) => c.t ?? []))]);
/** Dans la barre du bas, donc à portée dans les trois situations. */
export const CONTACT: Theme = { id: 'contact', nom: 'Contact', p: 'communication', ton: 'lien', choix: [
  { p: 'meshcore', n: 'Au loin, MeshCore', h: '#/messages', mots: 'messages radio' }, { p: 'bluetooth', n: 'Tout près, bitchat', h: '#/messages/proches', mots: 'messages bluetooth' },
  DETRESSE, JE_SUIS, PROCHES, { p: 'etat-ok', n: 'Mon état', h: '#/proches/etat', mots: 'statut malade blessé besoin d’aide nouvelles' }, { p: 'radio', n: 'Radio, météo', h: '#/radio' }] };
export const leTheme = (m: Mode, id?: string) => (id === 'contact' ? CONTACT : [...dedans(THEMES[m]), ...dedans(GROUPES)].find((t) => t.id === id && !t.h));
/** Ce qu'une bulle ouvre : une page, ou la roue du dessous dans la même situation. */
export const lien = (c: Choix, m: Mode) => c.h ?? (c.t ? c.t.h ?? `#/${m}/${c.t.id}` : undefined);

/** Outils du cell, sur leur page. */
export const OUTILS: Choix[] = [...MARCHER.choix!, VISEE, { p: 'pluie', n: 'Pluie du toit', h: '#/outils/pluie', mots: 'eau de pluie litres calcul' }];

export const PICTO_CAT: Record<Categorie, [Picto, Ton]> = {
  soins: ['soins', 'soins'], sinistres: ['sinistres', 'feu'], eau: ['eau', 'eau'], nourriture: ['nourriture', 'manger'], chaleur: ['abri', 'feu'], energie: ['energie', 'courant'], reparation: ['reparation', 'outil'], hygiene: ['toilette', 'hygiene'], orientation: ['orientation', 'savoir'],
};
/** Une grande roue mise à plat : ses guides, puis ceux de chaque roue du dedans. Un guide n'y est qu'une fois. */
export function rangsDe(t: Theme): [string, Choix[]][] {
  const vus = new Set<string>(), guides = (x: Theme) => (x.choix ?? []).map((c) => (c.p === 'perdu' ? g('signaux')[0]! : c)).filter((c) => c.h?.startsWith('#/guide/') && !vus.has(c.h) && vus.add(c.h));
  return ([['', guides(t)], ...(t.choix ?? []).flatMap((c) => (c.t ? [[c.t.nom, guides(c.t)] as [string, Choix[]]] : []))] as [string, Choix[]][]).filter((x) => x[1].length);
}
/** Pages de l'app que la recherche doit trouver, sans doublon. */
export const PAGES: Choix[] = [...new Map((([...dedans([...Object.values(THEMES).flat(), ...GROUPES]), CONTACT].flatMap((t) => [...(t.h ? [{ p: t.p, n: t.nom, h: t.h, mots: t.mots }] : []), ...(t.choix ?? [])]).concat(OUTILS, { p: 'attendre', n: 'Attendre un signe', h: '#/proches/silence', mots: 'silence pas de nouvelles alerte retard' }, { p: 'relais', n: 'Où ma radio passe', h: '#/relais', mots: 'relais répéteur couverture portée meshcore carte signal' }, { p: 'signal', n: 'Signal secret', h: '#/proches/signal', mots: 'compromis contrainte forcé mots convenus code' }, { p: 'mission', n: 'En mission', h: '#/mission', mots: 'eta point de contrôle demi-tour danger rentrer' }, { p: 'annoncer', n: 'Annoncer où je vais', h: '#/intention', mots: 'intention mission carte symbole fouiller occuper retour meshcore' })
  .filter((c) => c.h && !c.h.startsWith('#/guide'))) as Choix[]).reverse().map((c) => [c.h!, c])).values()];
