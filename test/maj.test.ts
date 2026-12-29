import { beforeEach, expect, test, vi } from 'vitest';
const n = vi.hoisted(() => ({ verifier: vi.fn(), preparer: vi.fn(), installer: vi.fn(), auRepos: vi.fn(), suivi: null as null | ((a: { pct: number }) => void) }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true }, registerPlugin: () => ({ ...n, addListener: async (_: string, f: (a: { pct: number }) => void) => { n.suivi = f; return { remove: async () => {} }; } }) }));
const m = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) });
vi.stubGlobal('navigator', { onLine: true });
const V = { offerte: true, actuelle: '0.24', nom: '0.25', mo: 51, silencieux: true, mesure: true, itinerance: false, prete: false };
let maj: typeof import('../src/lib/maj').maj;
beforeEach(async () => { m.clear(); vi.clearAllMocks(); vi.resetModules(); n.verifier.mockResolvedValue({ ...V }); n.preparer.mockResolvedValue(undefined); maj = (await import('../src/lib/maj')).maj; });

test('sur les données : téléchargée sans rien toucher, avance montrée, installée en quittant', async () => {
  const vus: (number | null)[] = []; maj.surChangement = () => { vus.push(maj.pct); };
  n.preparer.mockImplementation(async () => { n.suivi!({ pct: 40 }); });
  await maj.verifier(); expect(vus).toContain(40); expect(maj.prete).toBe(true); expect(maj.pct).toBe(null); expect(n.installer).not.toHaveBeenCalled();
  maj.quitter(); expect(n.auRepos).toHaveBeenCalledOnce();
});
test('déjà téléchargée : pas une deuxième fois', async () => { n.verifier.mockResolvedValue({ ...V, prete: true }); await maj.verifier(); expect(n.preparer).not.toHaveBeenCalled(); expect(maj.prete).toBe(true); });
test('attend en itinérance et pendant une panne sur données, pas en Wi-Fi', async () => {
  n.verifier.mockResolvedValue({ ...V, itinerance: true }); await maj.verifier(); expect(n.preparer).not.toHaveBeenCalled(); expect(maj.attend).toMatch(/itinérance/);
  maj.menager = () => true; n.verifier.mockResolvedValue({ ...V }); await maj.verifier(); expect(n.preparer).not.toHaveBeenCalled(); expect(maj.attend).toMatch(/Panne/);
  n.verifier.mockResolvedValue({ ...V, mesure: false }); await maj.verifier(); expect(n.preparer).toHaveBeenCalledOnce(); expect(maj.attend).toBe('');
});
test('coupure : dite, puis reprise à l’ouverture suivante', async () => {
  n.preparer.mockRejectedValueOnce(new Error('Pas de réseau')); await maj.verifier(); expect(maj.erreur).toBe('Pas de réseau'); expect(maj.prete).toBe(false);
  await maj.verifier(); expect(maj.erreur).toBe(''); expect(maj.prete).toBe(true);
});
test('sans installation silencieuse : téléchargée, mais rien en quittant', async () => { n.verifier.mockResolvedValue({ ...V, silencieux: false }); await maj.verifier(); expect(maj.prete).toBe(true); maj.quitter(); expect(n.auRepos).not.toHaveBeenCalled(); });
