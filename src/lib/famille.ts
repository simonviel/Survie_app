import type { Dose } from './doses';
import { pref, setPref } from './prefs';

/** Les gens de la maison. Gardé en clair sur le téléphone, sans rien de médical : les besoins sont dans le coffre. */
export interface Personne { id: string; nom: string; age: number; /** Moment où l'âge a été noté. */ note: number }
/** Ce qu'il faut avoir en plus, sans dire pour qui. C'est tout ce qui sort du coffre. */
export interface Special { id: string; nom: string; unite: string; /** Quantité fixe. */ fixe?: number; /** Repas par jour, comptés aussi dans la nourriture. */ repas?: number; note?: string }
/** Contenu chiffré : cases cochées, médicaments et notes de chaque personne. */
export interface Besoins { personnes: Personne[]; fiches: Record<string, { choix: string[]; medicaments: string; notes: string }>; /** Carnet de doses. */ doses?: Dose[] }

export const EAU_PAR_JOUR = 4;
export const REPAS_PAR_JOUR = 3;
const AN = 365.25 * 864e5;
export const ageDe = (p: Personne, maintenant = Date.now()) => p.age + Math.max(0, Math.floor((maintenant - p.note) / AN));
export const groupe = (age: number) => (age < 1 ? 'Bébé' : age < 13 ? 'Enfant' : age < 18 ? 'Ado' : age < 65 ? 'Adulte' : 'Aîné');
/**
 * Part d'un repas d'adulte, d'après les besoins en calories des recommandations américaines 2020-2025
 * (environ 1 100 à 3 ans, 1 400 à 6 ans, 1 900 à 11 ans, 2 200 pour un adulte). Avant 1 an, c'est du lait.
 */
export const part = (age: number) => (age < 1 ? 0 : age < 4 ? 0.5 : age < 9 ? 0.65 : age < 14 ? 0.85 : 1);

const SEMAINES = 14; // Deux semaines de médicaments d'avance : CDC et Canada.ca
type Modele = Omit<Special, 'fixe' | 'repas'> & { chacun?: number; regime?: boolean };
const jours = (id: string, nom: string): Modele => ({ id, nom, unite: 'jours', chacun: SEMAINES });
const objet = (id: string, nom: string, n = 1): Modele => ({ id, nom, unite: '', chacun: n });
const regime = (id: string, nom: string): Modele => ({ id, nom, unite: 'repas', regime: true });
export const BESOINS: { id: string; nom: string; eau?: number; demande: Modele[] }[] = [
  { id: 'diabete-insuline', nom: 'Diabète, avec insuline', demande: [jours('insuline', 'Insuline, aiguilles ou matériel de pompe'), jours('glycemie', 'Bandelettes ou capteurs de glycémie'), objet('sucre', 'Sucre rapide : jus, comprimés de glucose'), objet('glucagon', 'Glucagon'), objet('isotherme', 'Sac isotherme pour l’insuline')] },
  { id: 'diabete', nom: 'Diabète, sans insuline', demande: [jours('med-diabete', 'Médicaments pour le diabète'), jours('glycemie', 'Bandelettes ou capteurs de glycémie'), objet('sucre', 'Sucre rapide : jus, comprimés de glucose')] },
  { id: 'asthme', nom: 'Asthme', demande: [objet('pompe', 'Pompe de secours pour l’asthme'), jours('med-asthme', 'Médicaments quotidiens pour l’asthme')] },
  { id: 'allergie-grave', nom: 'Allergie grave', demande: [objet('epinephrine', 'Auto-injecteur d’épinéphrine', 2)] },
  { id: 'coeur', nom: 'Cœur ou tension', demande: [jours('med-coeur', 'Médicaments pour le cœur ou la tension')] },
  { id: 'epilepsie', nom: 'Épilepsie', demande: [jours('med-epilepsie', 'Médicaments pour l’épilepsie')] },
  { id: 'grossesse', nom: 'Enceinte ou allaite', eau: 1, demande: [] },
  { id: 'vegetarien', nom: 'Végétarien', demande: [regime('repas-vegetarien', 'Repas végétariens')] },
  { id: 'vegane', nom: 'Végane', demande: [regime('repas-vegane', 'Repas véganes')] },
  { id: 'gluten', nom: 'Sans gluten', demande: [regime('repas-gluten', 'Repas sans gluten')] },
  { id: 'allergie-aliment', nom: 'Allergie alimentaire', demande: [regime('repas-allergene', 'Repas sans l’allergène')] },
  { id: 'lunettes', nom: 'Lunettes ou verres de contact', demande: [objet('lunettes', 'Lunettes de rechange')] },
  { id: 'audition', nom: 'Appareil auditif', demande: [jours('piles-audition', 'Piles d’appareil auditif')] },
  { id: 'appareil', nom: 'Appareil médical électrique', demande: [objet('courant-appareil', 'Alimentation de secours pour l’appareil médical')] },
];

const cleMed = (nom: string) => 'med:' + nom.toLocaleLowerCase('fr').replace(/\s+/g, ' ');
/** Résume les besoins de tous en une liste de choses à avoir, sans nom de personne. */
export function resumer(b: Besoins, maintenant = Date.now()): { eau: number; liste: Special[] } {
  const l = new Map<string, Special>(); let eau = 0;
  const ajouter = (s: Special) => {
    const x = l.get(s.id);
    if (!x) l.set(s.id, s);
    else { if (s.fixe) x.fixe = (x.fixe ?? 0) + s.fixe; if (s.repas) x.repas = (x.repas ?? 0) + s.repas; }
  };
  for (const p of b.personnes) {
    const f = b.fiches[p.id]; if (!f) continue;
    for (const c of BESOINS.filter((x) => f.choix.includes(x.id))) {
      eau += c.eau ?? 0;
      for (const { regime: r, chacun, ...d } of c.demande) ajouter(r ? { ...d, repas: part(ageDe(p, maintenant)) * REPAS_PAR_JOUR } : { ...d, fixe: chacun });
    }
    const meds = new Map(f.medicaments.split('\n').map((m) => m.trim()).filter(Boolean).map((m) => [cleMed(m), m]));
    for (const [id, nom] of meds) ajouter({ id, nom, unite: 'jours', fixe: SEMAINES });
  }
  const liste = [...l.values()].filter((s) => s.fixe || s.repas);
  for (const s of liste) if (s.unite === 'jours') s.note = s.fixe! > SEMAINES ? `2 semaines pour ${s.fixe! / SEMAINES} personnes` : '2 semaines d’avance';
  return { eau, liste };
}

export const famille = {
  personnes: pref<Personne[]>('famille', []),
  animaux: pref<boolean>('familleAnimaux', false),
  special: pref<{ eau: number; liste: Special[] }>('familleSpecial', { eau: 0, liste: [] }),
  enregistrer(nom: string, age: number, id?: string) {
    const p: Personne = { id: id || crypto.randomUUID(), nom, age, note: Date.now() };
    famille.remplacer(id ? famille.personnes.map((x) => (x.id === id ? p : x)) : [...famille.personnes, p]);
    return p.id;
  },
  remplacer(l: Personne[]) { famille.personnes = l; setPref('famille', l); },
  avecAnimaux(oui: boolean) { famille.animaux = oui; setPref('familleAnimaux', oui); },
  retenir(b: Besoins) { famille.special = resumer(b); setPref('familleSpecial', famille.special); },
};
