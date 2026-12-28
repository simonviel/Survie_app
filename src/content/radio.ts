/** Postes utiles entre la Montérégie et Rimouski. Relevés en décembre 2026 : Wikipédia, recoupé avec les listes du CRTC quand c'était possible. */
export interface Poste { f: string; nom: string; note: string }
export const REGIONS: { nom: string; postes: Poste[] }[] = [
  { nom: 'Montérégie et Montréal', postes: [
    { f: '95,1 FM', nom: 'ICI Première', note: 'Nouvelles, Radio-Canada' },
    { f: '98,5 FM', nom: '98.5 Montréal', note: 'Nouvelles et parole' },
    { f: '730 AM', nom: 'Radio Circulation', note: 'État des routes, jour et nuit' },
    { f: '104,1 FM', nom: 'Boom', note: 'Poste local de Saint-Jean-sur-Richelieu' },
    { f: '88,5 FM', nom: 'CBC Radio One', note: 'Nouvelles, en anglais' },
    { f: '800 AM', nom: 'CJAD', note: 'Nouvelles, en anglais' },
  ] },
  { nom: 'Mauricie et Centre-du-Québec', postes: [
    { f: '96,5 FM', nom: 'ICI Première', note: 'Trois-Rivières' },
    { f: '106,9 FM', nom: '106.9 Mauricie', note: 'Nouvelles et parole' },
  ] },
  { nom: 'Québec et Lévis', postes: [
    { f: '106,3 FM', nom: 'ICI Première', note: 'Nouvelles, Radio-Canada' },
    { f: '93,3 FM', nom: '93.3 Québec', note: 'Nouvelles et parole' },
    { f: '104,7 FM', nom: 'CBC Radio One', note: 'Nouvelles, en anglais' },
  ] },
  { nom: 'De Montmagny à Rivière-du-Loup', postes: [
    { f: '90,3 FM', nom: 'CIQI', note: 'Montmagny' },
    { f: '97,5 FM', nom: 'CHOX', note: 'La Pocatière' },
    { f: '89,5 FM', nom: 'ICI Première', note: 'Rivière-du-Loup, émetteur puissant' },
    { f: '103,7 FM', nom: 'CIEL', note: 'Rivière-du-Loup' },
  ] },
  { nom: 'Rimouski', postes: [
    { f: '89,1 FM', nom: 'ICI Première', note: 'Nouvelles, Radio-Canada' },
    { f: '96,5 FM', nom: 'CKMN', note: 'Radio communautaire, Rimouski et Mont-Joli' },
  ] },
];
export const EMETTEURS: Poste[] = [
  { f: '27,065 MHz', nom: 'CB, canal 9', note: 'Réservé aux urgences. Sans licence, avec une radio CB' },
  { f: '462,5625 MHz', nom: 'Walkie-talkie FRS, canal 1', note: 'Sans licence. Choisis un canal d’avance avec tes proches' },
];
export const DISPARUS = 'Radiométéo Canada (162 MHz) est fermé depuis mars 2026, et le signal horaire CHU depuis juin 2026. Ne compte plus dessus.';
