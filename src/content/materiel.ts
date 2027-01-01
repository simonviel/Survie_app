import type { IdGuide } from './menu';

/** Matériel que les guides nomment, relié à l'inventaire. Les mots sont cherchés sans accent ni majuscule. */
export interface Materiel {
  id: string; nom: string;
  /** Reconnaît le nom écrit dans l'inventaire. */ inv?: RegExp;
  /** Types de l'inventaire qui conviennent toujours. */ types?: string[];
  /** Reconnaît l'étape du guide qui s'en sert. */ geste: RegExp;
  /** Se trouve souvent dans une trousse de premiers soins : à vérifier, jamais promis. */ trousse?: boolean;
  /** Déjà un type de l'inventaire : pas besoin de l'offrir une deuxième fois. */ connu?: string;
}
/** Coussinet abdominal : une grande compresse épaisse. Un coussinet chauffant n'en est pas une. */
/** Pour rincer une plaie, sans aiguille. Pas celle d'un médicament : insuline, sirop, auto-injecteur. */
export const SERINGUE = /^seringues?\b(?!.*(insuline|avec aiguille|dos(e|age)|medicament|sirop|inject|epi|adrenaline|glucagon|naloxone|graisse))/;
export const COUSSINET = /(cous+inet|pansement|tampon|compresse)s? (sterile?s? )?(abdo|absorbant)|\babd pads?\b|cous+inets? steriles?/;
/** En aluminium : coupe le vent, mais n'est pas une couverture chaude. */
export const SURVIE = /^(?!.*(laine|polar|duvet|couchage)).*(couvertures?.*(survie|urgence|sauvetage|secours|\balu|mylar|spatiale)|(space|emergency|foil|thermal) blanket|\bmylar\b)/;
export const STERI = /steri ?strip|bandelettes? (de|adhesive)/;
export const MATERIEL: Materiel[] = [
  { id: 'garrot', nom: 'Garrot', inv: /garrot|tourniquet/, geste: /garrot/ },
  // Un petit pansement ne sert jamais pour un gros saignement ni une brûlure : la compresse est une chose à part.
  { id: 'hemostatique', nom: 'Gaze hémostatique', inv: /hemostat|quick ?clot|quikclot|celox/, types: ['x-hemostatique'], geste: /gaze hemostatique/, connu: 'x-hemostatique' },
  { id: 'compresse', nom: 'Gazes et compresses', inv: new RegExp(`\\bgazes?\\b(?! hemostat)|compresses?\\b(?! (froide|chaude))|${COUSSINET.source}`), types: ['x-gaze'], geste: /compresse|\bgaze/, trousse: true, connu: 'x-gaze' },
  { id: 'pression', nom: 'Bandage compressif', inv: /compressif|israelien/, types: ['x-pression'], geste: /serre un bandage/, connu: 'x-pression' },
  { id: 'pansement', nom: 'Petits pansements', inv: /pansements?\b(?! (compressif|hemostat|israel|pour|anti|gel|de gel|brul|ampoule|gastri))|plasteur|band ?aid/, geste: /pansement/, trousse: true },
  { id: 'onguent', nom: 'Onguent antibiotique', inv: /polysporin|onguent antibio/, types: ['x-onguent'], geste: /onguent/, trousse: true, connu: 'x-onguent' },
  { id: 'seringue', nom: 'Seringue pour rincer', inv: SERINGUE, types: ['x-seringue'], geste: /seringue sans aiguille/, connu: 'x-seringue' },
  { id: 'serum', nom: 'Sérum physiologique', inv: /serum phys|saline/, types: ['x-serum'], geste: /serum physiologique/, connu: 'x-serum' },
  { id: 'tensor', nom: 'Bandage élastique', inv: /tensor|(bandage|bande) elastique/, types: ['x-tensor'], geste: /bandage elastique/, trousse: true, connu: 'x-tensor' },
  { id: 'froid', nom: 'Sac de froid', inv: /sac (de )?froid|ice ?pack|compresses? froide/, types: ['x-froid'], geste: /^froid|froid enveloppe/, connu: 'x-froid' },
  { id: 'ciseaux', nom: 'Ciseaux', inv: /ciseaux/, types: ['x-ciseaux'], geste: /taille un triangle/, trousse: true, connu: 'x-ciseaux' },
  { id: 'steri', nom: 'Bandelettes (Steri-Strip)', inv: STERI, types: ['x-steri'], geste: /bandelette/, trousse: true, connu: 'x-steri' },
  { id: 'bandage', nom: 'Bandage triangulaire', inv: /bandages?\b(?! (compressif|elastique|israel|adhesif))|triangulaire/, geste: /attache la|triangle|echarpe|noue/, trousse: true },
  { id: 'gants', nom: 'Gants jetables', inv: /gants? (jetable|de nitrile|en nitrile|nitrile|medica|de latex|en latex|latex)|nitrile/, geste: /gants/, trousse: true },
  { id: 'dea', nom: 'Défibrillateur (DEA)', inv: /\bdea\b|defibrillateur/, geste: /\bdea\b/ },
  { id: 'aspirine', nom: 'Aspirine (AAS)', inv: /aspirin|\baas\b|asaphen/, geste: /aspirine/ },
  { id: 'epinephrine', nom: 'Auto-injecteur d’épinéphrine', inv: /epi ?pen|epinephrine|allerject|auto ?injecteur/, geste: /auto injecteur/ },
  { id: 'pompe', nom: 'Pompe pour l’asthme', inv: /ventolin|salbutamol|airomir|bricanyl|(pompe|inhalateur).*asthme/, types: ['x-pompe'], geste: /pompe de soulagement/, connu: 'x-pompe' },
  { id: 'naloxone', nom: 'Naloxone', inv: /naloxone|narcan/, geste: /naloxone/ },
  { id: 'rehydratation', nom: 'Sels de réhydratation', inv: /rehydrat|gastrolyte|pedialyte|hydralyte|electrolyte/, geste: /sels de rehydratation/ },
  { id: 'glucose', nom: 'Glucose ou sucre rapide', inv: /glucose|dex ?4|dextro/, geste: /glucose/ },
  { id: 'fievre', nom: 'Acétaminophène ou ibuprofène', inv: /acetaminophene|tylenol|ibuprofene|advil|motrin|tempra/, types: ['mat-fievre', 'x-acetaminophene', 'x-ibuprofene'], connu: 'x-acetaminophene', geste: /^medicament|l etiquette/ },
  { id: 'thermometre', nom: 'Thermomètre', inv: /thermometre/, geste: /temperature|thermometre/, trousse: true },
  { id: 'pince', nom: 'Pince fine ou tire-tique', inv: /pince (fine|a epiler|a echarde|a tique)|tire ?tique/, geste: /pince fine/, trousse: true },
  { id: 'attelle', nom: 'Attelle', inv: /attelle|\bsam\b/, geste: /attelle/, trousse: true },
  { id: 'masque', nom: 'Masques N95', inv: /masque|\bn95\b|\bkn95\b/, geste: /masque/ },
  { id: 'savon', nom: 'Savon', inv: /\bsavon/, geste: /savon/ },
  { id: 'couverture', nom: 'Couverture', inv: new RegExp(`(?!${SURVIE.source})^.*(couverture|sac de couchage)`), types: ['couverture'], geste: /couverture|^couvre la et|au chaud/, connu: 'couverture' },
  { id: 'survie', nom: 'Couverture de survie', inv: SURVIE, types: ['x-survie'], geste: /couverture de survie/, connu: 'x-survie' },
  { id: 'bache', nom: 'Bâche ou tente', inv: /^(?!.*impermeable).*(\bbache|\btente|\btarp\b)/, types: ['abri'], geste: /bache|tente/, connu: 'abri' },
  { id: 'corde', nom: 'Corde', inv: /\bcorde(?!s? de bois)|paracorde|cordelette/, geste: /corde/ },
  { id: 'lampe', nom: 'Lampe', inv: /lampe|frontale|flashlight/, types: ['lampe'], geste: /lampe|lumiere/, connu: 'lampe' },
  { id: 'piles', nom: 'Piles', types: ['piles'], geste: /piles/, connu: 'piles' },
  { id: 'briquet', nom: 'Briquet ou allumettes', inv: /briquet|allumette|firesteel|pierre a feu/, types: ['feu'], geste: /allume/, connu: 'feu' },
  { id: 'rechaud', nom: 'Réchaud', inv: /rechaud|\bbbq\b/, types: ['rechaud'], geste: /rechaud|bouillir/, connu: 'rechaud' },
  { id: 'traitement', nom: 'Traitement de l’eau', inv: /javel|pastille.*eau|filtre a eau|sawyer|lifestraw/, types: ['traitement'], geste: /javel/, connu: 'traitement' },
  { id: 'co', nom: 'Avertisseur de monoxyde', inv: /monoxyde/, types: ['co'], geste: /monoxyde/, connu: 'co' },
  { id: 'generatrice', nom: 'Génératrice', types: ['generatrice'], geste: /installe la dehors|generatrice/, connu: 'generatrice' },
  { id: 'essence', nom: 'Essence', types: ['essence'], geste: /essence|reservoir/, connu: 'essence' },
  { id: 'rallonge', nom: 'Rallonge extérieure', inv: /rallonge/, geste: /rallonge/ },
  { id: 'ouvre-boite', nom: 'Ouvre-boîte', inv: /ouvre ?boite/, types: ['ouvre-boite'], geste: /ouvre boite/, connu: 'ouvre-boite' },
  { id: 'radio', nom: 'Radio', types: ['radio'], geste: /radio/, connu: 'radio' },
  { id: 'batterie', nom: 'Pile externe', inv: /pile externe|power ?bank/, types: ['batterie'], geste: /pile externe/, connu: 'batterie' },
  { id: 'pelle', nom: 'Pelle', inv: /\bpelle/, geste: /pelle|creuse|degage/ },
  { id: 'scie', nom: 'Scie ou hache', inv: /\bscie|\bhache|egoine|tronconneuse/, geste: /fends|scie|hache/ },
  { id: 'couteau', nom: 'Couteau ou outil multiple', inv: /couteau|leatherman|outil multiple/, types: ['couteau'], geste: /couteau|taille/, connu: 'couteau' },
  { id: 'pierre', nom: 'Pierre ou lime à affûter', inv: /pierre a (affuter|aiguiser)|\blime/, geste: /pierre|lime/ },
  { id: 'ruban', nom: 'Ruban en toile', inv: /\bruban(?! medical)|duct ?tape|gorilla/, geste: /ruban/ },
  { id: 'cables', nom: 'Câbles ou démarreur d’auto', inv: /cables? (de |a |d )?(survolt|booster|demarr|batterie)|booster|demarreur/, geste: /survoltage/ },
  { id: 'cric', nom: 'Cric et clé à roue', inv: /\bcric|cle (a|de) roue|cle en croix/, geste: /cric/ },
  { id: 'antigel', nom: 'Antigel', inv: /antigel/, geste: /antigel/ },
  { id: 'sifflet', nom: 'Sifflet', inv: /sifflet/, types: ['sifflet'], geste: /sifflet/, connu: 'sifflet' },
  { id: 'boussole', nom: 'Boussole', inv: /boussole/, geste: /boussole/ },
  { id: 'miroir', nom: 'Miroir de signalisation', inv: /miroir/, geste: /miroir/ },
  { id: 'chaudiere', nom: 'Chaudière ou seau', inv: /chaudiere|\bseau/, geste: /chaudiere|contenant/ },
  { id: 'sacs-ordures', nom: 'Sacs à ordures', inv: /sacs? (a|de) (ordure|poubelle|vidange)/, geste: /sacs? a ordures/ },
  { id: 'extincteur', nom: 'Extincteur', inv: /extincteur/, geste: /extincteur/ },
  { id: 'autoclave', nom: 'Autoclave', inv: /autoclave|presto/, geste: /autoclave/ },
];
export const materiel = (id: string) => MATERIEL.find((m) => m.id === id)!;

