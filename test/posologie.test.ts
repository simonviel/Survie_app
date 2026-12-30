import { expect, test } from 'vitest';
import { lireQuantite, type Article } from '../src/lib/inventaire';
import { aPosologie, avecPosologie, direPosologie, direPrise, lirePosologie, prisesParJour, type Posologie } from '../src/lib/posologie';
import { nettoyer } from '../src/lib/partage';
const net = (s: string) => s.replace(/\u00a0/g, ' ');
const p: Posologie = { unite: 'pilule', debut: 2, suite: 1, heures: 4, max: 8, note: 'Après chaque selle molle' };
test('se dit comme sur l’étiquette', () => {
  expect(net(direPosologie(p))).toBe('2 pilules, puis 1, au moins 4 h entre deux prises, 8 pilules au plus en 24 h. Après chaque selle molle');
  expect(net(direPrise({ unite: 'ml', suite: 7.5 }))).toBe('7,5 ml'); expect(net(direPrise({ unite: 'bouffée', debut: 1, suite: 1 }))).toBe('1 bouffée');
  expect(direPosologie({ unite: 'pilule', note: 'Avec de la nourriture' })).toBe('Avec de la nourriture');
});
test('lecture du formulaire', () => {
  const lire = (d: Record<string, string>) => lirePosologie({ 'poso-unite': 'pilule', ...d }, lireQuantite);
  expect(lire({ 'poso-debut': '2', 'poso-suite': '1', 'poso-heures': '4', 'poso-max': '8', 'poso-note': ' Après chaque selle molle ' })).toEqual(p);
  expect(lire({ 'poso-debut': '', 'poso-note': ' ' })).toBeUndefined();
  expect(lire({ 'poso-heures': '4 à 6' })).toMatch(/un seul chiffre/); expect(lire({ 'poso-suite': 'une' })).toMatch(/un seul chiffre/); expect(lire({ 'poso-suite': '0' })).toMatch(/un seul chiffre/);
  expect(lire({ 'poso-debut': '2', 'poso-max': '1' })).toMatch(/plus petit/);
});
test('le maximum en prises n’est jamais deviné', () => {
  expect(prisesParJour(p)).toBeNull(); expect(prisesParJour({ unite: 'pilule', suite: 2, max: 7 })).toBe(3); expect(prisesParJour({ unite: 'pilule', debut: 1, max: 4 })).toBe(4); expect(prisesParJour({ unite: 'pilule', suite: 1 })).toBeNull();
});
test('seulement les médicaments', () => {
  expect(['x-ibuprofene', 'x-diarrhee', 'x-rhume', 'medicaments', 'med-fauxmedic'].every(aPosologie)).toBe(true); expect(['x-gaze', 'eau', 'mat-garrot', 'nourriture', ''].some(aPosologie)).toBe(false);
});
test('deux boîtes pareilles : un seul choix', () => {
  const a = (id: string, plus: Partial<Article> = {}): Article => ({ id, type: 'x-ibuprofene', nom: 'Fauxmédic', qte: 1, posologie: { unite: 'pilule', suite: 1 }, ...plus });
  expect(avecPosologie([a('1'), a('2'), a('3', { posologie: undefined }), a('4', { nom: 'Autre' })]).map((x) => x.id)).toEqual(['1', '4']);
});
test('reçue d’un proche : gardée, mais nettoyée', () => {
  const recu = (posologie: unknown) => nettoyer({ v: 1, foyer: true, t: {}, x: {}, etat: { articles: [{ id: 'a1', type: 'x-diarrhee', nom: 'Fauxmédic', qte: 1, posologie }] } } as never);
  expect(JSON.stringify(recu(p))).toContain('"posologie":{"unite":"pilule","debut":2,"suite":1,"heures":4,"max":8,"note":"Après chaque selle molle"}');
  expect(JSON.stringify(recu({ unite: 'pilule', suite: -1, max: 'x' }))).not.toContain('posologie'); expect(JSON.stringify(recu({ unite: '<b>', suite: 1 }))).not.toContain('posologie');
});
