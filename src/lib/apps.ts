import { Capacitor, registerPlugin } from '@capacitor/core';

/** App de premiers soins de la Croix-Rouge. Elle ne publie pas de lien vers un sujet précis : on ouvre l'app, sans plus. */
const natif = registerPlugin<{ croixRouge(): Promise<{ installee: boolean }>; ouvrirCroixRouge(): Promise<void>; partagerFichier(o: { nom: string; texte: string }): Promise<void>; partager(o: { texte: string }): Promise<void>; coller(): Promise<{ texte: string }>; addListener(e: 'recu', f: (o: { texte: string }) => void): Promise<unknown> }>('Apps');
/** Ouvre le menu Partager du téléphone. Faux s'il n'y en a pas : l'appelant copie le texte. */
export async function partager(texte: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) return natif.partager({ texte }).then(() => true, () => false);
  if (!navigator.share) return false;
  await navigator.share({ text: texte }).catch(() => {}); return true;
}
/** Envoie un petit fichier texte. Sans menu Partager, le fichier est téléchargé. */
export async function partagerFichier(nom: string, texte: string): Promise<void> {
  if (Capacitor.isNativePlatform()) return natif.partagerFichier({ nom, texte });
  const f = new File([texte], nom, { type: 'text/plain' });
  if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nom; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
/** Le texte copié dans une autre app. Vide si le téléphone refuse : la personne le colle alors elle-même. */
export const coller = async () => (Capacitor.isNativePlatform() ? (await natif.coller().catch(() => ({ texte: '' }))).texte : ((await navigator.clipboard?.readText?.().catch(() => '')) ?? ''));
/** Un message ou un fichier que la personne envoie vers Survie avec le bouton Partager d'une autre app. */
export const surTexteRecu = (f: (t: string) => void) => { if (Capacitor.isNativePlatform()) void natif.addListener('recu', (o) => f(o.texte)); };
export const croixRouge = {
  installee: async () => Capacitor.isNativePlatform() && (await natif.croixRouge().catch(() => ({ installee: false }))).installee,
  ouvrir: () => natif.ouvrirCroixRouge(),
};
