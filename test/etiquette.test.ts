import { expect, test } from 'vitest';
import { lireTexte, reunir } from '../src/lib/etiquette-texte';

const nutriments = 'Fat / Lipides 9 g 13 %\nSaturated / saturés 1 g\nCarbohydrate / Glucides 31 g 10 %\nSugars / Sucres 12 g\nProtein / Protéines 4 g\n';
test('étiquette bilingue, colonnes collées', () => {
  expect(lireTexte(`Nutrition Facts\nPer 2 bars (46 g)\npour 2 barres (46 g)\nCalories 210 % Daily Value*\n${nutriments}`)).toEqual({ kcal: 210, pour: 46, unite: 'g', sur: true });
  expect(lireTexte('Per 1 Tbsp. (15 mL)\npour 1 c. à soupe (15 mL)\nCalories / Calories 45\n')).toEqual({ kcal: 45, pour: 15, unite: 'ml', sur: false });
  expect(lireTexte('Per 100 g\npar 100 g\nCalories 200')).toMatchObject({ kcal: 200, pour: 100 });
});
test('le g lu comme un 9', () => {
  expect(lireTexte('Per 2 slices (79 9)\npour 2 tranches (799)\nCalories 220')).toMatchObject({ kcal: 220, pour: 79 });
});
test('un nombre impossible sur une étiquette canadienne est refusé, pas proposé', () => {
  expect(lireTexte('Calories 7').kcal).toBeUndefined(); expect(lireTexte('Calories 217').kcal).toBeUndefined();
  expect(lireTexte('Calories\nFat / Lipides 5 g')).toMatchObject({ kcal: undefined, sur: false });
});
test('plusieurs lectures : celle que les nutriments confirment gagne', () => {
  expect(reunir([{ kcal: 270, sur: false }, { kcal: 270, sur: false }, { kcal: 210, pour: 46, unite: 'g', sur: true }])).toEqual({ kcal: 210, pour: 46, unite: 'g', sur: true });
  expect(reunir([])).toMatchObject({ kcal: undefined, pour: undefined, sur: false });
});
