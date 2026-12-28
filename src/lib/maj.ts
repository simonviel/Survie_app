import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { pref, setPref } from './prefs';

/** Mise à jour de l'app depuis GitHub (MiseAJourPlugin.kt). */
interface Version { offerte: boolean; actuelle?: string; nom?: string; notes?: string; mo?: number; auto?: boolean }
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
  /** Une autre app (appareil photo, fichiers) travaille pour nous : ne pas remplacer Survie pendant ce temps. */
  occupeJusque: 0,
  surChangement: () => {},
  /** Version web : posés par web.ts, qui surveille la copie gardée sur l'appareil. */
  chercherWeb: null as (() => Promise<void>) | null,
  activerWeb: null as (() => void) | null,
  offrirWeb(activer: () => void) { this.activerWeb = activer; this.version = { offerte: true, notes: '' }; this.surChangement(); },
  /** Au plus une vérification à l'heure, et rien du tout sans réseau. */
  async verifier() {
    if (!Capacitor.isNativePlatform()) { if (navigator.onLine) await this.chercherWeb?.().catch(() => {}); return; }
    if (!navigator.onLine || Date.now() - pref('majVue', 0) < 36e5 && !this.version) return;
    try { this.version = await natif.verifier(); if (!this.version.offerte) setPref('majVue', Date.now()); this.surChangement(); this.annoncer(); if (this.version.auto && !this.prete) { await natif.preparer(); this.prete = true; this.surChangement(); } } catch { /* on réessaiera à la prochaine ouverture */ }
  },
  surNouvelle: (_version: string) => {},
  /** Dit une fois que l'app vient de changer de version. */
  annoncer() {
    const v = this.version?.actuelle, avant = pref('versionVue', '');
    if (!v || v === avant) return;
    setPref('versionVue', v);
    if (avant) this.surNouvelle(v);
  },
  quitter() { if (this.prete && Date.now() > this.occupeJusque) void natif.auRepos(); },
  /** Vérification demandée par la personne. Rend ce qu'il faut lui dire. */
  async demander(): Promise<string> {
    if (!Capacitor.isNativePlatform()) {
      if (!navigator.onLine || !this.chercherWeb) return 'Il faut du réseau pour chercher une mise à jour.';
      try { await this.chercherWeb(); } catch { return 'Vérifie ta connexion et réessaie.'; }
      return this.activerWeb ? 'Une nouvelle version est prête, en haut de l’accueil.' : 'Vérification faite. S’il y a du nouveau, un bouton apparaîtra en haut de l’accueil.';
    }
    try { this.version = await natif.verifier(); } catch (e) { return (e as Error).message; }
    this.surChangement();
    return this.version.offerte ? `La version ${this.version.nom} est prête, en haut de l’accueil.` : `Tu as la dernière version, la ${this.version.actuelle}.`;
  },
  async installer() {
    if (this.activerWeb) { this.activerWeb(); return; }
    this.erreur = ''; this.pct = 0; this.surChangement();
    const h = await natif.addListener('avance', (a) => { this.pct = a.pct; this.surChangement(); });
    try { await natif.installer(); } catch (e) { this.erreur = (e as Error).message; }
    await h.remove(); this.pct = null; this.surChangement();
  },
};
