/** Silhouettes et aides de dessin communes aux guides. viewBox 0 0 320 240. */
export type P = [x: number, y: number];
export interface Corps { tete: P; cou: P; hanche: P; bras?: P[][]; jambes?: P[][]; r?: number; e?: number }
const pts = (l: P[]) => l.map((p) => p.join(',')).join(' ');
const membre = (l: P[], e: number, c: string) => `<polyline points="${pts(l)}" class="${c}" stroke-width="${e}"/>`;
/** Silhouette à gros membres ronds. Le premier bras et la première jambe passent derrière le tronc. */
export function corps(c: 'aide' | 'vic', { tete, cou, hanche, bras = [], jambes = [], r = 17, e = 15 }: Corps): string {
  const loin = [bras[0], jambes[0]].filter(Boolean).map((l) => membre(l, e, c + ' loin')).join('');
  const pres = [...jambes.slice(1)].map((l) => membre(l, e + 1, c)).join('');
  return `<g>${loin}${pres}${membre([cou, hanche], e * 1.9, c)}<circle cx="${tete[0]}" cy="${tete[1]}" r="${r}" class="plein ${c}"/>${bras.slice(1).map((l) => membre(l, e + 6, 'bord') + membre(l, e, c)).join('')}</g>`;
}
export const sol = (y = 205) => `<path d="M10 ${y}H310" class="sol"/>`;
export const couche = (o: Partial<Corps> = {}) => corps('vic', { tete: [52, 178], cou: [82, 187], hanche: [165, 187], bras: [[[92, 190], [130, 197], [160, 198]]], jambes: [[[165, 190], [225, 194], [285, 194]], [[165, 190], [225, 194], [285, 194]]], ...o });
/** Position latérale, vue d'en haut. */
export const surCote = `<path d="M96 112H190" class="vic" stroke-width="54"/><path d="M186 124L300 136" class="vic" stroke-width="24"/><path d="M186 104L236 62L272 104" class="bord" stroke-width="30"/><path d="M186 104L236 62L272 104" class="vic" stroke-width="24"/><path d="M104 128L108 190" class="vic" stroke-width="18"/><circle cx="50" cy="112" r="27" class="plein vic"/><path d="M106 98L80 154L48 152" class="bord" stroke-width="24"/><path d="M106 98L80 154L48 152" class="vic" stroke-width="18"/>`;
/** Quelqu'un boit, de profil. */
export const boire = `<circle cx="80" cy="92" r="46" class="plein vic"/><path d="M80 136V230" class="vic" stroke-width="58"/><path d="M118 108h8" class="trait2"/><g transform="rotate(-24 160 100)"><path d="M132 74H182L176 134H138z" class="tissu"/><path d="M135 94H180L176 132H139z" class="eau"/></g><path d="M96 190L196 206L178 134" class="bord" stroke-width="28"/><path d="M96 190L196 206L178 134" class="vic" stroke-width="22"/>`;
/** Gestes vus de près, dessinés pour l'app. Peau claire : la personne blessée. Bleu : tes mains. Orange : le mouvement. */
export const fl = (d: string) => `<path d="${d}" class="geste" marker-end="url(#pointe)"/>`;
export const mot = (x: number, y: number, t: string, taille = 22, c = 'petit') => `<text x="${x}" y="${y}" font-size="${taille}" class="${c}">${t}</text>`;
export const trait = (d: string, e: number, c = 'aide') => `<path d="${d}" class="${c} contour" stroke-width="${e + 4}"/><path d="${d}" class="${c}" stroke-width="${e}"/>`;
/** Main à plat vue de dessus : doigts vers le haut, avant-bras vers le bas. */
export const plat = (x: number, y: number, a: number, e = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})">${trait('M0 30V150', 34)}${trait('M-20 8L-40 -14', 14)}${trait('M-17 0V-38', 13)}${trait('M-5 0V-48', 13)}${trait('M7 0V-46', 13)}${trait('M19 2V-34', 12)}<rect x="-25" y="-12" width="50" height="54" rx="17" class="plein aide"/></g>`;
/** Main qui serre un objet au point (0,0) : avant-bras vers le bas, pouce devant. */
export const poing = (x: number, y: number, a: number, e = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})">${trait('M4 34V160', 34)}<rect x="-24" y="-8" width="54" height="50" rx="18" class="plein aide"/>${[-16, -4, 8, 20].map((d) => trait(`M${d} 6V-10`, 11)).join('')}${trait('M-20 24L2 14', 13)}</g>`;
export const horloge = (x: number, y: number, r: number, a = 60) => `<circle cx="${x}" cy="${y}" r="${r}" class="cadran"/><path d="M${x} ${y}V${y - r * .65}M${x} ${y}L${x + r * .5 * Math.sin(a * Math.PI / 180)} ${y - r * .5 * Math.cos(a * Math.PI / 180)}" class="aiguille"/>`;
