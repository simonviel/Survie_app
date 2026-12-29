import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { pref, setPref } from './prefs';

/** Mise à jour de l'app depuis GitHub (MiseAJourPlugin.kt). */
interface Version { offerte: boolean; actuelle?: string; nom?: string; notes?: string; mo?: number; /** Android remplacera l'app sans rien demander. */ silencieux?: boolean; /** Données cellulaires. */ mesure?: boolean; itinerance?: boolean; /** Déjà téléchargée. */ prete?: boolean }
interface PluginMaj {
  verifier(): Promise<Version>;
  /** Télécharge sans installer. */
  preparer(): Promise<void>;
  /** Installe ce qui est téléchargé si l'app est vraiment quittée. */
  auRepos(): Promise<void>;
  installer(): Promise<void>;
  addListener(e: 'avance', f: (a: { pct: number }) => void): Promise<PluginListenerHandle>;
}
const natif = registerPlugin<PluginMaj>('MiseAJour');

export const maj = {
  version: null as Version | null,
  pct: null as number | null,
  erreur: '',
  prete: false,
  /** Vrai pendant une panne : garder les données et la pile pour le reste. */
  menager: () => false,
  /** Pourquoi le téléchargement attend, s'il attend. */
  attend: '',
  /** Une autre app (appareil photo, fichiers) travaille pour nous : ne pas remplacer Survie pendant ce temps. */
  occupeJusque: 0,
  surChangement: () => {},
  /** Version web : posés par web.ts, qui surveille la copie gardée sur l'appareil. */
  chercherWeb: null as (() => Promise<void>) | null,
  activerWeb: null as (() => void) | null,
  offrirWeb(activer: () => void) { this.activerWeb = activer; this.version = { offerte: true, notes: '' }; this.surChangement(); },
  /** Au plus une vérification aux cinq minutes, et rien du tout sans réseau. */
  async verifier() {
    if (!Capacitor.isNativePlatform()) { if (navigator.onLine) await this.chercherWeb?.().catch(() => {}); return; }
    if (!navigator.onLine || this.pct !== null || (Date.now() - pref('majVue', 0) < 3e5 && !this.version?.offerte)) return;
    try { this.version = await natif.verifier(); } catch { return; /* on réessaiera à la prochaine ouverture */ }
    setPref('majVue', Date.now()); this.annoncer(); await this.telecharger();
  },
  /** Dès qu'une version sort, en Wi-Fi comme sur les données (choix de Simon). Rien ne s'installe ici. */
  async telecharger(force = false) {
    const v = this.version;
    this.prete = !!v?.prete; this.erreur = ''; this.attend = '';
    if (!v?.offerte || this.prete || this.pct !== null) { this.surChangement(); return; }
    if (!force && v.itinerance) this.attend = 'Tu es en itinérance : je ne télécharge pas toute seule.';
    else if (!force && v.mesure && this.menager()) this.attend = 'Panne en cours : je garde tes données et ta pile.';
    if (this.attend) { this.surChangement(); return; }
    await this.suivre(async () => { await natif.preparer(); this.prete = true; v.prete = true; });
  },
  /** Montre l'avance pendant le travail, puis ce qui a raté. */
  async suivre(f: () => Promise<void>) {
    this.erreur = ''; this.pct = this.prete ? 100 : 0; this.surChangement();
    const h = await natif.addListener('avance', (a) => { this.pct = a.pct; this.surChangement(); });
    try { await f(); } catch (e) { this.erreur = (e as Error).message; }
    await h.remove(); this.pct = null; this.surChangement();
  },
  surNouvelle: (_version: string) => {},
  /** Dit une fois que l'app vient de changer de version. */
  annoncer() {
    const v = this.version?.actuelle, avant = pref('versionVue', '');
    if (!v || v === avant) return;
    setPref('versionVue', v);
    if (avant) this.surNouvelle(v);
  },
  quitter() { if (this.prete && this.version?.silencieux && Date.now() > this.occupeJusque) void natif.auRepos(); },
  /** Vérification demandée par la personne. Rend ce qu'il faut lui dire. */
  async demander(): Promise<string> {
    if (!Capacitor.isNativePlatform()) {
      if (!navigator.onLine || !this.chercherWeb) return 'Il faut du réseau pour chercher une mise à jour.';
      try { await this.chercherWeb(); } catch { return 'Vérifie ta connexion et réessaie.'; }
      return this.activerWeb ? 'Une nouvelle version est prête, en haut de l’accueil.' : 'Vérification faite. S’il y a du nouveau, un bouton apparaîtra en haut de l’accueil.';
    }
    if (this.pct !== null) return 'La nouvelle version se télécharge déjà.';
    try { this.version = await natif.verifier(); } catch (e) { return (e as Error).message; }
    setPref('majVue', Date.now()); void this.telecharger(true);
    return this.version.offerte ? (this.version.prete ? `La version ${this.version.nom} est prête, en haut de l’accueil.` : `La version ${this.version.nom} se télécharge.`) : `Tu as la dernière version, la ${this.version.actuelle}.`;
  },
  async installer() {
    if (this.activerWeb) { this.activerWeb(); return; }
    if (this.pct !== null) return;
    await this.suivre(() => natif.installer());
    // Un refus d'Android peut jeter le fichier : on relit l'état.
    if (this.erreur) { const e = this.erreur; await natif.verifier().then((v) => { this.version = v; this.prete = !!v.prete; }).catch(() => {}); this.erreur = e; this.surChangement(); }
  },
};
