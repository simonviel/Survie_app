import type { Guide } from './types';

/** Guides pour tenir plus longtemps : conserves, eau de pluie, latrine, savon. Faits vérifiés, textes maison. */
const IFRC = 'Croix-Rouge internationale, lignes directrices d’assainissement d’urgence (2019)';

export const GUIDES_AUTONOMIE: Guide[] = [
  {
    id: 'latrine', cat: 'hygiene', titre: 'Toilette sans eau, puis latrine',
    mots: 'latrine toilette chasse cuvette litière égout lave-mains trou creuser bécosse fosse dehors camp groupe',
    quand: 'Les sacs suffisent pour un jour ou deux. Creuse si ça va durer.',
    etapes: [
      'En attendant : vide la cuvette, mets-y deux sacs à ordures épais, et de la litière ou de la sciure après chaque usage. Tu as de l’eau non potable? Une chaudière versée d’un coup tire la chasse.',
      'Choisis un endroit à au moins 30 m d’un puits, d’un ruisseau ou d’un lac, plus bas que ton eau, et à plus de 6 m de la maison ou du camp.',
      'Creuse un trou large de deux pelles et creux jusqu’à la taille. Garde la terre à côté.',
      'Si de l’eau apparaît au fond, arrête : remets de la terre et choisis plus haut. Il faut du sol sec sous le trou.',
      'Pose deux planches solides en travers, ou une chaise percée. Ajoute un écran de bâche et une corde pour se tenir.',
      'Après chaque usage, jette une pelletée de terre ou de cendre froide, puis remets un couvercle contre les mouches.',
      'Lave-mains à côté : un bidon avec un petit trou bouché par une vis, un savon attaché. Desserre la vis, l’eau coule en filet.',
      'Quand il reste 50 cm, remplis de terre en monticule, marque l’endroit et creuse ailleurs.',
    ],
    eviter: ['Ne tire pas la chasse si le sous-sol refoule.', 'N’entre pas dans un trou plus creux que la taille : les parois s’effondrent sans prévenir.', 'Jamais dans un fossé ni une zone inondable.', 'Avant de creuser sur ton terrain, pense au gaz et à l’électricité enterrés.'],
    savoir: ['Sol gelé ou roc : reste aux sacs doublés dans une chaudière.', 'Personne malade de diarrhée : une chaudière à elle, vidée dans la latrine.'],
    sources: [IFRC],
  },
];
