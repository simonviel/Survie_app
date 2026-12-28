import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'app.survie.horsligne',
  appName: 'Survie',
  webDir: 'dist',
  // OpenFreeMap demande un User-Agent propre à l'app pour les téléchargements hors ligne.
  android: { appendUserAgent: 'SurvieHorsLigne/0.2' },
};
export default config;
