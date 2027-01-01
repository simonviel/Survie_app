import Constants from '@liamcottle/meshcore.js/src/constants.js';
import { ecrire, tout } from './db';
import { ARRET, aSignaler, dernierEtat, lireEtat, type Etat } from './etat';
import { lireIntention, type Lu } from './intention';
import { estAppel, repondA } from './appel';
import { estDanger } from './danger';
import { alertes, lireAlerte, type LuAlerte } from './alerte';
import type { Entendu } from './relais';
import { estPositionAuto, type Pos } from './geo';
import { pref, setPref } from './prefs';

export interface Contact { cle: string; nom: string; type: number; pos: Pos | null; vu: number; brut: Uint8Array }
export interface Canal { idx: number; nom: string }
export type EtatMsg = 'envoi' | 'envoye' | 'recu-par' | 'sans-reponse' | 'echec' | 'entrant';
export interface Message { id: string; fil: string; de: string; texte: string; temps: number; etat: EtatMsg; lu: boolean; snr?: number | null; /** Dernier envoi d'une alerte qui se répète. */ essai?: number }
export type Statut = 'absent' | 'connexion' | 'connecte' | 'reconnexion';

// Limite donnée par la documentation du protocole companion.
export const MAX_OCTETS_MSG = 133;
export const octets = (t: string) => new TextEncoder().encode(t).length;

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const { PushCodes: P } = Constants;

/* eslint-disable @typescript-eslint/no-explicit-any */
type Lien = any;
export interface Fabrique { choisir(): Promise<{ id: string; nom: string }>; creer(id: string): Lien }

export class Radio {
  statut: Statut = 'absent';
  erreur: string | null = null;
  moi: { nom: string; cle: string; freq: number } | null = null;
  batterie: number | null = null;
  contacts: Contact[] = [];
  canaux: Canal[] = [];
  messages: Message[] = [];
  appareil = pref<{ id: string; nom: string } | null>('companion', null);

  private lien: Lien | null = null;
  private file: Promise<unknown> = Promise.resolve();
  private abonnes = new Set<() => void>();
  private acks = new Map<number, (ok: boolean) => void>();
  private acksRecus = new Set<number>();
  private essais = 0;
  private minuterie: ReturnType<typeof setTimeout> | undefined;
  private synchro: Promise<void> | null = null;
  private encore = false;
  private voulu = false;

  /** L'état d'un contact vient de changer. */
  surEtat: (nom: string, e: Etat) => void = () => {};
  /** Un contact annonce, voit ou termine une intention. */
  surAppel: (fil: string, nom: string, texte: string) => void = () => {};
  /** Tout message reçu, pour y chercher le signal secret. */
  surTexte: (m: { id: string; fil: string; de: string; texte: string }) => void = () => {};
  surDanger: (fil: string, nom: string) => void = () => {};
  /** Départ, détresse, réponse ou fin. « repetee » : déjà reçue, elle revient. */
  surAlerte: (fil: string, nom: string, x: LuAlerte, repetee: boolean) => void = () => {};
  surIntention: (fil: string, nom: string, x: Lu) => void = () => {};

  constructor(private fabrique: Fabrique, private delai = 8000, private margeAck = 5000) {}

  surChangement(f: () => void) { this.abonnes.add(f); return () => { this.abonnes.delete(f); }; }
  private avertir() { this.abonnes.forEach((f) => f()); }

  async charger() {
    this.messages = (await tout<Message>('messages')).sort((a, b) => a.temps - b.temps);
    // Un envoi interrompu par la fermeture de l'app n'est jamais parti ou reste sans preuve.
    for (const m of this.messages) if (m.etat === 'envoi') await this.garder({ ...m, etat: 'echec' });
    this.avertir();
  }

  async jumeler() {
    this.erreur = null;
    try {
      this.appareil = await this.fabrique.choisir();
      setPref('companion', this.appareil);
    } catch (e) {
      const m = (e as Error)?.message ?? '';
      if (!/cancel/i.test(m)) this.erreur = 'Aucun companion trouvé. Allume la radio, approche-la et vérifie que le Bluetooth est activé.';
      this.avertir();
      return;
    }
    await this.connecter();
  }

  async oublier() { await this.deconnecter(); this.appareil = null; setPref('companion', null); this.avertir(); }

