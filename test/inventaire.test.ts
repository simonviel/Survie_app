import { expect, test } from 'vitest';
import { resumer, type Besoins } from '../src/lib/famille';
import { bilan as calculer, essentielsDe, joursAvant, lireQuantite, type Article, type Foyer } from '../src/lib/inventaire';

const auj = new Date(2026, 11, 28, 23, 30), r: Foyer = { personnes: 2, ages: [], jours: 3, animaux: false, eauEnPlus: 0, special: [] };
const bilan = (a: Article[], f: Foyer, d: Date, ignores: string[] = []) => calculer(a, f, ignores, d);
const art = (type: string, qte: number, expire?: string): Article => ({ id: type + qte, type, nom: type, qte, expire });
const de = (b: ReturnType<typeof bilan>, id: string) => b.lignes.find((l) => l.e.id === id)!;

test('inventaire vide : tout manque', () => {
  const b = bilan([], r, auj);
  expect(b.manquants).toHaveLength(essentielsDe(r).length);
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
  expect(de(b, 'nourriture').a).toBeCloseTo(13 * 2200 / 3);
  expect(b.bientot.map((a) => a.expire)).toEqual(['2026-12-27', '2026-12-28']);
});
test('un essentiel écarté n’est plus signalé', () => {
  expect(bilan([], r, auj, ['medicaments']).manquants.some((l) => l.e.id === 'medicaments')).toBe(false);
});
test('dates et quantités', () => {
  expect(joursAvant('2027-01-01', auj)).toBe(4);
  expect(['1,5', '2.25', '', '-1', 'abc'].map(lireQuantite)).toEqual([1.5, 2.25, null, null, null]);
});

const fam: Besoins = {
  personnes: [['a', 40], ['b', 38], ['c', 5], ['d', 0]].map(([id, age]) => ({ id: id as string, nom: `Nom${id}`, age: age as number, note: auj.getTime() })),
  fiches: { a: { choix: ['diabete-insuline'], medicaments: 'Metformine\n\n metformine ', notes: 'SECRET' }, b: { choix: ['grossesse'], medicaments: '', notes: '' }, c: { choix: ['vegetarien', 'diabete-insuline'], medicaments: '', notes: '' } },
};
const foyer = (): Foyer => { const s = resumer(fam, auj.getTime()); return { personnes: 4, ages: [40, 38, 5, 0], jours: 3, animaux: false, eauEnPlus: s.eau, special: s.liste }; };
test('famille : eau pareille à tout âge, nourriture selon l’âge, bébé au lait', () => {
  const b = bilan([], foyer(), auj);
  expect(de(b, 'eau').besoin).toBe((4 * 4 + 1) * 3);
  expect(de(b, 'nourriture').besoin).toBe((1 + 1 + 0.65) * 2200 * 3);
  expect(de(b, 'lait').besoin).toBe(3);
  expect(bilan([], r, auj).lignes.some((l) => l.e.id === 'lait')).toBe(false);
});
test('besoins particuliers additionnés, sans nom ni note', () => {
  const s = resumer(fam, auj.getTime());
  expect(s.liste.find((x) => x.id === 'insuline')).toMatchObject({ fixe: 28, note: '2 semaines pour 2 personnes' });
  expect(JSON.stringify(s)).not.toMatch(/SECRET|Nom[abcd]/);
  expect(s.liste.filter((x) => /metformine/i.test(x.nom)).map((x) => x.fixe)).toEqual([14]);
});
test('un repas végétarien compte aussi dans la nourriture', () => {
  const b = bilan([art('repas-vegetarien', 6)], foyer(), auj);
  expect(de(b, 'repas-vegetarien')).toMatchObject({ besoin: 0.65 * 2200 * 3, etat: 'ok' });
  expect(de(b, 'nourriture').a).toBeCloseTo(4400);
});
