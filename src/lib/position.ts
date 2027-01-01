import { Capacitor, registerPlugin } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { extrairePosition, textePositionAuto, type Pos } from './geo';
import { ARRET, texteEtat, type Etat, type MonEtat } from './etat';
import { gps } from './gps';
import { pref, setPref } from './prefs';
import { estDanger } from './danger';
import { estPlan } from './alerte';
import { estIntention, lireIntention } from './intention';
import type { Contact, Message, Radio } from './radio';

/** Envoi de mon état et de ma position à des contacts MeshCore choisis, à intervalle fixe. Sur Android, PositionService.kt réveille le téléphone. */
export interface Destinataire { cle: string; nom: string }
export type Quoi = 'position' | 'etat' | 'deux';
export interface Reglage { a: Destinataire[]; heures: number; /** Absent avant la 0.26 : la position seule. */ quoi?: Quoi; /** 0 : jusqu'à ce que je l'arrête. */ fin: number }
export interface Resultat { temps: number; etat: 'recu' | 'envoye' | 'rate'; raison?: string }
/** Rien n'est parti (GPS ou radio) : on réessaie plus tôt, seulement pour ces personnes. */
const REPRISE = 30 * 60_000, REPRISE_PRESSEE = 10 * 60_000;
export const HEURES = [1, 3, 6, 12, 24];
/** Le réseau MeshCore est partagé et lent : on reste discret. */
export const MAX_GENS = 5;
interface PluginPosition {
  demarrer(o: { minutes: number; dans: number; texte: string }): Promise<void>;
  arreter(): Promise<void>;
  retenir(): Promise<void>;
  fini(o: { texte: string; dans: number }): Promise<void>;
  addListener(e: 'tic', f: () => void): Promise<unknown>;
}
const natif = registerPlugin<PluginPosition>('Position');
const surCell = Capacitor.isNativePlatform();
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hm = (t: number) => { const d = new Date(t); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };

export function positionsRecues(messages: Message[], c: Contact): { pos: Pos; temps: number } | null {
  const fil = 'c:' + c.cle.slice(0, 12); let r = c.pos ? { pos: c.pos, temps: c.vu } : null;
  // En mission, le message porte l'heure du relevé, pas celle de son arrivée.
  for (const m of messages) if (m.fil === fil && m.etat === 'entrant' && estIntention(m.texte)) { const i = lireIntention(m.texte, m.temps); if (i?.type === 'pas' && i.quand >= (r?.temps ?? 0)) r = { pos: i.pos, temps: i.quand }; } else if (m.fil === fil && m.etat === 'entrant' && !estIntention(m.texte) && !estDanger(m.texte) && !estPlan(m.texte) && m.temps >= (r?.temps ?? 0)) { const p = extrairePosition(m.texte); if (p) r = { pos: p, temps: m.temps }; }
  return r;
}

