/**
 * Dessins des étapes, faits pour l'app dans l'esprit des cartes de sécurité d'avion.
 * Bleu : la personne qui aide. Clair : la victime. Orange : le geste à faire.
 */
import { CARTE, COLLET, COUDRE, DIGUE, EPI, GARROT, NALOXONE, PECHE, PLANTES, POTAGER } from './gestes';

type P = [x: number, y: number];
interface Corps { tete: P; cou: P; hanche: P; bras?: P[][]; jambes?: P[][]; r?: number; e?: number }
const pts = (l: P[]) => l.map((p) => p.join(',')).join(' ');
const membre = (l: P[], e: number, c: string) => `<polyline points="${pts(l)}" class="${c}" stroke-width="${e}"/>`;
/** Silhouette à gros membres ronds. Le premier bras et la première jambe passent derrière le tronc. */
export function corps(c: 'aide' | 'vic', { tete, cou, hanche, bras = [], jambes = [], r = 17, e = 15 }: Corps): string {
  const loin = [bras[0], jambes[0]].filter(Boolean).map((l) => membre(l, e, c + ' loin')).join('');
  const pres = [...jambes.slice(1)].map((l) => membre(l, e + 1, c)).join('');
  return `<g>${loin}${pres}${membre([cou, hanche], e * 1.9, c)}<circle cx="${tete[0]}" cy="${tete[1]}" r="${r}" class="plein ${c}"/>${bras.slice(1).map((l) => membre(l, e + 6, 'bord') + membre(l, e, c)).join('')}</g>`;
}
export const fleche = (l: P[], courbe = '') => `<path d="${courbe || 'M' + l.map((p) => p.join(' ')).join('L')}" class="geste" marker-end="url(#pointe)"/>`;
const mot = (x: number, y: number, t: string, taille = 30, c = 'mot') => `<text x="${x}" y="${y}" font-size="${taille}" class="${c}">${t}</text>`;
export const sol = (y = 205) => `<path d="M10 ${y}H310" class="sol"/>`;
const sang = (x: number, y: number) => `<path d="M${x} ${y - 11}c7 9 9 12 9 16a9 9 0 0 1-18 0c0-4 2-7 9-16z" class="sang"/>`;

const couche = (o: Partial<Corps> = {}) => corps('vic', { tete: [52, 178], cou: [82, 187], hanche: [165, 187], bras: [[[92, 190], [130, 197], [160, 198]]], jambes: [[[165, 190], [225, 194], [285, 194]], [[165, 190], [225, 194], [285, 194]]], ...o });
const aGenoux = (mains: P, penche = 0) => corps('aide', { tete: [118 + penche, 52], cou: [120 + penche, 82], hanche: [178, 128], bras: [[[122 + penche, 88], mains], [[124 + penche, 88], mains]], jambes: [[[178, 130], [160, 190], [212, 196]], [[178, 130], [164, 192], [216, 197]]] });
const main = (x: number, y: number, a = 0, c = 'aide') => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-19" y="-17" width="38" height="32" rx="12" class="plein ${c} bord2"/>${[-14, -5, 4, 13].map((d) => `<path d="M${d} -12V-32" class="${c}" stroke-width="8"/>`).join('')}<path d="M18 2L30 -10" class="${c}" stroke-width="9"/></g>`;
/** Avant-bras vu de près, coude à gauche, main à droite. */
const avantBras = `<path d="M-10 128H215" class="vic" stroke-width="58"/><path d="M205 128H262" class="vic" stroke-width="44"/>${[-15, -5, 5, 15].map((d) => `<path d="M262 ${128 + d}H298" class="vic" stroke-width="9"/>`).join('')}<path d="M232 108L252 84" class="vic" stroke-width="12"/>`;
const compresse = (y: number, n = 1) => Array.from({ length: n }, (_, i) => `<rect x="${152 - i * 6}" y="${y - i * 11}" width="${56 + i * 12}" height="13" rx="3" class="tissu"/>`).join('');
const doigt = '<path d="M84 128H244" class="vic" stroke-width="40"/><path d="M232 118H252" class="bord" stroke-width="3"/>';
const goutte = (x: number, y: number) => `<path d="M${x} ${y}c7 9 9 12 9 16a9 9 0 0 1-18 0c0-4 2-7 9-16z" class="eau"/>`;
const sachet = (x: number, y: number, l: number, h: number) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="10" class="cote"/><path d="M${x} ${y + 18}H${x + l}" class="cote" stroke-width="5"/>`;
const bebe = (retourne: boolean) => `<g transform="rotate(18 160 130)"><path d="M250 ${retourne ? 158 : 160}H96" class="aide" stroke-width="28"/><path d="M196 134H138" class="vic" stroke-width="38"/><circle cx="106" cy="134" r="21" class="plein vic"/><path d="M196 140L232 134M192 128L228 118" class="vic" stroke-width="14"/><path d="M150 ${retourne ? '122L132 106' : '146L128 158'}" class="vic" stroke-width="11"/>${retourne ? '<circle cx="100" cy="124" r="2.500" class="trait"/><circle cx="110" cy="123" r="2.500" class="trait"/>' : ''}</g>`;
const compression = `${sol()}${couche()}${aGenoux([120, 172])}`;

/** Position latérale, vue d'en haut. */
const surCote = `<path d="M96 112H190" class="vic" stroke-width="54"/><path d="M186 124L300 136" class="vic" stroke-width="24"/><path d="M186 104L236 62L272 104" class="bord" stroke-width="30"/><path d="M186 104L236 62L272 104" class="vic" stroke-width="24"/><path d="M104 128L108 190" class="vic" stroke-width="18"/><circle cx="50" cy="112" r="27" class="plein vic"/><path d="M106 98L80 154L48 152" class="bord" stroke-width="24"/><path d="M106 98L80 154L48 152" class="vic" stroke-width="18"/>`;

/** Un dessin et une consigne courte par étape, dans l'ordre des étapes du guide. */
/** Froid et monoxyde */
const tente = `<path d="M24 205L170 52L312 205" class="tente"/>`;
const chandail = (x: number, y: number, c: string) => `<path transform="translate(${x} ${y})" d="M0 24L30 4C38 14 54 14 62 4L92 24L78 52L68 46V108H24V46L14 52z" class="${c}"/>`;
const drap = `<path d="M84 200V176C110 158 230 164 292 178V200z" class="couverture"/>`;
export const maison = (x: number, e = 1) => `<g transform="translate(${x} 0) scale(${e})"><path d="M6 104L82 40L158 104M22 94V205H142V94" class="mur"/></g>`;
const nuage = (x: number, y: number, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M20 52a18 18 0 0 1 0-36 26 26 0 0 1 50-2 20 20 0 0 1 2 38z" class="gaz"/><text x="46" y="44" font-size="26" class="encre">CO</text></g>`;
export const debout = (x: number, c: 'aide' | 'vic' = 'vic', e = 1) => `<g transform="translate(${x} ${205 - 205 * e}) scale(${e})">${corps(c, { tete: [0, 78], cou: [0, 106], hanche: [0, 150], bras: [[[0, 110], [-18, 130], [-16, 152]], [[0, 110], [18, 130], [16, 152]]], jambes: [[[0, 152], [-8, 178], [-10, 202]], [[0, 152], [8, 178], [10, 202]]] })}</g>`;

