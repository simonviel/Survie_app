import type { Ton } from './menu';
import type { Picto } from './pictos';

/** Les groupes de l'inventaire, en images (demandé par Simon : la liste de 60 choses était ingérable). Chaque chose : son type, un nom court, son image. */
export interface Rayon { id: string; nom: string; p: Picto; ton: Ton; l: [type: string, nom: string, p: Picto][]; /** Seulement si la famille en a besoin. */ si?: string[] }
export const RAYONS: Rayon[] = [
  { id: 'eau', nom: 'Eau', p: 'eau', ton: 'eau', l: [['eau', 'Eau', 'eau'], ['traitement', 'Filtre, pastilles, Javel', 'i-traitement'], ['mat-chaudiere', 'Chaudière, seau', 'i-chaudiere']] },
  { id: 'manger', nom: 'Nourriture', p: 'nourriture', ton: 'manger', l: [['nourriture', 'À manger', 'nourriture'], ['animaux', 'Pour les animaux', 'i-animaux'], ['ouvre-boite', 'Ouvre-boîte', 'i-ouvre-boite'], ['mat-autoclave', 'Autoclave', 'i-autoclave']] },
  { id: 'soins', nom: 'Premiers soins', p: 'gr-soins', ton: 'soins', l: [['soins', 'Trousse complète', 'i-soins'], ['mat-garrot', 'Garrot', 'i-garrot'], ['mat-pansement', 'Pansements', 'i-pansement'], ['mat-bandage', 'Bandage', 'i-bandage'], ['mat-gants', 'Gants jetables', 'i-gants'], ['mat-attelle', 'Attelle', 'i-attelle'], ['mat-pince', 'Pince, tire-tique', 'i-pince'], ['mat-thermometre', 'Thermomètre', 'i-thermometre'], ['mat-dea', 'Défibrillateur', 'i-dea']] },
  { id: 'medicaments', nom: 'Médicaments', p: 'gr-medicaments', ton: 'soins', l: [['medicaments', 'Mes médicaments', 'i-medicaments'], ['mat-fievre', 'Fièvre, douleur', 'i-fievre'], ['mat-aspirine', 'Aspirine', 'i-aspirine'], ['mat-rehydratation', 'Sels de réhydratation', 'i-rehydratation'], ['mat-glucose', 'Glucose', 'i-glucose'], ['mat-epinephrine', 'EpiPen', 'i-epinephrine'], ['mat-naloxone', 'Naloxone', 'i-naloxone']] },
  { id: 'lumiere', nom: 'Lumière, piles', p: 'gr-lumiere', ton: 'courant', l: [['lampe', 'Lampe', 'i-lampe'], ['piles', 'Piles', 'i-piles'], ['batterie', 'Pile externe', 'i-batterie'], ['generatrice', 'Génératrice', 'i-generatrice'], ['mat-rallonge', 'Rallonge', 'i-rallonge']] },
  { id: 'feu', nom: 'Feu, cuisson', p: 'gr-feu', ton: 'feu', l: [['feu', 'Briquet, allumettes', 'i-feu'], ['rechaud', 'Réchaud', 'i-rechaud'], ['propane', 'Propane, butane', 'i-propane'], ['bois', 'Bois', 'i-bois'], ['co', 'Avertisseur de CO', 'i-co'], ['mat-extincteur', 'Extincteur', 'i-extincteur']] },
  { id: 'abri', nom: 'Abri, vêtements', p: 'gr-abri', ton: 'reserve', l: [['couverture', 'Couverture, sac de couchage', 'i-couverture'], ['abri', 'Tente, bâche', 'gr-abri'], ['vetements', 'Vêtements chauds', 'i-vetements'], ['pluie', 'Imperméable', 'i-pluie'], ['mat-sacs-ordures', 'Sacs à ordures', 'i-sacs-ordures']] },
  { id: 'auto', nom: 'Auto, essence', p: 'gr-auto', ton: 'route', l: [['essence', 'Essence', 'i-essence'], ['mat-cables', 'Câbles, démarreur', 'i-cables'], ['mat-cric', 'Cric, clé à roue', 'i-cric'], ['mat-antigel', 'Antigel', 'i-antigel']] },
  { id: 'outils', nom: 'Outils', p: 'gr-outils', ton: 'outil', l: [['outils', 'Outils', 'i-outils'], ['couteau', 'Couteau', 'i-couteau'], ['mat-pelle', 'Pelle', 'i-pelle'], ['mat-scie', 'Scie, hache', 'i-scie'], ['mat-corde', 'Corde', 'i-corde'], ['mat-ruban', 'Ruban en toile', 'i-ruban'], ['mat-pierre', 'Pierre à affûter', 'i-pierre']] },
  { id: 'signaux', nom: 'Radio, signaux', p: 'gr-signaux', ton: 'lien', l: [['radio', 'Radio', 'i-radio'], ['sifflet', 'Sifflet', 'i-sifflet'], ['mat-boussole', 'Boussole', 'i-boussole'], ['mat-miroir', 'Miroir', 'i-miroir']] },
  { id: 'hygiene', nom: 'Hygiène', p: 'gr-hygiene', ton: 'hygiene', l: [['mat-savon', 'Savon', 'i-savon'], ['mat-masque', 'Masques N95', 'i-masque']] },
  { id: 'papiers', nom: 'Papiers, argent', p: 'gr-papiers', ton: 'papier', l: [['papiers', 'Copies des papiers', 'i-papiers'], ['argent', 'Argent comptant', 'i-argent']] },
  { id: 'bebe', nom: 'Bébé', p: 'gr-bebe', ton: 'savoir', si: ['lait', 'couches'], l: [['lait', 'Lait maternisé', 'i-lait'], ['couches', 'Couches', 'i-couches']] },
];
/** Le groupe d'un type. Les besoins particuliers de la famille n'ont pas d'image à eux. */
export const rayonDe = (type: string): Rayon => RAYONS.find((r) => r.l.some((x) => x[0] === type)) ?? RAYONS.find((r) => r.id === (type.startsWith('repas-') ? 'manger' : type.startsWith('med') ? 'medicaments' : 'soins'))!;
