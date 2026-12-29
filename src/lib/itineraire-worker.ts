import type { Pos } from './geo';
import { ouvrirReseau, pourMode, routeProche, trajets, type Blocage, type Mode, type Reseau, type Style } from './itineraire';

/** Le calcul prend une seconde ou deux sur un cell : il se fait à part pour ne pas figer l'écran ni le guidage. */
export type Demande = { id: number } & ({ quoi: 'ouvrir'; octets: ArrayBuffer; mode: Mode } | { quoi: 'trajets'; mode: Mode; de: Pos; a: Pos; style: Style; blocages: Blocage[]; nombre: number; cap: number | null } | { quoi: 'proche'; mode: Mode; p: Pos; rayon: number });
/** Un pour l'auto, un pour la marche et le vélo, réglé au dernier mode demandé. */
let auto: Reseau | null = null, actif: Reseau | null = null;
const poste = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent<Demande>) => void) | null };
poste.onmessage = async ({ data: d }) => {
  try {
    let r: unknown = null;
    if (d.quoi === 'ouvrir') { if (d.mode === 'auto') auto = await ouvrirReseau(d.octets); else actif = await ouvrirReseau(d.octets, d.mode); poste.postMessage({ id: d.id, r }); return; }
    const reseau = d.mode === 'auto' ? auto : actif && (actif = pourMode(actif, d.mode));
    if (!reseau) throw new Error('Routes pas encore lues');
    else if (d.quoi === 'trajets') r = trajets(reseau, d.de, d.a, d.style, d.blocages, d.nombre, d.cap);
    else r = routeProche(reseau, d.p, d.rayon);
    poste.postMessage({ id: d.id, r });
  } catch (e) { poste.postMessage({ id: d.id, erreur: (e as Error).message }); }
};
