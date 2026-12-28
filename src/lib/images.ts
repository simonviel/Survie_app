import { ecrire, effacer, lire, tout } from './db';

/** Images ajoutées par la personne à un guide. Elles restent sur ce téléphone. */
export interface ImageGuide { id: string; guide: string; temps: number; image: Blob }
const COTE = 1600;

/** Réduit la photo : une capture ou une photo pleine taille ferait vite des centaines de Mo. */
async function reduire(f: Blob): Promise<Blob> {
  const b = await createImageBitmap(f).catch(() => { throw new Error('Ce fichier n’est pas une image lisible.'); });
  const k = Math.min(1, COTE / Math.max(b.width, b.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(b, 0, 0, c.width, c.height); b.close();
  return new Promise((ok, ko) => c.toBlob((r) => (r ? ok(r) : ko(new Error('Image impossible à garder.'))), 'image/jpeg', 0.85));
}

export const images = {
  du: async (guide: string) => (await tout<ImageGuide>('images')).filter((i) => i.guide === guide).sort((a, b) => a.temps - b.temps),
  lire: (id: string) => lire<ImageGuide>('images', id),
  async ajouter(guide: string, fichiers: File[]) {
    let temps = Date.now();
    for (const f of fichiers) await ecrire('images', { id: crypto.randomUUID(), guide, temps: temps++, image: await reduire(f) } satisfies ImageGuide);
  },
  effacer: (id: string) => effacer('images', [id]),
};
