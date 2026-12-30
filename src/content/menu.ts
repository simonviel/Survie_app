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
export interface Choix { p: Picto; n: string; h?: string; a?: string; v?: string; mots?: string }
/** Une couleur par sujet, la même partout. */
export type Ton = 'eau' | 'manger' | 'feu' | 'courant' | 'hygiene' | 'soins' | 'outil' | 'reserve' | 'route' | 'lien' | 'savoir' | 'papier';
export interface Theme { id: string; nom: string; p: Picto; ton: Ton; h?: string; choix?: Choix[]; mots?: string }

/** Deux mots, trois au plus : le pictogramme fait le reste. Le titre complet est dans le guide. */
export const NOMS = {
  rcr: 'Ne respire plus', etouffement: 'S’étouffe', hemorragie: 'Saigne beaucoup', inconscient: 'Inconscient', 'crise-cardiaque': 'Crise cardiaque', avc: 'AVC', allergie: 'Allergie grave',
  plaie: 'Plaie', bandages: 'Bandages', brulure: 'Brûlure', hypothermie: 'Gelé, confus', engelure: 'Engelure', 'eau-froide': 'Eau glacée', 'coup-chaleur': 'Coup de chaleur', deshydratation: 'Déshydraté',
  fracture: 'Fracture', 'tete-dos': 'Tête, cou, dos', convulsions: 'Convulsions', diabete: 'Diabète', surdose: 'Surdose', monoxyde: 'Monoxyde', empoisonnement: 'Poison', tique: 'Tique, piqûre',
  asthme: 'Asthme', choc: 'Pâle et moite', 'poitrine-ventre': 'Poitrine, ventre', 'membre-coupe': 'Doigt coupé', electrisation: 'Choc électrique', oeil: 'Œil', nez: 'Saigne du nez', dent: 'Dent arrachée', debris: 'Sous des débris', puits: 'Puits inondé', legumes: 'Légumes d’hiver', appareils: 'Appareil médical', digue: 'Digue de sacs', 'air-propre': 'Air propre', biberons: 'Biberon, couche', 'camp-sur': 'Camp sûr', coudre: 'Recoudre', secher: 'Sécher', 'carte-papier': 'Carte papier',
  fievre: 'Fièvre', gastro: 'Gastro', rhume: 'Rhume, grippe', medicaments: 'Médicaments',
  'eau-traiter': 'Rendre potable', 'eau-trouver': 'Trouver de l’eau', 'eau-pluie': 'Eau de pluie',
  frigo: 'Frigo, congélo', cuisiner: 'Cuisiner', reserves: 'Rationner', plantes: 'Plantes', peche: 'Pêcher', collet: 'Collet', potager: 'Potager', semis: 'Quoi semer', pousses: 'Pousses d’hiver', semences: 'Semences', conserves: 'Conserves',
  'garder-chaleur': 'Garder chaud', feu: 'Faire un feu', abri: 'Abri', 'abri-neige': 'Abri de neige',
  generatrice: 'Génératrice', batterie: 'Batterie du cell', lumiere: 'S’éclairer',
  'couper-services': 'Tout couper', tuyaux: 'Tuyaux gelés', toit: 'Toit percé', auto: 'Pris en auto', crevaison: 'Crevaison', 'auto-panne': 'Auto en panne', 'petit-moteur': 'Petit moteur', 'scie-chaine': 'Scie à chaîne',
  affuter: 'Affûter', charpente: 'Bois brisé', entretien: 'Entretien', equipement: 'Équipement', noeuds: 'Nœuds', fabriquer: 'Fabriquer',
  toilette: 'Toilette', propre: 'Rester propre', latrine: 'Latrine', savon: 'Savon',
  perdu: 'Perdu', signaux: 'Se faire voir', boussole: 'Sans GPS', meshcore: 'Radio MeshCore',
  incendie: 'Feu de maison', inondation: 'Inondation', 'feu-foret': 'Feu de forêt', deversement: 'Fuite toxique', tornade: 'Tornade', seisme: 'Séisme', orage: 'Orage', tempete: 'Tempête d’hiver', glissement: 'Glissement',
} satisfies Partial<Record<Picto, string>>;
export type IdGuide = keyof typeof NOMS;
const g = (...ids: IdGuide[]): Choix[] => ids.map((i) => ({ p: i, n: NOMS[i], h: `#/guide/${i}` }));

