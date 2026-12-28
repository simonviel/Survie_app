/**
 * Dessins des étapes, faits pour l'app dans l'esprit des cartes de sécurité d'avion.
 * Bleu : la personne qui aide. Clair : la victime. Orange : le geste à faire.
 */
type P = [x: number, y: number];
interface Corps { tete: P; cou: P; hanche: P; bras?: P[][]; jambes?: P[][]; r?: number; e?: number }
const pts = (l: P[]) => l.map((p) => p.join(',')).join(' ');
const membre = (l: P[], e: number, c: string) => `<polyline points="${pts(l)}" class="${c}" stroke-width="${e}"/>`;
/** Silhouette à gros membres ronds. Le premier bras et la première jambe passent derrière le tronc. */
function corps(c: 'aide' | 'vic', { tete, cou, hanche, bras = [], jambes = [], r = 17, e = 15 }: Corps): string {
  const loin = [bras[0], jambes[0]].filter(Boolean).map((l) => membre(l, e, c + ' loin')).join('');
  const pres = [...jambes.slice(1)].map((l) => membre(l, e + 1, c)).join('');
  return `<g>${loin}${pres}${membre([cou, hanche], e * 1.9, c)}<circle cx="${tete[0]}" cy="${tete[1]}" r="${r}" class="plein ${c}"/>${bras.slice(1).map((l) => membre(l, e + 6, 'bord') + membre(l, e, c)).join('')}</g>`;
}
const fleche = (l: P[], courbe = '') => `<path d="${courbe || 'M' + l.map((p) => p.join(' ')).join('L')}" class="geste" marker-end="url(#pointe)"/>`;
const mot = (x: number, y: number, t: string, taille = 30, c = 'mot') => `<text x="${x}" y="${y}" font-size="${taille}" class="${c}">${t}</text>`;
const sol = (y = 205) => `<path d="M10 ${y}H310" class="sol"/>`;
const sang = (x: number, y: number) => `<path d="M${x} ${y - 11}c7 9 9 12 9 16a9 9 0 0 1-18 0c0-4 2-7 9-16z" class="sang"/>`;

const couche = (o: Partial<Corps> = {}) => corps('vic', { tete: [52, 178], cou: [82, 187], hanche: [165, 187], bras: [[[92, 190], [130, 197], [160, 198]]], jambes: [[[165, 190], [225, 194], [285, 194]], [[165, 190], [225, 194], [285, 194]]], ...o });
const aGenoux = (mains: P, penche = 0) => corps('aide', { tete: [118 + penche, 52], cou: [120 + penche, 82], hanche: [178, 128], bras: [[[122 + penche, 88], mains], [[124 + penche, 88], mains]], jambes: [[[178, 130], [160, 190], [212, 196]], [[178, 130], [164, 192], [216, 197]]] });
const main = (x: number, y: number, a = 0, c = 'aide') => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-19" y="-17" width="38" height="32" rx="12" class="plein ${c} bord2"/>${[-14, -5, 4, 13].map((d) => `<path d="M${d} -12V-32" class="${c}" stroke-width="8"/>`).join('')}<path d="M18 2L30 -10" class="${c}" stroke-width="9"/></g>`;
/** Avant-bras vu de près, coude à gauche, main à droite. */
const avantBras = `<path d="M-10 128H215" class="vic" stroke-width="58"/><path d="M205 128H262" class="vic" stroke-width="44"/>${[-15, -5, 5, 15].map((d) => `<path d="M262 ${128 + d}H298" class="vic" stroke-width="9"/>`).join('')}<path d="M232 108L252 84" class="vic" stroke-width="12"/>`;
const compresse = (y: number, n = 1) => Array.from({ length: n }, (_, i) => `<rect x="${152 - i * 6}" y="${y - i * 11}" width="${56 + i * 12}" height="13" rx="3" class="tissu"/>`).join('');
const garrot = `<rect x="66" y="94" width="30" height="68" rx="5" class="bande"/>`;
const bebe = (retourne: boolean) => `<g transform="rotate(18 160 130)"><path d="M250 ${retourne ? 158 : 160}H96" class="aide" stroke-width="28"/><path d="M196 134H138" class="vic" stroke-width="38"/><circle cx="106" cy="134" r="21" class="plein vic"/><path d="M196 140L232 134M192 128L228 118" class="vic" stroke-width="14"/><path d="M150 ${retourne ? '122L132 106' : '146L128 158'}" class="vic" stroke-width="11"/>${retourne ? '<circle cx="100" cy="124" r="2.500" class="trait"/><circle cx="110" cy="123" r="2.500" class="trait"/>' : ''}</g>`;
const compression = `${sol()}${couche()}${aGenoux([120, 172])}`;

