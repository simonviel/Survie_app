import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import ouvrier from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = ouvrier;

const charger = (d: Uint8Array) => getDocument({ data: d, wasmUrl: new URL('pdf-wasm/', document.baseURI).href });
/** Dessine un PDF page par page. S'arrête si le conteneur quitte l'écran. */
export async function dessinerPdf(d: Uint8Array, cont: HTMLElement) {
  const tache = charger(d);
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

/** Un long guide : seules les pages près de l'écran sont dessinées, les autres gardent leur place. Rend le nombre de pages. */
export async function feuilleterPdf(d: Uint8Array, cont: HTMLElement): Promise<number> {
  const tache = charger(d), doc = await tache.promise, un = (await doc.getPage(1)).getViewport({ scale: 1 });
  const cases = Array.from({ length: doc.numPages }, (_, i) => { const e = document.createElement('div'); e.className = 'page'; e.dataset.page = String(i + 1); e.style.aspectRatio = `${un.width} / ${un.height}`; return e; });
  cont.replaceChildren(...cases);
  const pres = new Set<Element>(); let occupe = false;
  const suivre = async () => {
    if (occupe) return; occupe = true;
    try {
      for (let e; (e = [...pres].find((x) => !x.firstChild) as HTMLElement | undefined);) {
        const page = await doc.getPage(+e.dataset.page!), b = page.getViewport({ scale: 1 }), c = document.createElement('canvas');
        const vp = page.getViewport({ scale: Math.min(4, (e.clientWidth * Math.min(devicePixelRatio * 1.5, 3.5)) / b.width, Math.sqrt(8e6 / (b.width * b.height))) });
        c.width = vp.width; c.height = vp.height; e.style.aspectRatio = `${b.width} / ${b.height}`; e.append(c);
        await page.render({ canvas: c, viewport: vp }).promise; page.cleanup();
      }
    } catch { /* Guide fermé pendant le dessin. */ } finally { occupe = false; }
  };
  const o = new IntersectionObserver((l) => {
    if (!cont.isConnected) { o.disconnect(); void tache.destroy(); return; }
    for (const x of l) if (x.isIntersecting) pres.add(x.target); else { pres.delete(x.target); x.target.replaceChildren(); }
    void suivre();
  }, { root: cont.closest('main'), rootMargin: '900px 0px' });
  cases.forEach((e) => o.observe(e));
  return doc.numPages;
}

/** Le modèle est-il écrit dans le document ? null : aucun texte lisible, comme un guide numérisé. */
export async function contient(d: Uint8Array, r: RegExp): Promise<boolean | null> {
  const tache = charger(d.slice()); let lu = 0;
  try {
    const doc = await tache.promise;
    for (let n = 1; n <= Math.min(doc.numPages, 80); n++) {
      const t = (await (await doc.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' '); lu += t.trim().length;
      if (r.test(t) || r.test(t.replace(/\s+/g, ''))) return true;
    }
    return lu > 200 ? false : null;
  } finally { await tache.destroy(); }
}
