const DP = 'domaine public, tirées des livres Kiwix et retouchées (textes en français).';
const SOINS = `Images : armée américaine, manuel FM 4-25.11, ${DP}`;
const NOEUDS = `Images : armée américaine, manuel FM 5-125, ${DP}`;
const SURVIE = `Images : armée et Marines américains, manuels de survie, ${DP}`;
const SERVIER = 'Image : Servier Medical Art (https://smart.servier.com), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)';

/** Images libres qui remplacent un dessin. Clé : guide, puis numéro d'étape à partir de 0 (« avant » : pour reconnaître, au-dessus des étapes; « plus » : après les étapes). */
export interface ImageLibre { src: string; alt: string; legende?: string }
export const IMAGES: Record<string, { avant?: ImageLibre; etapes: Record<number, ImageLibre>; plus?: ImageLibre[]; credit: string }> = {
  etouffement: {
    etapes: {
      1: { src: 'guides/tapes-dos.webp', alt: 'La personne est penchée loin vers l’avant, une main la soutient sous la poitrine, l’autre main frappe entre les omoplates.' },
      2: { src: 'guides/poussees-ventre.webp', alt: 'À gauche, l’endroit où pousser : sous les côtes, au-dessus du nombril. À droite, quelqu’un derrière la personne, les bras autour de son ventre, pousse vers l’intérieur et le haut.' },
      4: { src: 'guides/bebe-dos.webp', alt: 'Bébé à plat ventre sur l’avant-bras appuyé sur la cuisse, tête plus basse que le corps, une main frappe entre les omoplates.' },
    },
    plus: [{ src: 'guides/poussees-poitrine.webp', alt: 'À gauche, le milieu du sternum. À droite, les bras passent sous les aisselles et tirent droit vers l’arrière.', legende: 'Femme enceinte, ou ventre trop gros : pousse au milieu de la poitrine' }],
    credit: 'Images : armée américaine, manuel MD0532, domaine public. Tapes dans le dos : Trakotako, CC BY-SA 4.0, agrandie. Bébé : BruceBlaus, CC BY-SA 4.0, recadrée. Via Wikimedia Commons.',
  },
  plantes: {
    avant: { src: 'guides/carotte-moreau.webp', alt: 'Plante à petites fleurs blanches groupées en parasols, tiges rougeâtres, feuilles découpées et dentées.', legende: 'Carotte à Moreau, mortelle : parasols de fleurs blanches, tige rougeâtre ou rayée de pourpre, près de l’eau' },
    etapes: {},
    credit: 'Photo : Williammehlhorn, domaine public, via Wikimedia Commons.',
  },
  hemorragie: {
    etapes: {
      1: { src: 'guides/pansement-epais.webp', alt: 'Un gros tampon de tissu est posé sur le premier pansement, puis une bande serrée tient le tout sur le mollet.' },
    },
    plus: [{ src: 'guides/garrot.webp', alt: 'Quatre temps. 1 : la bande est nouée une fois sur la cuisse, au-dessus du genou. 2 : un bâton est posé sur le nœud. 3 : la bande est nouée par-dessus et le bâton est tourné. 4 : le bâton est attaché à la jambe avec les bouts.', legende: 'Pas de garrot? Bande large d’au moins 4 cm et bâton solide.' }],
    credit: SOINS,
  },
  rcr: {
    etapes: {
      3: { src: 'guides/menton.webp', alt: 'À gauche, tête à plat : la langue bouche la gorge. À droite, une main pousse le front vers l’arrière, l’autre soulève le menton : l’air passe.' },
    },
    credit: SOINS,
  },
  inconscient: {
    etapes: {
      2: { src: 'guides/position-cote.webp', alt: 'Personne couchée sur le côté, genou du dessus plié devant elle, tête posée sur la main, bouche vers le sol.' },
    },
    credit: `${SERVIER}.`,
  },
  'crise-cardiaque': {
    avant: { src: 'guides/infarctus.webp', alt: 'Où ça fait mal : au milieu de la poitrine surtout, et parfois jusqu’à la mâchoire, au cou et aux bras.', legende: 'Où ça peut faire mal. Parfois, c’est seulement un malaise.' },
    etapes: {},
    credit: `${SERVIER}, recadrée, mots ajoutés.`,
  },
  brulure: {
    avant: { src: 'guides/brulures.webp', alt: 'Trois coupes de peau. 1er degré : rouge. 2e degré : cloques. 3e degré : la peau est détruite en profondeur.', legende: 'Profonde : blanche, brune ou noire. Elle peut faire peu mal, et c’est la plus grave : 911.' },
    etapes: {},
    credit: `${SERVIER}, trois images réunies, mots ajoutés.`,
  },
  plaie: {
    etapes: {
      0: { src: 'guides/laver-mains.webp', alt: 'Deux mains qui se frottent sous l’eau qui coule.' },
    },
    credit: `${SERVIER}.`,
  },
  tique: {
    etapes: {
      0: { src: 'guides/tique.webp', alt: 'Quatre temps. 1 : une pince fine s’approche de la tique sur le bras. 2 : la pince serre la tique au ras de la peau. 3 : on tire droit vers le haut. 4 : on lave la peau.' },
      3: { src: 'guides/lyme.webp', alt: 'Bras avec une tache rouge au centre et un grand anneau rouge autour, comme une cible.' },
    },
    credit: 'Images : CDC (États-Unis), domaine public, offertes gratuitement sur cdc.gov; photo de James Gathany, recadrée. Le CDC n’appuie pas cette app.',
  },
  bandages: {
    etapes: {
      1: { src: 'guides/bande-tete.webp', alt: 'Trois temps, de profil : triangle sur le front, bouts croisés derrière la tête, bouts noués sur le front.' },
      2: { src: 'guides/bande-main.webp', alt: 'Cinq temps : main sur le triangle, pointe rabattue sur les doigts, côtés croisés sur la main, bouts autour du poignet, nœud.' },
      3: { src: 'guides/bande-paume.webp', alt: 'Six temps : la bande part de la paume, croise sur le dos de la main, revient dans la paume et se noue au poignet.' },
      4: { src: 'guides/bande-jambe.webp', alt: 'Trois temps : la bande tourne en spirale autour du mollet, vers le haut et vers le bas, puis se noue.' },
      5: { src: 'guides/bande-genou.webp', alt: 'Trois temps : bande sur le genou plié, bouts croisés derrière, nœud sur le côté.' },
      6: { src: 'guides/bande-pied.webp', alt: 'Cinq temps : pied sur le triangle, pointe rabattue sur les orteils, côtés croisés sur le pied, bouts autour de la cheville, nœud.' },
    },
    credit: SOINS,
  },
  fracture: {
    etapes: {
      3: { src: 'guides/attelle-bras.webp', alt: 'Trois temps : attelle rembourrée attachée à l’avant-bras, bras dans le bas de la chemise retourné, bande qui tient le bras contre le corps.' },
    },
    plus: [
      { src: 'guides/echarpe.webp', alt: 'Quatre temps : le triangle passe sous le bras, les bouts se nouent sur le côté du cou, la pointe se rentre au coude, une bande tient le bras contre le corps.', legende: 'Écharpe : la main un peu plus haute que le coude, les doigts visibles' },
      { src: 'guides/attelle-jambe.webp', alt: 'Personne couchée, deux bâtons rembourrés le long de la jambe, attachés au-dessus et en dessous de la fracture.', legende: 'Jambe : un bâton de chaque côté, sans nœud sur la fracture' },
      { src: 'guides/jambe-saine.webp', alt: 'Personne couchée, les deux jambes attachées ensemble avec des foulards et des ceintures, du rembourrage entre elles.', legende: 'Rien pour faire une attelle? Attache-la à l’autre jambe' },
    ],
    credit: SOINS,
  },
  'eau-froide': {
    etapes: {
      4: { src: 'guides/position-help.webp', alt: 'Personne qui flotte avec une veste, genoux ramenés contre la poitrine et bras serrés autour.' },
    },
    credit: SURVIE,
  },
  abri: {
    etapes: {
      2: { src: 'guides/abri-bache.webp', alt: 'Bâche attachée entre deux arbres, en pente, le dos au vent.' },
      3: { src: 'guides/abri-debris.webp', alt: '1 : une grosse branche appuyée sur une souche, avec des branches de chaque côté. 2 : le tout couvert d’une couche épaisse de feuilles.' },
    },
    plus: [
      { src: 'guides/abri-appentis.webp', alt: 'Toit en pente fait de branches entre deux arbres, avec un petit mur de bûches devant, de l’autre côté du feu.', legende: 'Appentis : le mur de bûches renvoie la chaleur du feu vers toi' },
    ],
    credit: SURVIE,
  },
  'abri-neige': {
    etapes: {
      1: { src: 'guides/mur-neige.webp', alt: 'Personne couchée derrière un mur de neige en fer à cheval, face au vent, sous une bâche.' },
      2: { src: 'guides/abri-sapin.webp', alt: 'Coupe d’un trou creusé dans la neige autour d’un sapin, couvert de branches, avec du sapinage au fond.' },
      3: { src: 'guides/abri-tronc.webp', alt: 'Tronc tombé dont le dessous est vidé, fermé sur le côté par des rondins.' },
      5: { src: 'guides/abri-neige.webp', alt: 'Coupe d’une grotte de neige : le lit est plus haut que l’entrée, un trou d’air traverse le toit et l’entrée est fermée par un bloc percé.' },
    },
    credit: SURVIE,
  },
  feu: {
    etapes: {
      0: { src: 'guides/feu-base.webp', alt: 'Petit feu sur une plateforme de bûches vertes posées côte à côte sur la neige.' },
      4: { src: 'guides/feu-montages.webp', alt: 'Quatre façons de placer le bois : en tipi, en appentis, en croix, en pyramide.' },
    },
    plus: [
      { src: 'guides/feu-trou.webp', alt: 'Deux trous reliés sous terre : le feu dans l’un, l’air entre par l’autre. Un chaudron est posé sur le trou du feu.', legende: 'Grand vent ou peu de bois : feu dans un trou, l’air entre par l’autre' },
    ],
    credit: SURVIE,
  },
  signaux: {
    etapes: {
      1: { src: 'guides/miroir.webp', alt: 'La main libre tendue vers l’avion, le miroir près de l’autre main : le reflet doit passer entre les doigts, sur l’avion.' },
    },
    credit: SURVIE,
  },
  boussole: {
    etapes: {
      2: { src: 'guides/ombre.webp', alt: 'Trois temps : marquer le bout de l’ombre d’un bâton, marquer encore 20 minutes plus tard, puis se placer la première marque à gauche et la deuxième à droite pour regarder le nord.' },
      3: { src: 'guides/polaire.webp', alt: 'Ciel de nuit : le bord de la Grande Ourse et Cassiopée pointent vers l’étoile Polaire. Le nord est juste en dessous, à l’horizon.' },
    },
    credit: SURVIE,
  },
  noeuds: {
    etapes: {
      0: { src: 'guides/noeud-plat.webp', alt: 'Trois temps du nœud plat.' },
      1: { src: 'guides/noeud-ecoute.webp', alt: 'Trois temps du nœud d’écoute.' },
      2: { src: 'guides/noeud-chaise.webp', alt: 'Trois temps du nœud de chaise.' },
      3: { src: 'guides/noeud-tour-mort.webp', alt: 'Un tour mort sur un poteau, puis deux demi-clés sur la corde.' },
      4: { src: 'guides/noeud-cabestan.webp', alt: 'Nœud de cabestan fait au milieu d’une corde, puis au bout d’une corde.' },
      5: { src: 'guides/noeud-roulant.webp', alt: 'Deux tours et une demi-clé autour d’une perche : le nœud tient dans un sens.' },
      6: { src: 'guides/brelage.webp', alt: 'Quatre temps du brelage de deux perches en croix.' },
    },
    credit: NOEUDS,
  },
  fabriquer: {
    etapes: {
      0: { src: 'guides/raquette.webp', alt: 'Raquette vue de dessus : cinq perches liées à la pointe, écartées à l’arrière par des traverses.' },
      1: { src: 'guides/raquette-attache.webp', alt: 'Botte attachée à la traverse avant par une corde qui passe derrière le talon.' },
      2: { src: 'guides/lunettes-neige.webp', alt: 'Personne en capuchon avec des lunettes à fentes, et deux modèles : en écorce et en sangle.' },
      3: { src: 'guides/corde-fibres.webp', alt: 'Trois temps : nouer un bout, tordre les deux brins à droite, les enrouler ensemble à gauche.' },
      4: { src: 'guides/sac-fer-a-cheval.webp', alt: 'Quelqu’un roule une couverture au sol, puis la porte attachée en travers du dos.' },
    },
    credit: SURVIE,
  },
  'eau-traiter': {
    etapes: {
      0: { src: 'guides/filtre-eau.webp', alt: 'Deux filtres : des tissus tendus sur un trépied, et une bouteille retournée remplie de couches de sable et de charbon.' },
    },
    credit: SURVIE,
  },
  charpente: {
    etapes: {
      1: { src: 'guides/epissure-planches.webp', alt: 'Deux pièces de bois mises bout à bout, prises entre deux planches plus longues que le joint.' },
      2: { src: 'guides/epissure-moitie.webp', alt: 'Deux pièces de bois entaillées à la moitié de leur épaisseur et superposées.' },
      3: { src: 'guides/mur-diagonales.webp', alt: 'Charpente de deux murs en coin : une pièce diagonale traverse les montants dans chaque sens.' },
    },
    credit: `Images : armée américaine, manuel TM 3-34.47, ${DP}`,
  },
};
