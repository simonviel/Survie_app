import { expect, test } from 'vitest';
import { changerPhrase, creer, defautPhrase, deverrouiller, fermerPiece, ligneFin, lignePiece, ligneSerrure, lireContenu, lireFiche, lireSauvegarde } from '../src/lib/coffre-chiffre';

const phrase = 'lampe été castor violon', fiche = { nom: 'Faux permis', type: 'image/jpeg', taille: 3, temps: 1 };
const contenu = new TextEncoder().encode('FAUX DOCUMENT 0000');
const plein = async () => { const { serrure, cle } = await creer(phrase); return { serrure, cle, piece: await fermerPiece(cle, 'piece-0001', fiche, contenu) }; };

test('aller-retour, et rien de lisible dans ce qui est gardé', async () => {
  const { serrure, piece } = await plein();
  const k = await deverrouiller('  ' + phrase.normalize('NFD') + ' ', serrure);
  expect(await lireFiche(k, piece)).toEqual(fiche);
  expect([...await lireContenu(k, piece)]).toEqual([...contenu]);
  const garde = [piece.fiche.d, piece.contenu.d, serrure.cle].map((o) => new TextDecoder('latin1').decode(o)).join('');
  expect(garde).not.toMatch(/Faux|FAUX/);
});
test('mauvaise phrase refusée', async () => { await expect(deverrouiller('lampe ete castor violon', (await plein()).serrure)).rejects.toThrow('incorrecte'); });
test('un document modifié ou déplacé ne s’ouvre pas', async () => {
  const { cle, piece } = await plein();
  await expect(lireContenu(cle, { ...piece, id: 'piece-0002' })).rejects.toThrow();
  piece.contenu.d[0] ^= 1;
  await expect(lireContenu(cle, piece)).rejects.toThrow();
});
test('changer de phrase garde les documents', async () => {
  const { serrure, piece } = await plein(), n = await changerPhrase(phrase, 'autre phrase toute neuve', serrure);
  expect((await lireFiche(await deverrouiller('autre phrase toute neuve', n), piece)).nom).toBe('Faux permis');
  await expect(deverrouiller(phrase, n)).rejects.toThrow();
});
test('sauvegarde : restaurée, coupée, étrangère', async () => {
  const { serrure, piece } = await plein(), t = ligneSerrure(serrure) + lignePiece(piece) + ligneFin(1);
  const r = lireSauvegarde(t);
  expect([...await lireContenu(await deverrouiller(phrase, r.serrure), r.pieces[0])]).toEqual([...contenu]);
  expect(() => lireSauvegarde(ligneSerrure(serrure) + lignePiece(piece))).toThrow();
  expect(() => lireSauvegarde(ligneSerrure(serrure) + ligneFin(1))).toThrow('incomplète');
  expect(() => lireSauvegarde('bonjour')).toThrow('abîmé');
});
test('phrases faibles', () => { expect([defautPhrase('motdepasse'), defautPhrase('aaaaaaaaaaaaaaaa')].every(Boolean)).toBe(true); expect(defautPhrase(phrase)).toBe(''); });
