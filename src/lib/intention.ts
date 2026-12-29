import { MISSIONS, mission, type Mission } from '../content/missions';
import { fmtPos, type Pos } from './geo';
import type { EtatMsg, Message } from './radio';

/** Ce que quelqu'un va faire, où et quand. Tout se relit dans les messages gardés : rien d'autre à enregistrer.
    « 🎯 Fouiller : École, 45.31234, -73.26123, le 30 entre 17 h et 19 h, retour le 30 à 21 h #a3k » */
export interface Intention { id: string; m: Mission; nom: string; pos: Pos; debut: number; fin: number | null; retour: number | null }
/** Vu, Je viens et Je ne viens pas répondent à l'intention d'un autre; le reste parle de la sienne. */
export type Suite = 'Vu' | 'Je viens' | 'Je ne viens pas' | 'De retour' | 'Annulé' | 'Je t’attends';
const REPONSES: Suite[] = ['Vu', 'Je viens', 'Je ne viens pas'];
export const estReponse = (s: Suite) => REPONSES.includes(s);
export type Lu = ({ type: 'plan' } & Intention) | { type: 'suite'; suite: Suite; id: string; /** Avec « Je viens » : l'heure d'arrivée. */ quand: number | null };
const LIMITE = 133, H = 36e5, taille = (t: string) => new TextEncoder().encode(t).length;
export const JOURS_MAX = 14;
export const idIntention = () => Array.from(crypto.getRandomValues(new Uint8Array(3)), (x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');

const h = (t: number) => { const d = new Date(t), m = d.getMinutes(); return `${d.getHours()} h${m ? ` ${String(m).padStart(2, '0')}` : ''}`; };
const jourHeure = (t: number) => `le ${new Date(t).getDate()} à ${h(t)}`;
export const quand = (i: Pick<Intention, 'debut' | 'fin'>) => `le ${new Date(i.debut).getDate()} ${i.fin ? `entre ${h(i.debut)} et ${h(i.fin)}` : `à partir de ${h(i.debut)}`}`;

export function texteIntention(i: Intention): string {
  const suite = `, ${fmtPos(i.pos)}, ${quand(i)}${i.retour ? `, retour ${jourHeure(i.retour)}` : ''} #${i.id}`, tete = `🎯 ${mission(i.m).mot}`;
  let nom = i.nom.replace(/[#\s]+/g, ' ').trim();
  while (nom && taille(`${tete} : ${nom}${suite}`) > LIMITE) nom = [...nom].slice(0, -1).join('').trim();
  return `${tete}${nom ? ` : ${nom}` : ''}${suite}`;
}
/** « 🎯 Je viens le 30 à 17 h 30 : Fouiller École #a3k » */
export function texteSuite(s: Suite, i: Pick<Intention, 'id' | 'm' | 'nom'>, arrivee?: number): string {
  const tete = `🎯 ${s}${arrivee ? ` ${jourHeure(arrivee)}` : ''} : ${mission(i.m).mot}`; let nom = i.nom;
  while (nom && taille(`${tete} ${nom} #${i.id}`) > LIMITE) nom = [...nom].slice(0, -1).join('').trim();
  return `${tete}${nom ? ` ${nom}` : ''} #${i.id}`;
}
export const estIntention = (t: string) => t.startsWith('🎯 ');

/** Le message ne porte que le jour du mois : c'est la date la plus proche de l'envoi. */
function proche(jour: number, heures: number, minutes: number, repere: number): number | null {
  const r = new Date(repere); let mieux: number | null = null;
  if (heures > 23 || minutes > 59) return null;
  for (const k of [-1, 0, 1]) { const d = new Date(r.getFullYear(), r.getMonth() + k, jour, heures, minutes); if (d.getDate() === jour && (mieux === null || Math.abs(d.getTime() - repere) < Math.abs(mieux - repere))) mieux = d.getTime(); }
  return mieux;
}
const HEURE = '(\\d{1,2}) h(?: (\\d{2}))?';
const SUITE = new RegExp(`^🎯 (Vu|Je viens|Je ne viens pas|De retour|Annulé|Je t’attends)(?: le (\\d{1,2}) à ${HEURE})? : .* #([a-z0-9]{3})$`, 'u');
const PLAN = new RegExp(`^🎯 (${MISSIONS.map((m) => m.mot).join('|')})(?: : (.{1,60}?))?, (-?\\d{1,2}\\.\\d{5}), (-?\\d{1,3}\\.\\d{5}), le (\\d{1,2}) (?:à partir de ${HEURE}|entre ${HEURE} et ${HEURE})(?:, retour le (\\d{1,2}) à ${HEURE})? #([a-z0-9]{3})$`, 'u');
export function lireIntention(texte: string, temps: number): Lu | null {
  const s = SUITE.exec(texte);
  if (s) {
    const q = s[2] ? proche(+s[2], +s[3], +(s[4] ?? 0), temps) : null;
    return (s[1] === 'Je viens') === (q !== null) ? { type: 'suite', suite: s[1] as Suite, id: s[5], quand: q } : null;
  }
  const m = PLAN.exec(texte); if (!m) return null;
  const pos = { lat: +m[3], lon: +m[4] }; if (Math.abs(pos.lat) > 90 || Math.abs(pos.lon) > 180) return null;
  const debut = proche(+m[5], +(m[6] ?? m[8]), +(m[7] ?? m[9] ?? 0), temps); if (debut === null) return null;
  let fin: number | null = null;
  if (m[10]) { const d = new Date(debut); d.setHours(+m[10], +(m[11] ?? 0)); if (d.getTime() <= debut) d.setDate(d.getDate() + 1); fin = d.getTime(); }
  const retour = m[12] ? proche(+m[12], +m[13], +(m[14] ?? 0), debut) : null;
  return { type: 'plan', id: m[15], m: MISSIONS.find((x) => x.mot === m[1])!.id, nom: m[2] ?? '', pos, debut, fin, retour };
}

/** quand : null si la personne ne vient pas. perime : dite avant que l'heure, l'endroit ou la mission change. */
export interface Reponse { quand: number | null; perime: boolean; msg: string; etat: EtatMsg }
export interface Envoi { reponse: Reponse | null; /** J'ai répondu « Je t'attends ». */ attendu: boolean;  fil: string; msg: string; etat: EtatMsg; vu: boolean; /** Retirée de la liste : son dernier message dit « Annulé ». */ annule: boolean }
export interface Vue extends Intention {
  cle: string; moi: boolean; /** Fil et nom de la personne qui l'annonce; vides pour les miennes. */ fil: string; de: string;
  recu: number; suite: 'De retour' | 'Annulé' | null; suiteLe: number; /** Moi, je l'ai confirmée. */ jaiVu: boolean;
  /** Ma réponse, et si l'autre l'a confirmée. */ reponse: Reponse | null; attendu: boolean;
  /** À qui je l'ai envoyée, et la dernière chose envoyée. */ envois: Envoi[];
}
export function intentions(messages: Message[]): Vue[] {
  const r = new Map<string, Vue>(), plans = new Map<string, string>();
  for (const m of [...messages].sort((a, b) => a.temps - b.temps)) {
    if (!m.fil.startsWith('c:') || !estIntention(m.texte)) continue;
    const l = lireIntention(m.texte, m.temps), sien = m.etat === 'entrant'; if (!l) continue;
    // Une réponse parle de l'intention de l'autre; « De retour » et « Annulé », de la sienne.
    const mienne = l.type === 'suite' && estReponse(l.suite) ? sien : !sien, cle = `${mienne ? 'moi' : m.fil}|${l.id}`, v = r.get(cle);
    if (l.type === 'plan') {
      const { type: _, ...i } = l, avant = v?.envois.find((e) => e.fil === m.fil), envois = (v?.envois ?? []).filter((e) => e.fil !== m.fil);
      // Renvoyée telle quelle, elle garde les réponses. Changée, une réponse ne vaut plus.
      const cle1 = (x: Intention) => [x.m, x.pos.lat, x.pos.lon, x.debut, x.fin].join(), base = mienne ? plans.get(`${m.fil}|${l.id}`) : v && cle1(v), pareille = base === cle1(i);
      if (mienne) plans.set(`${m.fil}|${l.id}`, cle1(i));
      const garder = (x?: Reponse | null) => (x ? { ...x, perime: x.perime || !pareille } : null);
      r.set(cle, { ...i, cle, moi: mienne, fil: mienne ? '' : m.fil, de: mienne ? '' : m.de, recu: m.temps, suite: null, suiteLe: 0, jaiVu: pareille && !!v?.jaiVu, reponse: garder(v?.reponse), attendu: pareille && !!v?.attendu,
        envois: mienne ? [...envois, { fil: m.fil, msg: m.id, etat: m.etat, vu: pareille && !!avant?.vu, annule: false, reponse: garder(avant?.reponse), attendu: pareille && !!avant?.attendu }] : [] });
    } else if (v) {
      const e = v.envois.find((x) => x.fil === m.fil);
      if (estReponse(l.suite)) {
        const rep = l.suite === 'Vu' ? undefined : { quand: l.quand, perime: false, msg: m.id, etat: m.etat };
        if (!mienne) { v.jaiVu = true; if (rep) { v.reponse = rep; v.attendu = false; } } else if (e) { e.vu = true; if (rep) { e.reponse = rep; e.attendu = false; } }
      } else if (l.suite === 'Je t’attends') { if (!mienne) v.attendu = true; else if (e) { e.attendu = true; e.msg = m.id; e.etat = m.etat; } }
      else if (l.suite === 'De retour' || l.suite === 'Annulé') { v.suite = l.suite; v.suiteLe = m.temps; if (e) { e.msg = m.id; e.etat = m.etat; e.vu = false; e.annule = l.suite === 'Annulé'; } }
    }
  }
  return [...r.values()];
}
/** Ceux qui viennent, d'après leur dernière réponse encore valable. */
export const viennent = (v: Vue) => v.envois.filter((e) => !e.annule && e.reponse?.quand && !e.reponse.perime);
/** L'heure donnée tombe le jour le plus près du début. */
export function arrivee(debut: number, h: string): number {
  const [x, y] = h.split(':').map(Number), l = [-1, 0, 1].map((k) => { const d = new Date(debut); d.setDate(d.getDate() + k); d.setHours(x, y, 0, 0); return d.getTime(); });
  return l.reduce((a, b) => (Math.abs(b - debut) < Math.abs(a - debut) ? b : a));
}
/** Une heure de grâce : en retard ne veut pas dire en danger. */
export const GRACE = H;
export const enRetardRetour = (v: Vue, t = Date.now()) => !v.suite && !!v.retour && t > v.retour + GRACE;
/** Sur la carte jusqu'à ce que ce soit fini. Sans nouvelles après l'heure de retour, elle reste trois jours. */
export const active = (v: Vue, t = Date.now()) => !v.suite && t < (v.retour ? v.retour + 72 * H : (v.fin ?? v.debut + 12 * H) + 12 * H);
/** Un avis Android par intention, le même quand elle change. */
export const numeroAvis = (cle: string) => 20_000 + [...cle].reduce((s, c) => (s * 31 + c.codePointAt(0)!) % 900_000, 0);
