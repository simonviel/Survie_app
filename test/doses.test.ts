import { expect, test } from 'vitest';
import { combien, depasse, dernieres24, dire24, oublier, prendre, prochaine, prochainesPermises, total24, type Dose } from '../src/lib/doses';
const H = 36e5, d: Dose = { id: '1', a: 'x', nom: 'Fauxmédic', dose: '1 comprimé', heures: 4, max: 3, prises: [] };
test('intervalle, puis maximum sur 24 heures', () => {
  expect(prochaine(d, 0)).toBeNull(); const a = prendre(d, 0);
  expect(prochaine(a, H)).toEqual({ quand: 4 * H, raison: 'intervalle' }); expect(prochaine(a, 4 * H)).toBeNull();
  const c = prendre(prendre(a, 5 * H), 10 * H); expect(prochaine(c, 15 * H)).toEqual({ quand: 24 * H, raison: 'max' }); expect(prochaine(c, 24 * H)).toBeNull(); expect(dernieres24(c, 25 * H)).toBe(2);
  expect(prochaine({ ...c, max: 0 }, 15 * H)).toBeNull(); expect(oublier(c).prises).toEqual([0, 5 * H]);
});
test('une prise notée en retard se range à sa place', () => { expect(prendre(prendre(d, 5 * H), 2 * H).prises).toEqual([2 * H, 5 * H]); });

// Depuis la 0.52 : l'étiquette recopiée, comptée en pilules. « 2 pilules, puis 1 », 8 au plus.
const p: Dose = { id: '2', a: 'x', nom: 'Fauxmédic', dose: '', heures: 4, max: 0, prises: [], q: [], poso: { unite: 'pilule', debut: 2, suite: 1, heures: 4, max: 4 } };
test('première prise plus forte, maximum compté en pilules', () => {
  expect(combien(p, 0)).toBe(2); const a = prendre(p, 0, 2); expect(combien(a, H)).toBe(1); expect(prochaine(a, H)).toEqual({ quand: 4 * H, raison: 'intervalle' });
  const c = prendre(prendre(a, 4 * H, 1), 8 * H, 1); expect(total24(c, 9 * H)).toBe(4); expect(prochaine(c, 9 * H)).toEqual({ quand: 24 * H, raison: 'max' }); expect(prochaine(c, 24 * H)).toBeNull();
  expect(dire24(c, 9 * H).replace(/\u00a0/g, ' ')).toBe('4 pilules en 24 heures, 4 pilules au plus'); expect(combien(c, 40 * H)).toBe(2);
});
test('en prendre plus que permis se voit avant de noter', () => {
  const a = prendre(p, 0, 2); expect(depasse(a, 2, 5 * H)).toBe(false); expect(depasse(a, 3, 5 * H)).toBe(true); expect(depasse(a, 3, 24 * H)).toBe(false);
  // Notée en retard : les prises d'après comptent aussi.
  expect(depasse(prendre(p, 10 * H, 3), 2, 5 * H)).toBe(true);
});
test('quantités gardées dans l’ordre, effacées avec la prise', () => {
  const a = prendre(prendre(p, 5 * H, 1), 0, 2); expect(a.q).toEqual([2, 1]); expect(oublier(a)).toMatchObject({ prises: [0], q: [2] });
});
test('sans heures : seul le maximum compte', () => {
  const s: Dose = { ...p, heures: 0, poso: { unite: 'pilule', debut: 2, suite: 1, max: 4 } }, a = prendre(s, 0, 2); expect(prochaine(a, H)).toBeNull(); expect(prochaine(prendre(a, H, 2), 2 * H)).toEqual({ quand: 24 * H, raison: 'max' });
});
test('deux personnes : chacune son compte; l’avis ne reçoit que des heures', () => {
  const l = [prendre(p, 0, 2), { ...p, id: '3', a: 'y' }, prendre({ ...p, id: '4', a: 'z' }, H, 2)];
  expect(l.map((d) => total24(d, H))).toEqual([2, 0, 2]); expect(prochainesPermises(l, 2 * H)).toEqual([4 * H, 5 * H]); expect(prochainesPermises(l, 6 * H)).toEqual([]);
});
