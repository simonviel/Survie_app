import { expect, test } from 'vitest';
import { ALIMENTS } from '../src/content/aliments';
import { apport, bilan, deplacer, essentielsSac, kcalEmballage, prochaineVerif, tenirAvecSacs, type Article, type Contenant, type Foyer } from '../src/lib/inventaire';

const auj = new Date(2026, 11, 28), f: Foyer = { personnes: 2, ages: [40, 38], jours: 3, animaux: false, eauEnPlus: 0, special: [] };
const art = (id: string, type: string, qte: number, dans?: string, expire?: string): Article => ({ id, type, nom: type, qte, dans, expire });
const sac = (verifie: Date): Contenant => ({ id: 's', genre: 'sac', nom: 'Sac', verifie: verifie.getTime() });

test('déplacer une partie de la cave vers un sac, sans rien perdre', () => {
  const l = deplacer([art('a', 'nourriture', 30, 'cave')], 'a', 'sac', 9, () => 'b');
  expect(l).toEqual([art('a', 'nourriture', 21, 'cave'), art('b', 'nourriture', 9, 'sac')]);
  expect(deplacer(l, 'a', 'sac', 1.5)).toEqual([art('a', 'nourriture', 19.5, 'cave'), art('b', 'nourriture', 10.5, 'sac')]);
});
test('déplacer tout, trop, au même endroit ou avec une autre date', () => {
  expect(deplacer([art('a', 'eau', 4)], 'a', 'sac', 99)).toEqual([art('a', 'eau', 4, 'sac')]);
  const l = [art('a', 'eau', 4)];
  expect(deplacer(l, 'a', 'maison', 2)).toBe(l);
  expect(deplacer([art('a', 'eau', 4, 'cave', '2027-01-01'), art('b', 'eau', 1, 'sac', '2028-01-01')], 'a', 'sac', 4)).toHaveLength(2);
});
test('dehors, l’eau compte pour boire seulement', () => {
  expect(tenirAvecSacs([art('a', 'eau', 8, 's'), art('b', 'nourriture', 12, 's')], f, auj)).toMatchObject({ eau: 2, nourriture: 2, sansCuisson: 2 });
  expect(tenirAvecSacs([], f, auj)).toMatchObject({ eau: 0, nourriture: 0, sansCuisson: 0 });
});
test('un sac pour une personne : 6 L et 6 600 kcal, ses médicaments si le coffre est ouvert', () => {
  const moi = { ...f, personnes: 1, ages: [40] }, liste = essentielsSac(moi);
  const b = bilan([art('a', 'eau', 6)], moi, ['sifflet'], auj, liste), de = (id: string) => b.lignes.find((l) => l.e.id === id);
  expect([de('eau')!.besoin, de('eau')!.etat, de('nourriture')!.besoin, de('medicaments')!.besoin, de('sifflet')]).toEqual([6, 'ok', 6600, 14, undefined]);
  const special = [{ id: 'med:x', nom: 'X', unite: 'jours', fixe: 14 }], ids = essentielsSac({ ...moi, special }, special).map((e) => e.id);
  expect(ids).toContain('med:x'); expect(ids).not.toContain('medicaments');
  expect(essentielsSac({ ...moi, ages: [0] }).find((e) => e.id === 'lait')!.besoin({ ...moi, ages: [0], jours: 30 })).toBe(3);
});
test('vérification aux 6 mois, même en fin de mois', () => {
  expect(new Date(prochaineVerif(sac(new Date(2026, 11, 28)))).toDateString()).toBe(new Date(2027, 5, 28).toDateString());
  expect(new Date(prochaineVerif(sac(new Date(2026, 7, 31)))).toDateString()).toBe(new Date(2027, 1, 28).toDateString());
});
test('calories : par portion, par emballage, et ce qui était noté en repas', () => {
  expect(kcalEmballage({ kcal: 220, pour: 55, poids: 900 })).toBe(3600);
  expect([kcalEmballage({ kcal: 500 }), kcalEmballage({ kcal: 500, pour: 55 })]).toEqual([500, 500]);
  expect(apport({ ...art('a', 'nourriture', 2), kcal: 3600 })).toBe(7200);
  expect(apport(art('a', 'nourriture', 3))).toBeCloseTo(2200);
  const l = [{ ...art('a', 'nourriture', 1, 's'), kcal: 13200, cuire: true }, { ...art('b', 'nourriture', 1, 's'), kcal: 4400 }];
  expect(tenirAvecSacs(l, f, auj)).toMatchObject({ nourriture: 1, sansCuisson: 1, joursCrus: 3 });
  expect(tenirAvecSacs([...l, { ...art('g', 'propane', 1, 's'), gaz: 9000 }], f, auj)).toMatchObject({ nourriture: 4, sansCuisson: 1, joursCrus: 0 });
  expect(deplacer([...l, { ...art('c', 'nourriture', 1), kcal: 99, nom: 'nourriture' }], 'c', 's', 1)).toHaveLength(3);
});
test('liste d’aliments : numéros et noms uniques, calories plausibles', () => {
  expect(new Set(ALIMENTS.map((a) => a.id)).size).toBe(ALIMENTS.length);
  expect(new Set(ALIMENTS.map((a) => a.nom)).size).toBe(ALIMENTS.length);
  expect(ALIMENTS.every((a) => a.kcal > 0 && a.kcal <= 902 && a.g > 0)).toBe(true);
});
