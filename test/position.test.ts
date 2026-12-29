import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
const memoire = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => memoire.set(k, v) });
vi.stubGlobal('window', new EventTarget());
const { creerPosition, positionsRecues } = await import('../src/lib/position');
const { extrairePosition, textePositionAuto } = await import('../src/lib/geo');
const { octets, MAX_OCTETS_MSG } = await import('../src/lib/radio');
type M = import('../src/lib/radio').Message;
beforeEach(() => memoire.clear());

const contact = { cle: 'ab'.repeat(32), nom: 'Alex', type: 1, pos: null, vu: 0, brut: new Uint8Array() };
const fausse = (etats: string[], statut = 'connecte') => {
  const r = { statut, contacts: [contact], messages: [] as M[], textes: [] as string[], connecter: vi.fn(async () => {}),
    async envoyer(fil: string, texte: string) { r.textes.push(texte); const m = { id: String(r.messages.length), fil, texte, etat: etats.shift() } as M; r.messages.push(m); return m; },
    async renvoyer(id: string) { r.messages.find((m) => m.id === id)!.etat = etats.shift() as M['etat']; } };
  return r;
};
const ici = async () => ({ pos: { lat: 45.30712, lon: -73.26321 }, precision: 12, temps: new Date(2026, 11, 28, 20, 5).getTime() });
const regler = (heures = 3, fin = 0) => ({ a: [{ cle: contact.cle, nom: 'Alex' }], heures, fin });

it('le texte tient dans un message, se lit sans l’app et se relit', () => {
  const t = textePositionAuto({ lat: -45.30712, lon: -173.26321 }, new Date(2026, 0, 1, 23, 59).getTime(), 1234);
  expect(t).toBe('Position auto : -45.30712, -173.26321 à 23 h 59 (±1234 m)');
  expect(octets(t)).toBeLessThan(MAX_OCTETS_MSG);
  expect(extrairePosition(t)).toEqual({ lat: -45.30712, lon: -173.26321 });
});

it('envoie au départ, puis seulement à l’heure dite, et réessaie une fois sans réponse', async () => {
  const r = fausse(['sans-reponse', 'recu-par', 'recu-par']), x = creerPosition(r as never, ici, 20);
  await x.demarrer(regler());
  expect(r.textes).toEqual(['Position auto : 45.30712, -73.26321 à 20 h 05 (±12 m)']);
  expect(x.resultats[contact.cle].etat).toBe('recu');
  await x.verifier(Date.now() + 2 * 3600e3); expect(r.textes).toHaveLength(1);
  await x.verifier(Date.now() + 3 * 3600e3); expect(r.textes).toHaveLength(2);
});

it('dit pourquoi rien n’est parti', async () => {
  const x = creerPosition(fausse([], 'absent') as never, ici, 20); await x.demarrer(regler());
  expect(x.resultats[contact.cle]).toMatchObject({ etat: 'rate', raison: 'radio hors de portée' });
  const y = creerPosition(fausse([]) as never, async () => { throw new Error(); }, 20); await y.demarrer(regler());
  expect(y.resultats[contact.cle]).toMatchObject({ etat: 'rate', raison: 'pas de signal GPS' });
});

it('réessaie après 30 minutes, seulement ce qui n’est pas parti', async () => {
  const r = fausse(['recu-par', 'recu-par'], 'absent'), x = creerPosition(r as never, ici, 20); await x.demarrer(regler(24));
  r.statut = 'connecte'; const t = Date.now();
  await x.verifier(t + 10 * 60_000); expect(r.textes).toHaveLength(0);
  await x.verifier(t + 31 * 60_000); expect(r.textes).toHaveLength(1);
  await x.verifier(t + 70 * 60_000); expect(r.textes).toHaveLength(1);
});

it('s’arrête à la fin prévue, sans envoyer', async () => {
  const r = fausse(['recu-par']), x = creerPosition(r as never, ici, 20); await x.demarrer(regler(1, Date.now() + 2 * 3600e3));
  await x.verifier(Date.now() + 5 * 3600e3);
  expect(r.textes).toHaveLength(1); expect(x.reglage).toBeNull(); expect(memoire.get('survie.positionAuto')).toBe('null');
});

it('prend la position la plus récente entre l’annonce de la radio et les messages', () => {
  const c = { ...contact, pos: { lat: 45, lon: -73 }, vu: 500 }, m = (temps: number, texte: string, etat = 'entrant') => ({ id: texte, fil: 'c:' + c.cle.slice(0, 12), de: 'Alex', texte, temps, etat, lu: true }) as M;
  expect(positionsRecues([m(400, 'Ma position : 46.00000, -74.00000')], c)?.pos.lat).toBe(45);
  expect(positionsRecues([m(600, 'Position auto : 46.00000, -74.00000 à 8 h 00'), m(700, 'Ok'), m(800, 'Ma position : 47.00000, -74.00000', 'recu-par')], c)).toEqual({ pos: { lat: 46, lon: -74 }, temps: 600 });
});
