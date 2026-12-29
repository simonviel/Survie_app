export type Categorie = 'soins' | 'eau' | 'nourriture' | 'chaleur' | 'energie' | 'reparation' | 'hygiene' | 'orientation' | 'sinistres';

export interface Guide {
  id: string;
  cat: Categorie;
  titre: string;
  /** Mots que la personne taperait, y compris le jargon québécois et anglais. */
  mots: string;
  /** Une phrase : à quoi reconnaître la situation. */
  quand?: string;
  /** Quand appeler le 911 ou consulter. */
  appel?: string;
  etapes: string[];
  eviter?: string[];
  savoir?: string[];
  outil?: 'metronome' | 'signaux' | 'pluie' | 'doses';
  /** Vide = rédigé sans source officielle; l'app l'affiche. */
  sources: string[];
}

export const CATEGORIES: { id: Categorie; nom: string; desc: string }[] = [
  { id: 'soins', nom: 'Soins', desc: 'Blessures, malaises, fièvre, gastro' },
  { id: 'sinistres', nom: 'Sinistres', desc: 'Feu, inondation, tornade, fuite toxique' },
  { id: 'eau', nom: 'Eau', desc: 'Trouver, traiter, conserver' },
  { id: 'nourriture', nom: 'Nourriture', desc: 'Garder, jeter, cuisiner, rationner' },
  { id: 'chaleur', nom: 'Chaleur et abri', desc: 'Chauffer, faire un feu, s’abriter' },
  { id: 'energie', nom: 'Énergie', desc: 'Génératrice, piles, lumière' },
  { id: 'reparation', nom: 'Réparation', desc: 'Maison, tuyaux, auto, équipement' },
  { id: 'hygiene', nom: 'Hygiène', desc: 'Toilette, déchets, lavage' },
  { id: 'orientation', nom: 'Orientation et signaux', desc: 'Trouver son chemin, se faire voir' },
];