  async connecter() {
    if (!this.appareil || this.statut === 'connecte' || this.statut === 'connexion') return;
    this.voulu = true;
    clearTimeout(this.minuterie);
    this.statut = this.essais ? 'reconnexion' : 'connexion';
    this.avertir();
    const lien = this.fabrique.creer(this.appareil.id);
    try {
      await lien.ouvrir();
      if (!this.voulu) { await lien.close(); return; }
      this.lien = lien;
      this.file = Promise.resolve();
      lien.on('disconnected', () => this.perdu(lien));
      lien.on(P.MsgWaiting, () => void this.recevoir());
      lien.on(P.SendConfirmed, (a: { ackCode: number }) => {
        const f = this.acks.get(a.ackCode);
        if (f) f(true); else this.acksRecus.add(a.ackCode);
      });
      lien.on(P.Advert, () => this.rafraichirBientot());
      lien.on(P.NewAdvert, () => this.rafraichirBientot());
      await this.commande(() => lien.deviceQuery(Constants.SupportedCompanionProtocolVersion));
      const i = await this.commande<any>(() => lien.getSelfInfo());
      this.moi = { nom: i.name, cle: hex(i.publicKey), freq: i.radioFreq / 1000 };
      this.statut = 'connecte'; this.essais = 0; this.erreur = null;
      this.avertir();
      // L'heure du companion se perd quand sa pile se vide; il refuse seulement de reculer.
      await this.commande(() => lien.syncDeviceTime()).catch(() => {});
      await this.rafraichir();
      await this.recevoir();
    } catch {
      this.erreur = 'Connexion impossible. Approche-toi de la radio. Si Android demande un NIP, c’est celui affiché sur la radio, ou 123456 sur la plupart des modèles sans écran.';
      if (this.lien === lien) this.lien = null;
      await lien.close();
      this.planifier();
    }
  }

  async deconnecter() {
    this.voulu = false; this.essais = 0;
    clearTimeout(this.minuterie);
    const l = this.lien; this.lien = null;
    this.statut = 'absent';
    if (l) await l.close();
    this.avertir();
  }

  private perdu(lien: Lien) {
    if (this.lien !== lien) return;
    this.lien = null;
    this.planifier();
  }
  private planifier() {
    if (!this.voulu) { this.statut = 'absent'; this.avertir(); return; }
    this.statut = 'reconnexion';
    const attente = Math.min(60_000, 2000 * 2 ** this.essais++);
    clearTimeout(this.minuterie);
    this.minuterie = setTimeout(() => void this.connecter(), attente);
    this.avertir();
  }

  /** Le companion traite une commande à la fois : les réponses ne disent pas à quelle demande elles répondent. */
  private commande<T>(f: () => Promise<T>, delai = this.delai): Promise<T> {
    const lien = this.lien;
    const p = this.file.then(() => {
      if (!lien || lien !== this.lien) throw new Error('radio déconnectée');
      let t: ReturnType<typeof setTimeout>;
      return Promise.race([
        f(),
        new Promise<never>((_, ko) => { t = setTimeout(() => ko(new Error('la radio ne répond pas')), delai); }),
      ]).finally(() => clearTimeout(t));
    });
    this.file = p.catch(() => {});
    return p;
  }

  private bientot: ReturnType<typeof setTimeout> | undefined;
  private rafraichirBientot() {
    clearTimeout(this.bientot);
    this.bientot = setTimeout(() => void this.rafraichir().catch(() => {}), 2000);
  }

  async rafraichir() {
    const l = this.lien;
    const cs = await this.commande<any[]>(() => l.getContacts(), 30_000);
    this.contacts = cs.map((c) => ({
      cle: hex(c.publicKey), nom: c.advName || hex(c.publicKey).slice(0, 8), type: c.type, vu: c.lastAdvert * 1000, brut: c.publicKey,
      pos: c.advLat || c.advLon ? { lat: c.advLat / 1e6, lon: c.advLon / 1e6 } : null,
    })).sort((a, b) => b.vu - a.vu);
    const canaux: Canal[] = [];
    for (let i = 0; i < 40; i++) {
      // Le companion répond par une erreur après son dernier canal.
      const c = await this.commande<any>(() => l.getChannel(i)).catch(() => null);
      if (!c) break;
      if (c.name) canaux.push({ idx: i, nom: c.name });
    }
    this.canaux = canaux;
    this.batterie = await this.commande<any>(() => l.getBatteryVoltage()).then((b) => b.batteryMilliVolts, () => null);
    this.avertir();
  }