const SACS: Choix = { p: 'sacs', n: 'Mes sacs', h: '#/sacs', mots: 'bugout bag trousse' };
const LIEUX: Choix = { p: 'lieux', n: 'Hôpital, refuge', h: '#/lieux', mots: 'lieux utiles essence pharmacie' };
const TRAJET: Choix = { p: 'trajet', n: 'Mes pas', h: '#/trajet', mots: 'trajet retour revenir sur mes pas' };
const PLAN: Choix = { p: 'plan', n: 'Point de rencontre', h: '#/plan', mots: 'plan familial ralliement rendez-vous' };
const PROCHES: Choix = { p: 'proches', n: 'Mes proches', h: '#/proches', mots: 'partage setup position conjointe' };
const ROUTE: Choix = { p: 'petites-routes', n: 'Petites routes', h: '#/route', mots: 'trajet auto itinéraire navigation guidage éviter autoroute pont bloqué détour' };
const VEHICULES: Choix = { p: 'vehicules', n: 'Mes véhicules', h: '#/vehicules', mots: 'auto camion essence consommation réservoir plein autonomie bidon litres' };
const A_PIED: Choix = { p: 'tranquille', n: 'Trajet à pied', h: '#/route/pied', mots: 'sentier piste marche vélo itinéraire guidage chemin' };
const VISEE: Choix = { p: 'visee', n: 'Situer un point', h: '#/outils/visee', mots: 'trianguler fumée tour' };
const JE_SUIS: Choix = { p: 'envoyer-position', n: 'Envoyer où je suis', a: 'envoyer-position', mots: 'position gps coordonnées' };

