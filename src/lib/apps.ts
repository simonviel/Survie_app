import { Capacitor, registerPlugin } from '@capacitor/core';

/** App de premiers soins de la Croix-Rouge. Elle ne publie pas de lien vers un sujet précis : on ouvre l'app, sans plus. */
const natif = registerPlugin<{ croixRouge(): Promise<{ installee: boolean }>; ouvrirCroixRouge(): Promise<void> }>('Apps');
export const croixRouge = {
  installee: async () => Capacitor.isNativePlatform() && (await natif.croixRouge().catch(() => ({ installee: false }))).installee,
  ouvrir: () => natif.ouvrirCroixRouge(),
};
