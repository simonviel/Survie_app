import type { Saison } from '../lib/saison';
import type { Guide } from './types';

/** « Qu'est-ce qui arrive ? » : d'abord rester ou partir, ensuite les gestes. */
export interface Sinistre { id: string; nom: string; icone: string; tete: 'pars' | 'reste' | 'selon'; mot: string; pars?: string; reste?: string; rdv?: 0 | 2; liens: string[]; saisons?: Saison[] }

export const SINISTRES: Sinistre[] = [
  { id: 'incendie', nom: 'Feu dans la maison', icone: 'flamme', tete: 'pars', mot: 'Sors tout de suite', pars: 'Toujours, dès que l’avertisseur sonne. Tu appelles le 911 une fois dehors.', reste: 'La porte est chaude et il n’y a pas d’autre sortie. Ferme-toi alors dans la pièce.', rdv: 0, liens: ['brulure', 'monoxyde'] },
  { id: 'inondation', nom: 'Inondation', icone: 'vagues', tete: 'selon', mot: 'Pars avant que l’eau arrive', pars: 'On te le demande, ou l’eau menace ta sécurité. La route doit encore être sèche.', reste: 'L’eau est loin et personne ne t’a dit de partir. Prépare la maison et tes sacs.', rdv: 2, liens: ['digue', 'puits', 'couper-services', 'eau-traiter', 'generatrice'] },
  { id: 'feu-foret', nom: 'Feu de forêt', icone: 'arbre', tete: 'selon', mot: 'Pars au premier avis', pars: 'On te le demande, ou tu ne te sens plus en sécurité. N’attends pas de voir les flammes.', reste: 'Il n’y a que de la fumée : ferme tout et respire de l’air filtré.', rdv: 2, liens: ['air-propre', 'couper-services'], saisons: ['doux', 'chaud'] },
  { id: 'deversement', nom: 'Fuite toxique', icone: 'gaz', tete: 'reste', mot: 'Rentre et bouche tout', pars: 'Quand les autorités le demandent. Si tu es dehors près de la fuite, éloigne-toi d’abord.', reste: 'Partout ailleurs. Une maison fermée protège mieux qu’une auto dans un nuage.', liens: ['empoisonnement'] },
  { id: 'tornade', nom: 'Tornade, grand vent', icone: 'tornade', tete: 'reste', mot: 'Au sous-sol, loin des fenêtres', pars: 'D’une maison mobile, d’une roulotte, d’un cabanon ou d’une auto, vers un bâtiment solide.', reste: 'Dans une maison solide. Descends tout de suite.', liens: ['couper-services', 'toit'], saisons: ['chaud'] },
  { id: 'seisme', nom: 'Tremblement de terre', icone: 'seisme', tete: 'reste', mot: 'Sous une table, tiens-toi', pars: 'Après les secousses, si la maison est endommagée ou si ça sent le gaz.', reste: 'Pendant les secousses. On se blesse surtout en courant dehors.', rdv: 0, liens: ['debris', 'couper-services', 'fracture', 'hemorragie'] },
  { id: 'orage', nom: 'Orage et foudre', icone: 'eclair', tete: 'reste', mot: 'Rentre jusqu’à 30 minutes après', reste: 'Dans un bâtiment, ou dans une auto à toit dur, vitres fermées.', liens: ['rcr', 'brulure'], saisons: ['chaud'] },
  { id: 'tempete', nom: 'Tempête d’hiver', icone: 'froid', tete: 'reste', mot: 'Reste où tu es', pars: 'Si la maison devient trop froide et que la route est ouverte : va chez un proche ou dans un refuge.', reste: 'À la maison, ou dans ton auto si tu es pris sur la route.', liens: ['garder-chaleur', 'monoxyde', 'hypothermie', 'auto'], saisons: ['froid'] },
  { id: 'glissement', nom: 'Glissement de terrain', icone: 'pente', tete: 'pars', mot: 'Éloigne-toi du talus', pars: 'Si on te le demande, ou si tu vois des fissures, un bombement ou de l’eau qui sort d’un talus près de la maison.', reste: 'Le sol bouge déjà et tu es à l’intérieur. Va au bout de la maison opposé au talus.', rdv: 2, liens: ['couper-services', 'fracture'], saisons: ['doux'] },
];
export const sinistre = (id: string) => SINISTRES.find((s) => s.id === id);
/** Le feu dans la maison reste premier. Ensuite, ce que la saison rend probable. */
export const sinistresDe = (s: Saison) => [...SINISTRES].sort((a, b) => rang(a, s) - rang(b, s));
const rang = (x: Sinistre, s: Saison) => (x.id === 'incendie' ? 0 : x.saisons?.includes(s) ? 1 : x.saisons ? 3 : 2);