const TOUS: Record<Exclude<Mode, 'mission'>, Theme[]> = {
  preparation: [
    { id: 'inventaire', nom: 'Réserves', p: 'reserve', ton: 'reserve', h: '#/inventaire', mots: 'inventaire nourriture eau calories' },
    { id: 'sacs', nom: 'Mes sacs', p: 'sacs', ton: 'route', h: '#/sacs' },
    { id: 'famille', nom: 'Famille', p: 'famille', ton: 'lien', choix: [
      { p: 'qui-vit-ici', n: 'Qui vit ici', h: '#/famille', mots: 'ma famille enfants âges besoins' }, PLAN, { p: 'partager', n: 'Partager mon setup', h: '#/proches/envoyer', mots: 'qr messenger conjointe' },
      { p: 'etat-ok', n: 'Mes nouvelles', h: '#/proches/etat', mots: 'mon état statut position auto partager ma position' }, { p: 'fiche', n: 'Ma fiche', h: '#/fiche', mots: 'fiche médicale groupe sanguin allergies' }, { p: 'appel', n: 'Faire l’appel', h: '#/proches/appel', mots: 'état de tout le monde comment vas-tu groupe' }] },
    { id: 'papiers', nom: 'Papiers', p: 'papiers', ton: 'papier', h: '#/coffre', mots: 'coffre passeport identité documents mot de passe' },
    { id: 'cartes', nom: 'Cartes', p: 'carte', ton: 'eau', choix: [
      { p: 'zones', n: 'Télécharger', h: '#/carte/zones', mots: 'carte hors ligne zone' }, { p: 'ajouter', n: 'Ajouter un point', h: '#/carte/ajouter' }, ROUTE, LIEUX, TRAJET] },
    { id: 'radio', nom: 'Radio', p: 'radio', ton: 'lien', choix: [
      { p: 'communication', n: 'Jumeler ma radio', h: '#/messages', mots: 'meshcore companion' }, ...g('meshcore'), { p: 'meteo', n: 'Postes et météo', h: '#/radio', mots: 'am fm fréquences prévisions' }, { ...PLAN, p: 'journal', n: 'Heures de radio', mots: 'rendez-vous radio canal' }] },
    { id: 'apprendre', nom: 'Apprendre', p: 'apprendre', ton: 'savoir', h: '#/guides', mots: 'guides livres lire' },
    { id: 'pratiquer', nom: 'Pratiquer', p: 'pratiquer', ton: 'soins', choix: g('rcr', 'hemorragie', 'feu', 'noeuds', 'boussole', 'fabriquer') },
    { id: 'entretenir', nom: 'Entretenir', p: 'entretenir', ton: 'outil', choix: g('entretien', 'petit-moteur', 'scie-chaine', 'affuter', 'charpente', 'equipement') },
  ],
  panne: [
    { id: 'eau', nom: 'Eau', p: 'eau', ton: 'eau', choix: [...g('eau-trouver', 'eau-traiter', 'eau-pluie', 'deshydratation'), { p: 'mon-eau', n: 'Mon eau', h: '#/inventaire' }] },
    { id: 'manger', nom: 'Manger', p: 'nourriture', ton: 'manger', choix: [...g('frigo', 'cuisiner', 'conserves', 'legumes', 'reserves'), { p: 'journal', n: 'Repas du jour', h: '#/journal', mots: 'journal de panne quoi manger' }] },
    { id: 'chaleur', nom: 'Chaleur', p: 'chaleur', ton: 'feu', choix: g('garder-chaleur', 'feu', 'tuyaux', 'monoxyde', 'hypothermie') },
    { id: 'courant', nom: 'Courant', p: 'energie', ton: 'courant', choix: g('lumiere', 'generatrice', 'batterie', 'couper-services', 'appareils') },
    { id: 'hygiene', nom: 'Toilette', p: 'hygiene', ton: 'hygiene', choix: g('toilette', 'latrine', 'propre', 'savon', 'biberons') },
    { id: 'soigner', nom: 'Soigner', p: 'soins', ton: 'soins', choix: [...g('fievre', 'gastro', 'rhume', 'plaie', 'medicaments'), { p: 'doses', n: 'Carnet de doses', h: '#/famille', mots: 'dose médicament heure' }] },
    { id: 'reparer', nom: 'Réparer', p: 'reparation', ton: 'outil', choix: g('toit', 'charpente', 'petit-moteur', 'auto-panne', 'scie-chaine', 'equipement') },
    { id: 'reserves', nom: 'Réserves', p: 'reserve', ton: 'reserve', h: '#/inventaire' },
    { id: 'nouvelles', nom: 'Météo, radio', p: 'radio', ton: 'lien', h: '#/radio' },
  ],
  bugout: [
    { id: 'partir', nom: 'Partir', p: 'bugout', ton: 'route', choix: [{ p: 'liste', n: 'Quoi emporter', h: '#/listes/bugout', mots: 'liste départ checklist' }, SACS, ...g('couper-services'), PLAN, { p: 'papiers', n: 'Mes papiers', h: '#/coffre', mots: 'coffre' }, LIEUX] },
    { id: 'reperer', nom: 'Me repérer', p: 'orientation', ton: 'savoir', choix: [...g('perdu', 'boussole', 'carte-papier'), TRAJET, VISEE, LIEUX] },
    { id: 'marcher', nom: 'Marcher', p: 'marcher', ton: 'reserve', choix: [
      { p: 'marche', n: 'Combien de temps', h: '#/outils/marche', mots: 'durée à pied' }, { p: 'demi-tour', n: 'Avant la noirceur', h: '#/outils/demi-tour', mots: 'demi-tour coucher soleil' }, { p: 'pente', n: 'Pente', h: '#/outils/pente', mots: 'avalanche inclinaison' }, A_PIED, TRAJET] },
    { id: 'eau', nom: 'Eau', p: 'eau', ton: 'eau', choix: [...g('eau-trouver', 'eau-traiter', 'eau-pluie', 'deshydratation'), { ...LIEUX, p: 'famille-carte', n: 'Eau proche' }] },
    { id: 'abri', nom: 'Feu, abri', p: 'feu-abri', ton: 'feu', choix: g('camp-sur', 'feu', 'abri', 'abri-neige', 'noeuds', 'hypothermie') },
    { id: 'manger', nom: 'Manger', p: 'nourriture', ton: 'manger', choix: [{ ...SACS, n: 'Dans mes sacs' }, ...g('plantes', 'peche', 'collet', 'cuisiner', 'reserves')] },
    { id: 'soigner', nom: 'Soigner', p: 'soins', ton: 'soins', choix: g('plaie', 'bandages', 'fracture', 'engelure', 'brulure', 'tique') },
    { id: 'signaler', nom: 'À l’aide', p: 'sirene', ton: 'soins', choix: [
      { p: 'lampe-sos', n: 'Lampe SOS', a: 'lampe', v: 'sos' }, { p: 'sifflet', n: 'Sifflet', a: 'sifflet' }, { p: 'lumiere', n: 'Lampe', a: 'lampe', v: 'fixe' }, JE_SUIS, ...g('signaux')] },
    { id: 'auto', nom: 'Auto', p: 'auto-theme', ton: 'outil', choix: [ROUTE, VEHICULES, ...g('auto', 'crevaison', 'auto-panne'), { ...LIEUX, n: 'Essence, garage' }] },
  ],
};
/** En mission, l'écran porte déjà la direction, les autres et les dangers : six carreaux suffisent. */
export const THEMES: Record<Mode, Theme[]> = { ...TOUS, mission: [
  { id: 'soigner', nom: 'Soigner', p: 'soins', ton: 'soins', choix: g('hemorragie', 'plaie', 'fracture', 'tete-dos', 'hypothermie', 'bandages') },
  ...(['reperer', 'signaler', 'marcher', 'abri', 'eau'] as const).map((i) => TOUS.bugout.find((t) => t.id === i)!),
] };
/** Dans la barre du bas, donc à portée dans les trois situations. */
export const CONTACT: Theme = { id: 'contact', nom: 'Contact', p: 'communication', ton: 'lien', choix: [
  { p: 'meshcore', n: 'Au loin, MeshCore', h: '#/messages', mots: 'messages radio' }, { p: 'bluetooth', n: 'Tout près, bitchat', h: '#/messages/proches', mots: 'messages bluetooth' },
  JE_SUIS, PROCHES, { p: 'etat-ok', n: 'Mon état', h: '#/proches/etat', mots: 'statut malade blessé besoin d’aide nouvelles' }, { p: 'radio', n: 'Radio, météo', h: '#/radio' }] };
