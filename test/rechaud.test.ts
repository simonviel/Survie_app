import { expect, test } from 'vitest';
import { carburantsDe, tenirAvecSacs, type Article, type Foyer } from '../src/lib/inventaire';
import { systeme } from '../src/lib/systeme';
import { bidons } from '../src/lib/vehicules';

const auj = new Date(2027, 0, 1), f: Foyer = { personnes: 2, ages: [40, 38], jours: 14, animaux: false, eauEnPlus: 0, special: [] };
const art = (x: Partial<Article>): Article => ({ id: 'a', type: 'eau', nom: 'x', qte: 1, ...x }), S = (l: Article[]) => systeme(l, f, auj);
const riz = art({ type: 'nourriture', nom: 'Riz blanc, sec', qte: 5, kcal: 7300, cuire: true, etiquette: { kcal: 365, pour: 100, poids: 2000 } });
const bidon = art({ id: 'e', type: 'essence', nom: 'Essence ou diesel', format: 25 }), naphta = art({ id: 'n', type: 'x-naphta', nom: 'Naphta', format: 3.78 }), rechaud = (x: Partial<Article>) => art({ id: 'r', type: 'rechaud', nom: 'MSR WhisperLite', ...x });

test('chaque modèle brûle ce que dit MSR', () => {
  expect(['MSR WhisperLite', 'msr whisper lite', 'WhisperLite International', 'WhisperLite Universal', 'Jetboil Flash', 'Mon poêle'].map(carburantsDe)).toEqual([['naphta'], ['naphta'], ['naphta', 'essence'], ['gaz', 'naphta', 'essence'], ['gaz'], undefined]);
});
test('un réchaud et son combustible cuisent le riz; l’un sans l’autre, non', () => {
  for (const l of [[], [rechaud({})], [naphta], [bidon], [rechaud({}), bidon]]) expect(S([riz, ...l]).nourriture.kcal).toBe(0);
  expect(S([riz, rechaud({}), naphta]).nourriture).toMatchObject({ kcal: 36500, crues: 0 });
  expect(S([riz, rechaud({ brule: ['naphta', 'essence'] }), bidon]).nourriture.kcal).toBe(36500);
  expect(S([riz, rechaud({ brule: ['essence'] }), { ...bidon, nom: 'Diesel' }]).nourriture.kcal).toBe(0);
});
test('l’essence brûlée pour cuire n’est plus à la génératrice, et le reste lui est laissé', () => {
  const gen = art({ id: 'g', type: 'generatrice', conso: 1 }), baril = art({ id: 'b', format: 2000, eau: 'traiter' }), s = S([riz, rechaud({ brule: ['essence'] }), bidon, gen]);
  expect(s.courant.litres).toBeLessThan(25); expect(s.courant.litres).toBeCloseTo(25 - s.feu.besoin / 600, 5);
  expect(systeme([riz, rechaud({ brule: ['essence'] }), bidon, gen], { ...f, jours: 3 }, auj).nourriture.crues).toBe(0);
  expect(S([riz, rechaud({ brule: ['naphta', 'essence'] }), naphta, bidon, gen]).courant.litres).toBe(25);
  expect(S([baril, rechaud({ brule: ['essence'] }), { ...bidon, format: 200 }, gen]).courant.litres).toBeGreaterThan(190);
});
test('réchaud à préciser, et dans un sac il sert aussi', () => {
  expect(S([rechaud({})]).flous.map((a) => a.id)).toEqual(['r']); expect(S([rechaud({ brule: ['naphta'] })]).flous).toEqual([]);
  const sac = [riz, rechaud({}), naphta];
  expect(tenirAvecSacs(sac, f, auj).joursCrus).toBe(0);
});
test('un bidon noté sans nom n’est pas du diesel', () => { expect([bidons([bidon], 'super'), bidons([bidon], 'diesel'), bidons([{ ...bidon, nom: 'Diesel' }], 'diesel')]).toEqual([25, 0, 25]); });
