import { expect, test, vi } from 'vitest';
vi.stubEnv('TZ', 'America/Toronto');
const { croiser, demiTour, dureeMarche, montees, pente, soleil } = await import('../src/lib/marche');
const MTL = { lat: 45.5088, lon: -73.5878 };
const local = (t: number) => new Date(t).toLocaleTimeString('en-CA', { hour12: false, hour: '2-digit', minute: '2-digit', timeZone: 'America/Toronto' });
const enMin = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
const pres = (t: number, h: string) => expect(Math.abs(enMin(local(t)) - enMin(h))).toBeLessThanOrEqual(3);

test('soleil à Montréal, solstices, matin comme soir', () => {
  for (const h of ['07:30', '21:30']) {
    const e = soleil(new Date(`2026-06-21T${h}:00-04:00`).getTime(), MTL)!; pres(e.lever, '05:06'); pres(e.coucher, '20:47');
    const d = soleil(new Date(`2026-12-21T${h}:00-05:00`).getTime(), MTL)!; pres(d.lever, '07:32'); pres(d.coucher, '16:14'); pres(d.noir, '16:47');
    expect(new Date(d.coucher).getUTCDate()).toBe(21);
  }
  expect(soleil(new Date('2026-06-21T12:00:00Z').getTime(), { lat: 80, lon: -70 })).toBeNull();
});
test('demi-tour au milieu du temps qui reste, marge enlevée', () => { expect(demiTour(0, 100, 20)).toBe(40); });
test('durée : montée, enfants et charge ralentissent', () => {
  const b = { km: 10, montee: 0, terrain: 'route' as const, ages: [40], kg: 0 };
  expect(dureeMarche(b)).toEqual({ marche: 120, pauses: 20 });
  expect(dureeMarche({ ...b, montee: 600 }).marche).toBe(180);
  expect(dureeMarche({ ...b, ages: [40, 6] }).marche).toBe(240);
  expect(dureeMarche({ ...b, kg: 20 }).marche).toBeGreaterThan(160);
});
test('montées sans le bruit', () => { expect(montees([100, 103, 99, 140, 138, 90, 95])).toEqual({ montee: 40, descente: 50 }); });
test('deux visées se croisent', () => {
  // Un feu à 2 km au nord; je marche 1 km vers l'est.
  const est = { lat: 45, lon: -73 + 1000 / (111195 * Math.cos((45 * Math.PI) / 180)) }, r = croiser({ pos: { lat: 45, lon: -73 }, cap: 0 }, { pos: est, cap: 360 - 26.565 });
  if (typeof r === 'string') throw new Error(r);
  expect((r.pos.lat - 45) * 111195).toBeCloseTo(2000, -1); expect(r.pos.lon).toBeCloseTo(-73, 4); expect(r.marge).toBeGreaterThan(300);
  expect(croiser({ pos: { lat: 45, lon: -73 }, cap: 0 }, { pos: est, cap: 2 })).toBe('parallele');
  expect(croiser({ pos: { lat: 45, lon: -73 }, cap: 0 }, { pos: est, cap: 45 })).toBe('ailleurs');
  // À l'envers : je vois une tour au nord et un clocher à l'est.
  const m = croiser({ pos: { lat: 45.01, lon: -73 }, cap: 0 }, { pos: { lat: 45, lon: -72.99 }, cap: 90 }, true);
  if (typeof m === 'string') throw new Error(m);
  expect(m.pos.lat).toBeCloseTo(45, 4); expect(m.pos.lon).toBeCloseTo(-73, 4);
});
test('pente dans tous les sens', () => { expect(pente(0, 0)).toBe(0); expect(pente(30, 0)).toBeCloseTo(30); expect(pente(0, -35)).toBeCloseTo(35); expect(pente(180, 0)).toBeCloseTo(0); });
