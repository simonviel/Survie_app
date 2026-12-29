import { expect, test } from 'vitest';
import { avisExpiration, dansJours, renouveler } from '../src/lib/expiration';
import { bilan, bientotPerime, type Article, type Foyer } from '../src/lib/inventaire';

const d = new Date(2026, 11, 29, 14, 30), f: Foyer = { personnes: 2, ages: [], jours: 3, animaux: false, eauEnPlus: 0, special: [] };
const art = (nom: string, expire?: string, plus: Partial<Article> = {}): Article => ({ id: nom, type: 'essence', nom, qte: 1, expire, ...plus });
const jours = (l: Article[], m = d) => avisExpiration(l, m).map((x) => { const q = new Date(x.quand); return `${q.getMonth() + 1}/${q.getDate()} ${q.getHours()}h ${x.l.map((y) => y.n).join('+')}`; });

test('bidon bon 60 jours : avis 7, 3 et 1 jour avant, à 9 h', () => {
  expect(dansJours(60, d)).toBe('2027-02-27');
  expect(jours([art('Essence', '2027-02-27')])).toEqual(['2/20 9h Essence', '2/24 9h Essence', '2/26 9h Essence']);
});
test('un seul avis par jour, sans doublon', () => {
  expect(jours([art('Essence', '2027-02-27'), art('Riz', '2027-02-23'), art('Riz', '2027-02-23', { id: 'autre', dans: 'cave' })])).toEqual(['2/16 9h Riz', '2/20 9h Riz+Essence', '2/22 9h Riz', '2/24 9h Essence', '2/26 9h Essence']);
});
test('ajouté tard : seulement les avis à venir', () => {
  expect(jours([art('Lait', '2027-01-02')])).toEqual(['12/30 9h Lait', '1/1 9h Lait']);
  expect(jours([art('Lait', '2027-01-01')])).toEqual(['12/31 9h Lait']);
  expect(jours([art('Lait', '2026-12-30')])).toEqual([]);
});
test('rien pour le vide, le périmé et ce qui n’a pas de date', () => {
  expect(avisExpiration([art('a'), art('b', '2027-02-27', { qte: 0 }), art('c', '2026-12-01')], d)).toEqual([]);
});
test('la nourriture a un avis de plus, un mois avant', () => {
  expect(jours([art('Thon', '2027-02-27', { type: 'nourriture' }), art('Repas sans gluten', '2027-02-27', { type: 'repas-gluten' }), art('Essence', '2027-02-27')])[0]).toBe('1/28 9h Thon+Repas sans gluten');
});
test('9 h reste 9 h après le changement d’heure', () => {
  expect(jours([art('Eau', '2027-03-15')])).toEqual(['3/8 9h Eau', '3/12 9h Eau', '3/14 9h Eau']);
});
test('renouvelé : la durée repart d’aujourd’hui', () => {
  expect(renouveler(art('Essence', '2026-12-30', { duree: 60 }), 60, d)).toMatchObject({ expire: '2027-02-27', duree: 60, qte: 1 });
});
test('un bidon neuf n’est pas « à remplacer » le jour même', () => {
  const neuf = art('Essence', '2027-02-27', { duree: 60 });
  expect(bilan([neuf, art('Thon', '2027-02-27', { type: 'nourriture' })], f, [], d).bientot.map((a) => a.nom)).toEqual(['Thon']);
  expect(bientotPerime(neuf, new Date(2027, 1, 12))).toBe(true);
});
