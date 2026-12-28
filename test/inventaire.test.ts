import { expect, test } from 'vitest';
import { bilan, ESSENTIELS, joursAvant, lireQuantite, type Article, type Reglages } from '../src/lib/inventaire';

const auj = new Date(2026, 11, 28, 23, 30), r: Reglages = { personnes: 2, jours: 3, ignores: [] };
const art = (type: string, qte: number, expire?: string): Article => ({ id: type + qte, type, nom: type, qte, expire });
const de = (b: ReturnType<typeof bilan>, id: string) => b.lignes.find((l) => l.e.id === id)!;

test('inventaire vide : tout manque', () => {
  const b = bilan([], r, auj);
  expect(b.manquants).toHaveLength(ESSENTIELS.length);
  expect([b.eau, b.nourriture]).toEqual([0, 0]);
});
test('eau pour 2 personnes et 3 jours', () => {
  expect(de(bilan([art('eau', 23)], r, auj), 'eau')).toMatchObject({ besoin: 24, etat: 'partiel' });
  const b = bilan([art('eau', 20), art('eau', 4)], r, auj);
  expect(de(b, 'eau').etat).toBe('ok');
  expect(b.eau).toBe(3);
});
test('le périmé ne compte plus, le jour même compte encore', () => {
  const b = bilan([art('nourriture', 6, '2026-12-27'), art('nourriture', 12, '2026-12-28'), art('nourriture', 1, '2027-06-01')], r, auj);
  expect(de(b, 'nourriture').a).toBe(13);
  expect(b.bientot.map((a) => a.expire)).toEqual(['2026-12-27', '2026-12-28']);
});
test('un essentiel écarté n’est plus signalé', () => {
  expect(bilan([], { ...r, ignores: ['medicaments'] }, auj).manquants.some((l) => l.e.id === 'medicaments')).toBe(false);
});
test('dates et quantités', () => {
  expect(joursAvant('2027-01-01', auj)).toBe(4);
  expect(['1,5', '2.25', '', '-1', 'abc'].map(lireQuantite)).toEqual([1.5, 2.25, null, null, null]);
});