  /** Vide la file du companion. Chaque message est enregistré avant de demander le suivant. */
  recevoir(): Promise<void> {
    if (this.synchro) { this.encore = true; return this.synchro; }
    this.synchro = (async () => {
      do {
        this.encore = false;
        const l = this.lien;
        for (;;) {
          const m = await this.commande<any>(() => l.syncNextMessage());
          if (!m) break;
          if (m.contactMessage) await this.entrantContact(m.contactMessage);
          else if (m.channelMessage) await this.entrantCanal(m.channelMessage);
        }
      } while (this.encore);
    })().catch(() => {}).finally(() => { this.synchro = null; });
    return this.synchro;
  }

  private async entrantContact(m: any) {
    if (m.txtType === Constants.TxtTypes.CliData) return;
    const pre = hex(m.pubKeyPrefix);
    const c = this.contacts.find((k) => k.cle.startsWith(pre));
    await this.entrant('c:' + pre, c?.nom ?? pre.slice(0, 8), m.text, m);
  }
  private async entrantCanal(m: any) {
    // Sur un canal, le nom de l'expéditeur est au début du texte : « Nom: message ».
    const s = /^([^:]{1,32}): ([\s\S]*)$/.exec(m.text);
    await this.entrant('k:' + m.channelIdx, s ? s[1] : 'Inconnu', s ? s[2] : m.text, m);
  }
  private async entrant(fil: string, de: string, texte: string, m: any) {
    const id = `${fil}|${de}|${m.senderTimestamp}|${texte}`;
    if (this.messages.some((x) => x.id === id)) return;
    // L'horloge de l'expéditeur peut être fausse : on classe à l'heure de réception.
    const e = fil.startsWith('c:') ? lireEtat(texte, Date.now()) : null, change = !!e && aSignaler(dernierEtat(this.messages, fil), e.e), i = fil.startsWith('c:') ? lireIntention(texte, Date.now()) : null, l = fil.startsWith('c:') ? lireAlerte(texte, Date.now()) : null, repetee = !!l && (l.t === 'plan' || l.t === 'sos') && alertes(this.messages).some((a) => a.cle === `${fil}|${l.id}`);
    await this.garder({ id, fil, de, texte, temps: Date.now(), etat: 'entrant', lu: l ? l.t === 'rep' || repetee : e ? !change : fil.startsWith('c:') && estAppel(texte) ? true : i?.type === 'suite' && (i.suite === 'Vu' || i.suite === 'Je t’attends') || i?.type === 'route' || i?.type === 'pas' ? true : estPositionAuto(texte) || texte === ARRET, snr: m.snr });
    if (e && change) this.surEtat(de, e.e);
    if (i) this.surIntention(fil, de, i);
    if (l) this.surAlerte(fil, de, l, repetee);
    if (fil.startsWith('c:') && estDanger(texte)) this.surDanger(fil, de);
    if (fil.startsWith('c:') && (estAppel(texte) || repondA(texte))) this.surAppel(fil, de, texte);
    this.surTexte({ id, fil, de, texte });
  }

  private async garder(m: Message) {
    const i = this.messages.findIndex((x) => x.id === m.id);
    if (i < 0) this.messages.push(m); else this.messages[i] = m;
    await ecrire('messages', m);
    this.avertir();
  }

  filContact(c: Contact) { return 'c:' + c.cle.slice(0, 12); }
  limite(fil: string) { return fil.startsWith('k:') ? Math.min(MAX_OCTETS_MSG, 158 - octets(this.moi?.nom ?? '')) : MAX_OCTETS_MSG; }

  /** Rend le message dans son état final : reçu, sans réponse ou pas envoyé. */
  async envoyer(fil: string, texte: string): Promise<Message> {
    const m: Message = { id: crypto.randomUUID(), fil, de: 'moi', texte, temps: Date.now(), etat: 'envoi', lu: true };
    await this.garder(m);
    await this.transmettre(m);
    return this.messages.find((x) => x.id === m.id) ?? m;
  }
  async renvoyer(id: string) {
    const m = this.messages.find((x) => x.id === id);
    if (!m) return;
    const n: Message = { ...m, etat: 'envoi', temps: Date.now() };
    await this.garder(n);
    this.messages.sort((a, b) => a.temps - b.temps);
    await this.transmettre(n);
  }

