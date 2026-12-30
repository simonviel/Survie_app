/** Gestes vus de près, dessinés pour l'app. Peau claire : la personne blessée. Bleu : tes mains. Orange : le mouvement. */
const fl = (d: string) => `<path d="${d}" class="geste" marker-end="url(#pointe)"/>`;
const mot = (x: number, y: number, t: string, taille = 22, c = 'petit') => `<text x="${x}" y="${y}" font-size="${taille}" class="${c}">${t}</text>`;
const trait = (d: string, e: number, c = 'aide') => `<path d="${d}" class="${c} contour" stroke-width="${e + 4}"/><path d="${d}" class="${c}" stroke-width="${e}"/>`;
/** Main à plat vue de dessus : doigts vers le haut, avant-bras vers le bas. */
const plat = (x: number, y: number, a: number, e = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})">${trait('M0 30V150', 34)}${trait('M-20 8L-40 -14', 14)}${trait('M-17 0V-38', 13)}${trait('M-5 0V-48', 13)}${trait('M7 0V-46', 13)}${trait('M19 2V-34', 12)}<rect x="-25" y="-12" width="50" height="54" rx="17" class="plein aide"/></g>`;
/** Main qui serre un objet au point (0,0) : avant-bras vers le bas, pouce devant. */
const poing = (x: number, y: number, a: number, e = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})">${trait('M4 34V160', 34)}<rect x="-24" y="-8" width="54" height="50" rx="18" class="plein aide"/>${[-16, -4, 8, 20].map((d) => trait(`M${d} 6V-10`, 11)).join('')}${trait('M-20 24L2 14', 13)}</g>`;
const jambe = '<path d="M82 -10C84 70 100 118 106 158C109 184 101 212 99 252H219C221 212 213 184 213 158C219 118 235 70 237 -10Z" class="plein vic"/><path d="M128 206C142 216 172 218 190 206" class="pli"/>';
const plaie = (coule = true) => `<path d="M126 158C144 144 176 146 196 158C178 170 146 172 126 158Z" class="plaie"/>${coule ? '<path d="M146 162V196M162 164V214M178 162V188" class="coule"/>' : ''}`;
const sangle = (y = 62) => `<path d="M87 ${y}Q160 ${y + 16} 232 ${y}V${y + 24}Q160 ${y + 40} 90 ${y + 24}Z" class="sangle"/>`;
const boucle = '<rect x="106" y="62" width="24" height="38" rx="4" class="piece"/>';
const crochet = '<path d="M206 66V58H226V66M206 96V104H226V96" class="crochet"/>';
const baton = (a: number, x = 166) => `<g transform="translate(${x} 84) rotate(${a})"><rect x="-48" y="-6" width="96" height="12" rx="6" class="piece"/></g>`;
const horloge = (x: number, y: number, r: number, a = 60) => `<circle cx="${x}" cy="${y}" r="${r}" class="cadran"/><path d="M${x} ${y}V${y - r * .65}M${x} ${y}L${x + r * .5 * Math.sin(a * Math.PI / 180)} ${y - r * .5 * Math.cos(a * Math.PI / 180)}" class="aiguille"/>`;

export const GARROT = {
  appuie: `${jambe}<path d="M146 162V214M176 162V206" class="coule"/><rect x="118" y="134" width="86" height="48" rx="7" class="tissu"/>${plat(196, 168, 62, .92)}${plat(134, 160, -52, .92)}${fl('M160 40V96')}`,
  pose: `${jambe}${plaie()}${sangle()}${boucle}${crochet}${baton(-62)}<path d="M112 74C92 62 78 66 62 50" class="bout"/><path d="M244 92V152M237 92H251M237 152H251" class="cote"/>${mot(284, 118, '5 à')}${mot(284, 142, '10 cm')}<path d="M34 112V20" class="geste" marker-end="url(#pointe)"/>${mot(38, 138, 'cœur', 20)}`,
  tire: `${jambe}${plaie()}${sangle()}${boucle}${crochet}${baton(-62)}<path d="M110 76L46 76" class="bout"/>${poing(48, 84, 62, .9)}${fl('M84 34H20')}`,
  tourne: `${jambe}${plaie(false)}${sangle()}${boucle}${crochet}<path d="M110 76C90 96 86 120 78 142" class="bout"/>${baton(-38)}${poing(204, 54, -78, .8)}${fl('M118 40C132 14 176 6 206 22')}${mot(48, 196, 'plus')}${mot(48, 220, 'de sang')}`,
  bloque: `${jambe}${plaie(false)}${sangle()}${boucle}<path d="M110 76C90 96 86 120 78 142" class="bout"/>${baton(0, 176)}${crochet}<circle cx="216" cy="82" r="34" class="cible"/>${fl('M286 30L248 58')}`,
  heure: `${jambe}${plaie(false)}${sangle()}${boucle}${baton(0, 176)}${crochet}<rect x="134" y="58" width="66" height="50" rx="5" class="tissu"/><text x="167" y="91" font-size="25" class="encre">14 h 05</text><g transform="translate(196 104) rotate(-38)"><path d="M0 0V46" class="marqueur"/><path d="M0 -8V2" class="mine"/></g>${poing(222, 142, -36, .8)}`,
};

