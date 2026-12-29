import { MISSIONS, mission, type Mission } from '../content/missions';
import { distance, fmtPos, type Pos } from './geo';
import type { Position } from './pas';
import type { EtatMsg, Message } from './radio';

/** Ce que quelqu'un va faire, où et quand. Tout se relit dans les messages gardés : rien d'autre à enregistrer.
    « 🎯 Fouiller : École, 45.31234, -73.26123, le 30 entre 17 h et 19 h, retour le 30 à 21 h #a3k » */
export interface Intention { id: string; m: Mission; nom: string; pos: Pos; debut: number; fin: number | null; retour: number | null }
/** Vu, Je viens et Je ne viens pas répondent à l'intention d'un autre; le reste parle de la sienne. */
export type Suite = 'Vu' | 'Je viens' | 'Je ne viens pas' | 'De retour' | 'Annulé' | 'Je t’attends' | 'J’annule, je rentre';
const REPONSES: Suite[] = ['Vu', 'Je viens', 'Je ne viens pas'];
export const estReponse = (s: Suite) => REPONSES.includes(s);
export type Lu = ({ type: 'plan' } & Intention) | { type: 'suite'; suite: Suite; id: string; /** Avec « Je viens » : l'heure d'arrivée. */ quand: number | null }
  /** Où on en est, dans les deux sens. L'heure voyage avec le message : il peut attendre longtemps dans une radio. */
  | { type: 'route'; quoi: 'question' | 'eta' | 'place'; id: string; quand: number; metres: number | null }
  /** Où je suis en chemin, sans qu'on me le demande. arret : minutes sans bouger. */
  | { type: 'pas'; id: string; quand: number; pos: Pos; arret: number };
