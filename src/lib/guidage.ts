import { distance, type Pos } from './geo';
import type { Blocage, Sens, Trajet, Virage } from './itineraire';

/** Suivre un trajet en roulant : où j'en suis, quoi dire, et quand je n'y suis plus. Ne touche ni au GPS ni à l'écran. */
export interface Releve extends Pos { precision: number; temps: number; cap: number | null; vitesse: number | null }
export interface Suivi {
  etat: 'route' | 'hors' | 'arrive';
  /** Mètres faits et mètres qui restent. */ fait: number; reste: number; minutes: number;
  prochain: Virage | null; dans: number; ensuite: Virage | null;
  rue: string; /** Phrase à dire maintenant. */ dire: string | null;
}

const MOTS: Record<Sens, string> = { 'demi-tour': 'fais demi-tour', 'serre-gauche': 'tourne serré à gauche', gauche: 'tourne à gauche', 'leger-gauche': 'garde la gauche', 'leger-droite': 'garde la droite', droite: 'tourne à droite', 'serre-droite': 'tourne serré à droite' };
export const motVirage = (s: Sens) => MOTS[s];
const phrase = (v: Virage) => `${MOTS[v.sens]}${v.nom ? `, ${v.nom}` : ''}`;
const majuscule = (t: string) => t[0].toUpperCase() + t.slice(1);
/** « 400 mètres », « 1,5 kilomètre » : ce qu'une voix lit bien. */
export function dit(m: number): string {
  if (m < 975) return `${Math.max(50, Math.round(m / 50) * 50)} mètres`;
  const k = m < 10000 ? Math.round(m / 500) / 2 : Math.round(m / 1000);
  return `${String(k).replace('.', ',')} ${k < 2 ? 'kilomètre' : 'kilomètres'}`;
}
/** Mètres laissés pour trouver où faire demi-tour avant de chercher autre chose. */
const RETOURNER = 300;
/** Deux virages si proches qu'il faut les annoncer ensemble. */
const COLLES = 120, COLLES_PIED = 30;

export class Guide {
  private cumul: Float64Array;
  private rues: { d: number; nom: string }[] = [];
  private fait = 0;
  private dits = new Set<string>();
  private dehors: { depuis: number; n: number; p: Pos } | null = null;
  private dernier: Suivi | null = null;
  readonly total: number;

  constructor(readonly trajet: Trajet) {
    const l = trajet.ligne;
    this.cumul = new Float64Array(l.length);
    for (let i = 1; i < l.length; i++) this.cumul[i] = this.cumul[i - 1] + distance({ lon: l[i - 1][0], lat: l[i - 1][1] }, { lon: l[i][0], lat: l[i][1] });
    this.total = this.cumul[l.length - 1] || 0;
    let d = 0;
    for (const e of trajet.etapes) { this.rues.push({ d, nom: e.nom }); d += e.metres; }
    // Les longueurs des routes et de la ligne simplifiée diffèrent un peu : tout ramener à la ligne.
    this.k = trajet.metres ? this.total / trajet.metres : 1;
    this.retourner = !!trajet.demiTour;
  }
  private k: number;
  /** Temps réel sur temps prévu, à pied et à vélo : pauses, neige, sac lourd. */ rythme = 1;
  private repere: { t: number; d: number } | null = null;
  private retourner: boolean;

  /** Point du trajet à d mètres du départ. */
  a(d: number): Pos {
    const l = this.trajet.ligne, c = this.cumul;
    let i = 1; while (i < l.length - 1 && c[i] < d) i++;
    const t = c[i] > c[i - 1] ? Math.max(0, Math.min(1, (d - c[i - 1]) / (c[i] - c[i - 1]))) : 0;
    return { lon: l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, lat: l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t };
  }
  /** Ce qui reste à faire, pour la carte. */
  resteLigne(): [number, number][] { const p = this.a(this.fait); let i = 1; while (i < this.cumul.length && this.cumul[i] <= this.fait) i++; return [[p.lon, p.lat], ...this.trajet.ligne.slice(i)]; }
  /** Le point devant l'auto, pour dire que la route y est bloquée. */
  devant(m: number): Pos { return this.a(Math.min(this.total, this.fait + m)); }

  private coller(p: Pos, de: number, a: number, cap: number | null): { d: number; ecart: number } {
    const l = this.trajet.ligne, c = this.cumul, cx = Math.cos((p.lat * Math.PI) / 180), M = 111195;
    let m = { d: this.fait, ecart: Infinity }, note = Infinity;
    for (let i = 1; i < l.length; i++) {
      if (c[i] < de) continue;
      if (c[i - 1] > a) break;
      const ux = (l[i][0] - l[i - 1][0]) * cx, uy = l[i][1] - l[i - 1][1], wx = (p.lon - l[i - 1][0]) * cx, wy = p.lat - l[i - 1][1], q = ux * ux + uy * uy;
      const t = q ? Math.max(0, Math.min(1, (wx * ux + wy * uy) / q)) : 0, e = Math.hypot(wx - t * ux, wy - t * uy) * M;
      // Une route prise dans les deux sens : c'est la direction de l'auto qui départage.
      const contre = cap !== null && q > 0 && Math.abs((((Math.atan2(ux, uy) * 180) / Math.PI - cap + 540) % 360) - 180) > 110;
      if (e + (contre ? 60 : 0) < note) { note = e + (contre ? 60 : 0); m = { d: c[i - 1] + (c[i] - c[i - 1]) * t, ecart: note }; }
    }
    return m;
  }

