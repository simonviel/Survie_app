import { expect, test } from 'vitest';
import { cuisson, cuissonDe, bilan, deplacer, enLitres, poids, tenirAvecSacs, tenirEnAuto, type Article, type Foyer } from '../src/lib/inventaire';

const auj = new Date(2026, 11, 28), f: Foyer = { personnes: 2, ages: [40, 38], jours: 7, animaux: false, eauEnPlus: 0, special: [] };
const art = (x: Partial<Article>): Article => ({ id: 'a', type: 'eau', nom: 'x', qte: 1, ...x });
const chauffeEau = art({ id: 'c', qte: 2, format: 182, emporte: 0 });
const riz = art({ id: 'r', type: 'nourriture', qte: 4, kcal: 90000, etiquette: { kcal: 360, pour: 100, poids: 25000 }, emporte: 0.4 });

test('gallons du Canada et des États-Unis', () => {
  expect([enLitres({ n: 40, unite: 'gal' }), enLitres({ n: 40, unite: 'galUS' }), enLitres({ n: 12, unite: 'L' })]).toEqual([181.84, 151.42, 12]);
});
test('deux chauffe-eau : comptés à la maison, jamais en partant', () => {
  const l = [chauffeEau, art({ qte: 3, format: 18.9 })];
  expect(bilan(l, f, [], auj).eau).toBe(Math.floor((364 + 56.7) / 8));
  expect(tenirEnAuto(l, f, auj)).toMatchObject({ eau: Math.floor(56.7 / 4), kg: 57 });
  expect(tenirEnAuto([chauffeEau], f, auj)).toMatchObject({ eau: 0, kg: 0 });
});
test('cent kilos de riz : dix partent, tout compte à la maison', () => {
  expect(poids(riz)).toBe(100);
  expect(bilan([riz], f, [], auj).nourriture).toBe(Math.floor(360000 / 4400));
  expect(tenirEnAuto([riz], f, auj)).toMatchObject({ nourriture: Math.floor(36000 / 4400), kg: 10, sansPoids: 0 });
});
test('eau à traiter ou pour laver : à part des jours d’eau', () => {
  const b = bilan([art({ qte: 1, format: 200, eau: 'traiter' }), art({ qte: 1, format: 5000, eau: 'laver' }), art({ qte: 16 })], f, [], auj);
  expect([b.eau, b.aTraiter, b.laver]).toEqual([2, 200, 5000]);
  expect(b.manquants.some((l) => l.e.id === 'eau')).toBe(true);
  expect(tenirEnAuto([art({ qte: 200, eau: 'traiter' })], f, auj).eau).toBe(0);
});
test('congelé : deux jours au plus, et pas dans l’auto', () => {
  const l = [art({ type: 'nourriture', qte: 20, kcal: 2200, gel: true })];
  expect(bilan(l, f, [], auj).nourriture).toBe(2);
  expect(bilan([...l, art({ type: 'nourriture', qte: 6, kcal: 2200 })], f, [], auj).nourriture).toBe(5);
  expect(tenirEnAuto(l, f, auj).nourriture).toBe(0);
});
test('déplacer : ce qui part est d’abord ce qui se transporte', () => {
  const l = deplacer([art({ qte: 10, emporte: 4 })], 'a', 'sac', 3, () => 'b');
  expect(l).toEqual([{ id: 'a', type: 'eau', nom: 'x', qte: 7, emporte: 1 }, { id: 'b', type: 'eau', nom: 'x', qte: 3, dans: 'sac' }]);
  const m = deplacer(l, 'b', 'maison', 3);
  expect(m).toEqual([{ id: 'a', type: 'eau', nom: 'x', qte: 10, emporte: 4 }]);
  expect(deplacer([art({ qte: 2, format: 182, emporte: 0 })], 'a', 'cave', 2)).toEqual([{ id: 'a', type: 'eau', nom: 'x', qte: 2, format: 182, emporte: 0, dans: 'cave' }]);
  // Des contenants de tailles différentes ne se confondent pas.
  expect(deplacer([art({ id: 'p', format: 4, dans: 'cave' }), art({ id: 'g', format: 19 })], 'g', 'cave', 1)).toHaveLength(2);
});
test('les anciennes réserves gardent leur valeur', () => {
  const vieux: Article[] = [art({ qte: 24 }), art({ type: 'nourriture', qte: 12 })];
  expect(bilan(vieux, f, [], auj)).toMatchObject({ eau: 3, nourriture: 2 });
  expect(tenirAvecSacs(vieux, f, auj)).toMatchObject({ eau: 6, nourriture: 2, sansCuisson: 2 });
});
test('cuire le riz : eau et gaz pour l’objectif seulement', () => {
  const sec = { ...riz, nom: 'Riz blanc, sec', cuire: true }, c = cuisson([sec], f, auj)!;
  // 7 jours x 4400 kcal = 30 800 kcal = 8,56 kg de riz.
  expect(c.jours).toBe(7); expect(c.eau).toBeCloseTo(8.556 * 2.7, 1);
  expect(c.gaz).toBeCloseTo(8.556 * 2.7 * 20 + (8556 / 400) * 20, -1);
  expect(c.eauParPersonne).toBeLessThan(2); expect(c.moyen).toBe(false);
  expect(cuisson([sec, art({ type: 'rechaud' })], f, auj)!.moyen).toBe(true);
  expect(cuisson([riz], f, auj)).toBeNull();
  expect(cuisson([{ ...sec, expire: '2026-01-01' }], f, auj)).toBeNull();
});
test('chaque aliment trouve sa cuisson', () => {
  const de = (n: string) => cuissonDe(n).minutes;
  expect(['Riz brun, sec', 'Pâtes sèches', 'Haricots noirs secs', 'Lentilles sèches', 'Soupe aux pois en sachet, sèche', 'Nouilles de riz, sèches', 'Farine de pomme de terre', 'Quinoa, sec'].map(de)).toEqual([45, 10, 50, 35, 10, 10, 15, 20]);
});
