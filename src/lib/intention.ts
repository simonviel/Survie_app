import { MISSIONS, mission, type Mission } from '../content/missions';
import { fmtPos, type Pos } from './geo';
import type { EtatMsg, Message } from './radio';

/** Ce que quelqu'un va faire, où et quand. Tout se relit dans les messages gardés : rien d'autre à enregistrer.
    « 🎯 Fouiller : École, 45.31234, -73.26123, le 30 entre 17 h et 19 h, retour le 30 à 21 h #a3k » */
export interface Intention { id: string; m: Mission; nom: string; pos: Pos; debut: number; fin: number | null; retour: number | null }
export type Suite = 'Vu' | 'De retour' | 'Annulé';
export type Lu = ({ type: 'plan' } & Intention) | { type: 'suite'; suite: Suite; id: string };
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
export const texteSuite = (s: Suite, i: Pick<Intention, 'id' | 'm' | 'nom'>) => `🎯 ${s} : ${mission(i.m).mot}${i.nom ? ` ${i.nom}` : ''} #${i.id}`;
export const estIntention = (t: string) => t.startsWith('🎯 ');

/** Le message ne porte que le jour du mois : c'est la date la plus proche de l'envoi. */
function proche(jour: number, heures: number, minutes: number, repere: number): number | null {
  const r = new Date(repere); let mieux: number | null = null;
  if (heures > 23 || minutes > 59) return null;
  for (const k of [-1, 0, 1]) { const d = new Date(r.getFullYear(), r.getMonth() + k, jour, heures, minutes); if (d.getDate() === jour && (mieux === null || Math.abs(d.getTime() - repere) < Math.abs(mieux - repere))) mieux = d.getTime(); }
  return mieux;
}
const HEURE = '(\\d{1,2}) h(?: (\\d{2}))?';
const PLAN = new RegExp(`^🎯 (${MISSIONS.map((m) => m.mot).join('|')})(?: : (.{1,60}?))?, (-?\\d{1,2}\\.\\d{5}), (-?\\d{1,3}\\.\\d{5}), le (\\d{1,2}) (?:à partir de ${HEURE}|entre ${HEURE} et ${HEURE})(?:, retour le (\\d{1,2}) à ${HEURE})? #([a-z0-9]{3})$`, 'u');
export function lireIntention(texte: string, temps: number): Lu | null {
  const s = /^🎯 (Vu|De retour|Annulé) : .* #([a-z0-9]{3})$/u.exec(texte);
  if (s) return { type: 'suite', suite: s[1] as Suite, id: s[2] };
  const m = PLAN.exec(texte); if (!m) return null;
  const pos = { lat: +m[3], lon: +m[4] }; if (Math.abs(pos.lat) > 90 || Math.abs(pos.lon) > 180) return null;
  const debut = proche(+m[5], +(m[6] ?? m[8]), +(m[7] ?? m[9] ?? 0), temps); if (debut === null) return null;
  let fin: number | null = null;
  if (m[10]) { const d = new Date(debut); d.setHours(+m[10], +(m[11] ?? 0)); if (d.getTime() <= debut) d.setDate(d.getDate() + 1); fin = d.getTime(); }
  const retour = m[12] ? proche(+m[12], +m[13], +(m[14] ?? 0), debut) : null;
  return { type: 'plan', id: m[15], m: MISSIONS.find((x) => x.mot === m[1])!.id, nom: m[2] ?? '', pos, debut, fin, retour };
}

export interface Envoi { fil: string; msg: string; etat: EtatMsg; vu: boolean; /** Retirée de la liste : son dernier message dit « Annulé ». */ annule: boolean }
export interface Vue extends Intention {
  cle: string; moi: boolean; /** Fil et nom de la personne qui l'annonce; vides pour les miennes. */ fil: string; de: string;
  recu: number; suite: 'De retour' | 'Annulé' | null; suiteLe: number; /** Moi, je l'ai confirmée. */ jaiVu: boolean;
  /** À qui je l'ai envoyée, et la dernière chose envoyée. */ envois: Envoi[];
}
export function intentions(messages: Message[]): Vue[] {
  const r = new Map<string, Vue>();
  for (const m of [...messages].sort((a, b) => a.temps - b.temps)) {
    if (!m.fil.startsWith('c:') || !estIntention(m.texte)) continue;
    const l = lireIntention(m.texte, m.temps), sien = m.etat === 'entrant'; if (!l) continue;
    // Une réponse « Vu » parle de l'intention de l'autre; « De retour » et « Annulé », de la sienne.
    const mienne = l.type === 'suite' && l.suite === 'Vu' ? sien : !sien, cle = `${mienne ? 'moi' : m.fil}|${l.id}`, v = r.get(cle);
    if (l.type === 'plan') {
      const envois = (v?.envois ?? []).filter((e) => e.fil !== m.fil), { type: _, ...i } = l;
      r.set(cle, { ...i, cle, moi: mienne, fil: mienne ? '' : m.fil, de: mienne ? '' : m.de, recu: m.temps, suite: null, suiteLe: 0, jaiVu: false, envois: mienne ? [...envois, { fil: m.fil, msg: m.id, etat: m.etat, vu: false, annule: false }] : [] });
    } else if (v) {
      const e = v.envois.find((x) => x.fil === m.fil);
      if (l.suite === 'Vu') { if (!mienne) v.jaiVu = true; else if (e) e.vu = true; }
      else { v.suite = l.suite; v.suiteLe = m.temps; if (e) { e.msg = m.id; e.etat = m.etat; e.vu = false; e.annule = l.suite === 'Annulé'; } }
    }
  }
  return [...r.values()];
}
/** Une heure de grâce : en retard ne veut pas dire en danger. */
export const GRACE = H;
export const enRetardRetour = (v: Vue, t = Date.now()) => !v.suite && !!v.retour && t > v.retour + GRACE;
/** Sur la carte jusqu'à ce que ce soit fini. Sans nouvelles après l'heure de retour, elle reste trois jours. */
export const active = (v: Vue, t = Date.now()) => !v.suite && t < (v.retour ? v.retour + 72 * H : (v.fin ?? v.debut + 12 * H) + 12 * H);
/** Un avis Android par intention, le même quand elle change. */
export const numeroAvis = (cle: string) => 20_000 + [...cle].reduce((s, c) => (s * 31 + c.codePointAt(0)!) % 900_000, 0);
