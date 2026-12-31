import { beforeEach, expect, test, vi } from 'vitest';
const boite = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => boite.get(k) ?? null, setItem: (k: string, v: string) => boite.set(k, v) }); vi.stubGlobal('window', new EventTarget());
const { inventaire } = await import('../src/lib/inventaire');
const { aPrendre, aChoisir, dansCase, depart, idDe, lesDeux } = await import('../src/lib/depart');
const ids = (m: 'pied' | 'auto') => aPrendre(m).map(idDe);
beforeEach(() => {
  boite.clear();
  inventaire.contenants = [{ id: 'maison', genre: 'lieu', nom: 'Maison', verifie: 0 }, { id: 'cab', genre: 'lieu', nom: 'Cabanon', verifie: 0 }, { id: 'chalet', genre: 'lieu', nom: 'Chalet', loin: true, verifie: 0 }, { id: 's', genre: 'sac', nom: 'Mon sac', verifie: 0 }, { id: 'l', genre: 'sac', nom: 'Sac du chalet', dedans: 'chalet', verifie: 0 }];
  inventaire.articles = [{ id: 'b', type: 'essence', nom: 'Bidon', qte: 1, format: 25, dans: 'cab' }, { id: 'e', type: 'eau', nom: 'Eau', qte: 3, dans: 's' }, { id: 'c', type: 'eau', nom: 'Chauffe-eau', qte: 1, format: 182, emporte: 0 }, { id: 'v', type: 'batterie', nom: 'Vide', qte: 0 }];
});
test('sans rien choisir : les sacs de la maison, dans les deux cas', () => { expect(ids('pied')).toEqual(['c:s']); expect(ids('auto')).toEqual(['c:s']); });
test('le bidon part en voiture seulement', () => { depart.toucher('a:b', 'auto'); expect(ids('auto')).toEqual(['c:s', 'a:b']); expect(ids('pied')).toEqual(['c:s']); });
test('un sac enlevé à pied reste en voiture, et ses choses peuvent être choisies seules', () => {
  depart.toucher('c:s', 'pied'); expect(ids('pied')).toEqual([]); expect(ids('auto')).toEqual(['c:s']);
  expect(aChoisir('pied').map(idDe)).toContain('a:e'); expect(aChoisir('auto').map(idDe)).not.toContain('a:e');
});
test('à pied et en voiture en même temps, ou l’un sans l’autre', () => {
  const l = (c: 'pied' | 'auto' | 'reste') => dansCase(c).map(idDe);
  depart.toucher('a:b', 'auto'); expect([l('pied'), l('auto'), l('reste')]).toEqual([['c:s'], ['c:s', 'a:b'], ['c:l', 'a:c']]);
  depart.toucher('a:b', 'pied'); expect(l('pied')).toEqual(['c:s', 'a:b']); expect(l('auto')).toEqual(['c:s', 'a:b']);
  depart.toucher('a:b', 'auto'); expect(l('pied')).toContain('a:b'); expect(l('auto')).toEqual(['c:s']);
  depart.toucher('a:b', 'auto'); expect(l('pied')).toContain('a:b'); expect(l('auto')).toContain('a:b');
  depart.toucher('a:b', 'reste'); expect(l('reste')).toContain('a:b'); depart.toucher('a:c', 'pied'); expect(l('auto')).toContain('a:c');
});
test('l’ancien « À pied » devient les deux, le reste ne bouge pas', () => { expect(lesDeux({ depart: ['pied'] }).depart).toEqual(['pied', 'auto']); expect(lesDeux({ depart: ['auto'] }).depart).toEqual(['auto']); expect(lesDeux({ depart: [] }).depart).toEqual([]); });
test('ni chauffe-eau, ni chose épuisée dans les choix', () => { const l = aChoisir('auto').map(idDe); expect(l).not.toContain('a:c'); expect(l).not.toContain('a:v'); });
test('modifier l’article ou le sac garde le choix', () => {
  depart.toucher('a:b', 'auto'); depart.toucher('c:s', 'pied');
  inventaire.enregistrer({ type: 'essence', nom: 'Bidon rouge', qte: 1, format: 20, dans: 'cab' }, 'b'); inventaire.garderContenant({ genre: 'sac', nom: 'Sac bleu', verifie: 0 }, 's');
  expect(ids('auto')).toEqual(['c:s', 'a:b']); expect(ids('pied')).toEqual([]);
});
test('coches gardées 12 h, départ retenu un jour', () => {
  depart.prendre('c:s'); expect(depart.pris().has('c:s')).toBe(true); expect(depart.pris(Date.now() + 13 * 36e5).size).toBe(0);
  expect(depart.enRoute()).toBe(false); depart.partir(); expect(depart.enRoute()).toBe(true); expect(depart.pris().size).toBe(0); expect(depart.enRoute(Date.now() + 25 * 36e5)).toBe(false);
});
