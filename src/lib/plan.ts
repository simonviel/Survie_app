import type { Pos } from './geo';
import { pref, setPref } from './prefs';

/** Plan familial : où se retrouver et qui appeler. En clair exprès, pour que n'importe qui de la famille puisse le lire. */
export interface Rdv { texte: string; pos?: Pos }
export interface Plan { rdv: [Rdv, Rdv, Rdv]; hors: string; horsTel: string; contacts: string; enfants: string; consigne: string; /** Canal des walkies-talkies ou de MeshCore, et heures d'écoute. */ radioCanal: string; radioHeures: string; change: number }
export const RDV = ['Tout près de la maison', 'Dans le quartier, si on ne peut pas rentrer', 'Hors de la ville, si on évacue'];
export const VIDE: Plan = { rdv: [{ texte: '' }, { texte: '' }, { texte: '' }], hors: '', horsTel: '', contacts: '', enfants: '', consigne: '', radioCanal: '', radioHeures: '', change: 0 };

const MARQUE = 'PLAN-SURVIE:';
const versB64 = (t: string) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (t: string) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export const plan = {
  lire: (): Plan => ({ ...VIDE, ...pref<Partial<Plan>>('plan', {}) }),
  garder(p: Plan) { setPref('plan', { ...p, change: Date.now() }); },
  existe: () => pref<Partial<Plan>>('plan', {}).change !== undefined,
  /** Lisible par n'importe qui, avec un code à la fin que l'app de l'autre personne sait relire. */
  texte(p: Plan): string {
    const pos = (r: Rdv) => (r.pos ? ` (${r.pos.lat.toFixed(5)}, ${r.pos.lon.toFixed(5)})` : '');
    return ['PLAN FAMILIAL', ...p.rdv.map((r, i) => (r.texte || r.pos ? `${i + 1}. ${RDV[i]} : ${r.texte}${pos(r)}` : '')), p.hors || p.horsTel ? `Contact hors région : ${p.hors} ${p.horsTel}` : '', p.contacts ? `Contacts : ${p.contacts.replace(/\n+/g, ', ')}` : '', p.enfants ? `Enfants : ${p.enfants}` : '', p.consigne ? `Si on ne peut pas se joindre : ${p.consigne}` : '', p.radioCanal || p.radioHeures ? `Rendez-vous radio : ${[p.radioCanal, p.radioHeures].filter(Boolean).join(', à ')}` : '', '', 'Pour l’ajouter dans Survie, copie tout ce message et colle-le dans Plan familial.', MARQUE + versB64(JSON.stringify(p))].filter((l, i, a) => l || i === a.length - 3).join('\n');
  },
  /** Le message vient d'ailleurs : on ne garde que les champs connus, à la bonne taille. */
  relire(t: string): Plan {
    const m = new RegExp(MARQUE + '([\\w-]+)').exec(t.replace(/\s+(?=[\w-]*$)/, ''));
    let o: Record<string, unknown>;
    try { o = JSON.parse(deB64(m![1])); } catch { throw new Error('Je ne trouve pas de plan complet là-dedans. Copie tout le message, jusqu’au bout.'); }
    const s = (v: unknown, n = 500) => (typeof v === 'string' ? v.slice(0, n) : '');
    const rdv = [0, 1, 2].map((i): Rdv => {
      const r = (Array.isArray(o.rdv) ? o.rdv[i] : null) ?? {}, q = r.pos;
      return { texte: s(r.texte, 120), ...(q && Number.isFinite(q.lat) && Number.isFinite(q.lon) && Math.abs(q.lat) <= 90 && Math.abs(q.lon) <= 180 ? { pos: { lat: q.lat, lon: q.lon } } : {}) };
    }) as Plan['rdv'];
    return { rdv, hors: s(o.hors, 60), horsTel: s(o.horsTel, 30), contacts: s(o.contacts), enfants: s(o.enfants), consigne: s(o.consigne), radioCanal: s(o.radioCanal, 60), radioHeures: s(o.radioHeures, 120), change: Date.now() };
  },
};
