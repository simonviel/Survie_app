import { estDiesel, emportables, perime, type Article } from './inventaire';
import { pref, setPref } from './prefs';
import { normaliser } from './recherche';

/** Mes véhicules : ce qu'ils consomment, ce qu'il y a dedans, jusqu'où ils vont. */
export type Energie = 'ordinaire' | 'super' | 'diesel' | 'electrique';
export interface Vehicule {
  id: string; nom: string; energie: Energie;
  /** L aux 100 km, ou kWh aux 100 km pour une électrique. */ ete: number; hiver: number;
  /** Litres, ou kWh utilisables. Absent : jamais noté. */ reservoir?: number;
  /** De 0 à 1. Absent : jamais noté. */ niveau?: number; /** Quand le niveau a été noté. */ note?: number;
  /** Hybride rechargeable : kilomètres sur la batterie avant l'essence, l'été. */ branche?: number;
}
/** année, année, énergie (X ordinaire, Z super, D diesel, B électrique, H rechargeable), litres, cylindres, ville, route, combiné, puis autonomies. */
export type LigneAuto = [number, number, string, number, number, number, number, number, number?, number?];
export type Banque = Record<string, Record<string, LigneAuto[]>>;
export interface Trouve { marque: string; modele: string; an: number; l: LigneAuto }

/** Au froid (−7 °C), d'après l'EPA : 15 % moins loin au litre en ville pour une auto à essence, 30 à 34 % pour une hybride, 39 % pour une électrique avec le chauffage.
    Personne ne publie de chiffre par modèle : c'est une estimation, faite pour être corrigée. */
export const HIVER = { essence: 1.2, hybride: 1.45, electrique: 1.64 };
/** Toyota et Lexus vendent des hybrides sans le dire dans le nom : elles seules consomment aussi peu en ville que sur la route. Un gros 4×4 aussi, mais parce qu'il boit partout. */
const hybride = (marque: string, modele: string, l: LigneAuto) => l[2][0] === 'H' || (l[2] !== 'D' && (/hybride|prius|insight|ioniq|niro/i.test(modele) || (/Toyota|Lexus|Honda|Acura/.test(marque) && l[5] <= l[6] * 1.03)));
const un = (n: number) => Math.round(n * 10) / 10;
/** Réservoirs vérifiés un par un; les cotes officielles ne les donnent pas. QX60 : fiches du Guide de l'auto. */
const RESERVOIRS: [RegExp, number, number, number][] = [[/^infiniti qx60(?!.*hybride)/, 2014, 2020, 74]];
export function depuisBanque(t: Trouve): Omit<Vehicule, 'id'> {
  const { l, modele } = t, c = l[2], el = c === 'B', ete = l[7], hiver = un(ete * (el ? HIVER.electrique : hybride(t.marque, modele, l) ? HIVER.hybride : HIVER.essence)), cle = normaliser(`${t.marque} ${modele}`);
  // L'autonomie officielle dit la batterie d'une électrique, et le réservoir d'une rechargeable.
  const reservoir = el ? un((l[8]! * ete) / 100) : c[0] === 'H' && l[9] ? Math.round((l[9] * ete) / 100) : RESERVOIRS.find(([r, a, b]) => r.test(cle) && t.an >= a && t.an <= b)?.[3];
  return { nom: `${t.marque} ${modele.startsWith(t.marque) ? modele.slice(t.marque.length).trim() : modele} ${t.an}`, energie: el ? 'electrique' : c.endsWith('Z') ? 'super' : c.endsWith('D') ? 'diesel' : 'ordinaire', ete, hiver, reservoir, ...(c[0] === 'H' ? { branche: l[8] } : {}) };
}
const serre = (t: string) => normaliser(t).replace(/ /g, '');
/** « mazda 3 2018 » : la marque, le modèle et l'année dans n'importe quel ordre. Sans année, `annees` dit lesquelles existent. */
export function chercherAuto(b: Banque, q: string, max = 12): { an: number | null; l: Trouve[]; annees: number[] } {
  const mots = normaliser(q).split(' ').filter(Boolean), ia = mots.findIndex((m) => /^(199[5-9]|20[0-4]\d)$/.test(m)), an = ia < 0 ? null : +mots[ia], reste = mots.filter((_, i) => i !== ia), colle = reste.join('');
  if (colle.length < 2) return { an, l: [], annees: [] };
  const r: { t: Trouve; s: number }[] = [], annees = new Set<number>();
  for (const [marque, ms] of Object.entries(b)) for (const [modele, ls] of Object.entries(ms)) {
    const m = serre(modele), k = serre(marque), tout = k + m;
    // « Mazda Mazda3 » s'écrit « mazda 3 »; « crv » trouve « CR-V ».
    const s = tout === colle || m === colle ? 0 : tout.startsWith(colle) || m.startsWith(colle) ? 1 : tout.includes(colle) ? 2 : reste.every((x) => tout.includes(x)) ? 3 : 9;
    if (s === 9) continue;
    for (const l of ls) { if (s < 3) for (let a = l[0]; a <= l[1]; a++) annees.add(a); if (!an || (l[0] <= an && an <= l[1])) r.push({ t: { marque, modele, an: an ?? l[1], l }, s }); }
  }
  r.sort((a, b2) => a.s - b2.s || a.t.modele.length - b2.t.modele.length || a.t.modele.localeCompare(b2.t.modele) || a.t.l[3] - b2.t.l[3]);
  return { an, l: r.slice(0, max).map((x) => x.t), annees: [...annees].sort((a, b2) => b2 - a) };
}
export const moteur = (l: LigneAuto) => (l[2] === 'B' ? `Électrique, ${l[8]} km` : `${String(l[3]).replace('.', ',')} L, ${l[4]} cylindres${l[2].endsWith('D') ? ', diesel' : ''}${l[2][0] === 'H' ? ', rechargeable' : ''}`);

