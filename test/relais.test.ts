import 'fake-indexeddb/auto';
import { beforeAll, expect, test, vi } from 'vitest';
import { Radio } from '../src/lib/radio';
import { doitDemander, force, relais } from '../src/lib/relais';
import { FauxCompanion } from './faux-companion';
beforeAll(() => { if (!globalThis.localStorage) { const m = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) }); } });
const branche = async (c: FauxCompanion) => { const r = new Radio({ choisir: async () => ({ id: 'x', nom: 'x' }), creer: () => c.lien() } as never, 300, 50); await r.jumeler(); return r; };
test('les relais répondent à ma demande, pas à celle d’un autre', async () => {
  const c = new FauxCompanion(); c.relais = [[3, -6.25, 4], [5, 8, 9.5]]; const r = await branche(c);
  expect(await r.relaisAutour(40)).toEqual([{ cle: '03'.repeat(8), va: -6.25, vient: 4 }, { cle: '05'.repeat(8), va: 8, vient: 9.5 }]);
  c.relais = []; expect(await r.relaisAutour(40)).toEqual([]); c.relais = null; await expect(r.relaisAutour(40)).rejects.toThrow('refus');
  expect(c.maxEnVol).toBe(1); await r.deconnecter(); await expect(r.relaisAutour(1)).rejects.toThrow();
});
test('réécrire garde le même message, avec le nouveau texte', async () => {
  const c = new FauxCompanion(), r = await branche(c), m = await r.envoyer('c:020202020202', 'un'), n = r.messages.length; await r.reecrire(m.id, 'deux');
  expect(r.messages).toHaveLength(n); expect(r.messages.find((x) => x.id === m.id)).toMatchObject({ texte: 'deux', temps: m.temps, etat: 'recu-par' }); expect(c.textes).toEqual(['un', 'deux']); await r.deconnecter();
});
test('un endroit muet puis entendu devient bon, et le plus fort reste', () => {
  const p = { lat: 46.8, lon: -71.2 }; relais.effacer(); relais.noter(p, []); expect(force(relais.mesures[0])).toBe('rien');
  relais.noter({ lat: 46.8003, lon: -71.2002 }, [{ cle: 'aa', va: -8, vient: 5 }]); expect(relais.mesures).toHaveLength(1); expect(force(relais.mesures[0])).toBe('faible');
  relais.noter(p, [{ cle: 'aa', va: 3, vient: 5 }]); relais.noter(p, [{ cle: 'aa', va: -9, vient: 1 }]); expect(force(relais.mesures[0])).toBe('bon'); expect(relais.mesures[0].n).toBe(4);
  relais.noter({ lat: 46.9, lon: -71.2 }, [{ cle: 'aa', va: 1, vient: 1 }]); const [x] = relais.liste(() => p); expect(x.places).toBe(2); expect(x.loin! / 1000).toBeCloseTo(11.1, 0);
});
test('au plus une demande par minute, et seulement si on a bougé', () => {
  const p = { lat: 46.8, lon: -71.2 }, q = { lat: 46.803, lon: -71.2 }, t = 1e9;
  expect(doitDemander(null, p, t)).toBe(true); expect(doitDemander({ t, pos: p }, q, t + 30_000)).toBe(false); expect(doitDemander({ t, pos: p }, q, t + 60_000)).toBe(true); expect(doitDemander({ t, pos: p }, p, t + 600_000)).toBe(false);
});
