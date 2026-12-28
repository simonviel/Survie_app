import { expect, test } from 'vitest';
import { trous } from '../src/lib/trous';
import type { Bbox, Zone } from '../src/lib/tuiles';

const z = (nom: string, bbox: Bbox, zoom = 14, manquantes = 0): Zone => ({ id: nom, nom, bbox, zoom, manquantes, octets: 1, date: 1 });
const A = z('A', [-70, 47, -69.8, 47.2]), B = z('B', [-69.81, 47.1, -69.6, 47.3]), C = z('C', [-69.4, 47.1, -69.2, 47.3]), D = z('D', [-68, 48, -67.8, 48.2]);

test('zones qui se touchent : aucun trou', () => { expect(trous([A, B])).toEqual([]); expect(trous([])).toEqual([]); expect(trous([A])).toEqual([]); });
test('un trou d’environ 15 km entre B et C, pas entre A et C', () => {
  const t = trous([A, C, B]);
  expect(t).toHaveLength(1);
  expect([t[0].de, t[0].vers].sort()).toEqual(['B', 'C']);
  expect(t[0].metres).toBeGreaterThan(11000); expect(t[0].metres).toBeLessThan(15500);
});
test('combler le trou le fait disparaître, même en diagonale', () => {
  for (const l of [[B, C], [C, D]]) expect(trous([...l, z('pont', trous(l)[0].bbox)])).toEqual([]);
});
test('trois groupes : deux trous, et une zone sans sentiers ne bouche rien', () => {
  expect(trous([A, B, C, D])).toHaveLength(2);
  expect(trous([B, C, z('grossier', [-70, 47, -69, 48], 11)])).toHaveLength(1);
  expect(trous([B, C, z('incomplet', [-70, 47, -69, 48], 14, 3)])).toHaveLength(1);
});
