import { expect, test, vi } from 'vitest';
vi.stubEnv('TZ', 'America/Toronto');
const { baisser, joursANoter, numeroJour, proposer, remettre } = await import('../src/lib/journal');
const { ecrireHeures, lireHeures, prochainRdv } = await import('../src/lib/rdv-radio');
const { eauDePluie } = await import('../src/lib/pluie');
const { systeme } = await import('../src/lib/systeme');
const F = { personnes: 1, ages: [], jours: 7, animaux: false, eauEnPlus: 0, special: [] };
const h = 36e5, t0 = new Date('2026-12-28T20:00:00-05:00').getTime();
const eau = (id: string, x = {}) => ({ id, type: 'eau', nom: id, qte: 1, format: 20, ...x }), mange = (id: string, x = {}) => ({ id, type: 'nourriture', nom: id, qte: 5, kcal: 1000, ...x });

test('jours à noter : le calendrier compte, pas les heures', () => {
  expect(joursANoter(t0, [], t0 + h)).toBe(1); expect(joursANoter(t0, [], t0 + 5 * h)).toBe(2);
  const n = [{ t: t0 + h, jours: 1, pris: [] }]; expect(joursANoter(t0, n, t0 + 2 * h)).toBe(0); expect(joursANoter(t0, n, t0 + 12 * h)).toBe(1); expect(numeroJour(t0, t0 + 12 * h)).toBe(2);
});
test('ordre : congelé, date proche, fixe, reste, sac en dernier', () => {
  const l = [mange('sac', { dans: 's', qte: 1 }), mange('reste', { qte: 1 }), mange('fixe', { qte: 1, emporte: 0 }), mange('date', { qte: 1, expire: '2027-01-15' }), mange('gel', { qte: 1, gel: true }), mange('perime', { expire: '2026-01-01' })];
  const p = (n: number, t = t0 + h) => proposer(l, F, n, t0, t, (a) => (a.dans === 's' ? { id: 's', genre: 'sac', nom: 'Sac', verifie: 0 } : undefined));
  expect(p(1).nourriture.map((x) => x.a.id)).toEqual(['gel', 'date', 'fixe']); expect(p(5).nourriture.map((x) => x.a.id)).toEqual(['gel', 'date', 'fixe', 'reste', 'sac']);
  const tard = p(1, t0 + 60 * h); expect(tard.nourriture.some((x) => x.a.gel)).toBe(false); expect(tard.aTrier.map((a) => a.id)).toEqual(['gel']);
});
test('eau : prête d’abord, à traiter ensuite, en litres', () => {
  const p = proposer([eau('b', { eau: 'traiter' }), eau('a', { format: 3 })], F, 1, t0, t0);
  expect(p.eau.map((x) => [x.a.id, x.n])).toEqual([['a', 3], ['b', 1]]);
  expect(proposer([mange('riz', { cuire: true })], F, 1, t0, t0).nourriture).toEqual([]);
});
test('noter enlève, jamais sous zéro, et annuler remet tout', () => {
  const l = [eau('chauffe', { qte: 2, format: 182 }), mange('chili'), { id: 'p', type: 'traitement', nom: 'Pastilles', qte: 1, traite: 50 }], r = baisser(l, { chauffe: 8, chili: 9, p: 10 }, () => '');
  expect(r.articles[0].qte * 182).toBeCloseTo(356, 1); expect(r.articles[1].qte).toBe(0); expect(r.articles[2].qte).toBe(0.8);
  expect(remettre(r.articles, r.pris).map((a) => a.qte)).toEqual([2, 5, 1]);
});
test('le congelé fond avec les jours de panne', () => {
  const l = [mange('gel', { gel: true, qte: 20 })], k = (ecoule: number) => systeme(l, F, new Date(t0), { ecoule }).nourriture.jours;
  expect([k(0), k(1), k(3)]).toEqual([2, 1, 0]);
});
test('rendez-vous radio', () => {
  expect(lireHeures('20 h 30, 8:00 et 12h')).toEqual([480, 720, 1230]); expect(ecrireHeures([480, 1230])).toBe('8 h, 20 h 30'); expect(lireHeures(ecrireHeures([480, 545]))).toEqual([480, 545]); expect(lireHeures('à midi, 25h')).toEqual([]);
  const a = (s: string) => new Date(`2026-12-28T${s}:00-05:00`).getTime();
  expect(prochainRdv('8 h, 20 h', a('09:00'))).toBe(a('20:00')); expect(prochainRdv('8 h, 20 h', a('20:05'))).toBe(a('20:00')); expect(prochainRdv('8 h', a('09:00'))).toBe(a('08:00') + 24 * h); expect(prochainRdv('', a('09:00'))).toBeNull();
});
test('pluie : 1 mm perdu, 20 % de pertes, limite des contenants', () => {
  expect(eauDePluie({ m2: 80, mm: 10 })).toEqual({ rincage: 80, tombe: 576, garde: 576, perdu: 0 }); expect(eauDePluie({ m2: 80, mm: 10, place: 200 })).toMatchObject({ garde: 200, perdu: 376 }); expect(eauDePluie({ m2: 80, mm: 0.5 }).tombe).toBe(0);
});
