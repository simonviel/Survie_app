import { expect, it, vi } from 'vitest';
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }); vi.stubGlobal('window', new EventTarget());
import { intentions, lireIntention, texteIntention, textePas, type Intention } from '../src/lib/intention';
import { arriveeEstimee, avancer, ecart, jalons, suivre } from '../src/lib/pas';
const { positionsRecues } = await import('../src/lib/position');
import type { Message } from '../src/lib/radio';
const MIN = 6e4, le = (h: number, m = 0) => new Date(2026, 11, 30, h, m).getTime(), but = { lat: 45.5, lon: -73.5 }, a = (m: number) => ({ lat: 45.5 - m / 111195, lon: -73.5 });
const i: Intention = { id: 'a3k', m: 'fouiller', nom: 'École', pos: but, debut: le(17), fin: null, retour: null };
let k = 0; const msg = (texte: string, temps: number, etat = 'entrant', fil = 'c:ab') => ({ id: String(k++), fil, de: 'Alex', texte, temps, etat, lu: true }) as Message;
/** Marche à vitesse constante, une position par minute. */
const marche = (total: number, metresParMin: number, gens = 1) => { let s = suivre(a(total), but, le(12)); const l: [string, number][] = []; for (let m = 1; m * metresParMin <= total + metresParMin; m++) { const d = Math.max(0, total - m * metresParMin), r = avancer(s, a(d), but, le(12, m), gens); s = r.s; if (r.raison) l.push([r.raison, Math.round(d / 100) * 100]); } return l; };

it('la fréquence suit la distance', () => {
  // L'exemple de Simon : 3 km, donc après 1 km, 2 km et 2,5 km.
  expect(jalons(3000)).toEqual([2000, 1000, 500]); expect(jalons(800)).toEqual([400]); expect(jalons(200)).toEqual([]); expect(jalons(10_000)).toEqual([8000, 6000, 4000, 2000, 1000, 500]);
  expect(marche(3000, 75)).toEqual([['jalon', 2000], ['jalon', 1000], ['jalon', 500], ['rendu', 100]].map(([r, d]) => [r, expect.closeTo(d as number, -3)])); expect(marche(1000, 75).map((x) => x[0])).toEqual(['jalon', 'rendu']);
});
it('en auto ou à plusieurs, les ondes restent libres', () => {
  const l = marche(30_000, 1000); expect(l.length).toBeLessThanOrEqual(8); expect(l.at(-1)![0]).toBe('rendu'); expect(ecart(1)).toBe(5 * MIN); expect(ecart(5)).toBe(10 * MIN);
});
it('arrêté : dit une seule fois, puis un signe de vie', () => {
  let s = suivre(a(2500), but, le(12)); const l: [number, string][] = []; for (let m = 1; m <= 80; m++) { const r = avancer(s, a(2500 + (m % 2) * 20), but, le(12, m), 1); s = r.s; if (r.raison) l.push([m, r.raison]); }
  expect(l).toEqual([[20, 'arret'], [65, 'silence']]);
  const r = avancer(s, a(2300), but, le(13, 21), 1); expect(r.s.ditArret).toBe(false); expect(r.arret).toBe(0);
});
it('le message se lit à l’œil, tient en 133 octets, et porte l’heure du relevé', () => {
  const t = textePas(i, a(1200), 0, le(17, 10)); expect(t).toBe('🎯 À 1200 m du but à 17 h 10, 45.48921, -73.50000 : Fouiller École #a3k'); expect(lireIntention(t, le(17, 50))).toEqual({ type: 'pas', id: 'a3k', quand: le(17, 10), pos: { lat: 45.48921, lon: -73.5 }, arret: 0 });
  const u = textePas(i, a(1200), 20, le(17, 10)); expect(u).toContain('17 h 10, arrêt de 20 min, 45.48921'); expect(lireIntention(u, le(17, 11))).toMatchObject({ type: 'pas', arret: 20 });
  expect(new TextEncoder().encode(textePas({ ...i, m: 'surveiller', nom: 'é'.repeat(30) }, { lat: -45.12345, lon: -173.12345 }, 999, le(17, 10))).length).toBeLessThanOrEqual(133);
});
it('reçues : rangées par personne, la bonne arrivée, et visibles comme dernière position', () => {
  const l = [msg(texteIntention(i), le(12), 'recu-par'), msg(textePas(i, a(2000), 0, le(17)), le(17)), msg(textePas(i, a(1000), 0, le(17, 15)), le(17, 40)), msg(textePas(i, a(500), 0, le(17, 10)), le(17, 41), 'entrant', 'c:zz')];
  const [v] = intentions(l); expect(v.route['c:ab'].positions.map((p) => p.quand)).toEqual([le(17), le(17, 15)]); expect(v.route['c:zz']).toBeUndefined();
  expect(arriveeEstimee(v.route['c:ab'].positions, but)! / MIN).toBeCloseTo(le(17, 30) / MIN, 0); expect(arriveeEstimee(v.route['c:ab'].positions.slice(1), but)).toBeNull();
  expect(positionsRecues(l, { cle: 'ab', nom: 'Alex', type: 1 } as never)).toMatchObject({ pos: { lon: -73.5 }, temps: le(17, 15) });
});
it('à vélo et en auto, des endroits plus espacés', () => {
  expect(jalons(3000, 'velo')).toEqual([1500]); expect(jalons(3000, 'auto')).toEqual([]); expect(jalons(100_000, 'auto')).toEqual([75_000, 50_000, 25_000, 12_500, 6300]);
});
