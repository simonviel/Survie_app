import { extrairePosition, fmtPos, type Pos } from './geo';
import { h, heureProche, HEURE } from './intention';
import type { EtatMsg, Message } from './radio';

/** Deux messages qui reviennent jusqu'à ce que quelqu'un réponde : « On part au point 2 » et la détresse.
    Lisibles dans l'app MeshCore officielle, où un simple « vu » suffit. Tout se relit dans les messages gardés. */
export type Sorte = 'plan' | 'sos';
export type Rep = 'vais' | 'pas' | 'la' | 'arrive' | '911' | 'vu';
export const MAUX = ['blessé', 'malade', 'en danger', 'coincé'] as const;
export interface Destin { fil: string; msg: string; etat: EtatMsg; le: number; reponse: { r: Rep; le: number } | null }
export interface Alerte {
  cle: string; id: string; sorte: Sorte; /** Vide : elle est de moi. */ fil: string; de: string;
  /** Détresse : ce qui ne va pas. Plan : le nom de l'endroit. */ quoi: string; /** Point 1, 2 ou 3 du plan. */ n: number;
  pos: Pos | null; /** Heure du relevé GPS, pour une détresse. */ releve: number; debut: number; le: number; finie: number;
  /** Ce que j'ai répondu à celle d'un autre. */ mienne: { r: Rep; msg: string; etat: EtatMsg; le: number } | null;
  /** La personne qui lance le départ est rendue au point. */ surPlace: boolean; envois: Destin[];
}
const LIMITE = 133, taille = (t: string) => new TextEncoder().encode(t).length, MIN = 6e4, H = 36e5;
const SUITE = 'Réponds « vu »';
export function textePlan(a: Pick<Alerte, 'id' | 'n' | 'quoi' | 'pos'>): string {
  let q = a.quoi.replace(/[#\s]+/g, ' ').trim();
  const f = () => `📍 On part au point ${a.n}${q ? ` : ${q}` : ''}${a.pos ? `, ${fmtPos(a.pos)}` : ''}. ${SUITE} #${a.id}`;
  while (q && taille(f()) > LIMITE) q = [...q].slice(0, -1).join('').trim();
  return f();
}
export const texteSos = (a: Pick<Alerte, 'id' | 'quoi' | 'pos' | 'releve'>) => `🆘 Détresse : ${a.quoi}. ${a.pos ? `${fmtPos(a.pos)}, relevé à ${h(a.releve)}` : 'Position inconnue'}. ${SUITE} #${a.id}`;
export const texteRep = (a: Pick<Alerte, 'id' | 'n' | 'sorte'>, r: Rep) => `${{ vais: `✅ J’y vais : point ${a.n}`, pas: `❌ Je ne peux pas : point ${a.n}`, la: `🏁 J’y suis : point ${a.n}`, arrive: '👍 Vu, j’arrive', 911: '👍 Vu, j’appelle le 911', vu: '👍 Vu' }[r]} #${a.id}`;
export const texteFin = (a: Pick<Alerte, 'id' | 'n' | 'sorte'>) => `✔️ ${a.sorte === 'sos' ? 'Détresse finie' : `On ne part plus au point ${a.n}`} #${a.id}`;

const PLAN = /^📍 On part au point ([123])(?: : (.{0,80}?))?(?:, (-?\d{1,2}\.\d{5}, -?\d{1,3}\.\d{5}))?\. Réponds « vu » #([a-z0-9]{3})$/u;
const SOS = new RegExp(`^🆘 Détresse : ([^.#]{1,30})\\. (?:Position inconnue|(-?\\d{1,2}\\.\\d{5}, -?\\d{1,3}\\.\\d{5}), relevé à ${HEURE})\\. Réponds « vu » #([a-z0-9]{3})$`, 'u');
const REP = /^(✅ J’y vais|❌ Je ne peux pas|🏁 J’y suis|👍 Vu, j’arrive|👍 Vu, j’appelle le 911|👍 Vu)(?: : point [123])? #([a-z0-9]{3})$/u;
const MOTS: Record<string, Rep> = { '✅ J’y vais': 'vais', '❌ Je ne peux pas': 'pas', '🏁 J’y suis': 'la', '👍 Vu, j’arrive': 'arrive', '👍 Vu, j’appelle le 911': '911', '👍 Vu': 'vu' };
const FIN = /^✔️ (?:Détresse finie|On ne part plus au point [123]) #([a-z0-9]{3})$/u;
/** Écrit à la main, depuis l'app MeshCore d'un iPhone par exemple. */
const A_LA_MAIN = /^[^\p{L}]*(?:(?:ok|oui)[ ,.!]*)?(?:je (?:t[’']ai|l[’']ai) )?vu(?![\p{L}])/iu;
const SIGNE = /^(?:📍|🆘 D|✅|❌|🏁|👍|✔️)/u;

export type LuAlerte = { t: 'plan'; id: string; n: number; quoi: string; pos: Pos | null } | { t: 'sos'; id: string; quoi: string; pos: Pos | null; releve: number } | { t: 'rep'; id: string; r: Rep } | { t: 'fin'; id: string };
export function lireAlerte(t: string, temps: number): LuAlerte | null {
  if (!SIGNE.test(t)) return null;
  let m = PLAN.exec(t); if (m) return { t: 'plan', id: m[4], n: +m[1], quoi: m[2] ?? '', pos: m[3] ? extrairePosition(m[3]) : null };
  m = SOS.exec(t); if (m) return { t: 'sos', id: m[5], quoi: m[1], pos: m[2] ? extrairePosition(m[2]) : null, releve: m[2] ? heureProche(+m[3], +(m[4] ?? 0), temps) : 0 };
  m = REP.exec(t); if (m) return { t: 'rep', id: m[2], r: MOTS[m[1]] };
  m = FIN.exec(t); return m ? { t: 'fin', id: m[1] } : null;
}
/** L'endroit d'un départ n'est pas l'endroit où se trouve la personne. */
export const estPlan = (t: string) => PLAN.test(t);
const DUREE: Record<Sorte, number> = { plan: 24 * H, sos: 48 * H };

export function alertes(messages: Message[], t = Date.now()): Alerte[] {
  const r = new Map<string, Alerte>(), suites: { m: Message; l: LuAlerte | null }[] = [], tries = [...messages].filter((m) => m.fil.startsWith('c:')).sort((a, b) => a.temps - b.temps);
  // Une alerte se répète : on lit d'abord toutes les alertes, puis les réponses.
  for (const m of tries) {
    const l = lireAlerte(m.texte, m.temps), sien = m.etat === 'entrant';
    if (!l || l.t === 'rep' || l.t === 'fin') { if (l || (sien && A_LA_MAIN.test(m.texte))) suites.push({ m, l }); continue; }
    const cle = `${sien ? m.fil : 'moi'}|${l.id}`, a = r.get(cle), e: Destin = { fil: m.fil, msg: m.id, etat: m.etat, le: m.essai ?? m.temps, reponse: null };
    r.set(cle, { cle, id: l.id, sorte: l.t, fil: sien ? m.fil : '', de: sien ? m.de : '', quoi: l.quoi, n: l.t === 'plan' ? l.n : 0, pos: l.pos ?? a?.pos ?? null, releve: l.t === 'sos' ? (l.pos ? l.releve : a?.releve ?? 0) : 0, debut: a?.debut ?? m.temps, le: m.essai ?? m.temps, finie: 0, mienne: null, surPlace: false, envois: sien ? [] : [...(a?.envois ?? []).filter((x) => x.fil !== m.fil), e] });
  }
  for (const { m, l } of suites) {
    const sien = m.etat === 'entrant';
    if (!l) {
      // « vu » répond à la dernière alerte reçue par cette personne.
      const a = [...r.values()].filter((x) => !x.fil && x.envois.some((e) => e.fil === m.fil) && m.temps >= x.debut - 1000 && m.temps - x.debut < DUREE[x.sorte]).at(-1), e = a?.envois.find((x) => x.fil === m.fil);
      if (e && !e.reponse) e.reponse = { r: 'vu', le: m.temps };
      continue;
    }
    if (l.t === 'fin') { const a = r.get(`${sien ? m.fil : 'moi'}|${l.id}`); if (a) a.finie = m.temps; continue; }
    if (l.t !== 'rep') continue;
    const a = r.get(`${sien ? 'moi' : m.fil}|${l.id}`), e = sien ? a?.envois.find((x) => x.fil === m.fil) : undefined;
    if (e) e.reponse = { r: l.r, le: m.temps };
    else if (a && !sien) a.mienne = { r: l.r, msg: m.id, etat: m.etat, le: m.temps };
    else if (l.r === 'la') { const b = r.get(`${sien ? m.fil : 'moi'}|${l.id}`); if (b) b.surPlace = true; }
  }
  return [...r.values()].filter((a) => t - a.le < DUREE[a.sorte]).sort((a, b) => b.le - a.le);
}
export const enCours = (a: Alerte) => !a.finie;
export const confirmee = (a: Alerte) => a.envois.some((e) => e.reponse);
/** Reçue, pas finie, et je n'ai rien dit. */
export const aRepondreAlerte = (l: Alerte[]) => l.filter((a) => a.fil && !a.finie && !a.mienne);

/** À qui renvoyer maintenant. Le réseau est lent et partagé : on espace avec le temps. */
export function aRenvoyer(a: Alerte, t = Date.now()): string[] {
  const age = t - a.debut;
  if (a.fil || a.finie || (a.sorte === 'sos' ? confirmee(a) : age > 2 * H)) return [];
  return a.envois.filter((e) => !e.reponse && e.etat !== 'envoi' && t - e.le >= pause(a.sorte, e.etat, age)).map((e) => e.fil);
}
/** Rien n'est parti : on réessaie à la minute. */
export function pause(s: Sorte, etat: EtatMsg, age: number): number {
  if (etat === 'echec') return MIN - 5000;
  if (s === 'sos') return (age < 15 * MIN ? 3 : age < H ? 5 : 15) * MIN;
  return (etat === 'recu-par' ? 15 : age < 15 * MIN ? 3 : 10) * MIN;
}
