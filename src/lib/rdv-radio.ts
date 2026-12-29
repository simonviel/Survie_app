/** Heures d'écoute écrites librement : « 8:00, 12h, 20 h 30 ». En minutes depuis minuit, en ordre. */
export function lireHeures(t: string): number[] {
  const l = [...t.matchAll(/(\d{1,2})\s*(?:h|:)\s*([0-5]\d)?(?!\d)/gi)].map((m) => +m[1] * 60 + +(m[2] ?? 0)).filter((m) => m < 1440);
  return [...new Set(l)].sort((a, b) => a - b).slice(0, 12);
}
export const ecrireHeures = (l: number[]) => l.map((m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`).join(', ');
/** Le prochain rendez-vous, aujourd'hui ou demain. Celui en cours compte encore 10 minutes. */
export function prochainRdv(heures = '', maintenant = Date.now(), enCours = 10 * 60_000): number | null {
  const l = lireHeures(heures); if (!l.length) return null;
  for (const j of [0, 1]) for (const m of l) { const d = new Date(maintenant); d.setDate(d.getDate() + j); d.setHours(Math.floor(m / 60), m % 60, 0, 0); if (d.getTime() + enCours > maintenant) return d.getTime(); }
  return null;
}
