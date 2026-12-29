import { expect, it, vi } from 'vitest';
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }); vi.stubGlobal('window', new EventTarget());
import { active, arrivee, viennent, enRetardRetour, intentions, lireIntention, texteIntention, texteSuite, type Intention } from '../src/lib/intention';
import { MISSIONS } from '../src/content/missions';
const { positionsRecues } = await import('../src/lib/position');
import type { Message } from '../src/lib/radio';
const H = 36e5, t0 = new Date(2026, 11, 29, 14, 5).getTime(), le = (j: number, h: number, m = 0) => new Date(2026, 11, j, h, m).getTime();
const i: Intention = { id: 'a3k', m: 'fouiller', nom: 'École', pos: { lat: 45.31234, lon: -73.26123 }, debut: le(30, 17), fin: le(30, 19), retour: le(30, 21, 30) };
let k = 0; const msg = (texte: string, temps: number, etat = 'entrant', fil = 'c:ab') => ({ id: String(k++), fil, de: etat === 'entrant' ? 'Alex' : 'moi', texte, temps, etat, lu: true }) as Message;

it('se lit à l’œil et se relit par l’app', () => {
  expect(texteIntention(i)).toBe('🎯 Fouiller : École, 45.31234, -73.26123, le 30 entre 17 h et 19 h, retour le 30 à 21 h 30 #a3k');
  expect(lireIntention(texteIntention(i), t0)).toEqual({ type: 'plan', ...i });
  const j = { ...i, nom: '', fin: null, retour: null }; expect(texteIntention(j)).toBe('🎯 Fouiller, 45.31234, -73.26123, le 30 à partir de 17 h #a3k'); expect(lireIntention(texteIntention(j), t0)).toEqual({ type: 'plan', ...j });
});
it('chaque mission tient dans un message, même avec un long nom', () => {
  for (const { id } of MISSIONS) {
    const x = { ...i, m: id, nom: 'Bâtiment désaffecté près de l’église, côté nord-ouest #3', pos: { lat: -45.31234, lon: -173.26123 }, debut: le(30, 17, 45), fin: le(31, 3, 15), retour: le(31, 21, 30) }, t = texteIntention(x), l = lireIntention(t, t0);
    expect(new TextEncoder().encode(t).length).toBeLessThanOrEqual(133); expect(l).toMatchObject({ type: 'plan', m: id, debut: x.debut, fin: x.fin, retour: x.retour }); expect((l as Intention).nom.length).toBeGreaterThan(10);
  }
});
it('mois suivant, jour impossible, texte ordinaire', () => {
  const x = { ...i, debut: new Date(2027, 0, 2, 23).getTime(), fin: new Date(2027, 0, 3, 1).getTime(), retour: null }; expect(lireIntention(texteIntention(x), t0)).toEqual({ type: 'plan', ...x });
  expect(lireIntention('🎯 Fouiller, 45.31234, -73.26123, le 45 à partir de 17 h #a3k', t0)).toBeNull(); expect(lireIntention('🎯 Fouiller, 95.31234, -73.26123, le 30 à partir de 17 h #a3k', t0)).toBeNull(); expect(lireIntention('🎯 Je vais fouiller', t0)).toBeNull();
});
it('reçue : modifiée, vue, puis revenue; une autre personne ne peut pas y toucher', () => {
  const l = [msg(texteIntention(i), t0), msg(texteSuite('De retour', i), t0 + 1, 'entrant', 'c:cd')]; let v = intentions(l);
  expect(v).toHaveLength(1); expect(v[0]).toMatchObject({ moi: false, de: 'Alex', suite: null, jaiVu: false });
  l.push(msg(texteSuite('Vu', i), t0 + 2, 'recu-par')); expect(intentions(l)[0].jaiVu).toBe(true);
  l.push(msg(texteIntention({ ...i, fin: null }), t0 + 3)); v = intentions(l); expect(v).toHaveLength(1); expect(v[0]).toMatchObject({ fin: null, jaiVu: false });
  l.push(msg(texteSuite('De retour', i), t0 + 4)); expect(intentions(l)[0].suite).toBe('De retour'); expect(active(intentions(l)[0], t0 + 5)).toBe(false);
});
it('la mienne : suivi par personne', () => {
  const l = [msg(texteIntention(i), t0, 'recu-par', 'c:ab'), msg(texteIntention(i), t0 + 1, 'sans-reponse', 'c:cd'), msg(texteSuite('Vu', i), t0 + 2, 'entrant', 'c:ab')], [v] = intentions(l);
  expect(v.moi).toBe(true); expect(v.envois.map((e) => [e.fil, e.etat, e.vu])).toEqual([['c:ab', 'recu-par', true], ['c:cd', 'sans-reponse', false]]);
  l.push(msg(texteSuite('Annulé', i), t0 + 3, 'echec', 'c:ab')); expect(intentions(l)[0]).toMatchObject({ suite: 'Annulé' }); expect(intentions(l)[0].envois.find((e) => e.fil === 'c:ab')!.etat).toBe('echec');
});
it('retirer une personne ne termine pas l’intention pour les autres', () => {
  const l = [msg(texteIntention(i), t0, 'recu-par', 'c:ab'), msg(texteIntention(i), t0, 'recu-par', 'c:cd'), msg(texteSuite('Annulé', i), t0 + 5, 'recu-par', 'c:cd'), msg(texteIntention({ ...i, m: 'occuper' }), t0 + 5, 'recu-par', 'c:ab')], [v] = intentions(l);
  expect(v).toMatchObject({ suite: null, m: 'occuper' }); expect(v.envois.map((e) => [e.fil, e.annule])).toEqual([['c:cd', true], ['c:ab', false]]);
});
it('se joindre : à une heure, ou non, et l’autre confirme', () => {
  const v1 = texteSuite('Je viens', i, le(30, 17, 30)); expect(v1).toBe('🎯 Je viens le 30 à 17 h 30 : Fouiller École #a3k'); expect(lireIntention('🎯 Je viens : Fouiller École #a3k', t0)).toBeNull();
  expect(new TextEncoder().encode(texteSuite('Je viens', { ...i, m: 'surveiller', nom: '🏚️'.repeat(15) }, le(30, 17, 30))).length).toBeLessThanOrEqual(133);
  const l = [msg(texteIntention(i), t0, 'recu-par'), msg(v1, t0 + 1)]; let [v] = intentions(l); expect(viennent(v).map((e) => e.reponse!.quand)).toEqual([le(30, 17, 30)]);
  l.push(msg(texteSuite('Je t’attends', i), t0 + 2, 'recu-par')); [v] = intentions(l); expect(v.envois[0]).toMatchObject({ attendu: true, etat: 'recu-par' });
  // Renvoyée telle quelle : la réponse tient. À une autre heure : elle ne vaut plus.
  l.push(msg(texteIntention(i), t0 + 3, 'recu-par')); [v] = intentions(l); expect(viennent(v)).toHaveLength(1); expect(v.envois[0].attendu).toBe(true);
  l.push(msg(texteIntention({ ...i, debut: le(30, 18) }), t0 + 4, 'recu-par')); [v] = intentions(l); expect(viennent(v)).toHaveLength(0); expect(v.envois[0].reponse!.perime).toBe(true);
  l.push(msg(texteSuite('Je ne viens pas', i), t0 + 5)); [v] = intentions(l); expect(v.envois[0].reponse).toMatchObject({ quand: null, perime: false });
});
it('un changement périme les réponses de tout le monde, pas seulement la première', () => {
  const b = texteIntention({ ...i, debut: le(30, 18) }), l = ['c:ab', 'c:cd'].flatMap((f, n) => [msg(texteIntention(i), t0 + n, 'recu-par', f), msg(texteSuite('Je viens', i, le(30, 17)), t0 + 9, 'entrant', f)]);
  expect(viennent(intentions(l)[0])).toHaveLength(2); expect(viennent(intentions([...l, msg(b, t0 + 20, 'recu-par', 'c:ab'), msg(b, t0 + 21, 'recu-par', 'c:cd')])[0])).toHaveLength(0);
});
it('ma réponse, vue de mon côté, et l’heure tombe le bon jour', () => {
  const l = [msg(texteIntention(i), t0), msg(texteSuite('Je viens', i, le(30, 17)), t0 + 1, 'recu-par')]; let [v] = intentions(l); expect(v).toMatchObject({ moi: false, jaiVu: true, attendu: false, reponse: { quand: le(30, 17), etat: 'recu-par' } });
  l.push(msg(texteSuite('Je t’attends', i), t0 + 2)); [v] = intentions(l); expect(v.attendu).toBe(true);
  l.push(msg(texteIntention({ ...i, m: 'occuper' }), t0 + 3)); [v] = intentions(l); expect(v).toMatchObject({ attendu: false, reponse: { perime: true } });
  expect(arrivee(le(30, 22), '01:15')).toBe(le(31, 1, 15)); expect(arrivee(le(30, 17), '08:00')).toBe(le(30, 8)); expect(arrivee(le(30, 1), '23:30')).toBe(le(29, 23, 30));
});
it('retard, durée de vie, et jamais pris pour la position de la personne', () => {
  const l = [msg(texteIntention(i), t0)], [v] = intentions(l);
  expect(enRetardRetour(v, i.retour! + H / 2)).toBe(false); expect(enRetardRetour(v, i.retour! + 2 * H)).toBe(true); expect(active(v, i.retour! + 48 * H)).toBe(true); expect(active(v, i.retour! + 80 * H)).toBe(false);
  expect(positionsRecues(l, { cle: 'ab', pos: null, vu: 0 } as never)).toBeNull();
});
