import { distance, type Pos } from './geo';
import { pref, setPref } from './prefs';

/** Prévisions et alertes d'Environnement Canada, gardées sur le téléphone avec leur heure. https://api.weather.gc.ca */
const API = 'https://api.weather.gc.ca/collections';
export interface Prevision { periode: string; texte: string }
export interface Alerte { titre: string; texte: string; expire: number }
export interface Meteo { nom: string; emis: number; recu: number; actuel: string; temp?: number; previsions: Prevision[]; alertes: Alerte[]; lever: number; coucher: number; lieu: Pos }
export type Lieu = 'ici' | 'destination';

/* eslint-disable @typescript-eslint/no-explicit-any */
const fr = (v: any) => v?.fr ?? undefined;

export function resumer(f: any, alertes: any[], lieu: Pos, recu: number): Meteo {
  const p = f.properties, a = p.currentConditions ?? {};
  const t = fr(a.temperature?.value), v = fr(a.wind?.speed?.value), r = fr(a.windChill?.value);
  const heure = (x: any) => Date.parse(fr(x) ?? '') || 0;
  return {
    nom: fr(p.name), lieu, recu, emis: heure(p.forecastGroup?.timestamp) || Date.parse(p.lastUpdated),
    temp: typeof t === 'number' ? t : undefined,
    actuel: [fr(a.condition), t === undefined ? '' : `${String(Math.round(t)).replace('-', '−')} °C`, r === undefined ? '' : `ressenti ${String(r).replace('-', '−')}`, v === undefined ? '' : `vent ${fr(a.wind.direction?.value) ?? ''} ${v} km/h`].filter(Boolean).join(', '),
    previsions: (p.forecastGroup?.forecasts ?? []).map((x: any) => ({ periode: fr(x.period?.textForecastName) ?? '', texte: fr(x.textSummary) ?? '' })),
    alertes: alertes.map((x) => x.properties).filter((x) => x.status_en !== 'ended').map((x) => ({ titre: x.alert_name_fr, texte: x.alert_text_fr, expire: Date.parse(x.expiration_datetime) || 0 })),
    lever: heure(p.riseSet?.sunrise), coucher: heure(p.riseSet?.sunset),
  };
}

/** La position est arrondie à environ 10 km avant de sortir du téléphone. */
export async function telechargerMeteo(ou: Pos, f: typeof fetch = fetch.bind(globalThis)): Promise<Meteo> {
  const lat = Math.round(ou.lat * 10) / 10, lon = Math.round(ou.lon * 10) / 10;
  const lire = async (chemin: string) => {
    const r = await f(`${API}/${chemin}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Environnement Canada a répondu ${r.status}.`);
    return (await r.json()).features as any[];
  };
  const bbox = (d: number) => [lon - d * 1.4, lat - d, lon + d * 1.4, lat + d].map((x) => x.toFixed(2)).join(',');
  let villes = await lire(`citypageweather-realtime/items?f=json&limit=100&bbox=${bbox(0.5)}`);
  if (!villes.length) villes = await lire(`citypageweather-realtime/items?f=json&limit=100&bbox=${bbox(2)}`);
  if (!villes.length) throw new Error('Aucune prévision pour cet endroit.');
  const loin = (v: any) => distance({ lat, lon }, { lon: v.geometry.coordinates[0], lat: v.geometry.coordinates[1] });
  const ville = villes.reduce((a, b) => (loin(b) < loin(a) ? b : a));
  const alertes = await lire(`weather-alerts/items?f=json&limit=20&bbox=${bbox(0.01)}`);
  return resumer(ville, alertes, { lat, lon }, Date.now());
}

export const meteo = {
  de: (l: Lieu) => pref<Meteo | null>('meteo.' + l, null),
  async mettreAJour(l: Lieu, ou: Pos) { const m = await telechargerMeteo(ou); setPref('meteo.' + l, m); return m; },
};
