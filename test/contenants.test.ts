import { beforeEach, expect, test, vi } from 'vitest';
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }); vi.stubGlobal('window', new EventTarget());
const { inventaire, chaine, redresser, peutAller } = await import('../src/lib/inventaire');
type C = import('../src/lib/inventaire').Contenant;
const c = (id: string, genre: C['genre'], nom: string, dedans?: string, plus = {}): C => ({ id, genre, nom, dedans, verifie: 0, ...plus });
const eau = (id: string, dans: string) => ({ id, type: 'eau', nom: 'Eau', qte: 3, dans });
beforeEach(() => {
  inventaire.contenants = [c('maison', 'lieu', 'Maison'), c('auto', 'lieu', 'Auto', undefined, { loin: true }), c('s', 'sac', 'Mon sac'), c('t', 'sac', 'Trousse de premiers soins', 's')];
  inventaire.articles = [eau('1', 's'), eau('2', 't')];
});
const eauDuSac = () => inventaire.bilanSac(inventaire.contenant('s')!).lignes.find((l) => l.e.id === 'eau')!.a;

test('le sac compte sa trousse, une seule fois', () => {
  expect(eauDuSac()).toBe(6); expect(inventaire.tout('s')).toHaveLength(2); expect(inventaire.dans('s')).toHaveLength(1);
  expect(inventaire.grandsSacs().map((x) => x.id)).toEqual(['s']); expect(inventaire.aVerifier().map((x) => x.id)).toEqual(['s']);
  expect(inventaire.tenirAvecSacs().eau).toBe(3); // 6 L pour une personne, à 2 L par jour
});
test('la trousse remplie compte comme trousse de premiers soins, vide non', () => {
  const soins = () => inventaire.bilanSac(inventaire.contenant('s')!).lignes.find((l) => l.e.id === 'soins')!.etat;
  expect(soins()).toBe('ok'); inventaire.effacer('2'); expect(soins()).toBe('manque');
});
test('déplacer le sac déplace la trousse, et les réserves de la maison le savent', () => {
  const eauMaison = () => inventaire.bilan().lignes.find((l) => l.e.id === 'eau')!.a;
  expect(eauMaison()).toBe(6); inventaire.ranger('s', 'auto'); expect(eauMaison()).toBe(0); expect(inventaire.chemin('t')).toBe('Trousse de premiers soins, dans Mon sac, dans Auto');
  inventaire.ranger('t'); expect(eauMaison()).toBe(3); expect(inventaire.grandsSacs()).toHaveLength(2);
});
test('jamais dans lui-même, ni dans ce qu’il contient', () => {
  inventaire.ranger('s', 't'); inventaire.ranger('s', 's'); inventaire.ranger('maison', 'auto'); inventaire.ranger('auto', 's');
  expect(inventaire.contenants.map((x) => x.dedans)).toEqual([undefined, undefined, undefined, 's']);
  expect(peutAller(inventaire.contenants, { genre: 'sac' }, inventaire.contenant('t')!)).toBe(true);
});
test('effacer garde le contenu, un cran plus haut', () => {
  inventaire.effacerContenant('t'); expect(inventaire.dans('s')).toHaveLength(2);
  inventaire.ranger('s', 'auto'); inventaire.garderContenant(c('', 'sac', 'Outils', 's')); inventaire.effacerContenant('s');
  expect(inventaire.contenants.at(-1)!.dedans).toBe('auto'); expect(inventaire.dans('auto')).toHaveLength(2);
});
test('une trousse notée comme une chose devient un contenant', () => {
  const a = { id: '9', type: 'soins', nom: 'Trousse rouge', qte: 1, dans: 's' }; inventaire.articles.push(a);
  const id = inventaire.ouvrirTrousse(a); expect(inventaire.chemin(id)).toBe('Trousse rouge (premiers soins), dans Mon sac'); expect(inventaire.articles.some((x) => x.id === '9')).toBe(false);
});
test('liens en rond après un partage : défaits pareil des deux côtés', () => {
  const l = [c('a', 'sac', 'A', 'b'), c('b', 'sac', 'B', 'a'), c('x', 'sac', 'X', 'parti')];
  expect(chaine(l, 'a')).toHaveLength(2);
  const r = redresser(l), q = redresser([...l].reverse()); expect(r.map((x) => x.dedans)).toEqual([undefined, 'a', undefined]);
  expect(Object.fromEntries(q.map((x) => [x.id, x.dedans]))).toEqual({ a: undefined, b: 'a', x: undefined });
});
