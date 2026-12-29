import { auto, corps, debout, fleche, maison, sol } from './dessins';

/** Une image par sinistre : le premier geste. */
const flamme = (x: number, y: number, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0C-26 0-28-28-14-44C-12-32-6-30-4-34C-10-54 4-66 8-78C12-58 30-46 26-20C24-6 14 0 0 0z" class="feu"/><path d="M2 0C-10 0-10-16 0-28C4-18 14-16 12-6C11-2 6 0 2 0z" class="feu2"/></g>`;
const court = (x: number, e = 1) => `<g transform="translate(${x} ${205 - 205 * e}) scale(${e})">${corps('vic', { tete: [14, 82], cou: [8, 110], hanche: [-4, 150], bras: [[[8, 114], [-16, 126], [-26, 112]], [[8, 114], [28, 132], [44, 120]]], jambes: [[[-4, 152], [-24, 172], [-46, 168]], [[-4, 152], [16, 172], [12, 202]]] })}</g>`;
const arbre = (x: number, e = 1) => `<g transform="translate(${x} ${205 - 205 * e}) scale(${e})"><path d="M0 205V160" class="baton"/><path d="M0 60L-34 118H-20L-42 168H42L20 118H34z" class="sapin"/></g>`;
const accroupi = (x: number, y = 0, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})">${corps('vic', { tete: [34, 152], cou: [14, 146], hanche: [-24, 172], bras: [[[14, 150], [30, 128], [44, 138]], [[14, 150], [44, 176], [48, 150]]], jambes: [[[-24, 174], [8, 184], [-12, 202]], [[-24, 174], [12, 186], [-6, 203]]] })}</g>`;
const toxique = (x: number, y: number, e = 1) => `<path transform="translate(${x} ${y}) scale(${e})" d="M20 52a18 18 0 0 1 0-36 26 26 0 0 1 50-2 20 20 0 0 1 2 38z" class="gaz"/>`;
const petiteAuto = (x: number, y: number, e: number) => `<g transform="translate(${x} ${y}) scale(${e})">${auto()}</g>`;
const flocon = (x: number, y: number) => `<path d="M${x - 8} ${y}h16M${x - 4} ${y - 7}l8 14M${x + 4} ${y - 7}l-8 14" class="flocon"/>`;

export const SCENES: Record<string, string> = {
  incendie: `${sol()}${maison(0, 1)}${flamme(56, 204, 1.05)}${flamme(104, 204, .8)}${flamme(82, 78, .6)}${court(214)}${fleche([], 'M246 70H298')}`,
  inondation: `${maison(-6, .82)}${petiteAuto(150, 76, .52)}<path d="M150 186H320" class="sol"/>${fleche([], 'M236 92H298')}<path d="M0 176q12-10 24 0t24 0 24 0 24 0 24 0 24 0V216H0z" class="eau"/>`,
  'feu-foret': `${sol()}${flamme(28, 204, 1.6)}${flamme(84, 204, 1.2)}${arbre(56, .8)}${arbre(112, .7)}${petiteAuto(152, 93, .55)}${fleche([], 'M238 98H300')}`,
  deversement: `${sol()}${maison(130, 1)}${toxique(6, 30, 1.05)}${toxique(38, 104, .85)}<path d="M168 116H214V156H168z" class="vitre"/><path d="M162 110L220 162M220 110L162 162" class="ruban"/>${debout(246, 'vic', .55)}`,
  tornade: `<path d="M206 14H312M216 36H302M226 58H292M236 80H282M244 100H274" class="tourbillon"/><path d="M0 122H320" class="sol"/><path d="M22 122V62L92 20L162 62V122" class="mur"/><path d="M22 122V206H162V122" class="mur"/>${accroupi(82, 24, .86)}${fleche([], 'M50 74V142')}`,
  seisme: `<path d="M10 205H310" class="sol"/><path d="M40 92H280M62 94V203M258 94V203" class="table"/>${accroupi(150)}<path d="M204 70l-14-26 24 6 6-24 12 22 22-6-10 28z" class="gravat"/><path d="M96 74l-10-20 20 2 10-14 8 32z" class="gravat"/>`,
  orage: `${sol()}${maison(140, 1)}<path d="M66 14L30 92H58L44 156L104 66H74L92 14z" class="eclair"/>${debout(222, 'vic', .7)}`,
  tempete: `${auto()}<circle cx="194" cy="110" r="12" class="plein vic"/><circle cx="138" cy="110" r="12" class="plein vic"/><path d="M0 190q40-26 84-12t92 4 74-10 70 14V216H0z" class="neige"/>${flocon(30, 30)}${flocon(84, 58)}${flocon(142, 26)}${flocon(206, 50)}${flocon(268, 24)}${flocon(298, 70)}${flocon(18, 90)}`,
  glissement: `<path d="M0 40H66L186 204H320V216H0z" class="terre"/><path d="M34 42l12 26-10 20M52 42l16 32" class="fente"/>${fleche([], 'M104 62L148 122')}${court(238, .8)}${fleche([], 'M262 92H308')}`,
};
