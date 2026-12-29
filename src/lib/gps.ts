import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import geomagnetism from 'geomagnetism';
import type { Pos } from './geo';
import { pref, setPref } from './prefs';

export interface Fix extends Pos { precision: number; temps: number; cap: number | null; vitesse: number | null }
type Etat = { fix: Fix | null; boussole: number | null; erreur: string | null; actif: boolean; /** Relevé ponctuel : s'arrête seul. */ auto: boolean };

export const gps: Etat = { fix: pref<Fix | null>('dernierePosition', null), boussole: null, erreur: null, actif: false, auto: false };
const abonnes = new Set<() => void>();
export const surGps = (f: () => void) => { abonnes.add(f); return () => abonnes.delete(f); };
const avertir = () => abonnes.forEach((f) => f());

/** Une position notée par le service de trajet, écran éteint. */
export function noterFix(p: Pos & { precision: number; temps: number }) {
  if (gps.fix && gps.fix.temps >= p.temps) return;
  gps.fix = { ...p, cap: null, vitesse: null }; setPref('dernierePosition', gps.fix); avertir();
}

let montre: string | null = null;
let rapide = false;
let declinaison = 0;

export async function demarrerGps(): Promise<void> {
  if (gps.actif) { gps.auto = false; return; }
  gps.actif = true; gps.erreur = null;
  // L'iPhone ne donne la boussole que si on la demande pendant un toucher, avant toute attente.
  void (window.DeviceOrientationEvent as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission?.().catch(() => {});
  try {
    if (Capacitor.isNativePlatform()) {
      const p = await Geolocation.requestPermissions({ permissions: ['location'] });
      if (p.location !== 'granted') throw new Error('Permission de position refusée. Active-la dans les réglages Android de l’app.');
    }
    await veillerPosition();
  } catch (e) {
    gps.actif = false;
    gps.erreur = (e as Error).message || 'Le GPS ne répond pas. Vérifie que la position est activée.';
  }
  avertir();
}
/** En auto, un relevé par seconde. Sans « interval », Android peut n'en donner qu'un par minute. */
export async function precipiterGps(oui: boolean) {
  if (rapide === oui) return;
  rapide = oui;
  if (!montre) return;
  await Geolocation.clearWatch({ id: montre }); montre = null;
  try { await veillerPosition(); } catch (e) { gps.actif = false; gps.erreur = (e as Error).message; avertir(); }
}
async function veillerPosition() {
    montre = await Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 60000, maximumAge: rapide ? 0 : 5000, ...(rapide ? { interval: 1000, minimumUpdateInterval: 500 } : {}) }, (p, e) => {
      if (p) {
        const c = p.coords;
        gps.fix = { lat: c.latitude, lon: c.longitude, precision: c.accuracy, temps: p.timestamp, cap: c.heading ?? null, vitesse: c.speed ?? null };
        gps.erreur = null;
        declinaison = geomagnetism.model(new Date(), { allowOutOfBoundsModel: true }).point([c.latitude, c.longitude]).decl;
        setPref('dernierePosition', gps.fix);
        if (gps.auto && c.accuracy <= 30) void arreterGps();
      } else if (e) gps.erreur = (e as { code?: unknown }).code === 1 ? 'Position refusée. Autorise-la dans les réglages du téléphone (sur iPhone : Confidentialité, Service de localisation), puis rouvre l’app.' : 'Pas encore de signal GPS. Va dehors, loin des murs, et attends quelques minutes.';
      avertir();
    });
}

export async function arreterGps() {
  gps.actif = gps.auto = false;
  clearTimeout(finReleve);
  if (montre) { await Geolocation.clearWatch({ id: montre }); montre = null; }
  avertir();
}

let finReleve: ReturnType<typeof setTimeout> | undefined;
/** Une position fraîche à l'ouverture, sans rien demander ni laisser le GPS vider la pile : 45 secondes au plus. */
export async function releverGps() {
  if (gps.actif || (gps.fix && Date.now() - gps.fix.temps < 120_000)) return;
  try { if ((await Geolocation.checkPermissions()).location !== 'granted' || gps.actif) return; } catch { return; }
  const attente = demarrerGps(); gps.auto = true;
  finReleve = setTimeout(() => { if (gps.auto) { gps.erreur = null; void arreterGps(); } }, 45_000);
  await attente;
}

/** Cap réel : le déplacement quand on marche, la boussole corrigée sinon. */
export function capActuel(): number | null {
  const f = gps.fix;
  if (f && f.cap !== null && !Number.isNaN(f.cap) && (f.vitesse ?? 0) > 1) return f.cap;
  return gps.boussole;
}
export const estRecent = (f: Fix | null) => !!f && Date.now() - f.temps < 60_000;

let dernier = 0;
window.addEventListener('deviceorientationabsolute' as 'deviceorientation', (e) => {
  if (e.alpha === null || Date.now() - dernier < 200) return;
  dernier = Date.now();
  const ecran = screen.orientation?.angle ?? 0;
  gps.boussole = (360 - e.alpha + declinaison + ecran + 720) % 360;
  avertir();
});
// Safari donne directement un cap magnétique, dans le sens des aiguilles d'une montre.
window.addEventListener('deviceorientation', (e) => {
  const m = (e as { webkitCompassHeading?: number }).webkitCompassHeading;
  if (typeof m !== 'number' || m < 0 || Date.now() - dernier < 200) return;
  dernier = Date.now();
  gps.boussole = (m + declinaison + (screen.orientation?.angle ?? 0) + 720) % 360;
  avertir();
});
