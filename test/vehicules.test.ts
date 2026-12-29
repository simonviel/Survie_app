// @ts-expect-error les types de Node ne sont pas installés
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
const m = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) });
const { bidons, chercherAuto, depuisBanque, plein, voyage, vehicules } = await import('../src/lib/vehicules');
const b = JSON.parse(readFileSync('public/autos.json', 'utf8')), un = (q: string) => chercherAuto(b, q).l[0];
const essence = (nom: string, qte: number, format?: number, plus = {}) => ({ id: nom, type: 'essence', nom, qte, format, ...plus });

it('trouve une auto comme on l’écrit', () => {
  expect(un('Mazda 3 2018')).toMatchObject({ marque: 'Mazda', an: 2018 }); expect(un('Mazda 3 2018').modele).toMatch(/^Mazda3/);
  for (const [q, t] of [['civic 2012', /^Civic/], ['crv 2015', /^CR-V/], ['f150 2020', /^F-150/], ['2019 infiniti qx60', /^QX60/], ['rav 4 2016', /^RAV4/], ['honda cr-v 2020', /^CR-V/], ['corolla 2005', /^Corolla/]] as const) expect(un(q)?.modele, q).toMatch(t);
  const s = chercherAuto(b, 'mazda 3'); expect(s.an).toBeNull(); expect(s.annees).toContain(2018); expect(chercherAuto(b, 'soucoupe 2018').l).toEqual([]);
});
it('le QX60 2019 de la fiche officielle', () => {
  const v = { id: 'q', ...depuisBanque(un('qx60 2019')) }; expect(v).toMatchObject({ nom: 'Infiniti QX60 AWD 2019', energie: 'super', ete: 10.9, hiver: 13.1, reservoir: 74 });
  expect(plein(v, false)).toBeCloseTo(679, 0); expect(plein(v, true)).toBeCloseTo(565, 0);
  // Rimouski par les petites routes, l'hiver : un plein ne suffit pas, un bidon de 20 L oui.
  expect(voyage({ ...v, niveau: 1 }, 637, true, 0).manque).toBeCloseTo(9.4, 1); expect(voyage({ ...v, niveau: 1 }, 637, true, 20).manque).toBe(0); expect(voyage(v, 637, true, 20).manque).toBeNull();
});
it('hybrides, rechargeables et électriques', () => {
  expect(depuisBanque(un('prius 2015')).hiver / depuisBanque(un('prius 2015')).ete).toBeCloseTo(1.45, 1); expect(depuisBanque(un('sienna 2022')).hiver / depuisBanque(un('sienna 2022')).ete).toBeCloseTo(1.45, 1);
  const o = depuisBanque(un('outlander phev 2021')); expect(o.branche).toBe(39); expect(o.reservoir).toBeGreaterThan(38); expect(o.reservoir).toBeLessThan(48);
  const t = { id: 't', ...depuisBanque(un('tesla model 3 long range awd 2020')) }; expect(t.energie).toBe('electrique'); expect(plein(t, false)).toBeCloseTo(518, -1); expect(plein(t, true)! / 518).toBeCloseTo(0.61, 1);
});
it('sans réservoir connu, l’app ne devine pas', () => { const v = depuisBanque(un('mazda 3 2018')); expect(v.reservoir).toBeUndefined(); expect(plein({ id: 'x', ...v }, true)).toBeNull(); });
it('les bidons : ni diesel, ni périmés, ni ceux qui restent', () => {
  const l = [essence('Bidon', 2, 20), essence('Diesel', 1, 20), essence('Vieux', 1, 20, { expire: '2020-01-01' }), essence('Baril', 1, 200, { emporte: 0 })];
  expect(bidons(l, 'super')).toBe(40); expect(bidons(l, 'diesel')).toBe(20); expect(bidons(l, 'electrique')).toBe(0);
});
it('garde, corrige et efface', () => { const id = vehicules.garder(depuisBanque(un('civic 2012'))); vehicules.garder({ ...vehicules.liste[0], ete: 7.7 }, id); expect(vehicules.choisi()!.ete).toBe(7.7); vehicules.effacer(id); expect(vehicules.liste).toEqual([]); });
