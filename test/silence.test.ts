import { expect, test } from 'vitest';
import { avis, bilan, GRACE } from '../src/lib/silence';
const le = (j: number, h: number, m = 0) => new Date(2027, 0, j, h, m).getTime();
test('une fois : avertit après l’heure et dix minutes de grâce', () => {
  const v = { h: '20:00', jour: false, depuis: le(1, 14) };
  expect(bilan(v, 0, le(1, 20, 5))).toEqual({ etat: 'attend', quand: le(1, 20) }); expect(bilan(v, 0, le(1, 20, 10)).etat).toBe('silence'); expect(bilan(v, le(1, 13), le(1, 21)).etat).toBe('silence'); expect(bilan(v, le(1, 15), le(1, 21)).etat).toBe('ok');
  expect(avis(v, 0, le(1, 14))).toEqual([le(1, 20) + GRACE, 0]); expect(avis(v, le(1, 15), le(1, 16))).toEqual([0, 0]);
});
test('réglé après l’heure du jour : c’est pour demain', () => { expect(bilan({ h: '08:00', jour: false, depuis: le(1, 14) }, 0, le(1, 23))).toEqual({ etat: 'attend', quand: le(2, 8) }); });
test('chaque jour : un signe du matin compte pour le soir, celui d’hier soir non', () => {
  const v = { h: '20:00', jour: true, depuis: le(1, 14) };
  expect(bilan(v, le(2, 9), le(2, 21)).etat).not.toBe('silence'); expect(bilan(v, le(1, 21), le(2, 21))).toEqual({ etat: 'silence', quand: le(2, 20) }); expect(bilan(v, le(2, 20, 30), le(2, 21)).etat).not.toBe('silence');
  expect(avis(v, 0, le(1, 15))).toEqual([le(1, 20) + GRACE, le(2, 20) + GRACE]); expect(avis(v, le(1, 16), le(1, 17))).toEqual([0, le(2, 20) + GRACE]);
});
test('une heure de plus, puis réglé', () => {
  const v = { h: '20:00', jour: true, depuis: le(1, 14), repit: le(1, 21, 30) }; expect(bilan(v, 0, le(1, 21)).etat).toBe('attend'); expect(avis(v, 0, le(1, 21))[0]).toBe(le(1, 21, 30)); expect(bilan(v, 0, le(1, 21, 30)).etat).toBe('silence');
  expect(bilan({ h: '20:00', jour: true, depuis: le(1, 21, 40) }, 0, le(1, 23))).toEqual({ etat: 'attend', quand: le(2, 20) });
});
