import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { bulles, GUIDES, guidesUrgents, guide, horsSaison } from '../src/content/guides';
import { IMAGES } from '../src/content/images-guides';
import { DESSINS } from '../src/content/dessins';
import { COURT, PLANCHES } from '../src/content/planches';
import { saison } from '../src/lib/saison';
import { PHASES } from '../src/content/scenarios';
import { CATEGORIES } from '../src/content/types';
import { GROUPES, rangsDe } from '../src/content/menu';
import { chercher } from '../src/lib/recherche';
import { cap, direction, distance, extrairePosition, fmtDistance, textePosition } from '../src/lib/geo';
import { cles, effacer } from '../src/lib/db';
import { manqueA, compter, lister, listerRelief, MAX_TUILES, planifier, supprimerZone, telecharger, zones, type Bbox } from '../src/lib/tuiles';

const sansMaisons = async (): Promise<ArrayBuffer> => { throw new Error('hors ligne'); };
describe('contenu', () => {
  it('a une image présente et décrite pour chaque étape annoncée', () => {
    const la = Object.keys((import.meta as unknown as { glob(p: string): object }).glob('../public/guides/*.webp'));
    for (const [id, x] of Object.entries(IMAGES)) {
      for (const n of Object.keys(x.etapes)) expect(guide(id)?.etapes[+n], `${id} ${n}`).toBeTruthy();
      for (const i of [...(x.avant ? [x.avant] : []), ...Object.values(x.etapes), ...(x.plus ?? [])]) { expect(la).toContain('../public/' + i.src); expect(i.alt.length).toBeGreaterThan(10); }
    }
    // CC BY 4.0 : nom, lien et licence là où l'image est montrée.
    for (const id of ['inconscient', 'crise-cardiaque', 'brulure', 'plaie']) expect(IMAGES[id].credit).toMatch(/Servier Medical Art \(https:\/\/smart\.servier\.com\), CC BY 4\.0 \(https:/);
    // Une affiche montre les premières étapes, les dessins montrent le reste.
    for (const [id, d] of Object.entries(DESSINS)) expect(d.length + (PLANCHES[id]?.blocs.flatMap((b) => b.cases).length ?? 0), id).toBe(guide(id)!.etapes.length);
  });
  it('résume chaque dessin sans perdre une étape, et a chaque image de planche', () => {
    const la = Object.keys((import.meta as unknown as { glob(p: string): object }).glob('../public/guides/**/*.webp'));
    expect(Object.keys(COURT).sort()).toEqual(Object.keys(DESSINS).sort());
    for (const [id, l] of Object.entries(COURT)) { expect(l.length, id).toBe(DESSINS[id].length); for (const t of l) { expect(t.split('**').length % 2, t).toBe(1); expect(t.length, t).toBeLessThan(130); } }
    for (const [id, p] of Object.entries(PLANCHES)) { expect(guide(id), id).toBeTruthy(); for (const c of p.blocs.flatMap((b) => b.cases)) { expect(la).toContain('../public/' + c.img); expect(c.alt.length).toBeGreaterThan(10); } }
  });
  it('range les urgences selon la saison sans en cacher', () => {
    const jour = (m: number) => new Date(2026, m - 1, 15, 12);
    const releve = (temp: number, h = 1, m = 7) => ({ temp, recu: jour(m).getTime() - h * 3600e3 });
    expect([1, 5, 7, 10, 12].map((m) => saison(jour(m)))).toEqual(['froid', 'doux', 'chaud', 'doux', 'froid']);
    expect(saison(jour(7), releve(30))).toBe('chaud');
    expect(saison(jour(7), releve(12))).toBe('doux');
    expect(saison(jour(7), releve(2, 20))).toBe('chaud'); // relevé trop vieux : le mois décide
    expect(saison(jour(5), releve(31, 1, 5))).toBe('chaud');
    for (const s of ['froid', 'doux', 'chaud'] as const) {
      const b = bulles(s).map((x) => x.id);
      expect(b).toHaveLength(6); expect(b).toContain('deshydratation');
      expect(b.includes('coup-chaleur')).toBe(s === 'chaud'); expect(b.includes('hypothermie')).toBe(s !== 'chaud');
      expect(b).not.toContain(horsSaison(s).id);
      expect([...guidesUrgents(s)].sort()).toEqual([...guidesUrgents('froid')].sort());
    }
  });
  it('a des identifiants uniques et des liens valides', () => {
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length);
    for (const id of guidesUrgents('doux')) expect(guide(id), id).toBeTruthy();
    const taches = Object.values(PHASES).flat().flatMap((p) => p.taches);
    expect(new Set(taches.map((t) => t.id)).size).toBe(taches.length);
    for (const t of taches) if (t.guide) expect(guide(t.guide), t.guide).toBeTruthy();
    for (const c of CATEGORIES) expect(GUIDES.some((g) => g.cat === c.id), c.id).toBe(true);
  });
});