/** Position latérale, vue d'en haut. */
const surCote = `<path d="M96 112H190" class="vic" stroke-width="54"/><path d="M186 124L300 136" class="vic" stroke-width="24"/><path d="M186 104L236 62L272 104" class="bord" stroke-width="30"/><path d="M186 104L236 62L272 104" class="vic" stroke-width="24"/><path d="M104 128L108 190" class="vic" stroke-width="18"/><circle cx="50" cy="112" r="27" class="plein vic"/><path d="M106 98L80 154L48 152" class="bord" stroke-width="24"/><path d="M106 98L80 154L48 152" class="vic" stroke-width="18"/>`;

/** Un dessin et une consigne courte par étape, dans l'ordre des étapes du guide. */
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
    { bref: 'Appuie fort, ne lâche pas', svg: `${avantBras}${compresse(88)}<path d="M180 6V60" class="aide" stroke-width="30"/><path d="M152 78H208" class="aide" stroke-width="22"/>${fleche([[122, 14], [122, 70]])}` },
    { bref: 'Ça traverse? Ajoute par-dessus', svg: `${avantBras}<rect x="152" y="88" width="56" height="13" rx="3" class="sang"/><g>${compresse(75, 1)}</g><rect x="140" y="30" width="80" height="13" rx="3" class="tissu"/>${fleche([[180, 50], [180, 68]])}${mot(112, 54, '+', 56)}` },
    { bref: 'Garrot 5 à 10 cm plus haut', svg: `${avantBras}${sang(190, 122)}${sang(176, 142)}${garrot}<path d="M98 194H172M98 184V204M172 184V204" class="cote"/>${mot(135, 226, '5 à 10 cm', 20, 'petit')}<path d="M16 60H58" class="geste" marker-start="url(#pointe)"/>${mot(38, 44, 'cœur', 20, 'petit')}` },
    { bref: 'Tourne jusqu’à ce que ça arrête', svg: `${avantBras}${garrot}<path d="M44 82L118 172" class="baton"/>${fleche([], 'M126 84C146 108 146 146 124 172')}<circle cx="81" cy="128" r="9" class="tissu"/>` },
    { bref: 'Écris l’heure dessus', svg: `${avantBras}${garrot}<path d="M81 82V174" class="baton"/><rect x="118" y="106" width="104" height="44" rx="5" class="tissu"/><text x="170" y="138" font-size="29" class="encre">14 h 05</text><path d="M226 98L262 42" class="aide" stroke-width="11"/><path d="M222 104L227 96" class="trait2"/>` },
    { bref: 'Couché, au chaud, surveillé', svg: `${sol()}${couche()}<path d="M84 200V178C110 158 230 164 292 178V200z" class="couverture"/>${fleche([], 'M88 122C76 130 64 138 56 152')}<path d="M94 96c14-16 38-16 52 0c-14 16-38 16-52 0z" class="oeil"/><circle cx="120" cy="96" r="7" class="plein aide"/>` },
  ],
  inconscient: [
    { bref: 'Regarde s’il respire, 10\u00a0s', svg: `${sol()}${couche()}${corps('aide', { tete: [84, 124], cou: [112, 112], hanche: [184, 116], bras: [[[116, 118], [122, 152], [112, 172]]], jambes: [[[184, 118], [172, 176], [226, 194]], [[184, 118], [178, 178], [232, 196]]] })}<path d="M40 146c-8-8 6-14-2-24M56 142c-8-8 6-14-2-24" class="air"/>${mot(262, 72, '10 s', 40)}` },
    { bref: 'Tourne-le d’un bloc', svg: `${sol()}${corps('vic', { tete: [58, 170], cou: [88, 178], hanche: [170, 178], bras: [[[96, 182], [104, 150], [130, 140]]], jambes: [[[170, 180], [228, 188], [288, 192]], [[170, 176], [214, 142], [232, 186]]] })}<path d="M22 188H60" class="aide" stroke-width="15"/><path d="M168 96L172 160" class="aide" stroke-width="17"/>${fleche([], 'M92 118C110 82 150 76 178 90')}` },
    { bref: 'Genou plié, bouche vers le sol', svg: `${surCote}${fleche([], 'M22 92C6 108 6 130 20 146')}<circle cx="236" cy="62" r="25" class="cible"/>${mot(160, 226, 'vu d’en haut', 18, 'petit')}` },
    { bref: 'Couvre-le et surveille', svg: `${surCote}<path d="M112 78C170 62 240 30 280 78L304 152H112z" class="couverture"/><circle cx="46" cy="42" r="27" class="horloge"/><path d="M46 42V26M46 42L58 48" class="horloge"/>` },
  ],
};
/** Pointe de flèche partagée par tous les dessins; à placer une fois dans la page. */
export const DEFS = '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><marker id="pointe" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.200" markerHeight="3.200" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="pointe"/></marker></defs></svg>';
