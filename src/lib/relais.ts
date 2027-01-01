import { distance, type Pos } from './geo';
import { pref, setPref } from './prefs';

/** Où les relais MeshCore répondent vraiment, noté en roulant. On demande « qui est là? » et on garde, par carré de 200 m, qui a répondu et avec quelle force. */
export interface Entendu { /** Début de la clé du relais, en hexadécimal. */ cle: string; /** Comment il m'entend, en dB. */ va: number; /** Comment je l'entends. */ vient: number }
export interface Mesure extends Pos { t: number; /** Nombre de demandes faites ici. */ n: number; r: Entendu[] }
export type Force = 'bon' | 'faible' | 'rien';
const PAS = 0.002, MAX = 4000;
const carre = (p: Pos) => `${Math.round(p.lat / PAS)}|${Math.round(p.lon / (PAS * 1.4))}`;
/** Le sens le plus faible décide : il faut entendre et être entendu. */
const lien = (e: Entendu) => Math.min(e.va, e.vient);
/** Sous 0 dB, le signal est déjà dans le bruit. LoRa passe encore, mais un arbre ou la pluie peut suffire à le couper. */
export const force = (m: Mesure): Force => (!m.r.length ? 'rien' : Math.max(...m.r.map(lien)) >= 0 ? 'bon' : 'faible');
export const relais = {
  mesures: pref<Mesure[]>('relaisMesures', []),
  noter(p: Pos, r: Entendu[], t = Date.now()) {
    const c = carre(p), avant = this.mesures.find((m) => carre(m) === c), par = new Map((avant?.r ?? []).map((e) => [e.cle, e]));
    for (const e of r) { const v = par.get(e.cle); if (!v || lien(e) > lien(v)) par.set(e.cle, e); }
    // Un endroit muet une fois puis bon la fois suivante est bon : une demande peut se perdre.
    this.mesures = [...this.mesures.filter((m) => m !== avant), { lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), t, n: (avant?.n ?? 0) + 1, r: [...par.values()] }].slice(-MAX);
    setPref('relaisMesures', this.mesures);
  },
  effacer() { this.mesures = []; setPref('relaisMesures', []); },
  /** Chaque relais : sa meilleure force, le nombre d'endroits, et le plus loin s'il dit où il est. */
  liste(ou: (cle: string) => Pos | null) {
    const r = new Map<string, { cle: string; mieux: number; places: number; loin: number | null }>();
    for (const m of this.mesures) for (const e of m.r) { const v = r.get(e.cle) ?? { cle: e.cle, mieux: -99, places: 0, loin: null }, p = ou(e.cle); v.mieux = Math.max(v.mieux, lien(e)); v.places++; if (p) v.loin = Math.max(v.loin ?? 0, distance(p, m)); r.set(e.cle, v); }
    return [...r.values()].sort((a, b) => b.places - a.places);
  },
};
/** Un relais ne répond qu'à quatre demandes par deux minutes, toutes personnes confondues (code du répéteur MeshCore). On en prend une par minute, et seulement si on a bougé. */
export const doitDemander = (der: { t: number; pos: Pos } | null, p: Pos, t = Date.now()) => !der || (t - der.t >= 55_000 && distance(der.pos, p) >= 200);
