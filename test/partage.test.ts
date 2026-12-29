import 'fake-indexeddb/auto';
import { expect, it, vi } from 'vitest';
const memoire = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => memoire.set(k, v) });
const { deballer, emballer, fusionner, nettoyer, nouveauCode, partage, relever } = await import('../src/lib/partage');
import { pourEnvoi } from '../src/lib/partage';
const { inventaire } = await import('../src/lib/inventaire');
const { famille } = await import('../src/lib/famille');
const { garderPoint, points } = await import('../src/lib/points');
type Etat = import('../src/lib/partage').Etat; type Suivi = import('../src/lib/partage').Suivi; type Paquet = import('../src/lib/partage').Paquet;

const maison = { id: 'maison', genre: 'lieu' as const, nom: 'Maison', verifie: 0 };
const vide = (): Etat => ({ articles: [], contenants: [maison], personnes: [], points: [], plan: null, animaux: false, reglages: { personnes: 1, jours: 3, ignores: [] }, special: { eau: 0, liste: [] } });
const riz = { id: 'riz-1', type: 'nourriture', nom: 'Riz', qte: 2, kcal: 7000 };
const paquet = (e: Partial<Etat>, s: Suivi, foyer = true): Paquet => ({ v: 1, de: 'Alex', temps: 1, foyer, etat: e, t: s.t, x: s.x, zones: [] });

it('un téléphone neuf reçoit tout, puis renvoie sans rien changer', () => {
  const a: Etat = { ...vide(), articles: [riz], personnes: [{ id: 'p1', nom: 'Alex', age: 40, note: 5 }], reglages: { personnes: 1, jours: 14, ignores: ['co'] } }, sa = relever(a, null);
  const b = vide(), sb = relever(b, null), f = fusionner(b, sb, paquet(a, sa));
  expect(f.etat).toEqual(a);
  expect(f.nouveaux).toBe(2);
  const r = fusionner(a, sa, paquet(f.etat, f.suivi));
  expect([r.nouveaux, r.changes, r.retires]).toEqual([0, 0, 0]);
});

it('le plus récent gagne des deux côtés, et les deux finissent pareils', () => {
  const base: Etat = { ...vide(), articles: [riz, { ...riz, id: 'x', nom: 'Pâtes' }, { ...riz, id: 'z', nom: 'Sel' }] }, s0 = relever(base, null);
  const a: Etat = { ...base, articles: [{ ...riz, qte: 1 }, base.articles[1]] }, sa = relever(a, s0, 100); // riz mangé, sel fini
  const b: Etat = { ...base, articles: [{ ...riz, qte: 5 }, { ...base.articles[1], qte: 9 }, base.articles[2], { ...riz, id: 'n', nom: 'Miel' }] }, sb = relever(b, s0, 200);
  const chezB = fusionner(b, sb, paquet(a, sa)), chezA = fusionner(a, sa, paquet(b, sb));
  const vue = (e: Etat) => Object.fromEntries(e.articles.map((x) => [x.nom, x.qte]));
  expect(vue(chezA.etat)).toEqual({ Riz: 5, Pâtes: 9, Miel: 2 });
  expect(vue(chezB.etat)).toEqual(vue(chezA.etat));
  expect(chezB.retires).toBe(1);
});

it('garde ce qui a été changé après l’effacement sur l’autre téléphone', () => {
  const base: Etat = { ...vide(), articles: [riz] }, s0 = relever(base, null);
  const a = { ...base, articles: [] }, sa = relever(a, s0, 100), b = { ...base, articles: [{ ...riz, qte: 3 }] }, sb = relever(b, s0, 200);
  expect(fusionner(b, sb, paquet(a, sa)).etat.articles).toHaveLength(1);
  expect(fusionner(a, sa, paquet(b, sb)).etat.articles).toHaveLength(1);
});

it('la même personne notée des deux côtés ne devient pas deux personnes', () => {
  const sac = (id: string, a: string) => ({ id, genre: 'sac' as const, nom: 'Sac ' + id, a, verifie: 9 });
  const a: Etat = { ...vide(), personnes: [{ id: 'bbb', nom: 'Marie', age: 35, note: 1 }], contenants: [maison, sac('s1', 'bbb')] }, b: Etat = { ...vide(), personnes: [{ id: 'aaa', nom: 'marie ', age: 36, note: 1 }], contenants: [maison, sac('s2', 'aaa')] };
  const sa = relever(a, null), sb = relever(b, null);
  for (const f of [fusionner(a, sa, paquet(b, sb)), fusionner(b, sb, paquet(a, sa))]) {
    expect(f.etat.personnes.map((p) => p.id)).toEqual(['aaa']);
    expect(f.etat.contenants.filter((c) => c.genre === 'sac').map((c) => c.a)).toEqual(['aaa', 'aaa']);
    expect(f.alias).toEqual({ bbb: 'aaa' });
  }
});

