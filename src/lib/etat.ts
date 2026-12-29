import { textePositionAuto, type Pos } from './geo';
import type { Message } from './radio';

/** Comment va la personne. Le message reste lisible dans l'app MeshCore officielle : pas de code secret à deviner. */
export type Etat = 'ok' | 'malade' | 'blesse' | 'aide';
export const ETATS_MOI: { id: Etat; nom: string; mot: string }[] = [
  { id: 'ok', nom: 'OK', mot: '🙂 OK' }, { id: 'malade', nom: 'Malade', mot: '🤒 Malade' }, { id: 'blesse', nom: 'Blessé', mot: '🤕 Blessé' }, { id: 'aide', nom: 'Besoin d’aide', mot: '🆘 Besoin d’aide' },
];
export const nomEtat = (e: Etat) => ETATS_MOI.find((x) => x.id === e)!.nom;
export interface MonEtat { e: Etat; /** Quand la personne l'a dit elle-même, pas quand l'app l'a envoyé. */ dit: number }
export const ARRET = 'Nouvelles automatiques arrêtées.';
const LIMITE = 133, taille = (t: string) => new TextEncoder().encode(t).length;

/** « 🤒 Malade, dit le 29 à 14 h 05. Nouvelles aux 3 h. Position auto : … » */
export function texteEtat(m: MonEtat, heures: number, p?: { pos: Pos; temps: number; precision: number | null } | null): string {
  const d = new Date(m.dit), t = `${ETATS_MOI.find((x) => x.id === m.e)!.mot}, dit le ${d.getDate()} à ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}. Nouvelles aux ${heures} h.`;
  if (!p) return t;
  const long = `${t} ${textePositionAuto(p.pos, p.temps, p.precision)}`;
  return taille(long) <= LIMITE ? long : `${t} ${textePositionAuto(p.pos, p.temps)}`;
}
/** La date ne porte que le jour : c'est la dernière fois où ce jour et cette heure sont passés. */
export function lireEtat(texte: string, recu: number): { e: Etat; dit: number; /** 0 : une seule fois, en réponse à un appel. */ heures: number } | null {
  const m = /^(.{4,24}?), dit le (\d{1,2}) à (\d{1,2}) h (\d{2})(?:\. Nouvelles aux (\d{1,2}) h\.|, en réponse à l’appel #)/u.exec(texte), e = m && ETATS_MOI.find((x) => x.mot === m[1]);
  if (!m || !e) return null;
  const r = new Date(recu);
  for (let k = 0; k < 3; k++) {
    const d = new Date(r.getFullYear(), r.getMonth() - k, +m[2], +m[3], +m[4]);
    // Dix minutes de marge : les deux téléphones n'ont pas la même heure exacte.
    if (d.getDate() === +m[2] && d.getTime() <= recu + 6e5) return { e: e.id, dit: Math.min(d.getTime(), recu), heures: +(m[5] ?? 0) };
  }
  return null;
}
export interface Nouvelles { e: Etat; dit: number; /** Dernier message automatique reçu. */ recu: number; heures: number; /** La personne a arrêté l'envoi. */ arrete: boolean }
export function dernierEtat(messages: Message[], fil: string): Nouvelles | null {
  let r: Nouvelles | null = null;
  for (const m of messages) if (m.fil === fil && m.etat === 'entrant' && m.temps >= (r?.recu ?? 0)) {
    const e = lireEtat(m.texte, m.temps);
    if (e) r = { ...e, heures: e.heures || (r as Nouvelles | null)?.heures || 0, recu: m.temps, arrete: !e.heures && !!(r as Nouvelles | null)?.arrete }; else if (r && m.texte === ARRET) r = { ...(r as Nouvelles), arrete: true };
  }
  return r;
}
/** Deux envois manqués et une marge : un seul raté est banal sur ce réseau. */
export const enRetard = (n: Nouvelles, maintenant = Date.now()) => !n.arrete && n.heures > 0 && maintenant - n.recu > n.heures * 2 * 36e5 + 18e5;
/** Un « OK » qui se répète ne dérange pas; tout changement, si. */
export function aSignaler(avant: Nouvelles | null, e: Etat): boolean { return avant ? avant.e !== e : e !== 'ok'; }
