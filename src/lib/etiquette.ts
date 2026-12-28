import type { Worker } from 'tesseract.js';
import { lireTexte, reunir, type Lecture } from './etiquette-texte';

/** Lecture d'une étiquette sur le téléphone, sans réseau. La photo n'est ni gardée ni envoyée. */
async function preparer(b: ImageBitmap, cote: number, tour = 0): Promise<Blob> {
  const k = Math.min(2, cote / Math.max(b.width, b.height)), w = Math.round(b.width * k), h = Math.round(b.height * k), c = document.createElement('canvas');
  c.width = tour ? h : w; c.height = tour ? w : h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.rotate(tour * Math.PI / 180); x.drawImage(b, -w / 2, -h / 2, w, h);
  // Gris, puis contraste étiré entre les 1 % les plus sombres et les plus clairs.
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, compte = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) { d[i] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; compte[d[i]]++; }
  const seuil = d.length / 400; let bas = 0, haut = 255;
  for (let s = 0; bas < 255 && (s += compte[bas]) < seuil;) bas++;
  for (let s = 0; haut > bas && (s += compte[haut]) < seuil;) haut--;
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = ((d[i] - bas) * 255) / Math.max(1, haut - bas);
  x.putImageData(im, 0, 0);
  return new Promise((ok, ko) => c.toBlob((r) => (r ? ok(r) : ko(new Error('Photo illisible.'))), 'image/png'));
}

export async function lireEtiquettePhoto(f: Blob): Promise<Lecture> {
  const b = await createImageBitmap(f).catch(() => { throw new Error('Ce fichier n’est pas une image lisible.'); });
  let w: Worker | undefined;
  try {
    const { createWorker, OEM, PSM } = await import('tesseract.js'), base = new URL('ocr/', document.baseURI).href;
    w = await createWorker('fra', OEM.LSTM_ONLY, { workerPath: base + 'worker.min.js', workerBlobURL: false, corePath: base + 'tesseract-core-simd-lstm.wasm.js', langPath: base.slice(0, -1), gzip: false, cacheMethod: 'none' });
    const lus: Lecture[] = [];
    let r: Lecture = { sur: false };
    const passe = async (cote: number, mode: string, tour = 0) => {
      await w!.setParameters({ tessedit_pageseg_mode: mode as never, user_defined_dpi: '300' });
      lus.push(lireTexte((await w!.recognize(await preparer(b, cote, tour))).data.text)); r = reunir(lus);
    };
    // On s'arrête dès que les calories concordent avec les nutriments et que la portion est lue.
    const etapes: [number, string, number?][] = [[1400, PSM.SPARSE_TEXT], [1800, PSM.SINGLE_BLOCK], [2400, PSM.SPARSE_TEXT]];
    for (const e of etapes) { await passe(...e); if (r.sur && r.pour) return r; if (r.kcal === undefined && r.pour === undefined) break; }
    for (const tour of [90, 270]) if (r.kcal === undefined) await passe(1800, PSM.SPARSE_TEXT, tour);
    return r;
  } finally { b.close(); await w?.terminate(); }
}