it('chiffre, relit, et refuse un mauvais code ou un fichier coupé', async () => {
  const p = paquet({ ...vide(), articles: [riz] }, relever({ ...vide(), articles: [riz] }, null)), code = nouveauCode();
  expect(code).toMatch(/^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){2}$/);
  const t = await emballer(p, code);
  expect(t).not.toMatch(/Riz/);
  expect((await deballer(t.replace(/(.{70})/g, '$1\r\n'), code.toLowerCase().replace(/-/g, ' '))).etat.articles).toEqual([riz]);
  await expect(deballer(t, nouveauCode())).rejects.toThrow('Code incorrect');
  await expect(deballer(t.slice(0, -40), code)).rejects.toThrow('incomplet');
  await expect(deballer('bonjour', code)).rejects.toThrow('pas un partage');
});

it('ne garde que des champs connus et valides', () => {
  const p = nettoyer({ v: 1, de: 'x'.repeat(99), foyer: true, etat: { articles: [{ ...riz, mal: 1, expire: '<b>', qte: 2 }, { id: '"><img>', type: 'a', nom: 'b', qte: 1 }, { ...riz, qte: NaN }, null], personnes: 'non' }, t: { 'a:riz-1': 9e13, __proto__: 1, 'z:1': 4 }, x: {} }, 1000);
  expect(p.etat.articles).toEqual([riz]);
  expect(p.t).toEqual({ 'a:riz-1': 1000 });
  expect(p.de).toHaveLength(30);
  // Quelqu'un d'ailleurs ne touche qu'aux points.
  expect(Object.keys(nettoyer({ v: 1, foyer: false, etat: { articles: [riz], animaux: true, plan: { rdv: [] } }, x: { 'a:riz-1': 5 } }).etat)).toEqual(['points']);
});

it('dans l’app : note les changements, partage, applique et revient en arrière', async () => {
  partage.suivre();
  inventaire.enregistrer({ type: 'nourriture', nom: 'Riz', qte: 2 }); famille.enregistrer('Alex', 40);
  await garderPoint({ id: 'cache-1', nom: 'Baril', genre: 'cache', lat: 45, lon: -73, temps: 1 }); await garderPoint({ id: 'rdv-1', nom: 'Parc', genre: 'ralliement', lat: 45, lon: -73, temps: 2 });
  const ailleurs = await partage.preparer({ nom: 'Alex', foyer: false, sante: false, zones: [] }), pa = await deballer(ailleurs.texte, ailleurs.code);
  expect(pa.etat).toEqual({ points: [expect.objectContaining({ id: 'rdv-1' })] });
  const m = await partage.preparer({ nom: 'Alex', foyer: true, sante: false, zones: [{ id: 'z1', nom: 'Maison', bbox: [-74, 45, -73, 46], zoom: 14, octets: 1, manquantes: 0, date: 1 }] });
  expect(m.code).toBe(partage.codeFoyer()); expect(ailleurs.code).not.toBe(m.code);
  // L'autre téléphone, vide.
  memoire.clear(); inventaire.articles = []; famille.personnes = []; const { effacerPoint } = await import('../src/lib/points'); await effacerPoint('cache-1'); await effacerPoint('rdv-1'); memoire.delete('survie.suivi');
  const { p, f } = await partage.lire(m.texte, m.code);
  expect(p.etat.special).toBeUndefined();
  await partage.appliquer(p, f, []);
  expect(inventaire.articles.map((a) => a.nom)).toEqual(['Riz']); expect(famille.personnes).toHaveLength(1);
  expect((await import('../src/lib/points')).points).toHaveLength(2); expect(partage.zonesVoulues()).toHaveLength(1); expect(partage.codeFoyer()).toBe(m.code);
  await partage.annuler();
  expect(inventaire.articles).toEqual([]); expect(famille.personnes).toEqual([]); expect(partage.dernier()).toBeNull();
  void points;
});

it('l’argent comptant ne part que si on le demande', () => {
  const e = { articles: [{ id: 'a', type: 'argent', nom: 'Argent', qte: 1, montant: 200 }, { id: 'b', type: 'lampe', nom: 'Lampe', qte: 1 }], points: [] } as unknown as Etat;
  expect(pourEnvoi(e, { foyer: true, sante: false }).articles!.map((a) => a.id)).toEqual(['b']);
  expect(pourEnvoi(e, { foyer: true, sante: false, argent: true }).articles!.map((a) => a.id)).toEqual(['a', 'b']);
  expect(pourEnvoi(e, { foyer: false, sante: false, argent: true }).articles).toBeUndefined();
});
