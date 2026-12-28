import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
const memoire = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => memoire.set(k, v) });
import { effacer, cles } from '../src/lib/db';
import { FauxCompanion } from './faux-companion';
const { Radio } = await import('../src/lib/radio');

beforeEach(async () => { memoire.clear(); await effacer('messages', (await cles('messages')) as string[]); });

async function pret(c = new FauxCompanion()) {
  const r = new Radio({ choisir: async () => ({ id: 'x', nom: 'Test' }), creer: () => c.lien() }, 300, 50);
  await r.charger();
  await r.jumeler();
  return { r, c };
}

it('se connecte et lit contacts, canaux, position et pile', async () => {
  const { r } = await pret();
  expect(r.statut).toBe('connecte');
  expect(r.moi?.nom).toBe('Moi');
  expect(r.contacts.map((c) => c.nom)).toEqual(['Répéteur Mont', 'Alex']);
  expect(r.contacts[1].pos).toEqual({ lat: 46.8139, lon: -71.208 });
  expect(r.canaux).toEqual([{ idx: 0, nom: 'Public' }]);
  expect(r.batterie).toBe(4012);
});

it('reçoit les messages en attente une seule fois, même après une reconnexion', async () => {
  const c = new FauxCompanion();
  c.enAttente.push(c.msgCanal('Alex: Tout va bien'), c.msgContact('Rendu: chalet'));
  const { r } = await pret(c);
  expect(r.messages.map((m) => [m.fil.slice(0, 2), m.de, m.texte])).toEqual([['k:', 'Alex', 'Tout va bien'], ['c:', 'Alex', 'Rendu: chalet']]);
  c.enAttente.push(c.msgCanal('Alex: Tout va bien'));
  c.pousser([0x83]);
  await vi.waitFor(() => expect(c.enAttente).toHaveLength(0));
  await r.recevoir();
  expect(r.messages).toHaveLength(2);
  expect(r.nonLus()).toBe(2);
});

it('suit un message direct jusqu’à l’accusé de réception, ou son absence', async () => {
  const { r, c } = await pret();
  const fil = r.filContact(r.contacts[1]);
  await r.envoyer(fil, 'Salut');
  expect(r.messages.at(-1)?.etat).toBe('recu-par');
  c.repond = false;
  await r.envoyer(fil, 'Allo?');
  expect(r.messages.at(-1)?.etat).toBe('sans-reponse');
});

it('ne mélange pas les réponses quand plusieurs envois partent ensemble', async () => {
  const { r, c } = await pret();
  await Promise.all([r.envoyer('k:0', 'un'), r.envoyer('k:0', 'deux'), r.recevoir()]);
  expect(c.maxEnVol).toBe(1);
  expect(r.messages.map((m) => m.etat)).toEqual(['envoye', 'envoye']);
});

it('garde un envoi raté et se reconnecte seule', async () => {
  const { r, c } = await pret();
  c.couper();
  await vi.waitFor(() => expect(r.statut).toBe('reconnexion'));
  await r.envoyer('k:0', 'perdu?');
  expect(r.messages.at(-1)?.etat).toBe('echec');
  await vi.waitFor(() => expect(r.statut).toBe('connecte'), 5000);
  await r.renvoyer(r.messages.at(-1)!.id);
  expect(r.messages.at(-1)?.etat).toBe('envoye');
  await r.deconnecter();
  expect(r.statut).toBe('absent');
});
