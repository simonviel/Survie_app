import { describe, expect, it } from 'vitest';
import { telechargerMeteo } from '../src/lib/meteo';
import { REGIONS } from '../src/content/radio';

const ville = (nom: string, lon: number, lat: number) => ({ geometry: { coordinates: [lon, lat] }, properties: {
  name: { fr: nom }, lastUpdated: '2026-12-28T18:00:00Z', currentConditions: { temperature: { value: { fr: -3.6 } }, wind: { speed: { value: { fr: 25 } }, direction: { value: { fr: 'NNE' } } } },
  forecastGroup: { timestamp: { fr: '2026-12-28T16:30:00Z' }, forecasts: [{ period: { textForecastName: { fr: 'Mardi' } }, textSummary: { fr: 'Neige.' } }] },
} });

describe('météo', () => {
  it('prend la ville la plus proche, arrondit la position et garde les alertes en vigueur', async () => {
    const urls: string[] = [];
    const f = (async (u: string) => {
      urls.push(u);
      const features = u.includes('alerts')
        ? [{ properties: { status_en: 'continued', alert_name_fr: 'neige', alert_text_fr: 'Beaucoup.', expiration_datetime: '2026-12-29T08:00:00Z' } }, { properties: { status_en: 'ended', alert_name_fr: 'pluie' } }]
        : [ville('Loin', -74.2, 45.8), ville('Proche', -73.6, 45.56)];
      return { ok: true, json: async () => ({ features }) };
    }) as unknown as typeof fetch;
    const m = await telechargerMeteo({ lat: 45.50712, lon: -73.56234 }, f);
    expect(m.nom).toBe('Proche');
    expect(m.actuel).toBe('−4 °C, vent NNE 25 km/h');
    expect(m.previsions).toEqual([{ periode: 'Mardi', texte: 'Neige.' }]);
    expect(m.alertes.map((a) => a.titre)).toEqual(['neige']);
    expect(urls.join()).not.toMatch(/50712|56234/);
  });
  it('signale une panne du serveur', async () => {
    const f = (async () => ({ ok: false, status: 503 })) as unknown as typeof fetch;
    await expect(telechargerMeteo({ lat: 45, lon: -73 }, f)).rejects.toThrow('503');
  });
});
it('aucune station fermée dans la liste', () => { expect(JSON.stringify(REGIONS)).not.toMatch(/162|CHU/); });
