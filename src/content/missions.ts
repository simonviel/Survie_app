/** Symboles de tâches de MIL-STD-2525 et APP-6, redessinés d'après le rendu de mil-sym-ts (missioncommand, armée américaine).
    Le numéro est celui de la norme. « Me rendre » n'y est pas : c'est un dessin maison. */
export type Mission = 'rendre' | 'fouiller' | 'reperer' | 'occuper' | 'securiser' | 'surveiller' | 'bloquer' | 'degager' | 'evacuer';
const C = 24, R = 17, rad = (a: number) => (a * Math.PI) / 180, n = (x: number) => +x.toFixed(1);
/** Angles à partir de la droite, dans le sens des aiguilles. */
const sur = (a: number, r = R) => `${n(C + r * Math.cos(rad(a)))} ${n(C + r * Math.sin(rad(a)))}`;
const lettre = (t: string, x: number, y: number, taille = 13) => `<text x="${x}" y="${y}" font-size="${taille}" font-weight="700" font-family="Barlow, sans-serif" text-anchor="middle" dominant-baseline="central" fill="currentColor" stroke="var(--pf)" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
const trait = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
const anneau = `M${sur(6)}A${R} ${R} 0 1 1 ${sur(328)}`, fleche = 'M39.3 7.5L38.400 15L31.300 12.500', croix = 'M33 9.500L44 20.500M44 9.500L33 20.500';
const dents = [35, 80, 125, 235, 280].map((a) => `M${sur(a - 11)}L${sur(a + 2, 10)}L${sur(a + 11)}`).join('');
export const MISSIONS: { id: Mission; mot: string; norme: string | null; svg: string }[] = [
  { id: 'rendre', mot: 'Me rendre', norme: null, svg: trait('M5 24H27M20 16L28 24L20 32') + '<circle cx="38" cy="24" r="6" fill="currentColor"/>' },
  { id: 'fouiller', mot: 'Fouiller', norme: '342700', svg: trait(anneau + fleche + dents) + lettre('C/S', 9, 24, 11) },
  { id: 'reperer', mot: 'Repérer', norme: '343900', svg: trait(`${anneau}${fleche}M36.500 31L41 25.500L45.500 31`) + lettre('LOC', 10, 24, 11) },
  { id: 'occuper', mot: 'Occuper', norme: '341700', svg: trait(anneau + croix) + lettre('O', 7, 24) },
  { id: 'securiser', mot: 'Sécuriser', norme: '342100', svg: trait(anneau + fleche) + lettre('S', 7, 24) },
  { id: 'surveiller', mot: 'Surveiller', norme: '342203', svg: trait('M31 16L36 28L37.500 21L44 38M37 35L44 38L45.500 30.500M17 16L12 28L10.500 21L4 38M11 35L4 38L2.500 30.500') + lettre('S', 30, 11) + lettre('S', 18, 11) },
  { id: 'bloquer', mot: 'Bloquer', norme: '340100', svg: trait('M6 8H42M24 8V43') + lettre('B', 24, 27) },
  { id: 'degager', mot: 'Dégager', norme: '340500', svg: trait('M4 6H44M10 43V9M5.500 14L10 8L14.500 14M24 43V9M19.500 14L24 8L28.500 14M38 43V9M33.500 14L38 8L42.500 14') + lettre('C', 24, 28) },
  { id: 'evacuer', mot: 'Évacuer', norme: '344500', svg: '<circle cx="14" cy="26" r="11.500" fill="none" stroke="currentColor" stroke-width="3"/>' + trait('M23.500 18.500C32 9 41 18 41 37M34 31L41 38L47 30.500') + lettre('E', 33, 13.500, 13) },
];
export const mission = (id: Mission) => MISSIONS.find((m) => m.id === id)!;
