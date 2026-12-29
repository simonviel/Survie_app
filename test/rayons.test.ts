import { expect, test } from 'vitest';
import { RAYONS, rayonDe } from '../src/content/rayons';
import { inventaire } from '../src/lib/inventaire';

test('chaque chose à ajouter est dans un seul groupe', () => {
  const l = RAYONS.flatMap((r) => r.l.map((x) => x[0]));
  expect(new Set(l).size).toBe(l.length);
  const tous = [...inventaire.types(), ...inventaire.desGuides].map((e) => e.id);
  expect(tous.filter((t) => !l.includes(t))).toEqual([]);
  expect(l.filter((t) => !inventaire.essentiel(t))).toEqual([]);
});
test('un groupe tient sur un écran : 9 choses au plus', () => { for (const r of RAYONS) expect(r.l.length).toBeLessThanOrEqual(9); });
test('les besoins particuliers trouvent leur groupe', () => { expect([rayonDe('repas-gluten').id, rayonDe('med-diabete').id, rayonDe('autre').id]).toEqual(['manger', 'medicaments', 'soins']); });
