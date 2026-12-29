import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
const memoire = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => memoire.set(k, v) });
vi.stubGlobal('window', new EventTarget());
const { ARRET, aSignaler, dernierEtat, enRetard, ETATS_MOI, lireEtat, texteEtat } = await import('../src/lib/etat');
const { creerPosition, positionsRecues } = await import('../src/lib/position');
type M = import('../src/lib/radio').Message;
beforeEach(() => memoire.clear());
const h = 36e5, t0 = new Date(2026, 11, 29, 14, 5).getTime(), long = { pos: { lat: -45.30712, lon: -173.26321 }, temps: new Date(2026, 11, 29, 23, 59).getTime(), precision: 1234 };
const recu = (texte: string, temps: number) => ({ id: String(temps), fil: 'c:ab', de: 'Alex', texte, temps, etat: 'entrant', lu: true }) as M;

it('chaque état tient dans un message, avec la position, et se relit', () => {
  for (const { id } of ETATS_MOI) { const t = texteEtat({ e: id, dit: t0 }, 24, long); expect(new TextEncoder().encode(t).length).toBeLessThanOrEqual(133); expect(lireEtat(t, t0 + 5 * h)).toEqual({ e: id, dit: t0, heures: 24 }); }
  expect(texteEtat({ e: 'malade', dit: t0 }, 3)).toBe('🤒 Malade, dit le 29 à 14 h 05. Nouvelles aux 3 h.');
});
it('date : mois passé, heures un peu différentes, et texte ordinaire', () => {
  const t = texteEtat({ e: 'ok', dit: t0 }, 3); expect(lireEtat(t, new Date(2027, 0, 2, 8).getTime())?.dit).toBe(t0); expect(lireEtat(t, t0 - 5 * 6e4)?.dit).toBe(t0 - 5 * 6e4);
  expect(lireEtat('OK, dit le 29 à midi', t0)).toBeNull(); expect(lireEtat('Je suis malade', t0)).toBeNull();
});
it('silence, arrêt et changements', () => {
  const l = [recu(texteEtat({ e: 'ok', dit: t0 }, 3), t0 + h)], n = dernierEtat(l, 'c:ab')!;
  expect(enRetard(n, t0 + 6 * h)).toBe(false); expect(enRetard(n, t0 + 8 * h)).toBe(true);
  expect(enRetard(dernierEtat([...l, recu(ARRET, t0 + 2 * h)], 'c:ab')!, t0 + 90 * h)).toBe(false); expect(dernierEtat(l, 'c:cd')).toBeNull();
  expect([aSignaler(null, 'ok'), aSignaler(null, 'aide'), aSignaler(n, 'ok'), aSignaler(n, 'malade')]).toEqual([false, true, false, true]);
});
it('un changement part tout de suite, même sans GPS, et la position suit quand elle est là', async () => {
  const c = { cle: 'ab'.repeat(32), nom: 'Alex', type: 1, pos: null, vu: 0, brut: new Uint8Array() }, textes: string[] = [];
  const r = { statut: 'connecte', contacts: [c], messages: [] as M[], connecter: vi.fn(), renvoyer: vi.fn(), async envoyer(fil: string, texte: string) { textes.push(texte); return { id: '1', fil, texte, etat: 'recu-par' }; } };
  let gps = false; const x = creerPosition(r as never, async () => { if (!gps) throw new Error(); return { ...long, precision: 8 }; }, 20);
  await x.dire('ok'); expect(textes).toEqual([]);
  await x.demarrer({ a: [{ cle: c.cle, nom: 'Alex' }], heures: 3, fin: 0, quoi: 'deux' }); expect(textes[0]).toMatch(/^🙂 OK, dit le .*aux 3 h\.$/);
  gps = true; await x.dire('aide'); expect(textes[1]).toMatch(/^🆘 Besoin d’aide.*Position auto : -45/); expect(positionsRecues([recu(textes[1], 5)].map((m) => ({ ...m, fil: 'c:' + c.cle.slice(0, 12) })), c)?.pos.lat).toBe(-45.30712);
  await x.arreter(); expect(textes[2]).toBe(ARRET);
});
it('état changé pendant un envoi : le nouveau repart', async () => {
  const c = { cle: 'ab'.repeat(32), nom: 'Alex', type: 1, pos: null, vu: 0, brut: new Uint8Array() }, textes: string[] = []; let x: ReturnType<typeof creerPosition>;
  const r = { statut: 'connecte', contacts: [c], messages: [], async envoyer(_: string, t: string) { textes.push(t); if (textes.length === 1) { await new Promise((f) => setTimeout(f, 5)); void x.dire('blesse'); } return { id: '1', etat: 'recu-par' }; } };
  x = creerPosition(r as never, async () => { throw new Error(); }, 20); await x.dire('ok'); await x.demarrer({ a: [{ cle: c.cle, nom: 'Alex' }], heures: 3, fin: 0, quoi: 'etat' });
  expect(textes.map((t) => t.slice(3, 9))).toEqual(['OK, di', 'Blessé']);
});
