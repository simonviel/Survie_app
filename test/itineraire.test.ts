// @ts-expect-error les types de Node ne sont pas installés
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { distance } from '../src/lib/geo';
import { ouvrirReseau, trajets, type Blocage, type Reseau, type Style, type Trajet } from '../src/lib/itineraire';

const STJEAN = { lat: 45.3066, lon: -73.2545 }, RIMOUSKI = { lat: 48.449, lon: -68.525 };
let r: Reseau;
const aller = (s: Style, b: Blocage[] = [], n = 1, de = STJEAN, a = RIMOUSKI): Trajet[] => { const x = trajets(r, de, a, s, b, n); if ('erreur' in x) throw new Error(x.erreur); return x.trajets; };
const long = (t: Trajet) => t.ligne.slice(1).reduce((s, p, i) => s + distance({ lon: t.ligne[i][0], lat: t.ligne[i][1] }, { lon: p[0], lat: p[1] }), 0);
beforeAll(async () => { const f = readFileSync('public/routes-qc.bin'); r = await ouvrirReseau(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer); }, 20000);

describe('trajets sans réseau', () => {
  it('prend la 20 quand on veut aller vite', () => {
    const [t] = aller('rapide');
    expect(t.metres / 1000).toBeGreaterThan(520); expect(t.metres / 1000).toBeLessThan(600);
    expect(t.autoroute / t.metres).toBeGreaterThan(0.8);
  });
  it('évite autoroutes et routes principales par les petites routes', () => {
    const [t] = aller('petites');
    expect(t.autoroute).toBe(0); expect(t.principale / t.metres).toBeLessThan(0.03);
    expect(t.metres / 1000).toBeLessThan(720);
    expect(distance(STJEAN, { lon: t.ligne[0][0], lat: t.ligne[0][1] })).toBeLessThan(200);
    const f = t.ligne[t.ligne.length - 1]; expect(distance(RIMOUSKI, { lon: f[0], lat: f[1] })).toBeLessThan(300);
    expect(Math.abs(long(t) / t.metres - 1)).toBeLessThan(0.02);
    expect(t.etapes.reduce((s, e) => s + e.metres, 0)).toBeCloseTo(t.metres, 0);
  });
  it('contourne les villes par les petites routes, presque sans allonger', () => {
    // Centres de Granby, Drummondville et Victoriaville, où l'ancien calcul passait.
    const [t] = aller('petites'), centres = [[45.399, -72.7218], [45.8864, -72.5019], [46.0555, -71.9599]];
    for (const [lat, lon] of centres) expect(Math.min(...t.ligne.map(([x, y]) => distance({ lat, lon }, { lon: x, lat: y })))).toBeGreaterThan(4000);
    expect(t.metres / 1000).toBeLessThan(660); expect(t.nonPave / 1000).toBeLessThan(20); // Pas de rangs de gravier à la place.
    const milieu = t.villes!.filter((v) => distance(STJEAN, v) > 8000 && distance(RIMOUSKI, v) > 8000); expect(milieu).toEqual([]);
    expect(aller('petites', [], 1, STJEAN, { lat: 45.8864, lon: -72.5019 })[0].villes!.length).toBeGreaterThan(0);
  });
  it('propose des trajets de rechange vraiment différents', () => {
    const l = aller('petites', [], 3);
    expect(l.length).toBeGreaterThan(1);
    for (const t of l.slice(1)) expect(t.commun).toBeLessThan(0.7);
  });
  it('contourne chaque pont de 100 m bloqué', () => {
    const [t] = aller('petites');
    const ponts = t.ponts.filter((p) => p.metres >= 100);
    expect(ponts.length).toBeGreaterThan(4);
    for (const p of ponts) {
      const [u] = aller('petites', [{ lat: p.lat, lon: p.lon, rayon: 60 }]);
      for (const [lon, lat] of u.ligne) expect(distance(p, { lon, lat })).toBeGreaterThan(30);
    }
  }, 30000);
  it('dit pourquoi il ne trouve rien', () => {
    expect(trajets(r, { lat: 60, lon: -73 }, RIMOUSKI, 'petites')).toEqual({ erreur: 'depart' });
    expect(trajets(r, STJEAN, { lat: 48.6, lon: -68.9 }, 'petites')).toEqual({ erreur: 'arrivee' });
    expect(trajets(r, STJEAN, RIMOUSKI, 'petites', [{ ...STJEAN, rayon: 4000 }])).toEqual({ erreur: 'aucun' });
  });
  it('reste dans la même rue pour un tout petit trajet', () => {
    const [t] = aller('petites', [], 1, { lat: 48.4484, lon: -68.5255 }, { lat: 48.449, lon: -68.524 });
    expect(t.metres).toBeLessThan(2000);
  });
});
