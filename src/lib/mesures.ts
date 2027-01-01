import { chose } from '../content/choses';
import { apport, enVolume, estNourriture, inventaire, perime, type Article } from './inventaire';

/** Chaque sorte de chose se compte à sa façon (demandé par Simon) : des dollars, des piles AA, des doses par jour. Absent : un nombre, avec une date. */
export interface Mesure {
  /** Question posée pour la quantité. */ combien?: string;
  /** Un montant en dollars. */ montant?: true;
  /** Formats offerts en boutons. */ sortes?: string[];
  /** Un chiffre par objet : longueur, capacité. */ taille?: { nom: string; unite: string };
  /** Compté en jours : ce qu'on a, divisé par ce qui part chaque jour. */ parJour?: { nom: string; par: string; unite: string; defaut?: number };
  /** Ne se périme pas. */ sansDate?: true;
  /** La question de l'auto ne se pose pas : ça se glisse dans une poche. */ leger?: true;
}
const doses = (): Mesure => ({ parJour: { nom: 'Doses ou pilules', par: 'Combien par jour', unite: 'doses', defaut: 1 }, leger: true });
const objet = (plus: Mesure = {}): Mesure => ({ combien: 'Combien', sansDate: true, ...plus });
const MESURES: Record<string, Mesure> = {
  argent: { montant: true, sansDate: true, leger: true },
  papiers: { combien: 'Combien de documents', leger: true },
  piles: { combien: 'Combien de piles', sortes: ['AA', 'AAA', 'C', 'D', '9 V', 'CR2032', 'CR123A', '18650', 'Autre'] },
  medicaments: doses(),
  couches: { parJour: { nom: 'Combien de couches', par: 'Par jour', unite: 'couches', defaut: 6 } },
  lait: { parJour: { nom: 'Combien de bouteilles', par: 'Par jour', unite: 'bouteilles' } },
  animaux: { parJour: { nom: 'Kilos de nourriture', par: 'Kilos par jour', unite: 'kg' } },
  bois: { combien: 'Combien de cordes', sansDate: true },
  vetements: { combien: 'Pour combien de personnes', sansDate: true },
  batterie: objet({ taille: { nom: 'Capacité (mAh)', unite: 'mAh' }, leger: true }), lampe: objet({ leger: true }), radio: objet({ leger: true }), feu: objet({ leger: true }), sifflet: objet({ leger: true }), couteau: objet({ leger: true }), 'ouvre-boite': objet({ leger: true }),
  couverture: objet(), abri: objet(), pluie: objet(), outils: objet(), generatrice: { sansDate: true }, 'x-naphta': {}, rechaud: objet(),
  'mat-corde': objet({ taille: { nom: 'Longueur (m)', unite: 'm' } }), 'mat-rallonge': objet({ taille: { nom: 'Longueur (m)', unite: 'm' } }), 'mat-chaudiere': objet({ taille: { nom: 'Volume (L)', unite: 'L' } }),
  ...Object.fromEntries(['mat-autoclave', 'mat-attelle', 'mat-pince', 'mat-thermometre', 'mat-cables', 'mat-cric', 'mat-pelle', 'mat-scie', 'mat-ruban', 'mat-pierre', 'mat-boussole', 'mat-miroir', 'mat-sacs-ordures', 'mat-bandage'].map((t) => [t, objet()])),
};
/** Les médicaments ajoutés dans « Ma famille » se comptent aussi en jours. */
const deChose = (c: ReturnType<typeof chose>): Mesure | undefined => c && (c.pilules ? { combien: 'Combien de pilules', taille: { nom: 'Force (mg)', unite: 'mg' }, leger: true } : { combien: 'Combien', leger: true, ...(c.date ? {} : { sansDate: true as const }) });
export const mesureDe = (type: string): Mesure => MESURES[type] ?? deChose(chose(type)) ?? (inventaire.essentiel(type)?.unite === 'jours' ? doses() : {});

