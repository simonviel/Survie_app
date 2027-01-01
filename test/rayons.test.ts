import { expect, test } from 'vitest';
import { RAYONS, rayonDe } from '../src/content/rayons';
import { GUIDES } from '../src/content/guides';
import { materielDe } from '../src/lib/materiel';
import { PETITES } from '../src/content/petites';
import { CHOSES } from '../src/content/choses';
import { inventaire, reclasser } from '../src/lib/inventaire';
import { mesureDe } from '../src/lib/mesures';
import { presque } from '../src/lib/recherche';
import { grilleRayons, trouverAjout, vueAjout } from '../src/ui/rayons';

test('chaque chose à ajouter est dans un seul groupe', () => {
  const l = [...RAYONS.flatMap((r) => r.l.map((x) => x[0])), ...PETITES.map((c) => c.id)];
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
test('coussinet abdominal : sous les gazes, faute comprise', () => {
  for (const q of ['coussinet abdominal', 'cousinet abdo', 'coussinet', 'abd pad']) expect(trouverAjout(q, 'maison').s, q).toContain('data-v="x-gaze"');
});
test('une chose à soi garde son groupe, et l’ancien « Fièvre, douleur » reste lisible', () => {
  expect([rayonDe('autre-plaies').id, inventaire.essentiel('autre-plaies')?.nom, rayonDe('mat-fievre').id, inventaire.essentiel('mat-fievre')?.nom]).toEqual(['plaies', 'Autre chose : Petite plaie, brûlure', 'douleur', 'Fièvre, douleur']);
  expect(mesureDe('x-antibio').taille?.unite).toBe('mg'); expect(mesureDe('x-cles').sansDate).toBe(true);
});
test('Steri-Strip : trouvé, et ce qui était noté sous « Autre chose » est rangé', () => {
  for (const q of ['steri-strip', 'steristrip', 'steri strips']) expect(trouverAjout(q, 'maison').s).toContain('data-v="x-steri"');
  const a = (nom: string, type: string) => reclasser({ id: '1', nom, type, qte: 1 }).type;
  expect([a('Steri-Strips 3M', 'autre-plaies'), a('steristrip', ''), a('Violon', 'autre-plaies'), a('Steri-strip', 'soins')]).toEqual(['x-steri', 'x-steri', 'autre-plaies', 'soins']);
});
test('soins déjà notés : reclassés d’après leur nom, sans rien perdre', () => {
  const a = (nom: string, type: string) => reclasser({ id: '1', nom, type, qte: 3, dans: 's', expire: '2028-01-01' });
  const l: [string, string, string][] = [['Gazes stériles 4x4', 'mat-pansement', 'x-gaze'], ['QuikClot', 'mat-pansement', 'x-hemostatique'], ['Coussinet abdominal', 'autre-saignement', 'x-gaze'], ['Cousinets abdo 8x10', '', 'x-gaze'], ['Pansement abdominal', 'mat-pansement', 'x-gaze'], ['Coussinet chauffant', 'autre-saignement', 'autre-saignement'], ['Compeed', 'x-brulure', 'x-ampoule'], ['Tensor', 'mat-bandage', 'x-tensor'], ['Bandage israélien', 'mat-bandage', 'x-pression'], ['Advil 200', 'autre-pharmacie', 'x-ibuprofene'], ['Polysporin', '', 'x-onguent'],
    ['Pansements et compresses', 'mat-pansement', 'mat-pansement'], ['Band-Aid', 'mat-pansement', 'mat-pansement'], ['Pansements pour brûlures et ampoules', 'x-brulure', 'x-brulure'], ['Trousse avec garrot', 'autre-soins', 'autre-soins'], ['Advil', 'medicaments', 'medicaments'], ['Lait', 'nourriture', 'nourriture']];
  for (const [n, t, v] of l) expect(a(n, t)).toEqual({ id: '1', nom: n, type: v, qte: 3, dans: 's', expire: '2028-01-01' });
});
test('soins par problème, dans une seule grande case', () => {
  const s = grilleRayons().s; expect(s).toContain('data-v="sante"'); expect(s).not.toContain('data-v="saignement"');
  expect([...vueAjout('sante', 'maison').s.matchAll(/data-a="ajout-rayon" data-v="(\w+)"/g)].map((m) => m[1])).toEqual(['saignement', 'plaies', 'entorse', 'douleur', 'ventre', 'danger', 'medicaments', 'soins']);
  expect(trouverAjout('saignement', 'maison').s).toContain('data-v="mat-garrot"'); expect(trouverAjout('entorse', 'maison').s).toContain('data-v="x-tensor"');
});
test('seringue pour rincer : trouvée, et celle notée sous « Autre chose » est rangée, pas celle d’un médicament', () => {
  for (const q of ['seringue', 'seringe', 'Seringue pour rincer', 'seringue sans aiguille']) expect(trouverAjout(q, 'maison').s, q).toContain('data-v="x-seringue"');
  expect([rayonDe('x-seringue').id, rayonDe('x-ruban-medical').id]).toEqual(['plaies', 'saignement']);
  const a = (nom: string, type: string) => reclasser({ id: '1', nom, type, qte: 2, dans: 's' });
  expect(a('Seringue pour rincer', 'autre-plaies')).toEqual({ id: '1', nom: 'Seringue pour rincer', type: 'x-seringue', qte: 2, dans: 's' });
  expect(['Seringue', 'Seringues 60 ml sans aiguille', 'Seringue à insuline', 'Seringue de dosage pour sirop', 'Seringue à graisse'].map((n) => a(n, 'autre-soins').type)).toEqual(['x-seringue', 'x-seringue', 'autre-soins', 'autre-soins', 'autre-soins']);
});
test('couverture de survie : sa case, et jamais comptée comme une couverture chaude', () => {
  for (const q of ['couverture de survie', 'couverture aluminium', 'mylar']) expect(trouverAjout(q, 'maison').s, q).toContain('data-v="x-survie"');
  const a = (nom: string, type: string) => reclasser({ id: '1', nom, type, qte: 2, dans: 'auto', depart: ['auto'] });
  expect(a('Couverture de survie', 'autre-abri')).toEqual({ id: '1', nom: 'Couverture de survie', type: 'x-survie', qte: 2, dans: 'auto', depart: ['auto'] });
  expect(['Couvertures d’urgence en aluminium', 'Couverture alu', 'Couverture de laine', 'Couverture d’urgence en laine', 'Sac de couchage'].map((n) => a(n, 'couverture').type)).toEqual(['x-survie', 'x-survie', 'couverture', 'couverture', 'couverture']);
  const hypo = GUIDES.find((g) => g.id === 'hypothermie')!, t = materielDe(hypo, [a('Couverture de survie', 'x-survie')]);
  expect(t.filter((x) => x.places.length).map((x) => [x.m.id, x.etape])).toEqual([['survie', 2]]);
});
