import { expect, test } from 'vitest';
import { conseils, systeme, traiteParUnite } from '../src/lib/systeme';
import { bilanReel, tenirAvecSacs, tenirEnAuto, type Article, type Foyer } from '../src/lib/inventaire';

const auj = new Date(2026, 11, 28), f: Foyer = { personnes: 2, ages: [40, 38], jours: 14, animaux: false, eauEnPlus: 0, special: [] };
const art = (x: Partial<Article>): Article => ({ id: 'a', type: 'eau', nom: 'x', qte: 1, ...x });
const baril = art({ format: 200, eau: 'traiter' }), pastilles = (n: number) => art({ type: 'traitement', qte: n, traite: 50 });
const riz = art({ type: 'nourriture', nom: 'Riz blanc, sec', qte: 5, kcal: 7300, cuire: true, etiquette: { kcal: 365, pour: 100, poids: 2000 } });
const S = (l: Article[], o = {}) => systeme(l, f, auj, o);

test('litres traités selon le produit', () => {
  expect([traiteParUnite('pastilles', 50, 2), traiteParUnite('filtre', 1000), traiteParUnite('javel', 0.5)]).toEqual([100, 1000, 2500]);
});
test('l’eau à traiter compte jusqu’où vont les pastilles', () => {
  expect(S([baril]).eau).toMatchObject({ jours: 0, traites: 0, perdus: 200 });
  expect(S([baril, pastilles(2)]).eau).toMatchObject({ jours: 12, traites: 100, perdus: 100 });
  expect(S([baril, pastilles(10)]).eau).toMatchObject({ jours: 25, traites: 200, perdus: 0, capacite: 500 });
  expect(S([baril, { ...pastilles(2), expire: '2026-01-01' }]).eau.traites).toBe(0);
});
test('le gaz fait bouillir le reste, deux fois moins loin au froid', () => {
  const gaz = art({ type: 'propane', gaz: 1050 });
  expect(S([baril, gaz]).eau.bouillis).toBeCloseTo(50); expect(S([baril, gaz], { froid: true }).eau.bouillis).toBeCloseTo(25);
  expect(S([baril, art({ type: 'bois' })]).eau.perdus).toBe(0);
});
test('la nourriture sèche compte seulement si on peut la cuire', () => {
  expect(S([riz]).nourriture).toMatchObject({ jours: 0, joursCrus: 8 });
  const besoin = S([riz, art({ type: 'propane', gaz: 9000 })]);
  expect(besoin.nourriture).toMatchObject({ jours: 8, crues: 0 });
  // 10 kg de riz : 27 L à bouillir et 25 chaudrons de 20 minutes.
  expect(besoin.feu.besoin).toBeCloseTo(27 * 20 + 25 * 20, 0);
  expect(S([riz, art({ type: 'propane', gaz: besoin.feu.besoin / 2 })]).nourriture.kcal).toBeCloseTo(18250, 0);
  expect(S([riz, art({ type: 'bois' })]).nourriture.jours).toBe(8);
});
test('le même gaz ne sert pas deux fois : l’eau passe avant', () => {
  const l = [riz, baril, art({ type: 'propane', gaz: 2000 })], s = S(l);
  expect(s.eau.bouillis * 21 + (s.nourriture.kcal / 36500) * s.feu.besoin).toBeLessThanOrEqual(2000.001);
  expect(s.eau.bouillis).toBeCloseTo(2000 / 21, 0); expect(s.nourriture.kcal).toBeCloseTo(0);
  expect(S([...l, pastilles(4)]).nourriture.jours).toBe(8);
});
test('le congelé dure tant que la génératrice a de l’essence', () => {
  const gel = art({ type: 'nourriture', qte: 20, kcal: 2200, gel: true }), g = art({ type: 'generatrice', conso: 0.5 }), e = art({ type: 'essence', format: 10 });
  expect(S([gel]).nourriture.jours).toBe(2); expect(S([gel, e]).nourriture.jours).toBe(2);
  expect(S([gel, e, g]).courant).toMatchObject({ heures: 20, jours: 5 }); expect(S([gel, e, g]).nourriture.jours).toBe(7);
});
test('ce qui n’est pas précisé est signalé', () => {
  expect(S([art({ id: 't', type: 'traitement' }), art({ id: 'p', type: 'propane' }), art({ id: 'g', type: 'generatrice' })]).flous.map((a) => a.id)).toEqual(['t', 'p']);
});
test('les conseils : le gain réel, le maillon faible d’abord', () => {
  const l = [baril, art({ type: 'nourriture', qte: 10, kcal: 4400 })], c = conseils(l, f, auj);
  expect(c[0]).toMatchObject({ type: 'traitement', eau: 14, nourriture: 0 }); expect(new Set(c.map((x) => x.nom)).size).toBe(c.length);
  expect(c.find((x) => x.type === 'eau')).toBeUndefined(); expect(c.some((x) => x.nourriture > 0 && x.type === 'nourriture')).toBe(true);
  expect(conseils([art({ format: 200 }), art({ type: 'nourriture', qte: 14, kcal: 4400 })], f, auj)).toEqual([]);
  // Du riz sans feu : c'est le gaz qui aide, pas plus de riz.
  expect(conseils([art({ format: 200 }), riz], f, auj)[0]).toMatchObject({ type: 'propane' });
});
test('le bilan suit : traitement incomplet, eau et nourriture utilisables', () => {
  const b = bilanReel([baril, pastilles(1), riz], f, [], auj), de = (id: string) => b.lignes.find((x) => x.e.id === id)!;
  expect([b.eau, b.nourriture, de('eau').a, de('traitement').etat, de('nourriture').etat]).toEqual([6, 0, 50, 'partiel', 'manque']);
});
test('en chemin : les pastilles et le gaz comptent, le bois reste', () => {
  expect(tenirAvecSacs([pastilles(1)], f, auj)).toMatchObject({ eau: 0, enRoute: 50 });
  expect(tenirEnAuto([riz, art({ type: 'bois' })], f, auj)).toMatchObject({ nourriture: 0, joursCrus: 8 });
  expect(tenirEnAuto([riz, art({ type: 'propane', gaz: 9000 })], f, auj)).toMatchObject({ nourriture: 8, kg: 19 });
});
