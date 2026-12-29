import { expect, it, vi } from 'vitest';
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }); vi.stubGlobal('window', new EventTarget());
import { active, aRepondre, enRetardRetour, intentions, lireIntention, texteEta, texteIntention, texteQuestion, texteSuite, type Intention } from '../src/lib/intention';
import { dangers, estDanger, lireDanger, texteDanger, texteFini } from '../src/lib/danger';
import { choixEta, dureeRetour, finBatterie, limiteTour, minutesVers, vitesseReelle } from '../src/lib/mission';
import type { PointTrace } from '../src/lib/trace';
import type { Message } from '../src/lib/radio';
const { positionsRecues } = await import('../src/lib/position');
const MIN = 6e4, H = 36e5, le = (h: number, m = 0, j = 30) => new Date(2026, 11, j, h, m).getTime();
const i: Intention = { id: 'a3k', m: 'fouiller', nom: 'École', pos: { lat: 45.31234, lon: -73.26123 }, debut: le(17), fin: null, retour: le(21) };
let k = 0; const msg = (texte: string, temps: number, etat = 'entrant', fil = 'c:ab') => ({ id: String(k++), fil, de: etat === 'entrant' ? 'Alex' : 'moi', texte, temps, etat, lu: true }) as Message;
const octets = (t: string) => new TextEncoder().encode(t).length;

