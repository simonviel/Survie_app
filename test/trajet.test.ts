import { expect, test, vi } from 'vitest';
vi.stubGlobal('window', { addEventListener() {} });
vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
const { retourVers, longueur } = await import('../src/lib/trace');
const { plan, VIDE } = await import('../src/lib/plan');
const { classer } = await import('../src/lib/lieux');
type P = [number, number, number];
// Vers le nord : 0,0001° de latitude fait 11 m.
const droit: P[] = Array.from({ length: 50 }, (_, i) => [i, 45 + i * 0.0002, -73]);

test('le retour vise en arrière et le reste diminue', () => {
  const v = retourVers(droit, { lat: droit[40][1], lon: -73 })!;
  expect(v.cible.lat).toBeLessThan(droit[40][1]); expect(v.arrive).toBe(false);
  expect(v.reste).toBeCloseTo(longueur(droit.slice(0, 41)), -1);
  expect(retourVers(droit, { lat: droit[0][1], lon: -73 })!.arrive).toBe(true);
});
test('loin du chemin : rejoindre le point le plus proche', () => {
  expect(retourVers(droit, { lat: droit[20][1], lon: -73.002 })!.cible.lat).toBeCloseTo(droit[20][1], 6);
});
test('une boucle refermée est coupée', () => {
  const boucle: P[] = [...droit.slice(0, 10), ...Array.from({ length: 20 }, (_, i): P => [100 + i, 45.002 + Math.sin(i / 3) * 0.002, -73.004]), [200, 45.0008, -73]];
  expect(retourVers(boucle, { lat: 45.0008, lon: -73 })!.reste).toBeLessThan(120);
});
test('suivre les consignes ramène au départ', () => {
  let p = { lat: droit[49][1], lon: -73.0001 };
  for (let i = 0; i < 400 && !retourVers(droit, p)!.arrive; i++) { const c = retourVers(droit, p)!.cible; const d = Math.hypot(c.lat - p.lat, c.lon - p.lon) || 1; p = { lat: p.lat + ((c.lat - p.lat) / d) * 0.00008, lon: p.lon + ((c.lon - p.lon) / d) * 0.00008 }; }
  expect(retourVers(droit, p)!.arrive).toBe(true);
});
test('le plan passe par un texto, même replié, et rejette le reste', () => {
  const p = { ...VIDE, rdv: [{ texte: 'Érable <b>', pos: { lat: 45.1, lon: -73.2 } }, { texte: 'École' }, { texte: '' }] as typeof VIDE.rdv, hors: 'Tante Lucie', horsTel: '418 555-0100', contacts: 'Voisin 450 555-0101\nGarderie' };
  const t = plan.texte(p), r = plan.relire('Salut!\n' + t + '\n');
  expect(t).toContain('Tante Lucie'); expect({ ...r, change: 0 }).toEqual({ ...p, change: 0 });
  expect(() => plan.relire(t.slice(0, -40))).toThrow(/complet/); expect(() => plan.relire('allo')).toThrow(/complet/);
});
test('un podiatre n’est pas un hôpital', () => {
  expect(classer({ subclass: 'clinic', name: 'Clinique Podiatrique' })).toBeNull(); expect(classer({ subclass: 'clinic', name: 'CLSC des Patriotes' })).toBe('soins');
  expect(classer({ subclass: 'charging_station', class: 'fuel' })).toBeNull(); expect(classer({ subclass: 'shelter' })).toBeNull();
});