/** Choisi à la main : un mot présent dans le texte ne suffit pas pour dire que l'objet sert. */
export const MATERIEL_GUIDES: Partial<Record<IdGuide, string[]>> = {
  rcr: ['dea'], hemorragie: ['hemostatique', 'compresse', 'pression', 'garrot', 'couverture'], inconscient: ['couverture'], 'crise-cardiaque': ['aspirine'], allergie: ['epinephrine'], plaie: ['gants', 'seringue', 'serum', 'steri', 'onguent', 'pansement'], bandages: ['ciseaux', 'bandage', 'compresse'],
  brulure: ['compresse'], hypothermie: ['couverture', 'survie', 'bache', 'sacs-ordures'], engelure: ['compresse'], 'eau-froide': ['corde'], deshydratation: ['rehydratation'], fracture: ['attelle', 'bandage', 'froid', 'tensor'], 'tete-dos': ['couverture'],
  diabete: ['glucose'], surdose: ['naloxone'], asthme: ['pompe'], choc: ['couverture'], 'poitrine-ventre': ['compresse'], 'membre-coupe': ['garrot', 'compresse'], dent: ['compresse'], tique: ['pince', 'savon'], fievre: ['thermometre', 'fievre', 'masque'], gastro: ['rehydratation', 'savon'],
  'eau-traiter': ['rechaud', 'traitement'], frigo: ['thermometre'], collet: ['gants'], cuisiner: ['rechaud', 'couverture'],
  feu: ['briquet', 'scie'], abri: ['corde', 'bache'], 'abri-neige': ['pelle', 'bache'],
  tuyaux: ['antigel', 'ruban'], toit: ['bache'], 'auto-panne': ['cables', 'antigel'], affuter: ['pierre'], 'scie-chaine': ['pierre'], coudre: ['corde'], noeuds: ['corde'],
  latrine: ['chaudiere', 'sacs-ordures', 'pelle', 'bache', 'savon'], signaux: ['sifflet', 'miroir'], boussole: ['boussole'],
  'feu-foret': ['masque'], deversement: ['ruban', 'radio'],
};
