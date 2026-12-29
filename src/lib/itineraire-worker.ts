import type { Pos } from './geo';
import { ouvrirReseau, routeProche, trajets, type Blocage, type Reseau, type Style } from './itineraire';

/** Le calcul prend une seconde ou deux sur un cell : il se fait à part pour ne pas figer l'écran ni le guidage. */
export type Demande = { id: number } & ({ quoi: 'ouvrir'; octets: ArrayBuffer } | { quoi: 'trajets'; de: Pos; a: Pos; style: Style; blocages: Blocage[]; nombre: number; cap: number | null } | { quoi: 'proche'; p: Pos; rayon: number });
let reseau: Reseau | null = null;
const poste = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent<Demande>) => void) | null };
poste.onmessage = async ({ data: d }) => {
  try {
    let r: unknown = null;
    if (d.quoi === 'ouvrir') reseau = await ouvrirReseau(d.octets);
    else if (!reseau) throw new Error('Routes pas encore lues');
    else if (d.quoi === 'trajets') r = trajets(reseau, d.de, d.a, d.style, d.blocages, d.nombre, d.cap);
    else r = routeProche(reseau, d.p, d.rayon);
    poste.postMessage({ id: d.id, r });
  } catch (e) { poste.postMessage({ id: d.id, erreur: (e as Error).message }); }
};