it('question et ETA se lisent à l’œil, et l’heure voyage avec', () => {
  const q = texteQuestion(i, 483, le(17, 10)), e = texteEta(i, 10, le(17, 15)), p = texteEta(i, 0, le(0, 2));
  expect([q, e, p]).toEqual(['🎯 ETA? À 480 m du but à 17 h 10 : Fouiller École #a3k', '🎯 ETA 10 min, à 17 h 25 : Fouiller École #a3k', '🎯 Sur place à 0 h 02 : Fouiller École #a3k']);
  expect(lireIntention(q, le(17, 11))).toEqual({ type: 'route', quoi: 'question', id: 'a3k', quand: le(17, 10), metres: 480 });
  // Arrivée 40 minutes plus tard, l'ETA dit encore 17 h 25; reçue la veille de minuit, elle tombe le bon jour.
  expect(lireIntention(e, le(17, 55))).toMatchObject({ quoi: 'eta', quand: le(17, 25) }); expect(lireIntention(p, le(23, 59, 29))).toMatchObject({ quoi: 'place', quand: le(0, 2) });
  expect(lireIntention(texteQuestion(i, null, le(17)), le(17))).toMatchObject({ quoi: 'question', metres: null, quand: le(17) }); expect(lireIntention('🎯 ETA 10 min, à 27 h : x #a3k', le(17))).toBeNull();
  const long = { ...i, m: 'surveiller' as const, nom: '🏚️'.repeat(15) }; for (const t of [texteQuestion(long, 9e9), texteEta(long, 30), texteSuite('J’annule, je rentre', long)]) expect(octets(t)).toBeLessThanOrEqual(133);
});
it('ma mission : je demande, chacun répond, sans se mélanger', () => {
  const l = [msg(texteIntention(i), le(14), 'recu-par', 'c:ab'), msg(texteIntention(i), le(14), 'recu-par', 'c:cd'), msg(texteQuestion(i, 500, le(17, 10)), le(17, 10), 'recu-par', 'c:ab'), msg(texteEta(i, 15, le(17, 11)), le(17, 12), 'entrant', 'c:ab')];
  let [v] = intentions(l); expect(v.route['c:ab']).toMatchObject({ sienne: { quand: le(17, 26), place: false }, demandee: { metres: 500 }, recue: null }); expect(v.route['c:cd']).toBeUndefined(); expect(aRepondre(v, le(17, 15))).toEqual([]);
  l.push(msg(texteQuestion(i, 900, le(17, 14)), le(17, 14), 'entrant', 'c:cd')); [v] = intentions(l); expect(aRepondre(v, le(17, 15)).map((x) => x.fil)).toEqual(['c:cd']);
  l.push(msg(texteEta(i, 0, le(17, 16)), le(17, 16), 'recu-par', 'c:cd')); [v] = intentions(l); expect(aRepondre(v, le(17, 17))).toEqual([]);
  l.push(msg(texteEta(i, 5, le(17, 20)), le(17, 20), 'entrant', 'c:zz')); expect(intentions(l)[0].route['c:zz']).toBeUndefined();
});
it('la mission d’Alex : sa question m’attend, puis je ne viens plus', () => {
  const l = [msg(texteIntention(i), le(14)), msg(texteSuite('Je viens', i, le(17)), le(14, 5), 'recu-par'), msg(texteQuestion(i, 500, le(17, 10)), le(17, 10))]; let [v] = intentions(l);
  expect(v.moi).toBe(false); expect(aRepondre(v, le(17, 12))).toHaveLength(1); expect(aRepondre(v, le(19, 30))).toHaveLength(0);
  l.push(msg(texteSuite('Je ne viens pas', i), le(17, 13), 'recu-par')); [v] = intentions(l); expect(aRepondre(v, le(17, 14))).toHaveLength(0);
});
it('« J’annule, je rentre » n’éteint pas l’alarme du retour', () => {
  const l = [msg(texteIntention(i), le(14)), msg(texteSuite('J’annule, je rentre', i), le(18))]; let [v] = intentions(l);
  expect(v).toMatchObject({ rentre: le(18), suite: null }); expect(active(v, le(20))).toBe(true); expect(enRetardRetour(v, le(22, 5))).toBe(true);
  l.push(msg(texteSuite('De retour', i), le(20))); [v] = intentions(l); expect(v.suite).toBe('De retour');
});
it('danger : posé, fini, et jamais pris pour la position de la personne', () => {
  const d = { id: 'b4m', quoi: 'Pont effondré, côté nord', pos: { lat: 45.31234, lon: -73.26123 }, vu: le(17, 10) }, t = texteDanger(d);
  expect(t).toBe('⚠️ Danger : Pont effondré, côté nord, 45.31234, -73.26123, vu le 30 à 17 h 10 #b4m'); expect(lireDanger(t, le(18))).toEqual(d); expect(octets(texteDanger({ ...d, quoi: 'é'.repeat(90) }))).toBeLessThanOrEqual(133);
  expect(estDanger('⚠️ Dangereux')).toBe(true); expect(lireDanger('⚠️ Danger partout', le(18))).toBeNull();
  const l = [msg(t, le(18)), msg(texteDanger(d), le(18), 'recu-par', 'c:cd')]; expect(dangers(l, le(19)).map((x) => [x.cle, x.de, x.fini, x.envois.length])).toEqual([['c:ab|b4m', 'Alex', false, 0], ['moi|b4m', '', false, 1]]);
  l.push(msg(texteFini(d), le(20))); expect(dangers(l, le(21)).map((x) => x.fini)).toEqual([true, false]); expect(dangers(l, le(17) + 8 * 24 * H)).toHaveLength(0);
  expect(positionsRecues([msg(t, le(18))], { cle: 'ab', nom: 'Alex', type: 1 } as never)).toBeNull();
});
it('heure limite : la première des trois raisons', () => {
  const o = { depart: le(14), noir: le(17), retour: le(21), batterie: null, duree: null };
  expect(limiteTour(o)).toEqual({ cause: 'noirceur', fin: le(17), h: le(15, 15) }); expect(limiteTour({ ...o, retour: le(15) })).toMatchObject({ cause: 'retour', h: le(14, 30) }); expect(limiteTour({ ...o, batterie: le(15, 30) })).toMatchObject({ cause: 'batterie', h: le(14, 45) });
  // Rendu : seulement le chemin du retour, plus un cinquième. Parti le soir : la noirceur ne compte plus.
  expect(limiteTour({ ...o, duree: 50 * MIN })).toMatchObject({ cause: 'noirceur', h: le(15, 30) }); expect(limiteTour({ ...o, depart: le(18) })).toMatchObject({ cause: 'retour', h: le(19, 30) }); expect(limiteTour({ ...o, noir: null, retour: null })).toBeNull();
});
it('batterie et durée du retour', () => {
  expect(finBatterie({ t: le(14), niveau: 0.8 }, { t: le(15), niveau: 0.7 })).toBeCloseTo(le(20, 30), -3); expect(finBatterie({ t: le(14), niveau: 0.8 }, { t: le(14, 10), niveau: 0.7 })).toBeNull(); expect(finBatterie({ t: le(14), niveau: 0.8 }, { t: le(16), niveau: 0.9 })).toBeNull();
  // Un kilomètre en 15 minutes, puis une heure d'arrêt : le retour prend 15 minutes, pas 1 h 15.
  const l: PointTrace[] = Array.from({ length: 11 }, (_, n) => [le(14) + n * 90_000, 45 + (n * 100) / 111195, -73]); l.push([l[10][0] + H, l[10][1] + 10 / 111195, -73]);
  expect(dureeRetour(l, 1010)! / MIN).toBeCloseTo(15.4, 0); expect(dureeRetour(l.slice(0, 1), 0)).toBeNull();
  expect(minutesVers(500, 4)).toBe(10); expect(minutesVers(3000, 15)).toBe(16); expect(minutesVers(3000, 50)).toBe(5); expect(choixEta(12, [5, 10, 15, 30])).toBe(15); expect(choixEta(90, [5, 10, 15, 30])).toBe(30);
});
it('la vraie vitesse remplace la vitesse prévue, sans les arrêts', () => {
  const t = (m: number, metres: number) => [m * 6e4, 45.5 + metres / 111195, -73.5] as [number, number, number], marche = Array.from({ length: 21 }, (_, i) => t(i, i * 90));
  expect(vitesseReelle(marche, 'pied')).toBeCloseTo(5.4, 1); expect(vitesseReelle([...marche, t(80, 1800), t(90, 2700)], 'pied')).toBeGreaterThan(4.5); expect(vitesseReelle(marche.slice(0, 3), 'pied')).toBeNull();
  expect(vitesseReelle(Array.from({ length: 31 }, (_, i) => t(i, i * 1000)), 'auto')).toBeCloseTo(60, 0);
});
