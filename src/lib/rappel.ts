import { Capacitor, registerPlugin } from '@capacitor/core';
import { inventaire, prochaineVerif } from './inventaire';

/** Avis Android pour vérifier les sacs, programmé dans le téléphone : aucun réseau requis (voir Rappel.kt). */
const natif = registerPlugin<{ programmer(o: { quand: number }): Promise<void>; permettre(): Promise<{ notifications: string }> }>('Rappel');
const surCell = Capacitor.isNativePlatform();

export const rappel = {
  disponible: surCell,
  /** À refaire à chaque changement de sac. Sans sac, retire l'avis. */
  async suivre() {
    if (!surCell) return;
    const d = inventaire.sacs().map(prochaineVerif);
    await natif.programmer({ quand: d.length ? Math.max(Date.now() + 864e5, Math.min(...d)) : 0 }).catch(() => {});
  },
  permettre: async () => !surCell || (await natif.permettre().catch(() => ({ notifications: 'denied' }))).notifications === 'granted',
};
