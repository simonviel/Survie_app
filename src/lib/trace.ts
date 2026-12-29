import { Capacitor, registerPlugin } from '@capacitor/core';
import { ecrire, effacer, tout } from './db';
import { distance, type Pos } from './geo';
import { arreterGps, demarrerGps, gps, noterFix, surGps } from './gps';
import { pref, setPref } from './prefs';

/** Trajet enregistré, pour revenir sur ses pas. Sur Android, TraceService.kt continue écran éteint. */
export type PointTrace = [temps: number, lat: number, lon: number];
export interface Trajet { id: string; nom: string; points: PointTrace[] }
interface PluginTrace {
  demarrer(): Promise<void>;
  arreter(): Promise<void>;
  lire(o: { depuis: number }): Promise<{ actif: boolean; points: PointTrace[] }>;
  effacer(): Promise<void>;
  /** Réveiller la page à chaque minute de trajet, même écran éteint. */
  suivre(o: { oui: boolean }): Promise<void>;
  addListener(e: 'point', f: (p: Pos & { precision: number; temps: number }) => void): Promise<unknown>;
}
const natif = registerPlugin<PluginTrace>('Trace');
const surCell = Capacitor.isNativePlatform();

const ecart = (a: PointTrace, b: PointTrace) => distance({ lat: a[1], lon: a[2] }, { lat: b[1], lon: b[2] });
export const longueur = (l: PointTrace[]) => l.reduce((s, p, i) => (i ? s + ecart(l[i - 1], p) : 0), 0);

/** Prochain point à viser pour revenir au départ, et ce qui reste à marcher. Coupe les boucles déjà refermées. */
export function retourVers(l: PointTrace[], p: Pos): { cible: Pos; reste: number; arrive: boolean } | null {
  if (!l.length) return null;
  const d = l.map(([, lat, lon]) => distance(p, { lat, lon }));
  let i = d.findIndex((x) => x < 25);
  if (i < 0) i = d.indexOf(Math.min(...d));
  let j = i;
  // Trop loin de la trace : la rejoindre d'abord. Sinon, viser un peu plus loin en arrière.
  if (d[i] < 25) while (j > 0 && d[j] < 40) j--;
  return { cible: { lat: l[j][1], lon: l[j][2] }, reste: d[j] + longueur(l.slice(0, j + 1)), arrive: d[0] < 25 };
}

export const trace = {
  actif: false,
  points: [] as PointTrace[],
  gardes: [] as Trajet[],
  /** Trajet suivi à l'envers : 'cours' pour celui qu'on enregistre, sinon son identifiant. */
  retour: pref<string | null>('retour', null),
  surChangement: () => {},
  minuterie: undefined as ReturnType<typeof setInterval> | undefined,

  async charger() {
    this.gardes = (await tout<Trajet>('trajets')).sort((a, b) => (b.points[0]?.[0] ?? 0) - (a.points[0]?.[0] ?? 0));
    if (!surCell) { this.points = pref<PointTrace[]>('traceCours', []); return; }
    await natif.addListener('point', (p) => void this.relire().then(() => noterFix(p)));
    await this.relire();
  },
  /** En mission, la page doit suivre le chemin même quand le cell est dans la poche. */
  async reveiller(oui: boolean) { if (surCell) await natif.suivre({ oui }).catch(() => {}); },
  async relire() {
    if (!surCell) return;
    const r = await natif.lire({ depuis: this.points.length });
    if (r.points.length) this.points = [...this.points, ...r.points];
    const change = r.points.length > 0 || r.actif !== this.actif;
    this.actif = r.actif; this.suivre();
    if (change) this.surChangement();
  },
  /** Relit ce que le service a écrit, seulement quand l'app est à l'écran. */
  suivre() {
    clearInterval(this.minuterie);
    if (this.actif && surCell) this.minuterie = setInterval(() => { if (!document.hidden) void this.relire(); }, 8000);
  },
  async demarrer() {
    await demarrerGps();
    if (!gps.actif) throw new Error(gps.erreur ?? 'Le GPS ne répond pas.');
    if (surCell) await natif.demarrer();
    this.actif = true; this.suivre(); this.surChangement();
  },
  async arreter() {
    if (surCell) { await natif.arreter(); await this.relire(); }
    this.actif = false; this.suivre(); await arreterGps(); this.surChangement();
  },
  async garder(nom: string) {
    await this.arreter();
    const t: Trajet = { id: crypto.randomUUID(), nom, points: this.points };
    await ecrire('trajets', t);
    if (this.retour === 'cours') this.revenir(t.id);
    await this.vider();
    await this.charger(); this.surChangement();
  },
  async vider() { if (surCell) await natif.effacer(); this.points = []; if (!surCell) setPref('traceCours', []); if (this.retour === 'cours') this.revenir(null); },
  async jeter() { await this.arreter(); await this.vider(); this.surChangement(); },
  async effacer(id: string) { await effacer('trajets', [id]); if (this.retour === id) this.revenir(null); this.gardes = this.gardes.filter((t) => t.id !== id); this.surChangement(); },
  revenir(id: string | null) { this.retour = id; setPref('retour', id); this.surChangement(); },
  /** Points du trajet suivi à l'envers. */
  aSuivre(): PointTrace[] { return this.retour === 'cours' ? this.points : this.gardes.find((t) => t.id === this.retour)?.points ?? []; },
};
// Version web : un site ne reçoit plus le GPS une fois l'écran éteint. On note ce qu'on peut.
if (!surCell) surGps(() => {
  const f = gps.fix, der = trace.points.at(-1);
  if (!trace.actif || !f || f.precision > 40) return;
  const p: PointTrace = [f.temps, +f.lat.toFixed(6), +f.lon.toFixed(6)];
  if (der && (der[0] === p[0] || ecart(der, p) < 10)) return;
  trace.points = [...trace.points, p]; setPref('traceCours', trace.points); trace.surChangement();
});
