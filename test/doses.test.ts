import { expect, test } from 'vitest';
import { dernieres24, oublier, prendre, prochaine, type Dose } from '../src/lib/doses';
const H = 36e5, d: Dose = { id: '1', a: 'x', nom: 'Fauxmédic', dose: '1 comprimé', heures: 4, max: 3, prises: [] };
test('intervalle, puis maximum sur 24 heures', () => {
  expect(prochaine(d, 0)).toBeNull(); const a = prendre(d, 0);
  expect(prochaine(a, H)).toEqual({ quand: 4 * H, raison: 'intervalle' }); expect(prochaine(a, 4 * H)).toBeNull();
  const c = prendre(prendre(a, 5 * H), 10 * H); expect(prochaine(c, 15 * H)).toEqual({ quand: 24 * H, raison: 'max' }); expect(prochaine(c, 24 * H)).toBeNull(); expect(dernieres24(c, 25 * H)).toBe(2);
  expect(prochaine({ ...c, max: 0 }, 15 * H)).toBeNull(); expect(oublier(c).prises).toEqual([0, 5 * H]);
});
test('une prise notée en retard se range à sa place', () => { expect(prendre(prendre(d, 5 * H), 2 * H).prises).toEqual([2 * H, 5 * H]); });
