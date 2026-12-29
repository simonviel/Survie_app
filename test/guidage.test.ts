// @ts-expect-error les types de Node ne sont pas installés
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { cap, distance, type Pos } from '../src/lib/geo';
import { Guide, type Releve, type Suivi } from '../src/lib/guidage';
import { ouvrirReseau, trajets, type Blocage, type Reseau, type Trajet } from '../src/lib/itineraire';

let r: Reseau;
beforeAll(async () => { const f = readFileSync('public/routes-qc.bin'); r = await ouvrirReseau(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer); }, 20000);
const DE = { lat: 45.3066, lon: -73.2545 }, A = { lat: 45.4133, lon: -72.9991 };
const calc = (de: Pos, a: Pos, b: Blocage[] = [], c: number | null = null): Trajet => { const x = trajets(r, de, a, 'petites', b, 1, c); if ('erreur' in x) throw new Error(x.erreur); return x.trajets[0]; };
/** Roule sur une ligne, un relevé par seconde, avec quelques mètres d'erreur. */
function* rouler(l: [number, number][], kmh: number, t0 = 0): Generator<Releve> {
  const pas = kmh / 3.6; let t = t0, reste = 0, n = 0;
  for (let i = 1; i < l.length; i++) {
    const p = { lon: l[i - 1][0], lat: l[i - 1][1] }, q = { lon: l[i][0], lat: l[i][1] }, d = distance(p, q);
    if (!d) continue;
    for (; reste < d; reste += pas, t += 1000, n++) { const k = reste / d, e = (Math.sin(n * 1.7) * 6) / 111195; yield { lat: p.lat + (q.lat - p.lat) * k + e, lon: p.lon + (q.lon - p.lon) * k + e, precision: 8, temps: t, cap: cap(p, q), vitesse: pas }; }
    reste -= d;
  }
  const f = l[l.length - 1]; yield { lat: f[1], lon: f[0], precision: 8, temps: t, cap: null, vitesse: 0 };
}

describe('guidage', () => {
  it('annonce chaque virage à temps, sans jamais se croire perdu', () => {
    const t = calc(DE, A), g = new Guide(t), dits: string[] = []; let s!: Suivi, avant = -100;
    const annonces = new Set<number>();
    for (const f of rouler(t.ligne, 60)) {
      s = g.suivre(f); expect(s.etat).not.toBe('hors'); expect(s.fait).toBeGreaterThan(avant - 30); avant = s.fait;
      if (s.dire) { dits.push(s.dire); if (s.prochain && !/^Continue/.test(s.dire)) { annonces.add(s.prochain.d); expect(s.dans).toBeGreaterThan(15); if (s.ensuite && / puis /.test(s.dire)) annonces.add(s.ensuite.d); } }
    }
    expect(t.virages.length).toBeGreaterThan(10); expect([...t.virages].filter((v) => !annonces.has(v.d))).toEqual([]);
    expect(s.etat).toBe('arrive'); expect(dits.at(-1)).toBe('Destination atteinte.');
    expect(new Set(dits).size).toBeGreaterThan(t.virages.length);
  });
  it('voit un virage manqué et repart sans demi-tour bête', () => {
    const t = calc(DE, A), g = new Guide(t), v = t.virages.find((x) => x.d > 5000)!;
    let i = 0; const l = t.ligne; while (distance({ lon: l[i][0], lat: l[i][1] }, v) > 1) i++;
    // Continuer tout droit là où il fallait tourner.
    const p = { lon: l[i - 1][0], lat: l[i - 1][1] }, q = { lon: l[i][0], lat: l[i][1] }, k = 300 / distance(p, q), loin: [number, number] = [q.lon + (q.lon - p.lon) * k, q.lat + (q.lat - p.lat) * k];
    let hors: Releve | null = null;
    for (const f of rouler([...l.slice(0, i + 1), loin], 50)) if (g.suivre(f).etat === 'hors') { hors = f; break; }
    expect(hors).not.toBeNull(); expect(distance(hors!, v)).toBeLessThan(160);
    const u = calc(hors!, A, [], hors!.cap); expect(u.metres).toBeLessThan(t.metres + 5000);
    expect(new Guide(u).suivre(hors!).etat).toBe('route');
  });
  it('contourne une route bloquée juste devant l’auto', () => {
    const t = calc(DE, A), g = new Guide(t); let f!: Releve;
    for (f of rouler(t.ligne, 70)) if (g.suivre(f).fait > 12500) break;
    const b = { ...g.devant(120), rayon: 25 }, u = calc(f, A, [b], f.cap);
    for (const [lon, lat] of u.ligne) expect(distance(b, { lon, lat })).toBeGreaterThan(20);
    expect(distance(f, { lon: u.ligne[0][0], lat: u.ligne[0][1] })).toBeLessThan(40);
    expect(u.metres).toBeLessThan(t.metres + 15000);
  });
  it('dit de faire demi-tour quand le nouveau chemin repart derrière', () => {
    const t = calc(DE, A), l = t.ligne; let k = 1; while (distance({ lon: l[k - 1][0], lat: l[k - 1][1] }, { lon: l[k][0], lat: l[k][1] }) < 200) k++;
    // Rouler à l'envers du trajet, au milieu d'un long morceau droit.
    const p = { lon: l[k - 1][0], lat: l[k - 1][1] }, q = { lon: l[k][0], lat: l[k][1] }, m = { lon: (p.lon + q.lon) / 2, lat: (p.lat + q.lat) / 2 };
    const envers = [...rouler([[m.lon, m.lat], [p.lon, p.lat]], 40)], droit = [...rouler([[m.lon, m.lat], [q.lon, q.lat]], 40)];
    const b = { lon: p.lon, lat: p.lat, rayon: 25 }, u = calc({ ...m, ...envers[1], lon: m.lon, lat: m.lat }, A, [b], envers[1].cap);
    expect(u.demiTour).toBe(true); expect(calc(m, A, [b], droit[1].cap).demiTour).toBeFalsy();
    const g = new Guide(u), un = g.suivre(envers[0]); expect(un.dire).toMatch(/^Fais demi-tour/); expect(un.prochain?.sens).toBe('demi-tour');
    // Arrêté, puis en avançant un peu pour trouver où tourner : on attend.
    expect(g.suivre({ ...envers[0], vitesse: 0, cap: null }).prochain?.sens).toBe('demi-tour'); expect(g.suivre(envers[2]).etat).toBe('route');
    const apres = g.suivre(droit[2]); expect(apres.etat).toBe('route'); expect(apres.prochain?.sens).not.toBe('demi-tour');
  });
  it('garde son calme si le GPS saute une fois ou si l’auto est arrêtée', () => {
    const t = calc(DE, A), g = new Guide(t); let n = 0;
    for (const f of rouler(t.ligne.slice(0, 40), 40)) { const s = g.suivre(n++ === 20 ? { ...f, lat: f.lat + 0.002 } : f); expect(s.etat).not.toBe('hors'); }
  });
  it('dit les distances comme une personne', async () => {
    const { dit } = await import('../src/lib/guidage');
    expect([dit(180), dit(1000), dit(1500), dit(12300)]).toEqual(['200 mètres', '1 kilomètre', '1,5 kilomètre', '12 kilomètres']);
  });
});
