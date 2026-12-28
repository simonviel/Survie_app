import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { pref, setPref } from './prefs';

/** Pont vers le moteur Bluetooth de bitchat, compilé dans l'app Android (android/bitchat-mesh). */
export interface Pair { id: string; fil: string; nom: string; direct: boolean; chiffre: boolean }
export interface MsgProche { id: string; de: string; texte: string; temps: number; prive: boolean; avec: string | null; moi: boolean; etat: string | null }
export interface EtatProches { actif: boolean; pairs: Pair[]; messages: MsgProche[] }
interface PluginProches {
  demarrer(o: { nom: string }): Promise<void>;
  arreter(): Promise<void>;
  envoyer(o: { texte: string; a?: string }): Promise<void>;
  etat(): Promise<EtatProches>;
  addListener(e: 'etat', f: (s: EtatProches) => void): Promise<PluginListenerHandle>;
}
const natif = registerPlugin<PluginProches>('Proches');

export const proches = {
  disponible: Capacitor.isNativePlatform(),
  etat: { actif: false, pairs: [], messages: [] } as EtatProches,
  erreur: null as string | null,
  nom: pref('nomProches', ''),
  abonnes: new Set<() => void>(),
  avertir() { this.abonnes.forEach((f) => f()); },
  async init() {
    if (!this.disponible) return;
    await natif.addListener('etat', (s) => { this.etat = s; this.avertir(); });
    this.etat = await natif.etat();
    if (pref('prochesActif', false) && !this.etat.actif) await this.demarrer(this.nom);
    this.avertir();
  },
  async demarrer(nom: string) {
    this.nom = nom; this.erreur = null;
    setPref('nomProches', nom);
    try { await natif.demarrer({ nom }); setPref('prochesActif', true); } catch (e) { this.erreur = (e as Error).message; }
    this.avertir();
  },
  async arreter() { await natif.arreter(); setPref('prochesActif', false); },
  async envoyer(texte: string, fil?: string) {
    const p = this.etat.pairs.find((q) => q.fil === fil);
    if (fil && !p) throw new Error('Cette personne n’est plus à portée.');
    await natif.envoyer({ texte, a: p?.id });
  },
};