  /** Une alerte qui se répète garde sa place et son numéro : une seule bulle, avec la position la plus fraîche. */
  async reecrire(id: string, texte: string) {
    const m = this.messages.find((x) => x.id === id);
    if (!m) return;
    const n: Message = { ...m, texte, etat: 'envoi', essai: Date.now() };
    await this.garder(n);
    await this.transmettre(n);
  }

  /** « Quels relais m'entendent? » (DISCOVER_REQ du protocole MeshCore, un saut, sans identité ni position). Firmware 8 et plus. */
  async relaisAutour(attente = 15_000): Promise<Entendu[]> {
    const l = this.lien;
    if (!l || this.statut !== 'connecte') throw new Error('radio déconnectée');
    const n = crypto.getRandomValues(new Uint8Array(4)), r = new Map<string, Entendu>();
    const note = (c: { lastSnr: number; payload: Uint8Array }) => {
      const p = c.payload;
      // 0x92 : réponse d'un relais. Puis ce qu'il a entendu de moi, mon numéro de demande et sa clé.
      if (p.length < 14 || p[0] !== 0x92 || n.some((x, i) => p[2 + i] !== x)) return;
      const cle = hex(p.slice(6, 14)); r.set(cle, { cle, va: (p[1] << 24 >> 24) / 4, vient: c.lastSnr });
    };
    l.on(P.ControlData, note);
    try {
      await this.commande(() => new Promise<void>((ok, ko) => {
        const { Ok, Err } = Constants.ResponseCodes, fin = () => { l.off(Ok, oui); l.off(Err, non); }, oui = () => { fin(); ok(); }, non = () => { fin(); ko(new Error('refus')); };
        l.on(Ok, oui); l.on(Err, non);
        void l.sendToRadioFrame(Uint8Array.from([55, 0x80, 1 << Constants.AdvType.Repeater, ...n, 0, 0, 0, 0])).catch(non);
      }));
      await new Promise((f) => setTimeout(f, attente));
      return [...r.values()];
    } finally { l.off(P.ControlData, note); }
  }

  private async transmettre(m: Message) {
    const l = this.lien;
    try {
      if (!l || this.statut !== 'connecte') throw new Error('absent');
      if (m.fil.startsWith('k:')) {
        await this.commande(() => l.sendChannelTextMessage(+m.fil.slice(2), m.texte));
        await this.garder({ ...m, etat: 'envoye' });
        return;
      }
      const c = this.contacts.find((k) => k.cle.startsWith(m.fil.slice(2)));
      if (!c) throw new Error('contact inconnu');
      const s = await this.commande<any>(() => l.sendTextMessage(c.brut, m.texte));
      await this.garder({ ...m, etat: 'envoye' });
      const ok = await new Promise<boolean>((fin) => {
        if (this.acksRecus.delete(s.expectedAckCrc)) return fin(true);
        const t = setTimeout(() => fin(false), s.estTimeout + this.margeAck);
        this.acks.set(s.expectedAckCrc, (v) => { clearTimeout(t); fin(v); });
      });
      this.acks.delete(s.expectedAckCrc);
      await this.garder({ ...m, etat: ok ? 'recu-par' : 'sans-reponse' });
    } catch {
      await this.garder({ ...m, etat: 'echec' });
    }
  }

  async sAnnoncer(pos: Pos | null) {
    const l = this.lien;
    if (pos) await this.commande(() => l.setAdvertLatLong(Math.round(pos.lat * 1e6), Math.round(pos.lon * 1e6)));
    await this.commande(() => l.sendFloodAdvert());
  }

  async marquerLu(fil: string) {
    const l = this.messages.filter((m) => m.fil === fil && !m.lu);
    for (const m of l) { m.lu = true; await ecrire('messages', m); }
    if (l.length) this.avertir();
  }
  nonLus(fil?: string) { return this.messages.filter((m) => !m.lu && (!fil || m.fil === fil)).length; }
}
