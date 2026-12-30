import { Capacitor, registerPlugin } from '@capacitor/core';
import { avisExpiration, type AvisExpire } from './expiration';
import { inventaire, prochaineVerif } from './inventaire';
import { surEcriture } from './prefs';

/** Avis Android pour vérifier les sacs et avant qu'une chose expire, programmés dans le téléphone : aucun réseau requis (voir Rappel.kt). */
const natif = registerPlugin<{ programmer(o: { quand: number }): Promise<void>; expirations(o: { avis: AvisExpire[] }): Promise<void>; essayer(): Promise<{ oui: boolean }>; doses(o: { quand: number[] }): Promise<void>; addListener(n: 'ouvrir', f: (o: { page: string }) => void): Promise<unknown>; permettre(): Promise<{ notifications: string }> }>('Rappel');
const surCell = Capacitor.isNativePlatform();

let attente: ReturnType<typeof setTimeout> | undefined;

export const rappel = {
  disponible: surCell,
  /** Au départ, puis à chaque changement de l'inventaire, d'où qu'il vienne. */
  demarrer(ouvrir: (page: string) => void) {
    void this.suivre(); this.expirations();
    surEcriture.add((c) => { if (c === 'inventaire') { clearTimeout(attente); attente = setTimeout(() => this.expirations(), 300); } });
    if (surCell) void natif.addListener('ouvrir', (o) => ouvrir(o.page));
  },
  expirations() { if (surCell) void natif.expirations({ avis: avisExpiration(inventaire.articles) }).catch(() => {}); },
  /** À refaire à chaque changement de sac. Sans sac, retire l'avis. */
  async suivre() {
    if (!surCell) return;
    const d = inventaire.grandsSacs().map(prochaineVerif);
    await natif.programmer({ quand: d.length ? Math.max(Date.now() + 864e5, Math.min(...d)) : 0 }).catch(() => {});
  },
  /** Un avis à chaque prochaine dose permise. Que des heures : ni médicament ni personne. */
  doses(quand: number[]) { if (surCell) void natif.doses({ quand }).catch(() => {}); },
  /** Un avis tout de suite, un autre une minute plus tard. Faux si Android les bloque. */
  async essayer() { return (await this.permettre()) && (await natif.essayer().catch(() => ({ oui: false }))).oui; },
  permettre: async () => !surCell || (await natif.permettre().catch(() => ({ notifications: 'denied' }))).notifications === 'granted',
};
