import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { pref, setPref } from './prefs';

/** Mise à jour de l'app depuis GitHub (MiseAJourPlugin.kt). */
interface Version { offerte: boolean; actuelle?: string; nom?: string; notes?: string; mo?: number }
interface PluginMaj {
  verifier(): Promise<Version>;
  installer(): Promise<void>;
  addListener(e: 'avance', f: (a: { pct: number }) => void): Promise<PluginListenerHandle>;
}
const natif = registerPlugin<PluginMaj>('MiseAJour');

export const maj = {
  version: null as Version | null,
  pct: null as number | null,
  erreur: '',
  surChangement: () => {},
  /** Au plus une vérification aux six heures, et rien du tout sans réseau. */
  async verifier() {
    if (!Capacitor.isNativePlatform() || !navigator.onLine || Date.now() - pref('majVue', 0) < 6 * 36e5 && !this.version) return;
    try { this.version = await natif.verifier(); if (!this.version.offerte) setPref('majVue', Date.now()); this.surChangement(); } catch { /* on réessaiera à la prochaine ouverture */ }
  },
  /** Vérification demandée par la personne. Rend ce qu'il faut lui dire. */
  async demander(): Promise<string> {
    if (!Capacitor.isNativePlatform()) return 'Les mises à jour marchent seulement dans l’app installée.';
    try { this.version = await natif.verifier(); } catch (e) { return (e as Error).message; }
    this.surChangement();
    return this.version.offerte ? `La version ${this.version.nom} est prête, en haut de l’accueil.` : `Tu as la dernière version, la ${this.version.actuelle}.`;
  },
  async installer() {
    this.erreur = ''; this.pct = 0; this.surChangement();
    const h = await natif.addListener('avance', (a) => { this.pct = a.pct; this.surChangement(); });
    try { await natif.installer(); } catch (e) { this.erreur = (e as Error).message; }
    await h.remove(); this.pct = null; this.surChangement();
  },
};
