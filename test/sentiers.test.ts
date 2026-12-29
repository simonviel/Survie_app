// @ts-expect-error les types de Node ne sont pas installés
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Pos } from '../src/lib/geo';
import { ouvrirReseau, pourMode, trajets, type Reseau, type Style, type Trajet } from '../src/lib/itineraire';

const STJEAN = { lat: 45.3066, lon: -73.2545 }, CHAMBLY = { lat: 45.4496, lon: -73.287 };
let velo: Reseau, pied: Reseau;
const aller = (r: Reseau, s: Style, a: Pos = CHAMBLY, de: Pos = STJEAN): Trajet => { const x = trajets(r, de, a, s, [], 1); if ('erreur' in x) throw new Error(x.erreur); return x.trajets[0]; };
beforeAll(async () => { const f = readFileSync('public/sentiers-qc.bin'); velo = await ouvrirReseau(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer, 'velo'); pied = pourMode(velo, 'pied'); }, 20000);

describe('à pied et à vélo', () => {
  it('suit la piste du canal de Chambly plutôt que la route', () => {
    for (const r of [pied, velo]) { const t = aller(r, 'tranquille'); expect(t.mode).toBe(r.mode); expect(t.sentier! / t.metres).toBeGreaterThan(0.6); expect(t.principale).toBeLessThan(300); expect(t.virages.some((v) => /Canal de Chambly/.test(v.nom))).toBe(true); }
  });
  it('le plus court est plus court, et la vitesse suit le mode', () => {
    expect(aller(pied, 'court').metres).toBeLessThan(aller(pied, 'tranquille').metres);
    const p = aller(pied, 'court'), v = aller(velo, 'court'), kmh = (t: Trajet) => t.metres / 1000 / (t.minutes / 60);
    expect(kmh(p)).toBeGreaterThan(4); expect(kmh(p)).toBeLessThanOrEqual(5.01); expect(kmh(v)).toBeGreaterThan(12); expect(kmh(v)).toBeLessThanOrEqual(18.01);
  });
  it('trouve un chemin de partout, sur 80 essais au hasard', () => {
    let s = 7; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) { const o = { lat: 45.2 + h() * 0.5, lon: -73.6 + h() * 0.7 }, a = { lat: o.lat + (h() - 0.5) * 0.1, lon: o.lon + (h() - 0.5) * 0.1 }; for (const r of [pied, velo]) expect(aller(r, 'tranquille', a, o).metres).toBeGreaterThan(0); }
  }, 60000);
});
