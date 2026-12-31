import { expect, test } from 'vitest';
import { RAYONS } from '../src/content/rayons';
import { deplacer, lireQuantite, type Article } from '../src/lib/inventaire';
import { argent, reperesPile, enMah, enWh, mesureDe, recharges, totalDe } from '../src/lib/mesures';

const art = (type: string, qte: number, plus: Partial<Article> = {}): Article => ({ id: type + qte + JSON.stringify(plus), type, nom: type, qte, ...plus });

test('chaque sorte se résume dans sa mesure', () => {
  const dire = (type: string, ...l: Partial<Article>[]) => totalDe(type, l.map((p, i) => art(type, p.qte ?? 1, { ...p, id: `${i}` })))?.replace(/\s/g, ' ');
  expect(dire('essence', { qte: 2, format: 25 })).toBe('50 L');
  expect(dire('piles', { qte: 8, sorte: 'AA' })).toBe('8 AA');
  expect(dire('piles', { qte: 8, sorte: 'AA' }, { qte: 4, sorte: 'D' })).toBe('12 piles');
  expect(dire('piles', { qte: 2 })).toBe('2 jeux');
  expect(dire('medicaments', { qte: 30, parJour: 2 })).toBe('30 jours');
  expect(dire('mat-corde', { qte: 2, taille: 15 })).toBe('30 m');
  expect(dire('lampe', { qte: 3 })).toBe('Tu en as 3');
  expect(dire('mat-antigel', { expire: '2020-01-01' })).toBeUndefined();
});
test('argent : caché, puis total, et l’ancien sans montant ne devient pas 1 $', () => {
  const l = [art('argent', 1, { montant: 200 }), art('argent', 1, { montant: 60, dans: 'sac' }), art('argent', 1)];
  expect(totalDe('argent', l)).toBe('•••\u00a0$');
  argent.visible = true; expect(totalDe('argent', l)).toBe('260\u00a0$'); argent.visible = false;
  expect(totalDe('argent', [art('argent', 1)])).toBe('Montant à noter');
});
test('déplacer une partie de l’argent garde le total', () => {
  const a = art('argent', 1, { id: 'x', montant: 200 }), l = deplacer([a], 'x', 'sac', 60, () => 'y');
  expect(l.map((x) => [x.id, x.dans, x.montant, x.qte])).toEqual([['x', undefined, 140, 1], ['y', 'sac', 60, 1]]);
  expect(deplacer(l, 'x', 'sac', 999)).toMatchObject([{ id: 'y', dans: 'sac', montant: 200 }]);
});
test('Wh et mAh : aller et retour, avec les deux piles de Simon', () => {
  expect(enWh(26800)).toBe(99.2); expect(enMah(1229)).toBe(332162); expect(enWh(enMah(1229))).toBe(1229); expect(enWh(enMah(99.2))).toBe(99.2);
});
test('un nombre affiché avec des espaces se relit pareil', () => { expect(lireQuantite('332\u00a0162')).toBe(332162); expect(lireQuantite('26 800')).toBe(26800); expect(lireQuantite(' ')).toBeNull(); expect(lireQuantite('1,5')).toBe(1.5); });
test('ce qu’une pile couvre : pas de frigo sur une pile de poche', () => {
  expect(reperesPile(26800).map((r) => `${r.n} ${r.v}`)).toEqual(['Cell 3 recharges', 'Portable 1 recharge']);
  expect(reperesPile(enMah(1229)).map((r) => `${r.n} ${r.v}`)).toEqual(['Cell 47 recharges', 'Portable 14 recharges', 'Modem 35 h', 'Frigo 15 h', 'Chaufferette 40 min']); expect(reperesPile(0)).toEqual([]);
});
test('une pile externe de 20 000 mAh : environ 2 recharges', () => { expect(recharges(20000)).toBe(2); });
test('les mesures visent des sortes qui existent', () => {
  const connus = RAYONS.flatMap((r) => r.l.map((x) => x[0]));
  expect(connus.filter((t) => mesureDe(t).parJour).sort()).toEqual(['animaux', 'couches', 'lait', 'medicaments']);
  expect(connus.filter((t) => mesureDe(t).montant)).toEqual(['argent']);
});
