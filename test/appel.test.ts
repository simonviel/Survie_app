import { beforeEach, expect, it, vi } from 'vitest';
const garde = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => garde.get(k) ?? null, setItem: (k: string, v: string) => garde.set(k, v), removeItem: (k: string) => garde.delete(k) }); vi.stubGlobal('window', new EventTarget());
const { appels, aRepondreAppel, texteAppel, texteReponse } = await import('../src/lib/appel');
const { dernierEtat, enRetard, lireEtat, texteEtat } = await import('../src/lib/etat');
const { refus, signal } = await import('../src/lib/signal');
import type { Message } from '../src/lib/radio';
const le = (h: number, m = 0) => new Date(2026, 11, 29, h, m).getTime(), P = { pos: { lat: 45.51234, lon: -73.51234 }, temps: le(14) };
let k = 0; const msg = (texte: string, temps: number, etat = 'entrant', fil = 'c:ab') => ({ id: String(k++), fil, de: etat === 'entrant' ? 'Alex' : 'moi', texte, temps, etat, lu: true }) as Message;
beforeEach(() => garde.clear());

it('l’appel : chacun répond, le silence reste un silence', () => {
  expect(texteAppel('a3k', le(14, 5))).toBe('📣 Appel de 14 h 05 : comment vas-tu? #a3k'); expect(texteReponse('a3k', 'ok', null, le(14, 12))).toBe('🙂 OK, dit le 29 à 14 h 12, en réponse à l’appel #a3k');
  for (const e of ['ok', 'malade', 'blesse', 'aide'] as const) { const t = texteReponse('a3k', e, P, le(14, 12)); expect(new TextEncoder().encode(t).length).toBeLessThanOrEqual(133); expect(t).toContain('Position auto : 45.51234'); expect(lireEtat(t, le(14, 13))).toMatchObject({ e, dit: le(14, 12), heures: 0 }); }
  const l = [msg(texteAppel('a3k', le(14, 5)), le(14, 5), 'recu-par', 'c:ab'), msg(texteAppel('a3k', le(14, 5)), le(14, 5), 'sans-reponse', 'c:cd'), msg(texteReponse('a3k', 'blesse', null, le(14, 12)), le(14, 12))];
  let [a] = appels(l); expect(a.gens.map((g) => [g.fil, g.etat, g.reponse?.e])).toEqual([['c:ab', 'recu-par', 'blesse'], ['c:cd', 'sans-reponse', undefined]]);
  // Relancé après la réponse, il la garde. Une autre personne ne répond pas à sa place.
  l[0].temps = le(14, 30); l.push(msg(texteReponse('a3k', 'ok', null, le(14, 31)), le(14, 31), 'entrant', 'c:zz')); [a] = appels(l); expect(a.gens.find((g) => g.fil === 'c:ab')!.reponse!.e).toBe('blesse'); expect(a.gens).toHaveLength(2);
});
it('l’appel d’un autre m’attend jusqu’à ma réponse, douze heures au plus', () => {
  const l = [msg(texteAppel('a3k', le(8)), le(8)), msg(texteAppel('b4m', le(9)), le(9))]; expect(aRepondreAppel(appels(l), le(10)).map((a) => a.id)).toEqual(['b4m']); expect(aRepondreAppel(appels(l), le(22))).toHaveLength(0);
  l.push(msg(texteReponse('b4m', 'ok', null, le(10)), le(10), 'recu-par')); expect(aRepondreAppel(appels(l), le(10, 5))).toHaveLength(0);
});
it('une réponse met l’état à jour sans promettre des nouvelles régulières', () => {
  const l = [msg(texteReponse('a3k', 'malade', null, le(8)), le(8))]; expect(enRetard(dernierEtat(l, 'c:ab')!, le(23))).toBe(false);
  expect(dernierEtat([msg(texteEtat({ e: 'ok', dit: le(7) }, 3), le(7)), ...l], 'c:ab')).toMatchObject({ e: 'malade', heures: 3 });
});
it('signal : les deux mots, sans égard aux accents ni à l’ordre', async () => {
  expect(await signal.lire('le Géranium et le Tracteur')).toBeNull(); await signal.regler('géranium', 'Tracteur');
  expect(await signal.lire('Le TRACTEUR est à côté du geranium.')).toBe('alerte'); expect(await signal.lire('Exercice : géranium, tracteur')).toBe('exercice');
  expect(await signal.lire('Le tracteur est là')).toBeNull(); expect(await signal.lire('geraniums et tracteurs')).toBeNull();
  // Rien de lisible sur le cell.
  expect([...garde.values()].join().toLowerCase()).not.toMatch(/g[eé]ranium|tracteur/); signal.effacer(); expect(await signal.lire('géranium tracteur')).toBeNull();
});
it('signal : mots refusés', () => {
  expect(refus('géranium', 'tracteur', ['On part demain'])).toBeNull(); expect(refus('géranium', 'tracteur', ['Le TRACTEUR est brisé'])).toMatch(/déjà dans tes messages/);
  for (const [a, b] of [['lit', 'tracteur'], ['géranium', 'geranium'], ['cannelle', 'tracteur'], ['deux mots', 'tracteur'], ['', 'tracteur']]) expect(refus(a, b, [])).not.toBeNull();
});
