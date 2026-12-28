import { Capacitor } from '@capacitor/core';
import { maj } from './maj';

/** Version web : un site gardé sur l'appareil par public/sw.js, surtout pour l'iPhone. */
export const surWeb = !Capacitor.isNativePlatform();
/** Safari sur iPhone n'a pas de Bluetooth pour les sites. */
export const bluetooth = !surWeb || 'bluetooth' in navigator;
// Un iPad se présente comme un Mac.
export const iphone = surWeb && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
export const installee = !surWeb || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export const horsLigne = {
  pret: !surWeb,
  erreur: false,
  surChangement: () => {},
  async preparer() {
    if (!surWeb || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker;
    try {
      const r = await sw.register('./sw.js', { updateViaCache: 'none' });
      const voir = () => { if (r.waiting && r.active) maj.offrirWeb(() => { sw.addEventListener('controllerchange', () => location.reload(), { once: true }); r.waiting?.postMessage('activer'); }); };
      const suivre = () => r.installing?.addEventListener('statechange', voir);
      r.addEventListener('updatefound', suivre); suivre(); voir();
      maj.chercherWeb = async () => { await r.update(); };
      await sw.ready;
      this.pret = true;
    } catch { this.erreur = true; }
    this.surChangement();
  },
};
