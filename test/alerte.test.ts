import { expect, test, vi } from 'vitest';
import { alertes, aRenvoyer, aRepondreAlerte, confirmee, lireAlerte, MAUX, texteFin, textePlan, texteRep, texteSos, type Rep } from '../src/lib/alerte';
import { lireEtat } from '../src/lib/etat';
import { lireIntention } from '../src/lib/intention';
import { estAppel } from '../src/lib/appel';
import { estDanger } from '../src/lib/danger';
import type { Message } from '../src/lib/radio';

vi.stubGlobal('window', { addEventListener: () => {} }); vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { positionsRecues } = await import('../src/lib/position');
const t0 = new Date(2027, 0, 1, 14, 5).getTime(), MIN = 6e4, P = { lat: 45.5, lon: -73.56789 }, A = 'c:020202020202', B = 'c:030303030303';
let n = 0;
const msg = (texte: string, temps: number, fil = A, etat: Message['etat'] = 'entrant', plus: Partial<Message> = {}): Message => ({ id: `m${n++}`, fil, de: etat === 'entrant' ? 'Alex' : 'moi', texte, temps, etat, lu: true, ...plus });
const oct = (t: string) => new TextEncoder().encode(t).length;
const sos = { id: 'a3k', quoi: 'blessé', pos: P, releve: t0 }, part = { id: 'b4m', n: 2, quoi: 'École du village', pos: P };