const QS = 'Gouvernement du Québec';

export const GUIDES_SINISTRES: Guide[] = [
  {
    id: 'incendie', cat: 'sinistres', titre: 'Feu dans la maison',
    mots: 'incendie feu maison fumée flammes brûle avertisseur alarme évacuer sortir cuisine',
    appel: 'Sors d’abord, appelle le 911 ensuite. Pris à l’intérieur : appelle de la fenêtre.',
    etapes: [
      'Réveille tout le monde et sors sans rien ramasser. Ferme les portes derrière toi : ça ralentit le feu.',
      'S’il y a de la fumée, avance à quatre pattes. L’air est meilleur près du plancher.',
      'Touche la porte et la poignée avant d’ouvrir. Si c’est chaud, n’ouvre pas et prends une autre sortie, comme une fenêtre.',
      'Pas d’autre sortie : bouche le bas de la porte avec un drap ou un vêtement, et signale-toi à la fenêtre.',
      'Va au point de rassemblement, compte tout le monde et appelle le 911.',
      'Ne retourne jamais à l’intérieur. Dis aux pompiers qui manque et où la personne pourrait être.',
    ],
    eviter: ['Ne retourne pas chercher une personne, un animal ou un objet : les pompiers sont équipés pour ça.', 'Ne prends pas l’ascenseur.'],
    savoir: ['Après le feu, attends l’accord des pompiers et reviens de jour. Prends des photos avant de nettoyer et garde tes reçus.', 'Jette les médicaments restés plus de 6 heures dans un frigo sans courant : rapporte-les à la pharmacie.'],
    sources: [`${QS}, Incendie à la maison`, `${QS}, dépliant sur l’évacuation en cas d’incendie`],
  },
  {
    id: 'inondation', cat: 'sinistres', titre: 'Inondation',
    mots: 'inondation eau sous-sol crue rivière déborde refoulement égout pluie dégât',
    appel: 'Quelqu’un est pris dans l’eau, ou un fil électrique est tombé : 911. N’entre pas dans l’eau.',
    etapes: [
      'L’eau menace et tu as les pieds au sec : coupe le disjoncteur principal, sans toucher à un autre objet de métal.',
      'L’eau est déjà au sous-sol : n’y descends pas, ne touche à rien et appelle Hydro-Québec.',
      'Ferme le gaz naturel et les bonbonnes de propane.',
      'Monte à l’étage les papiers, les médicaments, les produits chimiques et ce qui est au sous-sol. Bouche le drain de plancher.',
      'Remplis des contenants d’eau potable : 6 litres par personne pour 3 jours, et autant pour cuisiner et te laver.',
      'Pars avec tes sacs si on te le demande ou si tu n’es plus en sécurité. Dis à la ville et à tes proches où tu vas.',
    ],
    eviter: ['Ne traverse jamais une zone inondée, ni à pied ni en auto.', 'Ne démarre pas une auto qui a pris l’eau.', 'Pas de génératrice ni de pompe à essence à l’intérieur.', 'Ne bois pas l’eau du puits après l’inondation : attends l’analyse.'],
    savoir: [
      'Reviens seulement quand on te le permet, de jour. Regarde d’abord s’il y a des fils au sol, une odeur de gaz ou des murs penchés.',
      'Prends des photos avant de nettoyer. Appelle ta ville et ton assureur.',
      'Vide le sous-sol par tranches de 60 cm (2 pieds). Si l’eau remonte, attends 12 heures. Vider trop vite peut faire céder les murs.',
      'Nettoie et assèche en 24 à 48 heures, sinon la moisissure s’installe. Porte un masque N95, des gants et des lunettes.',
      'Un maître électricien doit vérifier avant de remettre le courant.',
      'Jette la nourriture qui a touché l’eau de l’inondation.',
    ],
    sources: [`${QS}, En cas d’inondation (2026)`],
  },
  {
    id: 'feu-foret', cat: 'sinistres', titre: 'Feu de forêt et fumée',
    mots: 'feu de forêt incendie fumée sopfeu évacuation smog n95 air qualité',
    appel: 'Difficulté à respirer ou douleur à la poitrine : 911. Malaise à cause de la fumée : 811, option 1.',
    etapes: [
      'Mets tes sacs dans l’auto maintenant, avec eau, médicaments, papiers, masques N95 et de quoi nourrir les animaux.',
      'Garde le réservoir au moins à moitié plein, ou l’auto électrique chargée.',
      'Choisis deux routes de sortie. Vérifie-les au 511 tant que le réseau marche.',
      'Au moment de partir, ferme portes et fenêtres et verrouille. Coupe l’eau, le gaz et l’électricité si on te le demande.',
      'Suis la route indiquée. En convoi, ne dépasse pas et ne t’arrête pas.',
      'Dis à la ville et à tes proches quand tu es parti et où tu vas. Reviens seulement quand c’est permis.',
    ],
    eviter: ['Ne prends pas une route fermée pour gagner du temps.', 'Pas de drone près du feu : il cloue les avions-citernes au sol.', 'Au retour, n’utilise ni balai ni aspirateur sur la suie : ils la remettent dans l’air.'],
    savoir: [
      'Fumée : reste à l’intérieur, ferme les fenêtres si la chaleur le permet, et mets le climatiseur en recirculation.',
      'Garde une pièce propre : filtre à air si tu en as un, pas de bougie ni de cuisson qui fume.',
      'Dehors, seul un N95 bien ajusté filtre la fumée. Il n’est pas fait pour les enfants.',
      'L’air peut être mauvais même si tu ne vois pas de fumée.',
    ],
    sources: [`${QS}, En cas de feux de forêt (2026)`],
  },
  {
    id: 'deversement', cat: 'sinistres', titre: 'Fuite toxique : se confiner',
    mots: 'déversement confinement matière dangereuse chimique nuage toxique train usine sirène ammoniac chlore gaz abri',
    appel: 'Tu as été éclaboussé, ou tu respires mal : 911, même si tu ne sens rien d’autre.',
    etapes: [
      'Dehors près de la fuite : éloigne-toi et avertis les autres. Ne touche pas au produit et ne fume pas.',
      'Rentre dans le bâtiment solide le plus proche, avec les animaux si c’est sans danger. Ferme portes et fenêtres.',
      'Éteins chauffage, climatiseur, ventilateurs et échangeur d’air.',
      'Bouche les fentes et les bouches d’air : serviettes mouillées, plastique et ruban adhésif.',
      'Éloigne-toi des fenêtres et écoute la radio ou les alertes.',
      'Reste jusqu’à ce que les autorités disent que c’est fini. Certains produits n’ont ni couleur ni odeur.',
    ],
    eviter: ['Ne va pas chercher les enfants à l’école ou à la garderie : ils y sont déjà confinés, et tu traverserais le nuage.', 'N’allume pas de poêle, de foyer ou de génératrice dans une maison bouchée.'],
    savoir: ['En auto : entre dans un bâtiment sûr s’il y en a un tout près. Sinon, éloigne-toi du danger en conduisant prudemment.', 'Quand c’est fini : débouche les entrées d’air, change les filtres, puis repars la ventilation.', 'On peut te dire de ne pas boire l’eau ou de ne pas manger ce qui vient du jardin.'],
    sources: [`${QS}, Accident impliquant des matières dangereuses`, `${QS}, Se mettre à l’abri`],
  },
  {
    id: 'tornade', cat: 'sinistres', titre: 'Tornade et vents violents',
    mots: 'tornade vent violent rafale tempête micro-rafale derecho sous-sol arbre toit',
    appel: 'Quelqu’un est blessé ou coincé, ou un fil est tombé : 911.',
    etapes: [
      'Descends au sous-sol. Sinon, va au rez-de-chaussée dans une petite pièce au centre : salle de bain, garde-robe ou corridor.',
      'Éloigne-toi des fenêtres et des portes. Protège ta tête avec tes bras, un oreiller ou un matelas.',
      'Maison mobile, roulotte ou cabanon : sors et va dans un bâtiment solide proche.',
      'En auto : ne reste pas sous un viaduc, le vent y est plus fort. Va dans un bâtiment solide.',
      'Dehors sans abri : couche-toi à plat ventre dans un fossé et couvre ta tête avec tes mains.',
      'Après, sors avec prudence. Regarde le toit, les murs, les vitres et les fils avant de marcher autour.',
    ],
    eviter: ['Pas de gymnase, d’église ni de grange : les grands toits tombent en premier.', 'Pas d’ascenseur.', 'N’approche jamais un fil tombé : le sol autour peut être sous tension.'],
    savoir: ['Un fil tombe sur ton auto : reste dedans et attends les secours.', 'Avant la saison : rentre ou attache les meubles de jardin, le BBQ et les bacs, et coupe les branches mortes.'],
    sources: [`${QS}, Vents violents et tornades`],
  },
  {
    id: 'seisme', cat: 'sinistres', titre: 'Tremblement de terre',
    mots: 'séisme tremblement terre secousse réplique table effondrement',
    appel: 'Quelqu’un est sous les débris, ou ça sent le gaz : 911, une fois dehors.',
    etapes: [
      'Reste à l’intérieur. Baisse-toi et mets-toi sous une table solide.',
      'Accroche-toi à la table jusqu’à la fin des secousses. Pas de table : accroupis-toi contre un mur intérieur et protège ta tête.',
      'Éloigne-toi des fenêtres, des miroirs, des bibliothèques et du foyer.',
      'Dehors : reste dehors, loin des bâtiments et des fils. En auto : arrête-toi, mais pas sur un pont ni sous un viaduc.',
      'Après : mets des souliers solides, vérifie les blessés et attends-toi à d’autres secousses.',
      'Cherche les fuites de gaz et d’eau, et ferme ce qui coule. Si la maison est abîmée, sors et n’y rentre pas.',
    ],
    eviter: ['Ne cours pas dehors pendant les secousses.', 'Pas d’allumette ni de briquet avant d’être sûr qu’il n’y a pas de fuite.', 'Dans un ascenseur : appuie sur tous les étages et sors au premier.'],
    savoir: ['En fauteuil roulant : bloque les roues et protège ta tête et ton cou.', 'Si une conduite d’eau est brisée en ville, ne bois pas l’eau du robinet avant de savoir si elle est bonne.'],
    sources: [`${QS}, Tremblements de terre`],
  },
  {
    id: 'orage', cat: 'sinistres', titre: 'Orage et foudre',
    mots: 'orage foudre éclair tonnerre grêle foudroyé',
    appel: 'Quelqu’un est frappé par la foudre : 911. Tu peux le toucher sans danger. S’il ne respire pas, commence la RCR.',
    etapes: [
      'Moins de 30 secondes entre l’éclair et le tonnerre : l’orage est à moins de 10 km. Mets-toi à l’abri tout de suite.',
      'Entre dans un bâtiment, ou dans une auto à toit dur. Sors de l’eau.',
      'À l’intérieur : reste loin des fenêtres, du bain, des éviers et des tuyaux. Débranche les appareils.',
      'Dehors sans abri : va au point le plus bas, loin des arbres isolés, des clôtures et des fils.',
      'Accroupis-toi, la tête sur les genoux, les bras par-dessus. Mets un sac ou une toile entre toi et le sol. Ne te couche pas.',
      'Attends 30 minutes après le dernier coup de tonnerre avant de ressortir.',
    ],
    eviter: ['Ne reste pas sous un arbre isolé.', 'Lâche ce qui est en métal ou long : canne à pêche, parapluie, vélo.'],
    savoir: ['En groupe, espacez-vous : la foudre peut passer d’une personne à l’autre.', 'Une personne foudroyée doit voir un médecin, même si elle semble bien.'],
    sources: [`${QS}, Orages violents et foudre`],
  },
  {
    id: 'tempete', cat: 'sinistres', titre: 'Tempête d’hiver et verglas',
    mots: 'tempête neige verglas blizzard poudrerie hiver pris auto route glace',
    appel: 'Pris sur la route : appelle le 911 et reste dans l’auto.',
    etapes: [
      'Reste à la maison. Vérifie l’eau, les médicaments, les piles et le bois. Charge les cells.',
      'Appelle les voisins qui vivent seuls.',
      'Pris en auto : reste dedans, allume les feux de détresse et attache quelque chose de voyant dehors.',
      'Dégage le tuyau d’échappement avant de partir le moteur, et recommence chaque fois que la neige monte.',
      'Fais rouler le moteur 10 minutes par demi-heure, une fenêtre entrouverte du côté à l’abri du vent.',
      'Bouge les bras et les jambes, et ne vous endormez pas tous en même temps.',
    ],
    eviter: ['Jamais de BBQ, de réchaud de camping ni de génératrice à l’intérieur.', 'Ne pars pas l’auto dans le garage, même la porte ouverte.', 'Ne marche pas chercher de l’aide si tu ne vois pas où aller.'],
    savoir: ['Pelleter : petites charges, plie les genoux, prends des pauses. Le froid et l’effort fatiguent le cœur.', 'Dans l’auto l’hiver : couverture, pelle, bougie et briquet, eau, collations, lampe.'],
    sources: [`${QS}, Consignes pendant une tempête hivernale ou de verglas`],
  },
  {
    id: 'glissement', cat: 'sinistres', titre: 'Glissement de terrain',
    mots: 'glissement terrain talus argile fissure éboulement coulée boue berge',
    appel: 'Le sol a bougé ou une maison est touchée : éloigne-toi, puis 911.',
    etapes: [
      'Surveille le talus au printemps, en automne et après de fortes pluies : fissures, bombement, sol qui s’affaisse, eau qui sort.',
      'Tu vois un de ces signes : éloigne-toi, avertis les voisins et la ville.',
      'Dehors quand ça bouge : sors de la trajectoire, sur le côté. Reste loin des berges, des arbres et des poteaux.',
      'À l’intérieur sans pouvoir sortir : va au bout de la maison le plus loin du talus, sous un meuble solide, et tiens-toi.',
      'En auto : surveille la route, elle peut être effondrée ou couverte de boue.',
      'Reste loin ensuite. Le terrain autour peut glisser à son tour.',
    ],
    eviter: ['Ne t’approche pas pour regarder ou prendre des photos.', 'Près d’un talus : pas de remblai ni de piscine en haut, pas de creusage en bas, pas d’eau dirigée dedans.'],
    savoir: ['L’argile de la vallée du Saint-Laurent peut glisser loin et vite, même sur un terrain presque plat.'],
    sources: [`${QS}, Glissement de terrain`],
  },
];
