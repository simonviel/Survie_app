export interface Pos { lat: number; lon: number }
const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function distance(a: Pos, b: Pos): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Cap vrai de a vers b, en degrés depuis le nord. */
export function cap(a: Pos, b: Pos): number {
  const dl = rad(b.lon - a.lon);
  const y = Math.sin(dl) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(dl);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
const DIRS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
export const direction = (c: number) => DIRS[Math.round((((c % 360) + 360) % 360) / 45) % 8];

const nf = (n: number, d: number) => n.toFixed(d).replace('.', ',');
export function fmtDistance(m: number): string {
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return m < 10000 ? `${nf(m / 1000, 1)} km` : `${Math.round(m / 1000)} km`;
}
export const fmtPos = (p: Pos) => `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`;

export function textePosition(p: Pos, precision?: number | null): string {
  return `Ma position : ${fmtPos(p)}${precision ? ` (±${Math.round(precision)} m)` : ''}`;
}
/** Lisible aussi dans l'app MeshCore officielle, donc sur un iPhone. L'heure est celle du relevé. */
export function textePositionAuto(p: Pos, temps: number, precision?: number | null): string {
  const d = new Date(temps), h = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
  return `Position auto : ${fmtPos(p)} à ${h}${precision ? ` (±${Math.round(precision)} m)` : ''}`;
}
export const estPositionAuto = (t: string) => t.startsWith('Position auto : ');
/** Retrouve des coordonnées décimales dans un message reçu. */
export function extrairePosition(t: string): Pos | null {
  const m = /(-?\d{1,2}\.\d{3,})\s*[,;]\s*(-?\d{1,3}\.\d{3,})/.exec(t);
  if (!m) return null;
  const p = { lat: +m[1], lon: +m[2] };
  return Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 ? p : null;
}