test('chaque texte tient dans un message et se relit', () => {
  for (const q of MAUX) for (const pos of [P, { lat: -45.12345, lon: -173.12345 }, null]) { const t = texteSos({ ...sos, quoi: q, pos }); expect(oct(t)).toBeLessThanOrEqual(133); expect(lireAlerte(t, t0 + MIN)).toEqual({ t: 'sos', id: 'a3k', quoi: q, pos, releve: pos ? t0 : 0 }); }
  for (const q of ['École du village', '', 'Chez grand-maman, 12 rue du Lac. Entrée en arrière, la clé est chez le voisin d’en face #2', '🏠'.repeat(40)]) for (const pos of [P, null]) { const t = textePlan({ ...part, quoi: q, pos }); expect(oct(t)).toBeLessThanOrEqual(133); expect(lireAlerte(t, t0)).toMatchObject({ t: 'plan', n: 2, id: 'b4m', pos }); }
  for (const r of ['vais', 'pas', 'la', 'arrive', '911', 'vu'] as Rep[]) expect(lireAlerte(texteRep({ ...part, sorte: 'plan' }, r), t0)).toEqual({ t: 'rep', id: 'b4m', r });
  for (const s of ['plan', 'sos'] as const) expect(lireAlerte(texteFin({ ...part, sorte: s }), t0)).toEqual({ t: 'fin', id: 'b4m' });
});
test('aucun autre message de l’app n’est pris pour une alerte, ni l’inverse', () => {
  for (const t of ['🆘 Besoin d’aide, dit le 1 à 14 h 05. Nouvelles aux 3 h.', '📣 Appel de 14 h 05 : comment vas-tu? #a3k', '⚠️ Danger fini : Feu #a3k', '👍', '📍 On part bientôt', 'vu']) expect(lireAlerte(t, t0)).toBeNull();
  for (const t of [texteSos(sos), textePlan(part), texteRep({ ...part, sorte: 'sos' }, 'arrive')]) { expect(lireEtat(t, t0)).toBeNull(); expect(lireIntention(t, t0)).toBeNull(); expect(estAppel(t) || estDanger(t)).toBe(false); }
});
test('détresse : se répète de moins en moins, puis s’arrête à la première réponse', () => {
  const m = [msg(texteSos(sos), t0, A, 'recu-par'), msg(texteSos(sos), t0, B, 'echec')], a = () => alertes(m, t0 + MIN)[0];
  expect(aRenvoyer(a(), t0 + MIN)).toEqual([B]);
  expect(aRenvoyer(a(), t0 + 3 * MIN)).toEqual([A, B]);
  m[0] = { ...m[0], essai: t0 + 30 * MIN }; expect(aRenvoyer(alertes(m, t0 + 34 * MIN)[0], t0 + 34 * MIN)).toEqual([B]); expect(aRenvoyer(alertes(m, t0 + 35 * MIN)[0], t0 + 35 * MIN)).toContain(A);
  m.push(msg('👍 Vu, j’arrive #a3k', t0 + 36 * MIN, B)); const f = alertes(m, t0 + 40 * MIN)[0]; expect(confirmee(f)).toBe(true); expect(aRenvoyer(f, t0 + 60 * MIN)).toEqual([]); expect(f.envois.find((e) => e.fil === B)!.reponse!.r).toBe('arrive');
});
test('une réponse d’ailleurs ou d’un autre numéro ne confirme rien', () => {
  const m = [msg(texteSos(sos), t0, A, 'recu-par'), msg('👍 Vu #zzz', t0 + MIN), msg('👍 Vu #a3k', t0 + MIN, B), msg('Vue sur le lac', t0 + MIN), msg('👍 Vu #a3k', t0 + MIN, 'k:0')];
  expect(confirmee(alertes(m, t0 + 2 * MIN)[0])).toBe(false);
  for (const t of ['vu', 'Ok vu!', 'VU, j’appelle', 'je t’ai vu', '👍 vu']) expect(confirmee(alertes([...m, msg(t, t0 + 2 * MIN)], t0 + 3 * MIN)[0]), t).toBe(true);
  expect(confirmee(alertes([msg('vu', t0 - MIN), ...m], t0 + 2 * MIN)[0])).toBe(false);
});
test('départ : seulement à qui n’a pas répondu, deux heures au plus', () => {
  const m = [msg(textePlan(part), t0, A, 'recu-par'), msg(textePlan(part), t0, B, 'sans-reponse'), msg('✅ J’y vais : point 2 #b4m', t0 + MIN)];
  const a = alertes(m, t0 + 20 * MIN)[0]; expect(aRenvoyer(a, t0 + 20 * MIN)).toEqual([B]); expect(aRenvoyer(a, t0 + 121 * MIN)).toEqual([]);
  m.push(msg(texteFin({ ...part, sorte: 'plan' }), t0 + 2 * MIN, B, 'recu-par')); expect(aRenvoyer(alertes(m, t0 + 20 * MIN)[0], t0 + 20 * MIN)).toEqual([]);
});
test('reçue trois fois, elle demande une seule réponse, avec la position la plus fraîche', () => {
  const Q = { lat: 45.6, lon: -73.6 }, m = [msg(texteSos(sos), t0), msg(texteSos({ ...sos, pos: null }), t0 + 3 * MIN), msg(texteSos({ ...sos, pos: Q, releve: t0 + 6 * MIN }), t0 + 6 * MIN)], a = aRepondreAlerte(alertes(m, t0 + 7 * MIN));
  expect(a).toHaveLength(1); expect(a[0]).toMatchObject({ pos: Q, releve: t0 + 6 * MIN, debut: t0, de: 'Alex' });
  expect(aRepondreAlerte(alertes([...m, msg('👍 Vu, j’appelle le 911 #a3k', t0 + 7 * MIN, A, 'recu-par')], t0 + 8 * MIN))).toHaveLength(0);
  expect(aRepondreAlerte(alertes([...m, msg('✔️ Détresse finie #a3k', t0 + 7 * MIN)], t0 + 8 * MIN))).toHaveLength(0);
});
test('le point de rencontre n’est pas pris pour la position de la personne, la détresse oui', () => {
  const c = { cle: '02'.repeat(32), nom: 'Alex', type: 1, pos: null, vu: 0, brut: new Uint8Array() };
  expect(positionsRecues([msg(textePlan(part), t0)], c)).toBeNull(); expect(positionsRecues([msg(texteSos(sos), t0)], c)).toMatchObject({ pos: P });
});