const roue = (x: number, y: number, r: number, mou = false) => `<circle cx="${x}" cy="${y}" r="${r}" class="horloge" style="stroke-width:${r * .3}"/><circle cx="${x}" cy="${y}" r="${r * .5}" class="tissu"/>${mou ? `<path d="M${x - r} ${y + r}H${x + r}" class="horloge" style="stroke-width:9"/>` : ''}`;
export const auto = (dy = 0, mou = false) => `<g transform="rotate(${dy ? -4 : 0} 80 190)"><path d="M24 176V136L74 126L108 84H212L250 126L292 136V176z" class="tissu"/><path d="M116 92H156V126H88zM166 92H206L236 126H166z" class="eau"/>${roue(80, 178, 25)}${roue(238, 178, 25, mou)}</g>`;
/** Écrous d'une roue, numérotés dans l'ordre de serrage. */
const ecrous = (n: string[], r = 30) => n.map((t, i) => { const a = (i * 72 - 90) * Math.PI / 180, x = Math.round(150 + 56 * Math.cos(a)), y = Math.round(120 + 56 * Math.sin(a)); return `<circle cx="${x}" cy="${y}" r="15" class="plein rouge"/>${t ? `<text x="${x}" y="${y + 8}" font-size="${r - 6}" class="mot" style="fill:#fff">${t}</text>` : ''}`; }).join('');
/** Chaudron, coin bas gauche en (x, y). */
const chaudron = (x: number, y: number, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-14 -48H114" class="horloge"/><path d="M0 -58H100V-8Q100 0 90 0H10Q0 0 0 -8z" class="plein fonte"/><path d="M-4 -60Q50 -84 104 -60z" class="plein fonte"/><path d="M42 -80H58" class="horloge"/></g>`;
const flamme = (x: number, y: number, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0C-22 -8 -14 -30 -2 -44C2 -32 18 -24 14 -8Q12 0 0 0z" class="feu"/><path d="M0 0C-9 -4 -5 -14 0 -22C6 -14 8 -4 0 0z" class="feu2"/></g>`;
const flammes = (x: number, y: number) => [0, 26, 52].map((d) => flamme(x + d, y, .8)).join('');
const montre = (x: number, y: number, t: string) => `<circle cx="${x}" cy="${y}" r="26" class="horloge"/><path d="M${x} ${y}V${y - 16}M${x} ${y}L${x + 12} ${y + 6}" class="horloge"/>${mot(x, y + 52, t, 22, 'petit')}`;
const pileAuto = (x: number, c: string) => `<rect x="${x}" y="96" width="112" height="66" rx="6" class="${c}"/><rect x="${x + 12}" y="84" width="20" height="13" class="plein rouge"/><rect x="${x + 80}" y="84" width="20" height="13" class="plein fonte"/><text x="${x + 22}" y="124" font-size="30" class="encre">+</text><text x="${x + 90}" y="124" font-size="30" class="encre">−</text>`;
const rond = (x: number, y: number, n: number) => `<circle cx="${x}" cy="${y}" r="14" class="pastille"/><text x="${x}" y="${y + 8}" font-size="22" class="encre">${n}</text>`;
export const DESSINS: Record<string, { bref: string; svg: string }[]> = {
  rcr: [
    { bref: 'Sur le dos, sur du dur', svg: `${sol()}${couche()}<path d="M20 217l12-12M60 217l12-12M100 217l12-12M140 217l12-12M180 217l12-12M220 217l12-12M260 217l12-12" class="sol"/>${fleche([], 'M120 95C130 120 130 135 128 158')}` },
    { bref: 'Mains au centre de la poitrine', svg: `<circle cx="160" cy="34" r="27" class="plein vic"/><path d="M160 60V78" class="vic" stroke-width="24"/><path d="M118 96H202" class="vic" stroke-width="44"/><path d="M136 110V230M184 110V230" class="vic" stroke-width="54"/><path d="M160 110V230" class="vic" stroke-width="50"/><path d="M92 100L78 225M228 100L242 225" class="vic" stroke-width="24"/><path d="M160 88V200M118 122H202" class="repere"/>${main(160, 150, -90, 'aide')}${main(162, 142, -70, 'aide')}<circle cx="162" cy="142" r="48" class="cible"/>` },
    { bref: '30 poussées : fort et vite', svg: `${compression}${fleche([[92, 92], [92, 152]])}${mot(230, 62, '30', 58)}${mot(230, 92, '5 cm de creux', 17, 'petit')}` },
    { bref: 'Tête en arrière, 2 souffles', svg: `${sol(212)}<path d="M150 188H320" class="vic" stroke-width="44"/><path d="M118 176L152 184" class="vic" stroke-width="24"/><circle cx="98" cy="164" r="31" class="plein vic"/><path d="M84 137l-3-14 14 9z" class="plein vic"/><path d="M106 134c12 8 14 24 40 44" class="air"/><circle cx="100" cy="86" r="30" class="plein aide"/><path d="M122 104L190 128L236 100" class="aide" stroke-width="28"/><path d="M196 122L136 158" class="bord" stroke-width="19"/><path d="M196 122L136 158" class="aide" stroke-width="13"/>${fleche([], 'M38 122C28 146 32 170 48 188')}${mot(262, 62, '2', 58)}` },
    { bref: '30, puis 2, sans arrêter', svg: `${mot(88, 142, '30', 74)}${mot(88, 176, 'poussées', 19, 'petit')}${mot(236, 142, '2', 74)}${mot(236, 176, 'souffles', 19, 'petit')}${fleche([], 'M110 66C140 38 190 38 218 66')}${fleche([], 'M218 194C190 222 140 222 110 194')}` },
    { bref: 'DEA : allume-le, écoute-le', svg: `<circle cx="116" cy="30" r="24" class="plein vic"/><path d="M116 54V72" class="vic" stroke-width="22"/><path d="M82 90H150" class="vic" stroke-width="40"/><path d="M96 104V230M136 104V230M116 104V230" class="vic" stroke-width="48"/><path d="M58 94L46 220M174 94L186 220" class="vic" stroke-width="21"/><rect x="74" y="94" width="32" height="42" rx="6" class="tissu"/><rect x="134" y="160" width="32" height="42" rx="6" class="tissu"/><path d="M106 116C180 100 200 116 232 134M166 180C196 186 206 170 232 160" class="fil"/><rect x="228" y="112" width="78" height="72" rx="10" class="plein aide"/><path d="M272 122L254 150H267L261 174L282 144H268z" class="eclair"/>` },
  ],
  etouffement: [
    { bref: 'Ça tousse encore? Laisse tousser', svg: `${sol(225)}${corps('vic', { tete: [150, 52], cou: [152, 84], hanche: [160, 148], bras: [[[154, 90], [178, 116], [160, 132]], [[152, 90], [124, 104], [134, 70]]], jambes: [[[160, 148], [166, 186], [166, 220]], [[160, 148], [150, 186], [148, 220]]] })}<path d="M112 42L88 30M108 56H78M112 70L88 82" class="geste"/>` },
    { bref: '5 tapes entre les omoplates', svg: `${sol(225)}${corps('vic', { tete: [84, 100], cou: [108, 108], hanche: [178, 140], bras: [[[112, 112], [104, 146], [98, 172]], [[114, 114], [110, 148], [106, 176]]], jambes: [[[178, 142], [174, 184], [182, 220]], [[178, 142], [186, 184], [194, 220]]] })}${corps('aide', { tete: [226, 40], cou: [226, 72], hanche: [234, 138], bras: [[[226, 78], [176, 128], [130, 150]], [[226, 78], [196, 52], [152, 88]]], jambes: [[[234, 138], [240, 182], [262, 220]], [[234, 138], [226, 182], [224, 220]]] })}${fleche([], 'M168 38C150 46 140 58 138 80')}${mot(48, 66, '5', 58)}` },
    { bref: '5 poussées au ventre', svg: `${sol(225)}${corps('aide', { tete: [206, 46], cou: [200, 78], hanche: [204, 144], jambes: [[[204, 144], [214, 184], [230, 220]], [[204, 144], [200, 184], [198, 220]]] })}${corps('vic', { tete: [152, 52], cou: [156, 84], hanche: [166, 148], bras: [[[158, 90], [128, 108], [118, 86]]], jambes: [[[166, 148], [158, 184], [160, 220]], [[166, 148], [146, 184], [142, 220]]] })}<path d="M196 86L184 128L138 126" class="bord" stroke-width="21"/><path d="M196 86L184 128L138 126" class="aide" stroke-width="15"/><circle cx="138" cy="125" r="11" class="plein aide"/>${fleche([], 'M84 170C102 166 114 156 124 140')}${mot(56, 78, '5', 58)}` },
    { bref: 'Alterne jusqu’à ce que ça sorte', svg: `${mot(84, 142, '5', 78)}${mot(84, 176, 'tapes', 19, 'petit')}${mot(236, 142, '5', 78)}${mot(236, 176, 'poussées', 19, 'petit')}${fleche([], 'M110 66C140 38 190 38 218 66')}${fleche([], 'M218 194C190 222 140 222 110 194')}` },
    { bref: 'Bébé : tête en bas, 5 et 5', svg: `<g transform="translate(-32 4) scale(.74)">${bebe(false)}<path d="M176 14V92" class="aide" stroke-width="24"/><path d="M162 98H192" class="aide" stroke-width="18"/>${fleche([[228, 34], [228, 92]])}</g><g transform="translate(128 4) scale(.74)">${bebe(true)}<path d="M176 14V92" class="aide" stroke-width="24"/><path d="M166 98H180" class="aide" stroke-width="18"/>${fleche([[228, 34], [228, 92]])}</g><path d="M160 20V170" class="sol"/>${mot(82, 206, '5 au dos', 26)}${mot(240, 206, '5 à la poitrine', 26)}` },
    { bref: 'Inconscient? Commence la RCR', svg: `${compression}${fleche([[92, 92], [92, 152]])}` },
  ],
  hemorragie: [
    { bref: 'Appuie fort, ne lâche pas', svg: GARROT.appuie },
    { bref: 'Ça traverse? Ajoute par-dessus', svg: `${avantBras}<rect x="152" y="88" width="56" height="13" rx="3" class="sang"/><g>${compresse(75, 1)}</g><rect x="140" y="30" width="80" height="13" rx="3" class="tissu"/>${fleche([[180, 50], [180, 68]])}${mot(112, 54, '+', 56)}` },
    { bref: 'Garrot 5 à 10 cm plus haut', svg: GARROT.pose },
    { bref: 'Tire la sangle au plus serré', svg: GARROT.tire },
    { bref: 'Tourne jusqu’à ce que ça arrête', svg: GARROT.tourne },
    { bref: 'Bloque le bâton', svg: GARROT.bloque },
    { bref: 'Écris l’heure dessus', svg: GARROT.heure },
    { bref: 'Couché, au chaud, surveillé', svg: `${sol()}${couche()}<path d="M84 200V178C110 158 230 164 292 178V200z" class="couverture"/>${fleche([], 'M88 122C76 130 64 138 56 152')}<path d="M94 96c14-16 38-16 52 0c-14 16-38 16-52 0z" class="oeil"/><circle cx="120" cy="96" r="7" class="plein aide"/>` },
  ],
  inconscient: [
    { bref: 'Regarde s’il respire, 10\u00a0s', svg: `${sol()}${couche()}${corps('aide', { tete: [84, 124], cou: [112, 112], hanche: [184, 116], bras: [[[116, 118], [122, 152], [112, 172]]], jambes: [[[184, 118], [172, 176], [226, 194]], [[184, 118], [178, 178], [232, 196]]] })}<path d="M40 146c-8-8 6-14-2-24M56 142c-8-8 6-14-2-24" class="air"/>${mot(262, 72, '10 s', 40)}` },
    { bref: 'Tourne-le d’un bloc', svg: `${sol()}${corps('vic', { tete: [58, 170], cou: [88, 178], hanche: [170, 178], bras: [[[96, 182], [104, 150], [130, 140]]], jambes: [[[170, 180], [228, 188], [288, 192]], [[170, 176], [214, 142], [232, 186]]] })}<path d="M22 188H60" class="aide" stroke-width="15"/><path d="M168 96L172 160" class="aide" stroke-width="17"/>${fleche([], 'M92 118C110 82 150 76 178 90')}` },
    { bref: 'Genou plié, bouche vers le sol', svg: `${surCote}${fleche([], 'M22 92C6 108 6 130 20 146')}<circle cx="236" cy="62" r="25" class="cible"/>${mot(160, 226, 'vu d’en haut', 18, 'petit')}` },
    { bref: 'Couvre-le et surveille', svg: `${surCote}<path d="M112 78C170 62 240 30 280 78L304 152H112z" class="couverture"/><circle cx="46" cy="42" r="27" class="horloge"/><path d="M46 42V26M46 42L58 48" class="horloge"/>` },
  ],
  'membre-coupe': [
    { bref: 'Appuie fort sur la plaie d’abord', svg: `<path d="M-10 128H190" class="vic" stroke-width="58"/>${sang(214, 170)}${sang(228, 192)}<rect x="184" y="88" width="18" height="80" rx="4" class="tissu"/>${fleche([[290, 128], [216, 128]])}` },
    { bref: 'Compresse propre et humide autour', svg: `${doigt}<rect x="120" y="92" width="96" height="72" rx="10" class="tissu"/><path d="M144 92V164M168 92V164M192 92V164" class="cote"/>${goutte(140, 44)}${goutte(168, 34)}${goutte(196, 44)}` },
    { bref: 'Dans un sac, bien fermé', svg: `${sachet(80, 50, 160, 150)}<rect x="116" y="108" width="88" height="46" rx="10" class="tissu"/>${mot(160, 230, 'sec et étanche', 20, 'petit')}` },
    { bref: 'Ce sac dans l’eau et la glace', svg: `<path d="M50 104H270V206H50z" class="eau"/>${sachet(40, 24, 240, 186)}${sachet(108, 78, 104, 92)}<rect x="130" y="116" width="60" height="32" rx="8" class="tissu"/>${[[62, 116], [66, 164], [226, 120], [230, 168], [146, 176]].map(([x, y]) => `<rect x="${x}" y="${y}" width="26" height="26" rx="4" class="glacon"/>`).join('')}${mot(160, 234, 'jamais contre la glace', 20, 'petit')}` },
    { bref: 'Heure et nom, puis aux ambulanciers', svg: `${sachet(70, 30, 180, 176)}<rect x="96" y="92" width="128" height="76" rx="5" class="tissu"/><text x="160" y="126" font-size="26" class="encre">14 h 05</text><text x="160" y="154" font-size="22" class="encre">Nom</text>` },
  ],
  allergie: [
    { bref: 'Enlève le capuchon', svg: EPI.capuchon },
    { bref: 'Côté de la cuisse, jusqu’au clic', svg: EPI.cuisse },
    { bref: 'Frotte, note l’heure', svg: EPI.heure },
    { bref: 'Pas mieux après 5 minutes? Deuxième', svg: EPI.deuxieme },
    { bref: 'Respire mal : assis. Étourdi : couché', svg: `${sol(212)}${corps('vic', { tete: [74, 72], cou: [72, 102], hanche: [66, 184], bras: [[[74, 108], [96, 140], [118, 160]], [[72, 108], [92, 144], [120, 166]]], jambes: [[[66, 188], [118, 176], [140, 206]], [[66, 188], [116, 184], [150, 206]]] })}<g transform="translate(166 78) scale(.5 .66)">${couche()}</g>` },
  ],
  surdose: [
    { bref: 'Secoue, parle fort', svg: `${sol()}${couche()}${aGenoux([96, 172])}<path d="M86 34L60 24M84 50H56M86 66L62 78" class="geste"/>` },
    { bref: 'Tiens-le comme ça, ne teste pas', svg: NALOXONE.tenir },
    { bref: 'Au fond d’une narine, à fond', svg: NALOXONE.narine },
    { bref: 'Respire mal? RCR et souffles', svg: `${compression}${fleche([[92, 92], [92, 152]])}` },
    { bref: '2 à 5 minutes, puis un neuf', svg: NALOXONE.deuxieme },
    { bref: 'Respire? Sur le côté', svg: surCote },
  ],
  coudre: [
    { bref: 'Pièce plus grande, coins ronds', svg: COUDRE.arrondi },
    { bref: 'Cire le fil', svg: COUDRE.cire },
    { bref: 'Couds tout le tour', svg: COUDRE.points },
    { bref: 'Ça force? Point arrière', svg: COUDRE.arriere },
    { bref: 'Sangle : tour et trois lignes', svg: COUDRE.sangle },
    { bref: 'Œillet arraché? Une roche', svg: COUDRE.roche },
    { bref: 'Zipper : serre le curseur', svg: COUDRE.zip },
  ],
  'carte-papier': [
    { bref: 'Mesure la distance', svg: CARTE.echelle },
    { bref: 'Lis la pente', svg: CARTE.courbes },
    { bref: 'Mets la carte dans le bon sens', svg: CARTE.orienter },
    { bref: 'Trouve où tu es', svg: CARTE.position },
    { bref: 'Coche ce que tu croises', svg: CARTE.verifier },
  ],
  potager: [
    { bref: 'Plein soleil', svg: POTAGER.soleil },
    { bref: 'Nourris la terre', svg: POTAGER.compost },
    { bref: 'Mai : les patates', svg: POTAGER.patates },
    { bref: 'Remonte la terre', svg: POTAGER.butte },
    { bref: 'Haricots, puis courges', svg: POTAGER.haricots },
    { bref: 'Arrose au pied, couvre le sol', svg: POTAGER.eau },
    { bref: 'Récolte quand c’est séché', svg: POTAGER.recolte },
  ],
  plantes: [
    { bref: 'Plusieurs signes, jamais un seul', svg: PLANTES.regle },
    { bref: 'Quenouille : saucisse brune', svg: PLANTES.quenouille },
    { bref: 'Pissenlit : une fleur par tige', svg: PLANTES.pissenlit },
    { bref: 'Fruits que tu connais déjà', svg: PLANTES.fruits },
    { bref: 'Têtes de violon : 15 minutes', svg: PLANTES.violon },
  ],
  peche: [
    { bref: 'Une trousse de 100 g', svg: PECHE.trousse },
    { bref: 'Monte la ligne', svg: PECHE.montage },
    { bref: 'Au bord des herbes', svg: PECHE.ou },
    { bref: 'L’hiver, du fond vers le haut', svg: PECHE.glace },
    { bref: 'Filet sans peau, bien cuit', svg: PECHE.cuire },
  ],
  collet: [
    { bref: 'Trouve la piste battue', svg: COLLET.piste },
    { bref: 'Boucle de la taille du poing', svg: COLLET.boucle },
    { bref: 'En travers, à 8 cm', svg: COLLET.pose },
    { bref: 'Passe chaque jour', svg: COLLET.visite },
    { bref: 'Gants, puis regarde le foie', svg: COLLET.gants },
    { bref: 'Cuis à 74 °C', svg: COLLET.cuire },
  ],
  digue: [
    { bref: 'Ne les remplis pas au complet', svg: DIGUE.remplir },
    { bref: 'Premier rang en travers', svg: DIGUE.base },
    { bref: 'Tourne chaque rang', svg: DIGUE.rangees },
    { bref: 'Toile en zigzag', svg: DIGUE.toile },
  ],
  hypothermie: [
    { bref: 'À l’abri du vent, isolé du sol', svg: `${sol()}${tente}<rect x="34" y="196" width="262" height="10" rx="4" class="tissu"/><g transform="translate(24 24) scale(.86)">${couche()}</g><path d="M6 70H52M2 98H40M8 126H34" class="air"/>` },
    { bref: 'Enlève le mouillé, mets du sec', svg: `${chandail(28, 62, 'plein aide')}<path d="M50 184v14M74 180v22M98 184v14" class="air"/>${chandail(200, 62, 'couverture')}${fleche([[136, 116], [184, 116]])}${mot(74, 226, 'mouillé', 22, 'petit')}${mot(246, 226, 'sec', 22, 'petit')}` },
    { bref: 'Enveloppe tout, la tête aussi', svg: `${sol()}${couche()}${drap}<path d="M34 176A19 19 0 0 1 71 176z" class="couverture"/>${fleche([], 'M220 92C230 110 230 130 222 152')}<path d="M30 156C60 150 110 146 300 162" class="cote"/>${mot(118, 132, 'couvre-vent', 20, 'petit')}` },
    { bref: 'Chaleur sur la poitrine', svg: `${sol()}${couche()}${drap}<g><rect x="96" y="142" width="50" height="26" rx="8" class="bouillotte"/><rect x="146" y="149" width="12" height="12" rx="2" class="tissu"/></g><path d="M106 128c-7-8 7-14 0-24M121 128c-7-8 7-14 0-24M136 128c-7-8 7-14 0-24" class="geste"/>${mot(226, 112, 'enveloppée', 20, 'petit')}${mot(226, 136, 'd’un linge', 20, 'petit')}` },
    { bref: 'Bien éveillée? Boisson chaude', svg: `${sol(212)}${corps('vic', { tete: [112, 72], cou: [110, 102], hanche: [104, 184], bras: [[[112, 108], [140, 140], [162, 118]], [[110, 108], [128, 146], [166, 124]]], jambes: [[[104, 188], [170, 178], [196, 204]], [[104, 188], [166, 186], [214, 204]]] })}<path d="M86 100C74 130 72 168 78 200H122C126 160 128 130 124 104z" class="couverture"/><path d="M114 110L132 146L166 124" class="bord" stroke-width="21"/><path d="M114 110L132 146L166 124" class="vic" stroke-width="15"/><path d="M160 94H200V124A10 10 0 0 1 190 134H170A10 10 0 0 1 160 124z" class="tissu"/><path d="M200 102h8a8 8 0 0 1 0 18h-8" class="cote"/><path d="M172 82c-7-8 7-12 0-22M188 82c-7-8 7-12 0-22" class="geste"/>${mot(258, 120, 'sucrée', 22, 'petit')}` },
    { bref: 'Grave : à plat, respire-t-il? 60\u00a0s', svg: `${sol()}${couche()}${corps('aide', { tete: [84, 124], cou: [112, 112], hanche: [184, 116], bras: [[[116, 118], [122, 152], [112, 172]]], jambes: [[[184, 118], [172, 176], [226, 194]], [[184, 118], [178, 178], [232, 196]]] })}<path d="M40 146c-8-8 6-14-2-24M56 142c-8-8 6-14-2-24" class="air"/>${mot(262, 72, '60 s', 40)}` },
  ],
  cuisiner: [
    { bref: 'Bouillir : riz 5 min, patates 15', svg: `${sol()}${chaudron(60, 160, 1.1)}${flammes(88, 204)}<path d="M94 62c-7-8 7-14 0-24M116 62c-7-8 7-14 0-24M138 62c-7-8 7-14 0-24" class="air"/>${mot(254, 86, 'riz', 22, 'petit')}${mot(254, 122, '5 min', 34)}${mot(254, 158, 'patates', 22, 'petit')}${mot(254, 194, '15 min', 34)}` },
    { bref: 'Enveloppe, n’ouvre pas', svg: `${sol()}<path d="M24 204C14 150 26 74 60 60C96 42 146 46 172 64C202 84 206 160 196 204z" class="couverture"/>${chaudron(64, 180, .92)}${montre(256, 100, '30 à')}${mot(256, 178, '60 min', 22, 'petit')}` },
    { bref: 'Viande? Refais bouillir', svg: `${sol()}${chaudron(100, 160, 1.1)}${flammes(128, 204)}<path d="M126 62c-7-8 7-14 0-24M154 62c-7-8 7-14 0-24M182 62c-7-8 7-14 0-24" class="air"/>${fleche([], 'M58 160C20 120 40 60 84 56')}` },
  ],
  auto: [
    { bref: 'Dans l’ordre : 1, 2, 3, 4', svg: `${pileAuto(14, 'pile-morte')}${pileAuto(194, 'tissu')}<path d="M36 84C36 24 216 24 216 84" class="cable-rouge"/><path d="M284 84C300 20 160 10 150 100C146 150 150 180 152 194" class="cable-noir"/><path d="M96 196H206L196 226H106z" class="metal"/>${rond(36, 70, 1)}${rond(216, 70, 2)}${rond(284, 70, 3)}${rond(152, 186, 4)}${mot(70, 152, 'morte', 22, 'encre')}${mot(250, 152, 'bonne', 22, 'encre')}${mot(262, 218, 'métal nu', 20, 'petit')}` },
    { bref: 'La bonne d’abord. 5 min', svg: `${sol()}<g transform="translate(4 102) scale(.5)">${auto()}</g><g transform="translate(160 102) scale(.5)">${auto()}</g>${rond(76, 120, 1)}${rond(232, 120, 2)}${montre(156, 40, '')}${mot(232, 50, '5 min', 34)}${mot(76, 228, 'bonne', 20, 'petit')}${mot(232, 228, 'en panne', 20, 'petit')}` },
  ],
  monoxyde: [
    { bref: 'Tout le monde dehors, tout de suite', svg: `${sol()}${maison(4)}${nuage(42, 104, .9)}${debout(190)}${debout(238, 'aide')}${debout(284, 'vic', .7)}${fleche([[176, 44], [290, 44]])}` },
    { bref: 'Ne cherche pas d’où ça vient', svg: `${sol()}${maison(76)}${nuage(112, 116, 1.05)}<path d="M232 34L292 94M292 34L232 94" class="geste"/><circle cx="50" cy="66" r="24" class="horloge"/><path d="M34 84L14 106" class="horloge"/>` },
    { bref: 'Compte les gens, ne rentre pas', svg: `${sol()}${maison(2)}${nuage(36, 112, .85)}<path d="M166 58V205" class="geste" stroke-dasharray="12 12"/>${debout(198, 'vic')}${debout(244, 'aide')}${debout(288, 'vic', .75)}${mot(198, 52, '1', 32)}${mot(244, 52, '2', 32)}${mot(288, 88, '3', 32)}` },
    { bref: 'Ne respire pas? RCR dehors', svg: `${compression}${fleche([[92, 92], [92, 152]])}` },
  ],
  'coup-chaleur': [
    { bref: 'À l’ombre, vêtements desserrés', svg: `${sol()}<circle cx="52" cy="46" r="22" class="soleil"/><path d="M52 8v8M52 76v8M14 46h8M82 46h8M25 19l6 6M79 19l-6 6M25 73l6-6" class="geste"/><path d="M110 84L300 58" class="tente"/><path d="M288 62V204" class="tente"/><g transform="translate(80 40) scale(.8)">${couche()}</g>` },
    { bref: 'Mouille et évente sans arrêt', svg: `${sol()}${couche()}<path d="M88 172H172V198H88z" class="eau"/><path d="M108 122c7 9 9 12 9 16a9 9 0 0 1-18 0c0-4 2-7 9-16zM138 108c7 9 9 12 9 16a9 9 0 0 1-18 0c0-4 2-7 9-16zM164 124c7 9 9 12 9 16a9 9 0 0 1-18 0c0-4 2-7 9-16z" class="eau"/><rect x="224" y="58" width="64" height="44" rx="5" class="tissu" transform="rotate(18 256 80)"/><path d="M206 92c-14 6-14 14-26 18M212 112c-12 6-12 14-22 20" class="air"/>` },
    { bref: 'Froid aux aisselles et poitrine', svg: `${sol()}${couche()}<rect x="84" y="156" width="26" height="22" rx="6" class="eau"/><rect x="116" y="150" width="42" height="24" rx="6" class="eau"/>${fleche([[98, 104], [98, 146]])}${fleche([[138, 98], [138, 140]])}${mot(118, 84, 'linge froid, glace enveloppée', 20, 'petit')}` },
    { bref: 'Bien éveillée? Petites gorgées', svg: `<circle cx="80" cy="92" r="46" class="plein vic"/><path d="M80 136V230" class="vic" stroke-width="58"/><path d="M118 108h8" class="trait2"/><g transform="rotate(-24 160 100)"><path d="M132 74H182L176 134H138z" class="tissu"/><path d="M135 94H180L176 132H139z" class="eau"/></g><path d="M96 190L196 206L178 134" class="bord" stroke-width="28"/><path d="M96 190L196 206L178 134" class="vic" stroke-width="22"/>${mot(256, 84, 'confuse :', 24, 'petit')}${mot(256, 114, 'rien à boire', 24, 'petit')}` },
    { bref: 'Refroidis jusqu’aux secours', svg: `${sol()}${couche()}<path d="M88 172H172V198H88z" class="eau"/><rect x="216" y="52" width="70" height="70" rx="12" class="plein rouge"/><text x="251" y="98" font-size="34" class="mot" style="fill:#fff">911</text>${fleche([], 'M60 118C76 70 140 58 190 82')}` },
  ],
  crevaison: [
    { bref: 'Frein à main, roue d’en face bloquée', svg: `${sol()}${auto(0, true)}<path d="M36 205l14-22 14 22zM98 205l14-22 14 22z" class="plein rouge"/>${mot(80, 42, 'cale', 24, 'petit')}${fleche([[80, 50], [56, 176]])}` },
    { bref: 'Au sol, un quart de tour à gauche', svg: `<circle cx="150" cy="120" r="104" class="tissu"/><circle cx="150" cy="120" r="78" class="tissu"/>${ecrous(['', '', '', '', ''])}<path d="M150 64H286" class="horloge" style="stroke-width:12"/>${fleche([], 'M284 100C276 40 236 16 196 18')}` },
    { bref: 'Cric au point de levage', svg: `${sol()}${auto(1)}<path d="M180 204H226L204 176zM204 176V166" class="plein rouge"/>${fleche([[204, 92], [204, 48]])}` },
    { bref: 'Roue de secours, écrous à la main', svg: `<circle cx="150" cy="120" r="104" class="tissu"/><circle cx="150" cy="120" r="78" class="tissu"/>${ecrous(['', '', '', '', ''])}${fleche([], 'M122 40C140 24 172 24 190 52')}${mot(150, 130, 'à la main', 26, 'encre')}` },
    { bref: 'Au sol, serre en étoile', svg: `<circle cx="150" cy="120" r="104" class="tissu"/><path d="M150 64L183 165L97 103H203L117 165z" class="geste" stroke-linejoin="round"/>${ecrous(['1', '4', '2', '5', '3'])}` },
    { bref: 'Resserre après 50 km', svg: `<circle cx="92" cy="106" r="64" class="plein rouge"/><circle cx="92" cy="106" r="50" class="tissu"/><text x="92" y="122" font-size="44" class="encre">80</text>${mot(92, 210, 'km/h max', 24, 'petit')}${mot(238, 110, '50 km', 36)}${mot(238, 146, 'puis resserre', 22, 'petit')}` },
  ],
  deshydratation: [
    { bref: 'Bouche sèche? Urine foncée?', svg: `<circle cx="92" cy="104" r="62" class="plein vic"/><path d="M62 136Q92 122 122 136" class="trait2"/><path d="M80 130l3 8M92 127v9M104 130l-3 8" class="trait2" stroke-width="2"/><path d="M62 97l18-5M122 97l-18-5" class="trait2"/><path d="M190 60H290L280 176H200z" class="tissu"/><path d="M196 122H284L280 174H201z" class="urine"/>${mot(240, 212, 'urine foncée', 22, 'petit')}${mot(92, 212, 'bouche sèche', 22, 'petit')}` },
    { bref: 'À l’ombre, au repos', svg: `${sol()}<circle cx="52" cy="46" r="22" class="soleil"/><path d="M52 8v8M52 76v8M14 46h8M82 46h8M25 19l6 6M79 19l-6 6M25 73l6-6" class="geste"/><path d="M110 84L300 58" class="tente"/><path d="M288 62V204" class="tente"/>${corps('vic', { tete: [226, 112], cou: [228, 140], hanche: [234, 188], bras: [[[226, 146], [206, 168], [190, 184]], [[228, 146], [208, 172], [186, 188]]], jambes: [[[234, 190], [190, 178], [164, 198]], [[234, 190], [190, 184], [150, 200]]] })}` },
    { bref: 'Petites gorgées, souvent', svg: `<circle cx="80" cy="92" r="46" class="plein vic"/><path d="M80 136V230" class="vic" stroke-width="58"/><path d="M118 108h8" class="trait2"/><g transform="rotate(-24 160 100)"><path d="M132 74H182L176 134H138z" class="tissu"/><path d="M135 94H180L176 132H139z" class="eau"/></g><path d="M96 190L196 206L178 134" class="bord" stroke-width="28"/><path d="M96 190L196 206L178 134" class="vic" stroke-width="22"/><circle cx="262" cy="72" r="34" class="horloge"/><path d="M262 72V50M262 72L278 80" class="horloge"/>${mot(262, 142, '5 min', 30)}` },
    { bref: '1 L d’eau, 6 sucre, ½ sel', svg: `<path d="M30 60H112V196A12 12 0 0 1 100 208H42A12 12 0 0 1 30 196z" class="tissu"/><path d="M32 86H110V196A10 10 0 0 1 100 206H42A10 10 0 0 1 32 196z" class="eau"/><text x="71" y="156" font-size="40" class="encre">1 L</text>${[0, 1, 2, 3, 4, 5].map((i) => `<g transform="translate(${160 + (i % 3) * 52} ${62 + Math.floor(i / 3) * 44})"><path d="M-16 0H18" class="cote"/><path d="M-20 0a11 8 0 0 0 22 0c-4-9-18-9-22 0z" class="tissu"/></g>`).join('')}${mot(212, 34, '6 c. à thé de sucre', 20, 'petit')}<g transform="translate(186 176)"><path d="M0 0H46" class="cote"/><path d="M-20 0a11 8 0 0 0 22 0z" class="tissu"/></g>${mot(212, 214, '½ c. à thé de sel', 20, 'petit')}` },
    { bref: 'Bébé : téter plus souvent', svg: `<circle cx="150" cy="52" r="32" class="plein aide"/><path d="M150 92L156 200" class="aide" stroke-width="74"/><path d="M196 152H232" class="vic" stroke-width="34"/><path d="M130 152H200" class="vic" stroke-width="40"/><circle cx="116" cy="140" r="22" class="plein vic"/><path d="M186 106L250 168L128 186" class="bord" stroke-width="28"/><path d="M186 106L250 168L128 186" class="aide loin" stroke-width="22"/>${fleche([], 'M44 176C20 140 24 96 58 74')}` },
    { bref: 'Pas d’urine? Va à l’urgence', svg: `<circle cx="92" cy="104" r="58" class="horloge"/><path d="M92 104V62M92 104L122 122" class="horloge"/>${mot(92, 204, '8 h', 40)}<path d="M146 104H196" class="geste" marker-end="url(#pointe)"/><rect x="216" y="56" width="88" height="96" rx="12" class="plein rouge"/><path d="M260 78V130M234 104H286" class="croix"/>${mot(260, 194, 'bébé : 6 h', 22, 'petit')}` },
  ],
};
/** Pointe de flèche partagée par tous les dessins; à placer une fois dans la page. */
export const DEFS = '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><marker id="pointe" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.200" markerHeight="3.200" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="pointe"/></marker></defs></svg>';