/** Auto-injecteur debout, pointe en bas, centré sur 0. */
const stylo = (x: number, y: number, a = 0, e = 1, bouchon = true) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})"><rect x="-14" y="-58" width="28" height="104" rx="8" class="tissu"/><rect x="-14" y="-24" width="28" height="40" class="etiquette"/><rect x="-10" y="44" width="20" height="18" rx="5" class="embout"/>${bouchon ? '<rect x="-10" y="-76" width="20" height="20" rx="5" class="capuchon"/>' : ''}</g>`;
export const EPI = {
  capuchon: `${stylo(166, 132, 0, 1.25, false)}<rect x="153" y="6" width="26" height="26" rx="6" class="capuchon"/>${poing(166, 122, 58, 1)}${fl('M214 52V12')}<path d="M184 200H212" class="cote"/>${mot(250, 207, 'pointe', 22)}`,
  cuisse: `<path d="M-10 134H150C196 130 236 142 252 166L262 250H188L178 214H-10Z" class="pantalon"/>${stylo(96, 80, 0, 1, false)}${poing(96, 72, 122, .92)}${fl('M34 24V96')}${horloge(258, 62, 34, 60)}${mot(258, 122, '5 à 10 s')}`,
  heure: `${horloge(104, 112, 66, 120)}<rect x="196" y="78" width="104" height="70" rx="8" class="tissu"/><text x="248" y="122" font-size="28" class="encre">14 h 05</text>`,
  deuxieme: `${stylo(60, 120, 0, 1.15, false)}<path d="M36 74L84 172" class="barre"/>${horloge(158, 112, 40, 150)}${mot(158, 186, '5 minutes')}${fl('M206 112H234')}${stylo(276, 122, 0, 1.15)}`,
};

/** Vaporisateur nasal, embout vers le haut. */
const vapo = (x: number, y: number, a = 0, e = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})"><rect x="-8" y="-62" width="16" height="50" rx="8" class="tissu"/><path d="M-32 -14H32V4H14V44H-14V4H-32Z" class="tissu"/><rect x="-10" y="42" width="20" height="24" rx="4" class="capuchon"/></g>`;
export const NALOXONE = {
  tenir: `${trait('M160 250V206', 40)}${trait('M160 214V188', 22)}${vapo(160, 118, 0, 1.15)}${trait('M108 250L114 150L134 96', 17)}${trait('M212 250L206 150L186 96', 17)}${trait('M160 226V200', 22)}${mot(56, 122, '2 doigts', 20)}${mot(262, 214, 'pouce', 20)}<path d="M236 208H184" class="cote"/>`,
  narine: `<path d="M320 214H222C196 214 178 202 168 186L196 134C222 142 250 150 320 150Z" class="plein vic"/><path d="M60 128C62 84 96 58 134 66C146 68 154 76 160 86L182 74L186 96L200 106L196 118L202 128L192 144C188 168 170 192 134 194C88 196 58 168 60 128Z" class="plein vic"/><path d="M118 112C124 106 134 106 140 112M206 116L194 120" class="pli"/><path d="M10 206H320" class="sol"/>${vapo(230, 70, -128, .82)}${trait('M326 -8L276 34', 20)}${trait('M330 40L268 72L244 92', 13)}${trait('M250 -10L228 34L214 52', 13)}${mot(70, 36, 'à fond', 24)}`,
  deuxieme: `${vapo(64, 122, 0, 1.1)}<path d="M36 60L92 188" class="barre"/>${horloge(158, 112, 40, 80)}${mot(158, 186, '2 à 5 min')}${fl('M206 112H234')}${vapo(276, 122, 0, 1.1)}`,
};

const rang = (y: number, x: number, n: number, bout = false) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * (bout ? 30 : 58)}" y="${y}" width="${bout ? 28 : 56}" height="24" rx="10" class="sac"/>`).join('');
export const DIGUE = {
  remplir: `<path d="M116 200C96 150 108 112 124 96H196C212 112 224 150 204 200Z" class="sac"/><path d="M122 96L112 44H208L198 96" class="cote"/><path d="M104 146H64M64 96V200M56 96H72M56 200H72" class="cote"/>${mot(40, 120, 'pas')}${mot(40, 144, 'plein')}${fl('M262 44C250 40 226 50 206 72')}${mot(262, 116, 'sable', 22)}<path d="M20 204H300" class="sol"/>`,
  base: `<path d="M10 180H60V204H270V180H310" class="sol"/>${rang(180, 64, 7, true)}${fl('M160 70V160')}${mot(160, 54, 'tranchée, sol ferme')}`,
  rangees: `<path d="M10 204H310" class="sol"/>${rang(180, 58, 7, true)}${rang(154, 74, 3)}${rang(128, 88, 5, true)}${rang(102, 104, 2)}${mot(160, 72, 'un rang sur deux')}${mot(160, 46, 'tourné d’un quart')}`,
  toile: `<path d="M8 110H92V204H8Z" class="eau"/><path d="M10 204H310" class="sol"/>${rang(180, 96, 6, true)}${rang(154, 104, 3)}${rang(128, 126, 4, true)}${rang(102, 132, 2)}<path d="M40 201H92C104 201 90 178 106 176C124 172 96 156 116 150C136 146 112 128 142 126" class="bache"/>${mot(50, 92, 'eau')}${mot(238, 82, 'toile', 22)}${fl('M226 90L150 122')}`,
};
