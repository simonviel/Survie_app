import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader, PbfWriter } from 'pbf';
import { expect, test } from 'vitest';
import { assembler, derniere } from '../src/lib/maisons';

/** Fausse tuile Overture : des points ou des carrés, avec un numéro et un texte inutile. */
function fausse(couche: string, l: { x: number; num?: string }[]): Uint8Array {
  const p = new PbfWriter();
  p.writeMessage(3, (_: null, w) => {
    w.writeStringField(1, couche);
    l.forEach((f, i) => w.writeMessage(2, (_o: null, x) => { x.writePackedVarint(2, f.num === undefined ? [0, 0] : [0, 0, 1, i + 1]); x.writeVarintField(3, 1); x.writePackedVarint(4, [9, f.x * 2, 20]); }, null));
    w.writeStringField(3, 'sources'); w.writeStringField(3, 'number');
    w.writeMessage(4, (_o: null, x) => x.writeStringField(1, 'x'.repeat(500)), null);
    for (const f of l) w.writeMessage(4, (_o: null, x) => x.writeStringField(1, f.num ?? ''), null);
    w.writeVarintField(5, 4096); w.writeVarintField(15, 2);
  }, null);
  return p.finish().slice();
}
test('garde les formes et le numéro, rien d’autre', () => {
  const d = assembler(fausse('building', [{ x: 5 }, { x: 9 }]), fausse('address', [{ x: 5, num: '12' }, { x: 5, num: '12' }, { x: 9, num: '14A' }, { x: 7 }]));
  const t = new VectorTile(new PbfReader(new Uint8Array(d)));
  expect(t.layers.bati.length).toBe(2);
  const a = t.layers.adresse; expect([...Array(a.length).keys()].map((i) => [a.feature(i).properties.n, a.feature(i).loadGeometry()[0][0].x])).toEqual([['12', 5], ['14A', 9]]);
  expect(d.byteLength).toBeLessThan(150);
});
test('un carré sans maison donne une tuile vide', () => { expect(assembler(undefined, undefined).byteLength).toBe(0); });
test('la version la plus récente', () => {
  expect(derniere('<Prefix>tiles/</Prefix><Prefix>tiles/2026-11-18.0/</Prefix><Prefix>tiles/2026-12-16.0/</Prefix>')).toBe('2026-12-16.0');
  expect(derniere('<Error/>')).toBeUndefined();
});