const rond = (n: number) => Math.round(n * 10) / 10;
const nb = (n: number) => rond(n).toLocaleString('fr-CA').replace(/[\u00a0\u202f]/g, '\u00a0');
/** Le montant reste caché tant qu'on ne demande pas à le voir. */
export const argent = {
  visible: false,
  dire: (n: number) => (argent.visible ? `${n.toLocaleString('fr-CA', { maximumFractionDigits: 2 }).replace(/[\u00a0\u202f]/g, '\u00a0')}\u00a0$` : '•••\u00a0$'),
  articles: (l: Article[] = inventaire.articles) => l.filter((a) => a.type === 'argent' && a.qte > 0),
  total: (l?: Article[]) => argent.articles(l).reduce((s, a) => s + (a.montant ?? 0), 0),
};
/** Noté avant que les piles aient un format : des jeux, pas des piles. */
export const unitePiles = (a: Pick<Article, 'sorte'>) => (a.sorte ? 'piles' : 'jeux');
/** Une pile externe perd environ le tiers en chemin, et un cell a environ 4 500 mAh. */
export const recharges = (mah: number) => Math.floor((mah * 0.65) / 4500);
/** Les mAh d'une étiquette sont ceux des cellules, à 3,7 V. L'inventaire garde les mAh; les Wh s'en déduisent au dixième. */
const VOLTS = 3.7;
export const enWh = (mah: number) => rond((mah * VOLTS) / 1000);
export const enMah = (wh: number) => Math.round((wh * 1000) / VOLTS);
const duree = (h: number) => (h < 1 ? `${Math.max(5, Math.round((h * 60) / 5) * 5)} min` : h < 48 ? `${Math.round(h)} h` : `${Math.floor(h / 24)} jours`);
/** Repères approximatifs. Portable : 55 Wh. Une station (300 Wh et plus) a des prises : son onduleur perd 15 % et brûle environ 20 W, ce qui retombe sur les 18 h de frigo et 19 h de purificateur mesurées par Trusted Reviews sur une SOLIX F1200. */
export function reperesPile(mah: number, qte = 1): { p: 'pile-cell' | 'pile-portable' | 'pile-modem' | 'pile-frigo' | 'pile-chauffage'; n: string; v: string }[] {
  const wh = (mah * VOLTS) / 1000, fois = (n: number) => `${n} ${n > 1 ? 'recharges' : 'recharge'}`, prise = (w: number) => duree((wh * qte * 0.85) / (w + 20));
  const cell = recharges(mah * qte), portable = Math.floor((wh * qte * 0.65) / 55);
  const r: ReturnType<typeof reperesPile> = [];
  if (cell) r.push({ p: 'pile-cell', n: 'Cell', v: fois(cell) });
  if (portable) r.push({ p: 'pile-portable', n: 'Portable', v: fois(portable) });
  if (wh >= 300) r.push({ p: 'pile-modem', n: 'Modem', v: prise(10) }, { p: 'pile-frigo', n: 'Frigo', v: prise(50) }, { p: 'pile-chauffage', n: 'Chaufferette', v: prise(1500) });
  return r;
}

/** Ce qu'on a d'une sorte, dans sa propre mesure : « 25 L », « 8 AA », « 30 jours ». */
export function totalDe(type: string, articles: Article[]): string | null {
  const l = articles.filter((a) => a.type === type && a.qte > 0 && !perime(a)); if (!l.length) return null;
  const s = (f: (a: Article) => number) => l.reduce((t, a) => t + f(a), 0), n = s((a) => a.qte), m = mesureDe(type);
  if (type === 'argent') return l.some((a) => a.montant === undefined) && !argent.total(l) ? 'Montant à noter' : argent.dire(argent.total(l));
  if (enVolume(type)) return `${nb(s(apport))} L`;
  if (estNourriture(type)) return `${nb(Math.round(s(apport)))} kcal`;
  if (type === 'traitement') return s((a) => a.traite ?? 0) ? `${nb(s((a) => a.qte * (a.traite ?? 0)))} L` : 'Déjà noté';
  if (type === 'propane') return l.every((a) => a.gaz) ? `${nb(s((a) => a.qte * a.gaz!) / 1000)} kg` : `${nb(n)} notées`;
  if (type === 'piles') { const f = new Set(l.map((a) => a.sorte)); return f.size === 1 ? `${nb(n)} ${l[0].sorte && l[0].sorte !== 'Autre' ? l[0].sorte : unitePiles(l[0])}` : l.every((a) => a.sorte) ? `${nb(n)} piles` : 'Déjà noté'; }
  if (type === 'bois') return `${nb(n)} ${n >= 2 ? 'cordes' : 'corde'}`;
  if (m.parJour) return `${nb(n)} ${n >= 2 ? 'jours' : 'jour'}`;
  if (m.taille?.unite === 'm' && l.every((a) => a.taille)) return `${nb(s((a) => a.qte * a.taille!))} m`;
  return `Tu en as ${nb(n)}`;
}
