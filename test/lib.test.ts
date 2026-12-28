import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { GUIDES, GUIDES_URGENTS, guide } from '../src/content/guides';
import { PHASES } from '../src/content/scenarios';
import { CATEGORIES } from '../src/content/types';
import { chercher } from '../src/lib/recherche';
import { cap, direction, distance, extrairePosition, fmtDistance, textePosition } from '../src/lib/geo';
import { cles, effacer } from '../src/lib/db';
import { compter, lister, listerRelief, MAX_TUILES, planifier, supprimerZone, telecharger, zones, type Bbox } from '../src/lib/tuiles';

describe('contenu', () => {
  it('a des identifiants uniques et des liens valides', () => {
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length);
    for (const id of GUIDES_URGENTS) expect(guide(id), id).toBeTruthy();
    const taches = Object.values(PHASES).flat().flatMap((p) => p.taches);
    expect(new Set(taches.map((t) => t.id)).size).toBe(taches.length);
    for (const t of taches) if (t.guide) expect(guide(t.guide), t.guide).toBeTruthy();
    for (const c of CATEGORIES) expect(GUIDES.some((g) => g.cat === c.id), c.id).toBe(true);
  });
});

describe('recherche', () => {
  const premier = (q: string) => chercher(GUIDES, q)[0]?.id;
  it.each([
    ['garrot', 'hemorragie'], ['cpr', 'rcr'], ['bebe etouffe', 'etouffement'], ['eau de javel', 'eau-traiter'],
    ['EPIPEN', 'allergie'], ['frigo', 'frigo'], ['génératrice', 'generatrice'], ['tuyaux gelés', 'tuyaux'], ['duct tape', 'equipement'],
  ])('%s → %s', (q, id) => expect(premier(q)).toBe(id));
  it('ne renvoie rien pour une recherche vide ou absurde', () => {
    expect(chercher(GUIDES, ' de la ')).toEqual([]);
    expect(chercher(GUIDES, 'xyzzy')).toEqual([]);
  });
});

describe('géo', () => {
  const mtl = { lat: 45.5017, lon: -73.5673 }, qc = { lat: 46.8139, lon: -71.208 };
  it('mesure distance et cap', () => {
    expect(distance(mtl, qc) / 1000).toBeCloseTo(233, 0);
    expect(direction(cap(mtl, qc))).toBe('nord-est');
    expect(direction(359)).toBe('nord');
    expect(fmtDistance(1530)).toBe('1,5 km');
  });
  it('relit la position qu’elle écrit', () => {
    expect(extrairePosition(textePosition(mtl, 8))).toEqual({ lat: 45.5017, lon: -73.5673 });
    expect(extrairePosition('rdv 10.5, 12')).toBeNull();
    expect(extrairePosition('99.12345, 10.12345')).toBeNull();
  });
});

const faux = (o: { casse?: (u: string) => boolean; taille?: number } = {}) => {
  let enCours = 0; const stat = { max: 0, urls: [] as string[] };
  const f = vi.fn(async (u: string | URL | Request) => {
    const url = String(u);
    if (url.endsWith('/planet')) return new Response(JSON.stringify({ tiles: ['https://t/{z}/{x}/{y}.pbf'] }));
    stat.urls.push(url); stat.max = Math.max(stat.max, ++enCours);
    await new Promise((r) => setTimeout(r, 0)); enCours--;
    if (o.casse?.(url)) return new Response('', { status: 500 });
    return new Response(new Uint8Array(8), { headers: { 'content-length': String(o.taille ?? 8) } });
  });
  return { f: f as unknown as typeof fetch, stat };
};

describe('cartes', () => {
  const petite: Bbox = [-73.6, 45.5, -73.55, 45.53];
  it('respecte la limite de tuiles à toute échelle', () => {
    for (const b of [petite, [-74.5, 45, -73, 46], [-80, 44, -57, 63]] as Bbox[]) {
      const p = planifier(b);
      expect(p.tuiles).toBeLessThanOrEqual(MAX_TUILES);
      expect(lister(b, p.zoom)).toHaveLength(compter(b, p.zoom));
    }
    expect(planifier(petite).zoom).toBe(14);
  });
  it('télécharge, reprend, puis efface sans toucher aux zones voisines', async () => {
    const a = faux();
    const z = await telecharger({ id: 'a', nom: 'A', bbox: petite }, () => {}, { fetch: a.f });
    expect(z.manquantes).toBe(0);
    expect(a.stat.max).toBeLessThanOrEqual(4);
    expect((await cles('tuiles')).length).toBe(compter(petite, 14) + listerRelief(petite, 14).length);
    expect(z.relief).toBe(12);
    const b = faux();
    await telecharger({ id: 'a', nom: 'A', bbox: petite }, () => {}, { fetch: b.f });
    expect(b.stat.urls).toHaveLength(0);
    const voisine: Bbox = [-73.56, 45.5, -73.5, 45.53];
    await telecharger({ id: 'b', nom: 'B', bbox: voisine }, () => {}, { fetch: b.f });
    await supprimerZone('a');
    expect((await zones()).map((q) => q.id)).toEqual(['b']);
    expect((await cles('tuiles')).length).toBe(compter(voisine, 14) + listerRelief(voisine, 14).length);
    await supprimerZone('b');
    expect(await cles('tuiles')).toHaveLength(0);
  });
  it('ajoute le relief à une zone déjà gardée, sans reprendre la carte', async () => {
    await telecharger({ id: 'r', nom: 'R', bbox: petite }, () => {}, { fetch: faux().f });
    await effacer('tuiles', ((await cles('tuiles')) as string[]).filter((k) => k.startsWith('relief/')));
    const f = faux(); await telecharger({ id: 'r', nom: 'R', bbox: petite }, () => {}, { fetch: f.f });
    expect(f.stat.urls.length).toBeGreaterThan(0);
    expect(f.stat.urls.every((u) => u.startsWith('https://elevation-tiles-prod.s3.amazonaws.com/terrarium/'))).toBe(true);
    expect(listerRelief([-80, 44, -57, 63], 14).length).toBeLessThanOrEqual(400);
    await supprimerZone('r');
  });
  it('signale les tuiles manquantes et s’arrête à 50 Mo', async () => {
    const c = await telecharger({ id: 'c', nom: 'C', bbox: petite }, () => {}, { fetch: faux({ casse: (u) => u.includes('/14/') }).f, pause: 1 });
    expect(c.manquantes).toBeGreaterThan(0);
    await supprimerZone('c');
    const g = faux({ taille: 10 * 1024 * 1024 });
    const d = await telecharger({ id: 'd', nom: 'D', bbox: petite }, () => {}, { fetch: g.f });
    expect(g.stat.urls.filter((u) => u.startsWith('https://t/')).length).toBeLessThanOrEqual(8);
    expect(d.manquantes).toBeGreaterThan(0);
  });
});
