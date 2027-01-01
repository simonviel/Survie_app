import type { Message } from './radio';

/** « Marie doit donner signe avant 20 h » : sans nouvelles, l'app avertit. N'importe quel message reçu compte comme un signe. */
export interface Attente { h: string; /** Sinon, une seule fois. */ jour: boolean; /** Réglé, ou dit réglé, à cette heure. */ depuis: number; /** Un délai de plus accordé. */ repit?: number }
const MIN = 6e4, H = 36e5;
/** Un peu de grâce : les messages prennent leur temps. */
export const GRACE = 10 * MIN;
/** Pour une attente de chaque jour, ce qui arrive dans les douze heures d'avant compte. */
const FENETRE = 12 * H;
const a = (h: string, t: number, jours = 0) => { const [x, y] = h.split(':').map(Number), d = new Date(t); d.setDate(d.getDate() + jours); d.setHours(x, y, 0, 0); return d.getTime(); };
/** La première fois que cette heure passe après `t`. */
const apres = (h: string, t: number) => (a(h, t) > t ? a(h, t) : a(h, t, 1));
export const dernierSigne = (messages: Message[], fil: string) => messages.reduce((m, x) => (x.fil === fil && x.etat === 'entrant' && x.temps > m ? x.temps : m), 0);

export type Bilan = { etat: 'attend' | 'silence' | 'ok'; /** L'heure promise. */ quand: number };
export function bilan(v: Attente, signe: number, t = Date.now()): Bilan {
  const premiere = apres(v.h, v.depuis);
  if (!v.jour) return signe >= v.depuis ? { etat: 'ok', quand: premiere } : { etat: t >= Math.max(premiere + GRACE, v.repit ?? 0) ? 'silence' : 'attend', quand: premiere };
  const passee = a(v.h, t) <= t ? a(v.h, t) : a(v.h, t, -1);
  if (passee >= premiere && signe < Math.max(v.depuis, passee - FENETRE)) return { etat: t >= Math.max(passee + GRACE, v.repit ?? 0) ? 'silence' : 'attend', quand: passee };
  const suivante = passee >= premiere ? apres(v.h, t) : premiere;
  return { etat: signe >= Math.max(v.depuis, suivante - FENETRE) ? 'ok' : 'attend', quand: suivante };
}
/** Les deux prochains avis à préparer : l'app peut rester fermée longtemps. 0 : aucun. */
export function avis(v: Attente, signe: number, t = Date.now()): [number, number] {
  const b = bilan(v, signe, t);
  if (b.etat === 'silence') return [0, v.jour ? a(v.h, b.quand, 1) + GRACE : 0];
  const un = Math.max(b.quand + GRACE, v.repit ?? 0);
  return b.etat === 'ok' ? [0, v.jour ? a(v.h, b.quand, 1) + GRACE : 0] : [un, v.jour ? a(v.h, b.quand, 1) + GRACE : 0];
}
