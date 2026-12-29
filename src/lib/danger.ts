import { fmtPos, type Pos } from './geo';
import { jourHeure, proche } from './intention';
import type { EtatMsg, Message } from './radio';

/** Un danger signalé aux proches, relu dans les messages gardés comme les intentions.
    « ⚠️ Danger : Pont effondré, 45.31234, -73.26123, vu le 30 à 17 h 10 #a3k », puis « ⚠️ Danger fini : Pont effondré #a3k » */
export const SORTES = ['Route bloquée', 'Eau haute', 'Feu', 'Fils électriques', 'Glace mince', 'Bâtiment fragile', 'Gens menaçants', 'Animal'];
export interface Danger { cle: string; id: string; quoi: string; pos: Pos; vu: number; /** Vide : c'est moi qui l'ai signalé. */ fil: string; de: string; fini: boolean; envois: { fil: string; msg: string; etat: EtatMsg }[] }
const LIMITE = 133, taille = (t: string) => new TextEncoder().encode(t).length;
const couper = (quoi: string, f: (q: string) => string) => { let q = quoi.replace(/[#\s]+/g, ' ').trim() || 'Danger'; while (taille(f(q)) > LIMITE) q = [...q].slice(0, -1).join('').trim(); return f(q); };
export const texteDanger = (d: Pick<Danger, 'id' | 'quoi' | 'pos' | 'vu'>) => couper(d.quoi, (q) => `⚠️ Danger : ${q}, ${fmtPos(d.pos)}, vu ${jourHeure(d.vu)} #${d.id}`);
export const texteFini = (d: Pick<Danger, 'id' | 'quoi'>) => couper(d.quoi, (q) => `⚠️ Danger fini : ${q} #${d.id}`);
export const estDanger = (t: string) => t.startsWith('⚠️ Danger');
const DANGER = /^⚠️ Danger : (.{1,60}), (-?\d{1,2}\.\d{5}), (-?\d{1,3}\.\d{5}), vu le (\d{1,2}) à (\d{1,2}) h(?: (\d{2}))? #([a-z0-9]{3})$/u, FINI = /^⚠️ Danger fini : .* #([a-z0-9]{3})$/u;
export function lireDanger(t: string, temps: number): { id: string; quoi: string; pos: Pos; vu: number } | { id: string; fini: true } | null {
  const f = FINI.exec(t); if (f) return { id: f[1], fini: true };
  const m = DANGER.exec(t); if (!m) return null;
  const pos = { lat: +m[2], lon: +m[3] }, vu = proche(+m[4], +m[5], +(m[6] ?? 0), temps);
  return Math.abs(pos.lat) > 90 || Math.abs(pos.lon) > 180 || vu === null ? null : { id: m[7], quoi: m[1], pos, vu };
}
/** Une semaine : après, on ne sait plus. */
export const DUREE = 7 * 864e5;
export function dangers(messages: Message[], t = Date.now()): Danger[] {
  const r = new Map<string, Danger>();
  for (const m of [...messages].sort((a, b) => a.temps - b.temps)) {
    if (!m.fil.startsWith('c:') || !estDanger(m.texte)) continue;
    const l = lireDanger(m.texte, m.temps), sien = m.etat === 'entrant'; if (!l) continue;
    const cle = `${sien ? m.fil : 'moi'}|${l.id}`, d = r.get(cle), envoi = { fil: m.fil, msg: m.id, etat: m.etat };
    if ('fini' in l) { if (d) { d.fini = true; if (!sien) d.envois = [...d.envois.filter((e) => e.fil !== m.fil), envoi]; } }
    else r.set(cle, { cle, id: l.id, quoi: l.quoi, pos: l.pos, vu: l.vu, fil: sien ? m.fil : '', de: sien ? m.de : '', fini: false, envois: sien ? [] : [...(d?.envois ?? []).filter((e) => e.fil !== m.fil), envoi] });
  }
  return [...r.values()].filter((d) => t - d.vu < DUREE);
}