export const leTheme = (m: Mode, id?: string) => (id === 'contact' ? CONTACT : THEMES[m].find((t) => t.id === id));

/** Outils du cell, sur leur page. */
export const OUTILS: Choix[] = [...THEMES.bugout.find((t) => t.id === 'marcher')!.choix!, VISEE, { p: 'pluie', n: 'Pluie du toit', h: '#/outils/pluie', mots: 'eau de pluie litres calcul' }];

export const PICTO_CAT: Record<Categorie, [Picto, Ton]> = {
  soins: ['soins', 'soins'], sinistres: ['sinistres', 'feu'], eau: ['eau', 'eau'], nourriture: ['nourriture', 'manger'], chaleur: ['abri', 'feu'], energie: ['energie', 'courant'], reparation: ['reparation', 'outil'], hygiene: ['toilette', 'hygiene'], orientation: ['orientation', 'savoir'],
};
/** Trente-six soins d'un coup, c'est trop : on les range par ce qu'on voit. Ce qui n'est pas nommé suit sous « Autres ». */
export const RANGS: Partial<Record<Categorie, [string, IdGuide[]][]>> = {
  soins: [
    ['La vie est en jeu', ['rcr', 'hemorragie', 'etouffement', 'inconscient', 'crise-cardiaque', 'avc', 'allergie', 'asthme', 'choc', 'electrisation', 'surdose', 'monoxyde']],
    ['Blessé', ['plaie', 'bandages', 'fracture', 'brulure', 'tete-dos', 'poitrine-ventre', 'membre-coupe', 'debris']],
    ['Visage et peau', ['oeil', 'nez', 'dent', 'tique']],
    ['Froid, chaleur, soif', ['hypothermie', 'engelure', 'eau-froide', 'coup-chaleur', 'deshydratation']],
    ['Malade', ['fievre', 'gastro', 'rhume', 'medicaments', 'diabete', 'convulsions', 'empoisonnement']],
  ],
  nourriture: [
    ['Pendant la panne', ['frigo', 'cuisiner', 'reserves']], ['Garder longtemps', ['conserves', 'legumes', 'secher']], ['Cultiver', ['potager', 'semis', 'pousses', 'semences']], ['En forêt', ['plantes', 'peche', 'collet']],
  ],
  reparation: [
    ['Maison', ['couper-services', 'tuyaux', 'toit', 'charpente', 'digue', 'air-propre']], ['Auto et moteurs', ['auto', 'auto-panne', 'crevaison', 'petit-moteur', 'scie-chaine']], ['Équipement', ['entretien', 'affuter', 'equipement', 'coudre', 'noeuds', 'fabriquer']],
  ],
};
/** Pages de l'app que la recherche doit trouver, sans doublon. */
export const PAGES: Choix[] = [...new Map((([...Object.values(THEMES).flat(), CONTACT].flatMap((t) => [...(t.h ? [{ p: t.p, n: t.nom, h: t.h, mots: t.mots }] : []), ...(t.choix ?? [])]).concat(OUTILS, { p: 'signal', n: 'Signal secret', h: '#/proches/signal', mots: 'compromis contrainte forcé mots convenus code' }, { p: 'mission', n: 'En mission', h: '#/mission', mots: 'eta point de contrôle demi-tour danger rentrer' }, { p: 'annoncer', n: 'Annoncer où je vais', h: '#/intention', mots: 'intention mission carte symbole fouiller occuper retour meshcore' })
  .filter((c) => c.h && !c.h.startsWith('#/guide'))) as Choix[]).reverse().map((c) => [c.h!, c])).values()];
