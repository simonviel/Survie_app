import type { Guide } from './types';

/** Guides pour tenir plus longtemps : conserves, eau de pluie, latrine, savon. Faits vérifiés, textes maison. */
const USDA = 'Département de l’agriculture des États-Unis, Complete Guide to Home Canning, guide 5 (2015)';
const MAPAQ = 'MAPAQ, mise en conserve d’aliments peu acides';
const SC = 'Santé Canada, salubrité de l’eau et des aliments en situation d’urgence';
const CDC = 'CDC, Collecting Rainwater and Your Health';
const IFRC = 'Croix-Rouge internationale, lignes directrices d’assainissement d’urgence (2019)';
const OMS = 'Organisation mondiale de la santé, solutions de rechange au savon (2020)';
const LAV = 'Global Handwashing Partnership, fabrication du savon (2014)';

export const GUIDES_AUTONOMIE: Guide[] = [
  {
    id: 'conserves', cat: 'nourriture', titre: 'Sauver la viande du congélateur',
    mots: 'conserve viande congélateur dégel autoclave presto pots mason botulisme panne poulet chasse orignal chevreuil canning',
    quand: 'La panne dure et le congélateur dégèle : tu as environ 2 jours, porte fermée.',
    etapes: [
      'Sous zéro dehors : mets la viande dans une glacière fermée, à l’ombre et loin des animaux. C’est le plus simple.',
      'Sinon, cuis d’abord ce qui dégèle, et mangez-le dans les 2 heures. Le reste attend dans le congélateur fermé.',
      'Pour garder des mois : conserves à l’autoclave seulement, celui qui a un manomètre ou un poids. Un autocuiseur ou un Instant Pot ne suffit pas.',
      'Viande en morceaux : fais-la brunir ou cuire à moitié, enlève le gras, remplis des pots propres de 500 ml, couvre de bouillon bouillant et laisse 2,5 cm vides. Volaille : 3 cm.',
      'Essuie le bord, mets un disque neuf, visse sans forcer.',
      'Laisse sortir la vapeur de l’autoclave 10 minutes, puis monte à la pression : 10 lb avec un poids, 11 lb avec un manomètre à cadran.',
      'Compte 75 minutes à cette pression, sans jamais descendre. Si elle baisse, recommence le compte. Pots de 1 litre : 90 minutes.',
      'Éteins et laisse la pression retomber toute seule. Le lendemain, un couvercle bien scellé est creux et ne bouge pas.',
    ],
    eviter: ['Jamais de viande, de légumes ou de soupe dans une simple marmite d’eau bouillante : le botulisme survit, ne se voit pas et ne se goûte pas.', 'Couvercle bombé, liquide qui gicle, odeur étrange : jette sans goûter.', 'Pas d’autoclave ni de réchaud au gaz dans la maison sans hotte : dehors.'],
    savoir: ['Au-dessus de 300 m d’altitude, il faut 15 lb avec un poids.', 'Regarde ton gaz avant de commencer : il faut une bonne heure et demie de feu par tournée.', 'Une recette vérifiée (USDA, Bernardin) se suit à la lettre, pot et temps compris.'],
    sources: [USDA, MAPAQ, SC],
  },
  {
    id: 'eau-pluie', cat: 'eau', titre: 'Ramasser l’eau de pluie', outil: 'pluie',
    mots: 'pluie toit gouttière baril citerne bâche récupérer eau',
    etapes: [
      'Prends l’eau d’un toit de tôle ou d’une bâche propre. Un toit de bardeaux convient pour la toilette et le lavage.',
      'Laisse couler le début de la pluie, le premier millimètre au moins : il lave la poussière et les fientes.',
      'Dévie la descente de la gouttière vers un baril ou un bac propre, avec une moustiquaire ou un linge par-dessus.',
      'Pas de gouttière : tends une bâche en pente, attachée aux quatre coins, avec un chaudron au point le plus bas. 10 mm de pluie sur une bâche de 3 m sur 3 m donnent jusqu’à 90 litres.',
      'Traite toujours avant de boire : filtre, puis bouillir 1 minute, ou eau de Javel.',
      'Couvre les barils, et vide au moins tous les 10 jours l’eau qui ne sert pas : les moustiques s’y installent.',
    ],
    eviter: ['Ne bois pas l’eau d’un toit traité contre la mousse, d’un toit de cèdre traité ou d’un toit avec du plomb : bouillir n’enlève pas les produits chimiques.', 'N’utilise pas de baril qui a contenu des produits chimiques.', 'Pas d’eau de pluie après un feu proche ou un déversement : la cendre et les produits tombent avec.'],
    savoir: ['1 mm de pluie sur 1 m² donne 1 litre. Un toit de 80 m² sous 10 mm de pluie donne environ 575 litres.', 'Un baril de 200 litres plein pèse 200 kg : installe-le sur du solide avant la pluie.'],
    sources: [CDC, SC],
  },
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
  {
    id: 'savon', cat: 'hygiene', titre: 'Se laver sans savon, et en faire',
    mots: 'savon cendre lessive soude caustique saindoux suif laver mains fabriquer',
    etapes: [
      'Pas de savon : frotte tes mains mouillées 20 secondes avec de la cendre de bois froide, puis rince. C’est moins bon que le savon, et mieux que l’eau seule.',
      'Garde le savon pour deux moments : après la toilette et avant de toucher à la nourriture.',
      'Pour en faire, il faut de la soude caustique pure (hydroxyde de sodium), une balance, des gants et des lunettes. La cendre donne une lessive de force inconnue.',
      'Pèse : 1 kg de saindoux fondu et filtré, 130 g de soude, 300 g d’eau froide. Au gramme près.',
      'Dehors, verse la soude dans l’eau, jamais l’eau dans la soude. Ça chauffe et ça fume. Plat en plastique épais ou en acier inoxydable, jamais en aluminium.',
      'Quand la soude et le gras sont tièdes tous les deux, verse la soude dans le gras en filet et brasse jusqu’à une texture de crème épaisse.',
      'Coule dans un moule, couvre d’une serviette, attends 1 à 2 jours, puis coupe avec des gants.',
      'Laisse sécher 4 semaines à l’air avant de t’en servir.',
    ],
    appel: 'Soude dans l’œil ou sur la peau : rince à l’eau courante au moins 15 minutes, puis appelle le Centre antipoison, 1 800 463-5060.',
    eviter: ['Cette recette vaut pour le saindoux seulement. Un autre gras demande une autre quantité de soude.', 'Pas d’enfants ni d’animaux autour. La soude brûle la peau et peut rendre aveugle.', 'Pas de vinaigre sur la peau brûlée par la soude : de l’eau, longtemps.'],
    savoir: ['Une barre qui brûle ou pique les mains contient encore de la soude : attends, ou jette-la.', 'Quelques barres de savon en réserve coûtent moins cher et durent des années.'],
    sources: [OMS, LAV],
  },
];
