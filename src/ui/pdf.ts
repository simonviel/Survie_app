import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import ouvrier from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = ouvrier;

/** Dessine un PDF page par page. S'arrête si le conteneur quitte l'écran. */
export async function dessinerPdf(d: Uint8Array, cont: HTMLElement) {
  const tache = getDocument({ data: d, wasmUrl: new URL('pdf-wasm/', document.baseURI).href });
  const doc = await tache.promise;
  for (let n = 1; n <= doc.numPages && cont.isConnected; n++) {
    const page = await doc.getPage(n), base = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: Math.min(3, (cont.clientWidth * Math.min(devicePixelRatio * 1.5, 3)) / base.width) });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    cont.append(c);
    await page.render({ canvas: c, viewport: vp }).promise;
    page.cleanup();
  }
  await tache.destroy();
}
