import { expect, test } from 'vitest';
import { RAYONS, rayonDe } from '../src/content/rayons';
import { CHOSES } from '../src/content/choses';
import { inventaire, reclasser } from '../src/lib/inventaire';
import { mesureDe } from '../src/lib/mesures';
import { presque } from '../src/lib/recherche';
import { trouverAjout } from '../src/ui/rayons';

test('chaque chose à ajouter est dans un seul groupe', () => {
  const l = RAYONS.flatMap((r) => r.l.map((x) => x[0]));
  expect(new Set(l).size).toBe(l.length);
  const tous = [...inventaire.types(), ...inventaire.desGuides, ...CHOSES].map((e) => e.id);
  expect(tous.filter((t) => !l.includes(t))).toEqual([]);
  expect(l.filter((t) => !inventaire.essentiel(t))).toEqual([]);
});
test('un groupe tient sur un écran : 9 choses au plus', () => { for (const r of RAYONS) expect(r.l.length).toBeLessThanOrEqual(9); });
test('les besoins particuliers trouvent leur groupe', () => { expect([rayonDe('repas-gluten').id, rayonDe('med-diabete').id, rayonDe('autre').id]).toEqual(['manger', 'medicaments', 'soins']); });
test('ce que Simon a nommé se trouve, fautes comprises', () => {
  const premier = (q: string) => trouverAjout(q, 'maison').s.match(/data-v="([^"]+)"/)?.[1];
  expect(['pensements', 'garrot', 'polisporin', 'Polysporin', 'antibio', 'advil', 'tylenol', 'benadryl', 'gravol', 'purell', 'papier de toilette'].map(premier)).toEqual(['mat-pansement', 'mat-garrot', 'x-onguent', 'x-onguent', 'x-antibio', 'x-ibuprofene', 'x-acetaminophene', 'x-allergie', 'x-nausee', 'x-mains', 'x-papier-toilette']);
  expect([presque('riz', 'ris'), presque('lampe', 'rampe')]).toEqual([false, false]);
});
test('une chose à soi garde son groupe, et l’ancien « Fièvre, douleur » reste lisible', () => {
  expect([rayonDe('autre-plaies').id, inventaire.essentiel('autre-plaies')?.nom, rayonDe('mat-fievre').id, inventaire.essentiel('mat-fievre')?.nom]).toEqual(['plaies', 'Autre chose : Plaies', 'pharmacie', 'Fièvre, douleur']);
  expect(mesureDe('x-antibio').taille?.unite).toBe('mg'); expect(mesureDe('x-cles').sansDate).toBe(true);
});
test('Steri-Strip : trouvé, et ce qui était noté sous « Autre chose » est rangé', () => {
  for (const q of ['steri-strip', 'steristrip', 'steri strips']) expect(trouverAjout(q, 'maison').s).toContain('data-v="x-steri"');
  const a = (nom: string, type: string) => reclasser({ id: '1', nom, type, qte: 1 }).type;
  expect([a('Steri-Strips 3M', 'autre-plaies'), a('steristrip', ''), a('Violon', 'autre-plaies'), a('Steri-strip', 'soins')]).toEqual(['x-steri', 'x-steri', 'autre-plaies', 'soins']);
});