describe('grandes roues', () => {
  it('placent chaque guide, sans répétition dans une même page', () => {
    const vus = new Set(GUIDES.filter((g) => g.cat === 'sinistres').map((g) => g.id));
    for (const t of GROUPES) {
      const l = rangsDe(t).flatMap((x) => x[1]).map((c) => c.h!.split('/').pop()!);
      expect(new Set(l).size, t.id).toBe(l.length);
      l.forEach((i) => vus.add(i));
    }
    expect(GUIDES.map((g) => g.id).filter((i) => !vus.has(i))).toEqual([]);
  });
});

describe('recherche', () => {
  const premier = (q: string) => chercher(GUIDES, q)[0]?.id;
  it.each([
    ['garrot', 'hemorragie'], ['cpr', 'rcr'], ['bebe etouffe', 'etouffement'], ['eau de javel', 'eau-traiter'],
    ['EPIPEN', 'allergie'], ['frigo', 'frigo'], ['génératrice', 'monoxyde'], ['tuyaux gelés', 'tuyaux'], ['duct tape', 'coudre'], ['zipper', 'coudre'], ['œillet', 'coudre'], ['grippe', 'fievre'], ['perdu', 'signaux'], ['toilette', 'latrine'],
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
    const z = await telecharger({ id: 'a', nom: 'A', bbox: petite }, () => {}, { maisons: sansMaisons, fetch: a.f });
    expect(z.manquantes).toBe(0);
    expect(a.stat.max).toBeLessThanOrEqual(4);
    expect((await cles('tuiles')).length).toBe(compter(petite, 14) + listerRelief(petite, 14).length);
    expect(z.relief).toBe(12);
    const b = faux();
    await telecharger({ id: 'a', nom: 'A', bbox: petite }, () => {}, { maisons: sansMaisons, fetch: b.f });
    expect(b.stat.urls).toHaveLength(0);
    const voisine: Bbox = [-73.56, 45.5, -73.5, 45.53];
    await telecharger({ id: 'b', nom: 'B', bbox: voisine }, () => {}, { maisons: sansMaisons, fetch: b.f });
    await supprimerZone('a');
    expect((await zones()).map((q) => q.id)).toEqual(['b']);
    expect((await cles('tuiles')).length).toBe(compter(voisine, 14) + listerRelief(voisine, 14).length);
    await supprimerZone('b');
    expect(await cles('tuiles')).toHaveLength(0);
  });
  it('garde les maisons avec la zone, et les ajoute après coup sans reprendre la carte', async () => {
    const z = await telecharger({ id: 'm', nom: 'M', bbox: petite }, () => {}, { maisons: sansMaisons, fetch: faux().f });
    expect([z.manquantes, z.maisons]).toEqual([0, undefined]);
    const f = faux(), vus: string[] = [], m = await telecharger({ id: 'm', nom: 'M', bbox: petite }, () => {}, { maisons: async (x, y) => { vus.push(`${x}/${y}`); return new ArrayBuffer(3); }, fetch: f.f });
    expect(m.maisons).toBe(true); expect(f.stat.urls).toHaveLength(0);
    expect(((await cles('tuiles')) as string[]).filter((k) => k.startsWith('maisons/14/')).length).toBe(vus.length);
    await supprimerZone('m'); expect(await cles('tuiles')).toHaveLength(0);
  });
  it('ajoute le relief à une zone déjà gardée, sans reprendre la carte', async () => {
    await telecharger({ id: 'r', nom: 'R', bbox: petite }, () => {}, { maisons: sansMaisons, fetch: faux().f });
    await effacer('tuiles', ((await cles('tuiles')) as string[]).filter((k) => k.startsWith('relief/')));
    const f = faux(); await telecharger({ id: 'r', nom: 'R', bbox: petite }, () => {}, { maisons: sansMaisons, fetch: f.f });
    expect(f.stat.urls.length).toBeGreaterThan(0);
    expect(f.stat.urls.every((u) => u.startsWith('https://elevation-tiles-prod.s3.amazonaws.com/terrarium/'))).toBe(true);
    expect(listerRelief([-80, 44, -57, 63], 14).length).toBeLessThanOrEqual(400);
    await supprimerZone('r');
  });
  it('ajoute seulement les maisons ou le relief, même si la carte est incomplète, et dit pourquoi si ça rate', async () => {
    const o = { id: 'q', nom: 'Q', bbox: petite }, casse = (u: string) => u.includes('/14/') || u.includes('elevation');
    const z = await telecharger(o, () => {}, { maisons: sansMaisons, fetch: faux({ casse }).f, pause: 1 }), avant = z.manquantes;
    expect(avant).toBeGreaterThan(0);
    const f = faux(), m = await telecharger(o, () => {}, { quoi: 'maisons', maisons: async () => new ArrayBuffer(3), fetch: f.f });
    expect([m.maisons, m.manquantes, m.echecs, f.stat.urls.length]).toEqual([true, avant, 0, 0]);
    const g = faux(), r = await telecharger(o, () => {}, { quoi: 'relief', maisons: sansMaisons, fetch: g.f });
    expect([r.relief, r.maisons, r.manquantes, r.echecs]).toEqual([12, true, avant, 0]); expect(g.stat.urls.every((u) => u.includes('elevation'))).toBe(true);
    await supprimerZone('q');
    await telecharger(o, () => {}, { quoi: 'relief', fetch: faux({ casse }).f, pause: 1 }).then((x) => { expect(x.relief).toBeUndefined(); expect(x.echecs).toBeGreaterThan(0); expect(x.raison).toBeTruthy(); });
    await supprimerZone('q');
  });
  it('n’offre pas le relief ni les maisons à une zone trop large', () => {
    const large = { id: 'l', nom: 'L', bbox: [-80, 44, -57, 63] as Bbox, zoom: 6, octets: 1, manquantes: 0, date: 1 };
    expect([manqueA(large, 'relief'), manqueA(large, 'maisons')]).toEqual([false, false]);
    expect([manqueA({ ...large, bbox: petite, zoom: 14 }, 'relief'), manqueA({ ...large, bbox: petite, zoom: 14 }, 'maisons')]).toEqual([true, true]);
  });
  it('signale les tuiles manquantes et s’arrête à 50 Mo', async () => {
    const c = await telecharger({ id: 'c', nom: 'C', bbox: petite }, () => {}, { maisons: sansMaisons, fetch: faux({ casse: (u) => u.includes('/14/') }).f, pause: 1 });
    expect(c.manquantes).toBeGreaterThan(0);
    await supprimerZone('c');
    const g = faux({ taille: 10 * 1024 * 1024 });
    const d = await telecharger({ id: 'd', nom: 'D', bbox: petite }, () => {}, { maisons: sansMaisons, fetch: g.f });
    expect(g.stat.urls.filter((u) => u.startsWith('https://t/')).length).toBeLessThanOrEqual(8);
    expect(d.manquantes).toBeGreaterThan(0);
  });
});