const LIMITE = 133, H = 36e5, taille = (t: string) => new TextEncoder().encode(t).length;
export const JOURS_MAX = 14;
export const idIntention = () => Array.from(crypto.getRandomValues(new Uint8Array(3)), (x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');

export const h = (t: number) => { const d = new Date(t), m = d.getMinutes(); return `${d.getHours()} h${m ? ` ${String(m).padStart(2, '0')}` : ''}`; };
export const jourHeure = (t: number) => `le ${new Date(t).getDate()} à ${h(t)}`;
export const quand = (i: Pick<Intention, 'debut' | 'fin'>) => `le ${new Date(i.debut).getDate()} ${i.fin ? `entre ${h(i.debut)} et ${h(i.fin)}` : `à partir de ${h(i.debut)}`}`;

export function texteIntention(i: Intention): string {
  const suite = `, ${fmtPos(i.pos)}, ${quand(i)}${i.retour ? `, retour ${jourHeure(i.retour)}` : ''} #${i.id}`, tete = `🎯 ${mission(i.m).mot}`;
  let nom = i.nom.replace(/[#\s]+/g, ' ').trim();
  while (nom && taille(`${tete} : ${nom}${suite}`) > LIMITE) nom = [...nom].slice(0, -1).join('').trim();
  return `${tete}${nom ? ` : ${nom}` : ''}${suite}`;
}
/** « 🎯 Je viens le 30 à 17 h 30 : Fouiller École #a3k » */
export function texteSuite(s: Suite, i: Pick<Intention, 'id' | 'm' | 'nom'>, arrivee?: number): string {
  return bout(`${s}${arrivee ? ` ${jourHeure(arrivee)}` : ''}`, i);
}
function bout(quoi: string, i: Pick<Intention, 'id' | 'm' | 'nom'>): string {
  const tete = `🎯 ${quoi} : ${mission(i.m).mot}`; let nom = i.nom;
  while (nom && taille(`${tete} ${nom} #${i.id}`) > LIMITE) nom = [...nom].slice(0, -1).join('').trim();
  return `${tete}${nom ? ` ${nom}` : ''} #${i.id}`;
}
/** « 🎯 ETA? À 480 m du but à 17 h 10 : Fouiller École #a3k » */
export const texteQuestion = (i: Pick<Intention, 'id' | 'm' | 'nom'>, metres: number | null, t = Date.now()) => bout(`ETA? ${metres === null ? 'À' : `À ${Math.min(999_990, Math.round(metres / 10) * 10)} m du but à`} ${h(t)}`, i);
/** « 🎯 ETA 10 min, à 17 h 25 : … » ; zéro minute : « 🎯 Sur place à 17 h 25 : … » */
export const texteEta = (i: Pick<Intention, 'id' | 'm' | 'nom'>, min: number, t = Date.now()) => bout(min ? `ETA ${min} min, à ${h(t + min * 6e4)}` : `Sur place à ${h(t)}`, i);
/** « 🎯 À 1200 m du but à 17 h 10, 45.48921, -73.50000 : Fouiller École #a3k » */
export const textePas = (i: Pick<Intention, 'id' | 'm' | 'nom' | 'pos'>, pos: Pos, arret: number, t: number) => bout(`À ${Math.min(999_990, Math.round(distance(pos, i.pos) / 10) * 10)} m du but à ${h(t)}${arret ? `, arrêt de ${Math.min(999, arret)} min` : ''}, ${fmtPos(pos)}`, i);
export const estIntention = (t: string) => t.startsWith('🎯 ');

/** Le message ne porte que le jour du mois : c'est la date la plus proche de l'envoi. */
export function proche(jour: number, heures: number, minutes: number, repere: number): number | null {
  const r = new Date(repere); let mieux: number | null = null;
  if (heures > 23 || minutes > 59) return null;
  for (const k of [-1, 0, 1]) { const d = new Date(r.getFullYear(), r.getMonth() + k, jour, heures, minutes); if (d.getDate() === jour && (mieux === null || Math.abs(d.getTime() - repere) < Math.abs(mieux - repere))) mieux = d.getTime(); }
  return mieux;
}
export const HEURE = '(\\d{1,2}) h(?: (\\d{2}))?';
const SUITE = new RegExp(`^🎯 (Vu|Je viens|Je ne viens pas|De retour|Annulé|Je t’attends|J’annule, je rentre)(?: le (\\d{1,2}) à ${HEURE})? : .* #([a-z0-9]{3})$`, 'u');
const ROUTE = new RegExp(`^🎯 (?:(ETA\\? À)(?: (\\d{1,6}) m du but à)?|(ETA \\d{1,3} min, à)|(Sur place à)) ${HEURE} : .* #([a-z0-9]{3})$`, 'u');
const PAS = new RegExp(`^🎯 À \\d{1,6} m du but à ${HEURE}(?:, arrêt de (\\d{1,3}) min)?, (-?\\d{1,2}\\.\\d{5}), (-?\\d{1,3}\\.\\d{5}) : .* #([a-z0-9]{3})$`, 'u');
/** L'heure seule : la plus proche de l'arrivée du message, la veille et le lendemain compris. */
export function heureProche(hh: number, mm: number, repere: number): number {
  return [-1, 0, 1].map((k) => { const d = new Date(repere); d.setDate(d.getDate() + k); d.setHours(hh, mm, 0, 0); return d.getTime(); }).reduce((a, b) => (Math.abs(b - repere) < Math.abs(a - repere) ? b : a));
}
const PLAN = new RegExp(`^🎯 (${MISSIONS.map((m) => m.mot).join('|')})(?: : (.{1,60}?))?, (-?\\d{1,2}\\.\\d{5}), (-?\\d{1,3}\\.\\d{5}), le (\\d{1,2}) (?:à partir de ${HEURE}|entre ${HEURE} et ${HEURE})(?:, retour le (\\d{1,2}) à ${HEURE})? #([a-z0-9]{3})$`, 'u');
export function lireIntention(texte: string, temps: number): Lu | null {
  const s = SUITE.exec(texte);
  if (s) {
    const q = s[2] ? proche(+s[2], +s[3], +(s[4] ?? 0), temps) : null;
    return (s[1] === 'Je viens') === (q !== null) ? { type: 'suite', suite: s[1] as Suite, id: s[5], quand: q } : null;
  }
  const r = ROUTE.exec(texte);
  if (r) return +r[5] > 23 || +(r[6] ?? 0) > 59 ? null : { type: 'route', quoi: r[1] ? 'question' : r[3] ? 'eta' : 'place', id: r[7], quand: heureProche(+r[5], +(r[6] ?? 0), temps), metres: r[2] ? +r[2] : null };
  const p = PAS.exec(texte);
  if (p) return +p[1] > 23 || +(p[2] ?? 0) > 59 || Math.abs(+p[4]) > 90 || Math.abs(+p[5]) > 180 ? null : { type: 'pas', id: p[6], quand: heureProche(+p[1], +(p[2] ?? 0), temps), pos: { lat: +p[4], lon: +p[5] }, arret: +(p[3] ?? 0) };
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
export interface Pas { quand: number; place: boolean; metres: number | null; /** Reçu ou envoyé. */ le: number; msg: string; etat: EtatMsg }
/** Ce qu'une personne et moi, on s'est dit en chemin : sa dernière ETA, la mienne, et qui a demandé quoi. */
export interface Echange { sienne: Pas | null; mienne: Pas | null; demandee: Pas | null; recue: Pas | null; /** Ses dernières positions en chemin, de la plus vieille à la plus récente. */ positions: Position[] }
export interface Vue extends Intention {
  /** Par fil. */ route: Record<string, Echange>; /** A dit « J'annule, je rentre » : pas encore de retour. */ rentre: number;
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
    const mienne = l.type === 'route' || l.type === 'pas' ? !!r.get(`moi|${l.id}`)?.envois.some((e) => e.fil === m.fil) : l.type === 'suite' && estReponse(l.suite) ? sien : !sien, cle = `${mienne ? 'moi' : m.fil}|${l.id}`, v = r.get(cle);
    if (l.type === 'plan') {
      const { type: _, ...i } = l, avant = v?.envois.find((e) => e.fil === m.fil), envois = (v?.envois ?? []).filter((e) => e.fil !== m.fil);
      // Renvoyée telle quelle, elle garde les réponses. Changée, une réponse ne vaut plus.
      const cle1 = (x: Intention) => [x.m, x.pos.lat, x.pos.lon, x.debut, x.fin].join(), base = mienne ? plans.get(`${m.fil}|${l.id}`) : v && cle1(v), pareille = base === cle1(i);
      if (mienne) plans.set(`${m.fil}|${l.id}`, cle1(i));
      const garder = (x?: Reponse | null) => (x ? { ...x, perime: x.perime || !pareille } : null);
      r.set(cle, { ...i, cle, moi: mienne, fil: mienne ? '' : m.fil, de: mienne ? '' : m.de, recu: m.temps, suite: null, suiteLe: 0, rentre: pareille ? v?.rentre ?? 0 : 0, route: pareille ? v?.route ?? {} : {}, jaiVu: pareille && !!v?.jaiVu, reponse: garder(v?.reponse), attendu: pareille && !!v?.attendu,
        envois: mienne ? [...envois, { fil: m.fil, msg: m.id, etat: m.etat, vu: pareille && !!avant?.vu, annule: false, reponse: garder(avant?.reponse), attendu: pareille && !!avant?.attendu }] : [] });
    } else if (l.type === 'route' || l.type === 'pas') {
      if (!v) continue;
      const e = (v.route[m.fil] ??= { sienne: null, mienne: null, demandee: null, recue: null, positions: [] });
      if (l.type === 'pas') { if (sien) e.positions = [...e.positions.filter((x) => x.quand !== l.quand), { pos: l.pos, quand: l.quand, arret: l.arret }].sort((a, b) => a.quand - b.quand).slice(-6); continue; }
      const p: Pas = { quand: l.quand, place: l.quoi === 'place', metres: l.metres, le: m.temps, msg: m.id, etat: m.etat };
      e[l.quoi === 'question' ? (sien ? 'recue' : 'demandee') : sien ? 'sienne' : 'mienne'] = p;
    } else if (v) {
      const e = v.envois.find((x) => x.fil === m.fil);
      if (estReponse(l.suite)) {
        const rep = l.suite === 'Vu' ? undefined : { quand: l.quand, perime: false, msg: m.id, etat: m.etat };
        if (!mienne) { v.jaiVu = true; if (rep) { v.reponse = rep; v.attendu = false; } } else if (e) { e.vu = true; if (rep) { e.reponse = rep; e.attendu = false; } }
      } else if (l.suite === 'Je t’attends') { if (!mienne) v.attendu = true; else if (e) { e.attendu = true; e.msg = m.id; e.etat = m.etat; } }
      else if (l.suite === 'J’annule, je rentre') { v.rentre = m.temps; if (e) { e.msg = m.id; e.etat = m.etat; } }
      else if (l.suite === 'De retour' || l.suite === 'Annulé') { v.suite = l.suite; v.suiteLe = m.temps; if (e) { e.msg = m.id; e.etat = m.etat; e.vu = false; e.annule = l.suite === 'Annulé'; } }
    }
  }
  return [...r.values()];
}
/** Ceux qui viennent, d'après leur dernière réponse encore valable. */
export const viennent = (v: Vue) => v.envois.filter((e) => !e.annule && e.reponse?.quand && !e.reponse.perime);
/** Une question d'ETA de moins de deux heures, sans réponse de ma part. */
export const aRepondre = (v: Vue, t = Date.now()): { fil: string; pas: Pas }[] => (v.suite || (!v.moi && (v.rentre || v.reponse?.quand === null)) ? [] : Object.entries(v.route).filter(([, e]) => e.recue && t - e.recue.quand < 2 * H && (e.mienne?.le ?? 0) < e.recue.le).map(([fil, e]) => ({ fil, pas: e.recue! })));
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
