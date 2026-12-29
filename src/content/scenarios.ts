export type Crise = 'panne' | 'bugout';
export interface Tache { id: string; t: string; guide?: string; lien?: string }
export interface Phase { nom: string; taches: Tache[] }

export const PHASES: Record<Crise, Phase[]> = {
  panne: [
    { nom: 'Tout de suite', taches: [
      { id: 'p1', t: 'Garder le frigo et le congélateur fermés', guide: 'frigo' },
      { id: 'p2', t: 'Remplir bain, chaudrons et bouteilles d’eau', guide: 'eau-trouver' },
      { id: 'p3', t: 'Sortir les lampes et les piles', guide: 'lumiere' },
      { id: 'p4', t: 'Vérifier l’avertisseur de monoxyde de carbone', guide: 'monoxyde' },
      { id: 'p5', t: 'Débrancher les appareils fragiles' },
      { id: 'p6', t: 'Ménager la batterie du cell', guide: 'batterie' },
      { id: 'p7', t: 'Prendre des nouvelles des voisins et des proches', lien: '#/messages' },
    ] },
    { nom: 'Première journée', taches: [
      { id: 'p8', t: 'Installer la génératrice dehors', guide: 'generatrice' },
      { id: 'p9', t: 'Manger d’abord ce qui est au frigo', guide: 'frigo' },
      { id: 'p10', t: 'Cuisiner dehors ou sur le poêle à bois', guide: 'cuisiner' },
      { id: 'p11', t: 'Choisir une seule pièce à garder chaude', guide: 'garder-chaleur' },
      { id: 'p12', t: 'Compter les médicaments qui restent' },
    ] },
    { nom: 'Si ça dure', taches: [
      { id: 'p13', t: 'Protéger les tuyaux du gel', guide: 'tuyaux' },
      { id: 'p14', t: 'Compter l’eau et la nourriture, rationner', guide: 'reserves' },
      { id: 'p15', t: 'Traiter toute eau de source inconnue', guide: 'eau-traiter' },
      { id: 'p16', t: 'Organiser la toilette et les déchets', guide: 'toilette' },
      { id: 'p17', t: 'Décider à quel moment tu pars, et où' },
    ] },
  ],
  bugout: [
    { nom: 'Avant de partir', taches: [
      { id: 'b1', t: 'Regarder la route et la destination sur la carte', lien: '#/carte' },
      { id: 'b2', t: 'Dire à quelqu’un où tu vas et par où', lien: '#/messages' },
      { id: 'b3', t: 'Couper l’eau, l’électricité et le propane', guide: 'couper-services' },
      { id: 'b4', t: 'S’habiller en couches, bottes aux pieds' },
      { id: 'b5', t: 'Animaux, enfants, voisins qui ont besoin d’aide' },
      { id: 'b6', t: 'Verrouiller et laisser une note avec la destination' },
    ] },
    { nom: 'Dans le sac', taches: [
      { id: 'b7', t: 'Eau et moyen de la traiter', guide: 'eau-traiter' },
      { id: 'b8', t: 'Nourriture pour 3 jours, sans cuisson' },
      { id: 'b9', t: 'Trousse de premiers soins, garrot, naloxone', guide: 'hemorragie' },
      { id: 'b10', t: 'Médicaments, lunettes, ordonnances' },
      { id: 'b11', t: 'Papiers d’identité, argent comptant, clés' },
      { id: 'b12', t: 'Radio MeshCore, antenne, pile externe, câbles', guide: 'meshcore' },
      { id: 'b13', t: 'Lampe frontale et piles' },
      { id: 'b14', t: 'Bâche, corde, couverture, bas secs', guide: 'abri' },
      { id: 'b15', t: 'Briquet, couteau, ruban en toile, sifflet', guide: 'feu' },
    ] },
    { nom: 'En route', taches: [
      { id: 'b16', t: 'Envoyer ta position à chaque arrêt', lien: '#/messages' },
      { id: 'b17', t: 'Boire et manger avant d’avoir faim ou froid' },
      { id: 'b18', t: 'Vérifier les pieds et les mains de tout le monde', guide: 'engelure' },
      { id: 'b19', t: 'Arrêter 2 heures avant la noirceur', guide: 'abri' },
    ] },
  ],
};