/** Les bidons qui vont dans cette auto, périmés et diesel à part. */
export const bidons = (l: Article[], e: Energie): number => (e === 'electrique' ? 0 : emportables(l).filter((a) => a.type === 'essence' && !perime(a) && estDiesel(a) === (e === 'diesel')).reduce((s, a) => s + a.qte * (a.format ?? 1), 0));
export const conso = (v: Vehicule, froid: boolean) => (froid ? v.hiver : v.ete);
/** Au froid, la batterie d'une rechargeable perd autant qu'une électrique. */
const km0 = (v: Vehicule, froid: boolean) => (v.branche ?? 0) / (froid ? HIVER.electrique : 1);
/** Kilomètres avec tant de litres ou de kWh. */
export const distanceAvec = (v: Vehicule, litres: number, froid: boolean) => (litres / conso(v, froid)) * 100;
export const plein = (v: Vehicule, froid: boolean) => (v.reservoir ? distanceAvec(v, v.reservoir, froid) + km0(v, froid) : null);
/** Ce que le voyage demande, et ce qui manque. `a` : dans le réservoir, null si le niveau n'est pas noté. */
export function voyage(v: Vehicule, km: number, froid: boolean, enBidons: number): { faut: number; a: number | null; manque: number | null; pleins: number | null } {
  const faut = (Math.max(0, km) * conso(v, froid)) / 100, a = v.reservoir && v.niveau !== undefined ? v.reservoir * v.niveau : null;
  return { faut, a, manque: a === null ? null : Math.max(0, faut - a - enBidons), pleins: v.reservoir ? faut / v.reservoir : null };
}
export const vehicules = {
  liste: pref<Vehicule[]>('vehicules', []),
  choisi: (): Vehicule | null => vehicules.liste.find((v) => v.id === pref('vehiculeChoisi', '')) ?? vehicules.liste[0] ?? null,
  choisir(id: string) { setPref('vehiculeChoisi', id); },
  garder(v: Omit<Vehicule, 'id'>, id?: string): string {
    const n = { ...v, id: id || crypto.randomUUID() };
    vehicules.liste = id ? vehicules.liste.map((x) => (x.id === id ? n : x)) : [...vehicules.liste, n]; setPref('vehicules', vehicules.liste); return n.id;
  },
  effacer(id: string) { vehicules.liste = vehicules.liste.filter((x) => x.id !== id); setPref('vehicules', vehicules.liste); },
};
let banque: Promise<Banque> | null = null;
export const lireBanque = () => (banque ??= fetch('autos.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Banque>; }).catch((e) => { banque = null; throw e; }));
