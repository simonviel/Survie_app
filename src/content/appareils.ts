/** Appareils connus, avec le guide officiel à télécharger (demandé par Simon). Le guide vient du fabricant, jamais de ce dépôt : les manuels ont leurs droits d'auteur.
 * `cle` : ce qui est écrit sur l'appareil, sans espaces ni tirets, « + » devient « plus ». `preuve` : ce qu'on doit retrouver dans le document. Liens vérifiés en décembre 2026. */
export const cleModele = (s: string) => s.toLowerCase().normalize('NFD').replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, '');
export interface Notice { url: string; nom?: string; langue: string; /** Première page de la partie en français. */ fr?: number; preuve: RegExp; note?: string }
export interface Appareil { id: string; marque: string; nom: string; cles: string[]; type: 'x-walkie' | 'x-meshcore' | 'x-cb' | 'radio' | 'generatrice'; notices: Notice[] }
const SH = 'https://cdn.shopify.com/s/files/1/', GA = `${SH}0814/4958/2904/files/`, MI = `${SH}0531/2856/0817/files/`, CO = `${SH}2203/2035/files/`, MO = 'https://learning.motorolasolutions.com/', EL = 'https://www.elecrow.com/download/product/';
const un = (id: string, marque: string, nom: string, type: Appareil['type'], cles: string[], n: Notice): Appareil => ({ id, marque, nom, type, cles, notices: [n] });
const APP_MESHCORE: Notice = { url: `${EL}LMM16509D/MeshCore_APP_Guide.pdf`, nom: 'App MeshCore, premiers pas', langue: 'En anglais', preuve: /meshcore/i };
export const APPAREILS: Appareil[] = [
  un('gaswei-g2proplus', 'Gaswei', 'G2 Pro+', 'x-walkie', ['g2proplus'], { url: `${GA}US-G2PRO_-User_Manual.pdf?v=1755762862`, langue: 'En français à la page 15', fr: 15, preuve: /G2 ?PRO ?\+/i }),
  un('gaswei-g1proplus', 'Gaswei', 'G1 Pro+', 'x-walkie', ['g1proplus'], { url: `${GA}US-G1PRO_-User_Manual.pdf?v=1755762826`, langue: 'Anglais, peut-être français', preuve: /G1 ?PRO ?\+/i }),
  un('gaswei-g1pro', 'Gaswei', 'G1 Pro', 'x-walkie', ['g1pro'], { url: `${GA}US-G1PRO-User_Manual.pdf?v=1755762850`, langue: 'Anglais, peut-être français', preuve: /G1 ?PRO/i }),
  un('midland-t10', 'Midland', 'T10, T31', 'x-walkie', ['t10', 't31'], { url: `${MI}T10_30_Owner_s_Manual.pdf?v=1734381457`, langue: 'En anglais', preuve: /T ?[13][01]/ }),
  un('midland-t51', 'Midland', 'T51', 'x-walkie', ['t51'], { url: `${MI}T50_Owner_s_Manual_Rev_C_11deacd6-55fc-4460-8de7-54175465a9e2.pdf?v=1734555631`, langue: 'En anglais', preuve: /T ?5[01]/ }),
  un('midland-t61', 'Midland', 'T61, T65', 'x-walkie', ['t61', 't65'], { url: `${MI}T60-Owners-Manual-Rev-C.pdf?v=1734381458`, langue: 'En anglais', preuve: /T ?6[015]/ }),
  un('midland-t71', 'Midland', 'T71, T75, T77, T79', 'x-walkie', ['t71', 't75', 't77', 't79'], { url: `${MI}T70_Owner_s_Manual.pdf?v=1734381458`, langue: 'En anglais', preuve: /T ?7[0157]/ }),
  un('midland-lxt500', 'Midland', 'LXT500', 'x-walkie', ['lxt500'], { url: `${MI}LXT500-535-Owners-Manual.pdf?v=1723064815`, langue: 'En anglais', preuve: /LXT ?5/ }),
  un('midland-lxt600', 'Midland', 'LXT600, LXT630', 'x-walkie', ['lxt600', 'lxt630'], { url: `${MI}LXT600-Owners-Manual_7-21.pdf?v=1734380988`, langue: 'En anglais', preuve: /LXT ?6/ }),
  un('midland-gxt1000', 'Midland', 'GXT1000', 'x-walkie', ['gxt1000'], { url: `${MI}GXT1000G_Owner_s_Manual_Rev_J.pdf?v=1734377946`, langue: 'En anglais', preuve: /GXT ?10/ }),
  un('motorola-t100', 'Motorola', 'Talkabout T100, T107', 'x-walkie', ['t100', 't107'], { url: `${MO}ko/node/19682/download`, langue: 'En anglais', preuve: /T1(XX|0[07])/ }),
  un('motorola-t380', 'Motorola', 'Talkabout T380, T383', 'x-walkie', ['t380', 't383'], { url: `${MO}it/node/85137/download`, langue: 'En anglais', preuve: /T38[03]/ }),
  un('motorola-t800', 'Motorola', 'Talkabout T800, T801', 'x-walkie', ['t800', 't801'], { url: `${MO}node/85619/download`, langue: 'En anglais', preuve: /T80[01]/ }),
  un('motorola-t802', 'Motorola', 'Talkabout T802, T803', 'x-walkie', ['t802', 't803'], { url: `${MO}node/89505/download`, langue: 'En anglais, puis en français', preuve: /T80[23]/ }),
  un('cobra-rx680', 'Cobra', 'RX680', 'x-walkie', ['rx680'], { url: `${CO}RX680_MANL_ENG_814-RX6801-101_WEB.pdf`, langue: 'En anglais', preuve: /RX ?680/ }),
  un('cobra-acxt645', 'Cobra', 'ACXT645', 'x-walkie', ['acxt645'], { url: `${CO}ACXT645_MANL_EN_814-AC6451-101_WEB.pdf`, langue: 'En anglais', preuve: /ACXT ?645/ }),
  un('baofeng-f8hp', 'Baofeng', 'BF-F8HP', 'x-walkie', ['f8hp'], { url: 'https://baofengtech.com/wp-content/uploads/2020/09/BF-F8HP_Manual.pdf', langue: 'En anglais', preuve: /F8HP/ }),
  un('midland-75822', 'Midland', '75-822', 'x-cb', ['75822'], { url: `${MI}75-822_manual_2-18-16.pdf?v=1734377851`, langue: 'En anglais', preuve: /75-?822/ }),
  un('cobra-29ltd', 'Cobra', '29 LTD Classic', 'x-cb', ['29ltdclassic', '29ltd'], { url: `${CO}29LTD_CLASSIC_MANL.pdf`, langue: 'En anglais', preuve: /29 ?LTD/ }),
  ...([['PRO505XL', 'PRO505XLom'], ['PRO510XL', 'PRO510XLom'], ['PRO520XL', 'PRO520om'], ['PRO401HH', 'PRO401HHom'], ['Bearcat 880', 'BEARCAT%20880om'], ['Bearcat 980SSB', 'BEARCAT%20980SSBom']] as const).map(([nom, f]) => un(`uniden-${nom.toLowerCase().replace(' ', '-')}`, 'Uniden', nom, 'x-cb', nom.startsWith('Bearcat') ? [cleModele(nom), nom.includes('980') ? 'bearcat980' : '880'] : [cleModele(nom), cleModele(nom).replace('xl', '')], { url: `https://www.uniden.info/download/ompdf/${f}.pdf`, langue: 'En anglais', preuve: new RegExp(nom.match(/\d+/)![0]) })),
  un('honda-eu2200i', 'Honda', 'EU2200i', 'generatrice', ['eu2200i', 'eu2200'], { url: 'https://cdn.powerequipment.honda.com/pe/pdf/manuals/00X31Z446100.pdf', langue: 'En anglais', preuve: /EU ?2200i/i }),
  { id: 'thinknode-m1', marque: 'Elecrow', nom: 'ThinkNode M1', type: 'x-meshcore', cles: ['thinknodem1'], notices: [{ url: `${EL}CIL12901M/ThinkNode-M1_User_Manual.pdf`, nom: 'L’appareil', langue: 'En anglais', preuve: /ThinkNode/i, note: 'Écrit pour Meshtastic : bon pour les boutons et les lumières, pas pour MeshCore.' }, APP_MESHCORE] },
  { id: 'meshcore', marque: 'Autre', nom: 'radio MeshCore', type: 'x-meshcore', cles: ['meshcore'], notices: [APP_MESHCORE] },
  un('midland-er210', 'Midland', 'ER210', 'radio', ['er210'], { url: `${MI}ER210_Manual-Final-04.3.18.pdf?v=1734384581`, langue: 'En anglais', preuve: /ER ?210/ }),
  un('midland-er310', 'Midland', 'ER310', 'radio', ['er310'], { url: `${MI}ER310-Manual-Final-04.3.18.pdf?v=1734559604`, langue: 'En anglais', preuve: /ER ?310/ }),
  un('midland-er40', 'Midland', 'ER40', 'radio', ['er40'], { url: `${MI}ER40-Owners-manual.pdf?v=1721169396`, langue: 'En anglais', preuve: /ER ?40/ }),
  un('eton-frx3plus', 'Eton', 'FRX3+', 'radio', ['frx3plus'], { url: `${SH}2407/2229/files/Eton_FRX3_Plus_Manual.pdf`, langue: 'Anglais, français, espagnol', preuve: /FRX ?3/ }),
];
/** Les appareils à modes, options ou réglages (précisé par Simon : pas une lampe). Leur nom est d'abord une marque et un modèle. */
export const A_NOTICE = new Set(['x-walkie', 'x-meshcore', 'x-cb', 'radio', 'generatrice']);
/** Peut-être un appareil à réglages, comme une station d'énergie ou un GPS : le guide y est offert discrètement, sans rien demander. */
const PEUT_ETRE = new Set(['', 'batterie', 'autre-lumiere', 'autre-auto', 'autre-signaux', 'autre-outils', 'outils']);
export const aNotice = (type: string) => A_NOTICE.has(type) || PEUT_ETRE.has(type);
const PARLE = new Set(['x-walkie', 'x-meshcore', 'x-cb']);
const voisins = (a: Appareil, type: string) => a.type === type || (PARLE.has(type) && PARLE.has(a.type)) || !A_NOTICE.has(type);
export const nomComplet = (a: Appareil) => (a.marque === 'Autre' ? 'Radio MeshCore' : `${a.marque} ${a.nom}`);
/** Le modèle écrit en entier. « G2 Pro+ » n'est pas « G2 Pro », et « ER310PRO » n'est pas « ER310 » : ce qui suit la clé ne doit pas être une lettre ou un chiffre du même mot. */
export function reconnaitre(nom: string, type: string): Appareil | undefined {
  const t = ` ${nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\+/g, 'plus')} `;
  const l = APPAREILS.filter((a) => voisins(a, type)).filter((a) => a.cles.some((c) => new RegExp(`(^|[^a-z0-9])(bf[ -]?)?${c.split('').join('[ -]?')}(vp\\d*|x\\d|g)?(vp\\d*|x\\d|g)?(?![a-z0-9])(?!\\s*-?\\s*(pro|plus|max|mini)\\b)`).test(t)));
  const marques = l.filter((a) => t.includes(a.marque.toLowerCase())), autre = [...new Set(APPAREILS.map((a) => a.marque.toLowerCase()))].some((m) => t.includes(m));
  // Une autre marque est écrite : même numéro, autre appareil.
  if (marques[0] || autre) return marques[0];
  // Sans la marque, « T10 » est trop court pour être sûr.
  const long = l.filter((a) => a.cles.some((c) => c.length > 4)); return long.find((a) => a.id !== 'meshcore') ?? long[0];
}
/** Pendant qu'on écrit : les modèles qui commencent pareil, à choisir. */
export function proposerAppareils(q: string, type: string): Appareil[] {
  const c = cleModele(q); if (c.length < 2) return [];
  return APPAREILS.filter((a) => a.type === type && a.id !== 'meshcore' && a.cles.some((k) => k.startsWith(c) || cleModele(a.marque + k).startsWith(c) || cleModele(a.marque + a.nom).startsWith(c))).slice(0, 5);
}