  suivre(f: Releve): Suivi {
    const v = f.vitesse ?? 0, cap = v > 2.5 && f.cap !== null && !Number.isNaN(f.cap) ? f.cap : null, seuil = Math.max(35, Math.min(80, f.precision * 1.5));
    if (this.retourner) {
      const ici = this.coller(f, 0, 1500, cap);
      if (cap === null || ici.ecart > seuil) {
        const loin = distance(f, this.a(0)) > RETOURNER;
        return { etat: loin ? 'hors' : 'route', fait: 0, reste: this.total, minutes: this.trajet.minutes, prochain: { ...this.a(0), d: 0, sens: 'demi-tour', nom: '' }, dans: 0, ensuite: null, rue: '', dire: loin ? null : this.une('demi', 'Fais demi-tour dès que possible.') };
      }
      this.retourner = false; this.fait = ici.d;
    }
    let p = this.coller(f, this.fait - 60, this.fait + 1500, cap);
    if (p.ecart > seuil) { const q = this.coller(f, 0, Infinity, cap); if (q.ecart <= 25) p = q; }
    if (p.ecart > seuil) {
      // Un seul mauvais relevé ne prouve rien : trois de suite, ou l'auto a vraiment bougé.
      this.dehors ??= { depuis: f.temps, n: 0, p: f };
      this.dehors.n++;
      const parti = this.dehors.n >= 3 && (distance(this.dehors.p, f) > 25 || this.dehors.n >= 8);
      const s = this.dernier ?? this.decrire(this.fait, v);
      return { ...s, etat: parti && s.etat !== 'arrive' ? 'hors' : s.etat, dire: null };
    }
    this.dehors = null;
    this.fait = p.d;
    this.mesurer(f.temps);
    return (this.dernier = this.decrire(p.d, v));
  }

  private mesurer(t: number) {
    if (!this.trajet.mode || this.trajet.mode === 'auto') return;
    this.repere ??= { t, d: this.fait };
    const m = this.fait - this.repere.d, prevu = (this.trajet.minutes * m) / (this.total || 1);
    if (m > 500) this.rythme = Math.max(0.5, Math.min(3, (t - this.repere.t) / 6e4 / prevu));
  }
  private decrire(d: number, v: number): Suivi {
    const reste = Math.max(0, this.total - d), l = this.trajet.virages;
    let i = l.findIndex((x) => x.d * this.k > d + 8); if (i < 0) i = l.length;
    const prochain = l[i] ?? null, ensuite = l[i + 1] ?? null, dans = prochain ? prochain.d * this.k - d : reste;
    let rue = ''; for (const r of this.rues) { if (r.d * this.k > d + 5) break; rue = r.nom; }
    const s: Suivi = { etat: reste < 35 ? 'arrive' : 'route', fait: d, reste, minutes: (this.rythme * this.trajet.minutes * reste) / (this.total || 1), prochain, dans, ensuite, rue, dire: null };
    s.dire = this.parler(s, i, v);
    return s;
  }

  private une(cle: string, t: string): string | null { if (this.dits.has(cle)) return null; this.dits.add(cle); return t; }
  private parler(s: Suivi, i: number, v: number): string | null {
    const une = (cle: string, t: string) => this.une(cle, t);
    if (s.etat === 'arrive') return une('fin', 'Destination atteinte.');
    if (!s.prochain) return s.dans < Math.max(150, v * 12) ? une('presque', `Tu arrives dans ${dit(s.dans)}.`) : une('droit', `Continue ${dit(s.dans)} jusqu’à destination.`);
    const pied = this.trajet.mode === 'pied', proche = Math.max(pied ? 20 : this.trajet.mode === 'velo' ? 35 : 50, v * 7), loin = pied ? 80 : this.trajet.mode === 'velo' ? 200 : Math.max(300, v * 35);
    const puis = s.ensuite && (s.ensuite.d - s.prochain.d) * this.k < (pied ? COLLES_PIED : COLLES) ? `, puis ${MOTS[s.ensuite.sens]}` : '';
    if (s.dans <= proche) { this.dits.add(`l${i}`); this.dits.add(`t${i}`); return une(`p${i}`, `${majuscule(phrase(s.prochain))}${puis}.`); }
    if (s.dans <= loin) { this.dits.add(`t${i}`); return s.dans > proche * 1.6 ? une(`l${i}`, `Dans ${dit(s.dans)}, ${phrase(s.prochain)}${puis}.`) : null; }
    // Après un virage, rassurer : la route continue longtemps.
    const sur = this.trajet.virages[i - 1]?.nom || (s.rue !== 'Route sans nom' ? s.rue : '');
    return une(`t${i}`, `Continue ${dit(s.dans)}${sur ? ` sur ${sur}` : ''}.`);
  }
}

/** Si le calcul tombe en panne : un trajet déjà préparé qui passe tout près et qui évite, devant, ce qui est bloqué. */
export function secours(l: Trajet[], p: Pos, blocages: Blocage[]): Trajet | null {
  for (const t of l) {
    const s = new Guide(t).suivre({ ...p, precision: 20, temps: 0, cap: null, vitesse: 0 });
    // Un guide neuf qui ne retrouve pas la ligne ne bouge pas de zéro : vérifier la distance réelle.
    const g = new Guide(t), ici = g.a(s.fait);
    if (distance(p, ici) > 60) continue;
    let d = 0, libre = true;
    for (let i = 1; i < t.ligne.length && libre; i++) {
      const a = { lon: t.ligne[i - 1][0], lat: t.ligne[i - 1][1] }, b = { lon: t.ligne[i][0], lat: t.ligne[i][1] }, m = distance(a, b);
      d += m; if (d < s.fait) continue;
      for (const x of blocages) if (distance(a, x) + distance(x, b) - m < x.rayon / 2) libre = false;
    }
    if (libre) return t;
  }
  return null;
}