export function creerPosition(radio: Radio, relever: () => Promise<{ pos: Pos; precision: number | null; temps: number }>, patience = 45_000) {
  const x = {
    reglage: pref<Reglage | null>('positionAuto', null),
    /** Dernier envoi à tout le monde, puis dernier essai. */
    dernier: pref<number>('positionDernier', 0),
    essai: pref<number>('positionEssai', 0),
    resultats: pref<Record<string, Resultat>>('positionResultats', {}),
    enCours: false,
    etat: pref<MonEtat | null>('monEtat', null),
    quoi: (): Quoi => x.reglage?.quoi ?? 'position',
    /** La personne dit comment elle va : ça part tout de suite, sans attendre le prochain envoi. */
    async dire(e: Etat) {
      x.etat = { e, dit: Date.now() }; setPref('monEtat', x.etat); x.surChangement();
      if (x.actif() && x.quoi() !== 'position') await x.envoyer();
    },
    surChangement: () => {},
    actif: (maintenant = Date.now()) => !!x.reglage && (!x.reglage.fin || x.reglage.fin > maintenant),
    rates: () => (x.reglage?.a ?? []).filter((d) => x.resultats[d.cle]?.etat === 'rate'),
    prochain: () => { const plein = x.dernier + (x.reglage?.heures ?? 0) * 3600e3; return x.rates().length ? Math.min(plein, x.essai + (x.etat && x.etat.e !== 'ok' && x.quoi() !== 'position' ? REPRISE_PRESSEE : REPRISE)) : plein; },
    dans: () => Math.max(1, Math.round((x.prochain() - Date.now()) / 60_000)),
    phrase: () => { const r = x.reglage!; return `${{ position: 'Ma position', etat: 'Mon état', deux: 'Mon état et ma position' }[x.quoi()]} à ${r.a.map((d) => d.nom).join(', ')}, ${r.heures === 1 ? 'chaque heure' : `aux ${r.heures} heures`}.`; },
    async demarrer(r: Reglage) {
      x.reglage = r; x.resultats = {}; x.dernier = 0;
      setPref('positionAuto', r); setPref('positionResultats', {}); setPref('positionDernier', 0);
      if (surCell) await natif.demarrer({ minutes: r.heures * 60, dans: r.heures * 60, texte: x.phrase() });
      x.surChangement(); await x.envoyer();
    },
    async arreter() {
      const r = x.reglage, dit = x.quoi() !== 'position';
      x.reglage = null; setPref('positionAuto', null); if (surCell) await natif.arreter(); x.surChangement();
      // Sans ça, les autres verraient un silence inquiétant.
      if (r && dit && radio.statut === 'connecte') for (const d of r.a) if (x.resultats[d.cle] && x.resultats[d.cle].etat !== 'rate') await radio.envoyer('c:' + d.cle.slice(0, 12), ARRET);
    },
    /** Envoie si c'est l'heure. La marge évite de sauter un tour quand l'alarme sonne un peu tôt. */
    async verifier(maintenant = Date.now()) {
      if (!x.reglage) return;
      if (!x.actif(maintenant)) return x.arreter();
      const marge = maintenant + 5 * 60_000;
      if (marge >= x.dernier + x.reglage.heures * 3600e3) await x.envoyer();
      else if (marge >= x.prochain()) await x.envoyer(x.rates());
      // Réveillé trop tôt : on se rendort jusqu'au bon moment.
      else if (surCell && !x.enCours) await natif.fini({ texte: x.phrase(), dans: x.dans() }).catch(() => {});
    },
    async envoyer(a?: Destinataire[]) {
      const r = x.reglage, gens = a ?? r?.a ?? [];
      if (!r || x.enCours) return;
      const quoi = x.quoi(), dit = x.etat?.dit;
      x.enCours = true; x.surChangement();
      const noter = (cle: string, etat: Resultat['etat'], raison?: string) => { x.resultats = { ...x.resultats, [cle]: { temps: Date.now(), etat, ...(raison ? { raison } : {}) } }; setPref('positionResultats', x.resultats); };
      x.essai = Date.now(); setPref('positionEssai', x.essai);
      if (!a) { x.dernier = x.essai; setPref('positionDernier', x.dernier); }
      try {
        if (surCell) await natif.retenir().catch(() => {});
        const p = quoi === 'etat' ? null : await relever().catch(() => null);
        // Mon état part même sans GPS.
        if (!p && (quoi === 'position' || !x.etat)) { gens.forEach((d) => noter(d.cle, 'rate', 'pas de signal GPS')); return; }
        for (const fin = Date.now() + patience; Date.now() < fin && !(radio.statut === 'connecte' && gens.every((d) => radio.contacts.some((c) => c.cle === d.cle)));) { if (radio.statut === 'absent') void radio.connecter(); await attendre(Math.min(500, patience / 5)); }
        for (const d of gens) {
          // Arrêté pendant l'envoi : plus rien ne part.
          if (x.reglage !== r) return;
          if (radio.statut !== 'connecte') { noter(d.cle, 'rate', 'radio hors de portée'); continue; }
          let m = await radio.envoyer('c:' + d.cle.slice(0, 12), quoi !== 'position' && x.etat ? texteEtat(x.etat, r.heures, p) : textePositionAuto(p!.pos, p!.temps, p!.precision));
          if (m.etat === 'sans-reponse') { await radio.renvoyer(m.id); m = radio.messages.find((y) => y.id === m.id) ?? m; }
          noter(d.cle, m.etat === 'recu-par' ? 'recu' : m.etat === 'echec' ? 'rate' : 'envoye', m.etat === 'echec' ? 'contact absent de la radio' : undefined);
        }
      } finally {
        x.enCours = false;
        if (surCell && x.reglage) { const l = r.a.map((d) => x.resultats[d.cle]), ok = l.filter((z) => z?.etat === 'recu').length; await natif.fini({ texte: `${hm(Date.now())} : ${ok ? `reçu par ${ok} sur ${l.length}` : l[0]?.raison ? `pas parti, ${l[0].raison}` : 'envoyé, sans accusé de réception'}. ${x.phrase()}`, dans: x.dans() }).catch(() => {}); }
        x.surChangement();
        // État changé pendant l'envoi : certains ont reçu l'ancien.
        if (x.reglage === r && quoi !== 'position' && x.etat?.dit !== dit) await x.envoyer();
      }
    },
    /** Au démarrage de l'app : reprend un partage encore voulu. */
    async init() {
      if (surCell) await natif.addListener('tic', () => void x.verifier());
      else setInterval(() => void x.verifier(), 60_000);
      if (x.reglage && !x.actif()) return x.arreter();
      if (x.reglage && surCell) await natif.demarrer({ minutes: x.reglage.heures * 60, dans: x.dans(), texte: x.phrase() }).catch(() => {});
      await x.verifier();
    },
  };
  return x;
}

/** GPS frais; sinon la dernière position connue de moins d'une heure, avec son heure à elle. */
export async function releverPosition() {
  try {
    const { coords: c, timestamp } = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 60_000, maximumAge: 120_000 });
    return { pos: { lat: c.latitude, lon: c.longitude }, precision: c.accuracy, temps: timestamp };
  } catch (e) {
    if (gps.fix && Date.now() - gps.fix.temps < 3600e3) return { pos: gps.fix, precision: gps.fix.precision, temps: gps.fix.temps };
    throw e;
  }
}
