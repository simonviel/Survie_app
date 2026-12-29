import { ETATS_MOI, lireEtat, type Etat } from './etat';
import { textePositionAuto, type Pos } from './geo';
import { h, heureProche, HEURE } from './intention';
import type { EtatMsg, Message } from './radio';

/** « 📣 Appel de 14 h 05 : comment vas-tu? #a3k », puis « 🙂 OK, dit le 29 à 14 h 12, en réponse à l’appel #a3k ». */
export interface Reponse { e: Etat; dit: number; recu: number }
export interface Appele { fil: string; msg: string; etat: EtatMsg; le: number; reponse: Reponse | null }
export interface Appel { cle: string; id: string; quand: number; /** Vide : c'est moi qui fais l'appel. */ fil: string; de: string; gens: Appele[]; /** Ma réponse à l'appel d'un autre. */ mienne: { e: Etat; msg: string; etat: EtatMsg } | null }
export const texteAppel = (id: string, t = Date.now()) => `📣 Appel de ${h(t)} : comment vas-tu? #${id}`;
export function texteReponse(id: string, e: Etat, p: { pos: Pos; temps: number } | null, t = Date.now()): string {
  const d = new Date(t), court = `${ETATS_MOI.find((x) => x.id === e)!.mot}, dit le ${d.getDate()} à ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}, en réponse à l’appel #${id}`;
  const long = p ? `${court}. ${textePositionAuto(p.pos, p.temps)}` : court;
  return new TextEncoder().encode(long).length <= 133 ? long : court;
}
const APPEL = new RegExp(`^📣 Appel de ${HEURE} : comment vas-tu\\? #([a-z0-9]{3})$`, 'u'), REPONSE = /, en réponse à l’appel #([a-z0-9]{3})(?:\.|$)/u;
export const estAppel = (t: string) => APPEL.test(t);
export const repondA = (t: string) => REPONSE.exec(t)?.[1] ?? null;
export function appels(messages: Message[]): Appel[] {
  const r = new Map<string, Appel>();
  for (const m of [...messages].sort((a, b) => a.temps - b.temps)) {
    if (!m.fil.startsWith('c:')) continue;
    const a = APPEL.exec(m.texte), sien = m.etat === 'entrant';
    if (a) {
      if (+a[1] > 23 || +(a[2] ?? 0) > 59) continue;
      const cle = `${sien ? m.fil : 'moi'}|${a[3]}`, v = r.get(cle);
      if (sien) { if (!v) r.set(cle, { cle, id: a[3], quand: heureProche(+a[1], +(a[2] ?? 0), m.temps), fil: m.fil, de: m.de, gens: [], mienne: null }); continue; }
      const avant = v?.gens.find((g) => g.fil === m.fil), g: Appele = { fil: m.fil, msg: m.id, etat: m.etat, le: m.temps, reponse: avant?.reponse ?? null };
      r.set(cle, { cle, id: a[3], quand: v?.quand ?? heureProche(+a[1], +(a[2] ?? 0), m.temps), fil: '', de: '', gens: [...(v?.gens ?? []).filter((x) => x.fil !== m.fil), g], mienne: null });
      continue;
    }
    const id = repondA(m.texte), e = id && lireEtat(m.texte, m.temps); if (!id || !e) continue;
    if (sien) { const g = r.get(`moi|${id}`)?.gens.find((x) => x.fil === m.fil); if (g) g.reponse = { e: e.e, dit: e.dit, recu: m.temps }; }
    else { const v = r.get(`${m.fil}|${id}`); if (v) v.mienne = { e: e.e, msg: m.id, etat: m.etat }; }
  }
  // Relancé, le message change d'heure et passerait après la réponse : on relit les réponses une deuxième fois.
  for (const m of messages) { const id = m.etat === 'entrant' && repondA(m.texte), e = id && lireEtat(m.texte, m.temps), g = id && r.get(`moi|${id}`)?.gens.find((x) => x.fil === m.fil); if (e && g && (g.reponse?.recu ?? 0) < m.temps) g.reponse = { e: e.e, dit: e.dit, recu: m.temps }; }
  return [...r.values()].sort((a, b) => b.quand - a.quand);
}
/** Le dernier appel de chaque personne, sans réponse de ma part, depuis moins de douze heures. */
export function aRepondreAppel(l: Appel[], t = Date.now()): Appel[] {
  const vus = new Set<string>();
  return l.filter((a) => { if (!a.fil || vus.has(a.fil)) return false; vus.add(a.fil); return !a.mienne && t - a.quand < 12 * 36e5; });
}
/** Dix minutes entre deux tours : le réseau est lent et partagé. */
export const PAUSE = 10 * 6e4;
