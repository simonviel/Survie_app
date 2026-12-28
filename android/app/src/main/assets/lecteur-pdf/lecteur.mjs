// Affiche un PDF d'un livre Kiwix : WebView n'a pas de lecteur PDF. Seules les pages près de l'écran sont dessinées.
import { getDocument, GlobalWorkerOptions } from './pdfjs/pdf.min.mjs';
GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const base = new URL('./pdfjs/', import.meta.url).href;
const etat = document.querySelector('#etat'), pages = document.querySelector('#pages');

async function dessiner(pdf, cadre) {
  cadre.dataset.voulu = '1';
  if (cadre.firstChild || cadre.dataset.encours) return;
  cadre.dataset.encours = '1';
  try {
    const page = await pdf.getPage(+cadre.dataset.n), v1 = page.getViewport({ scale: 1 });
    cadre.style.aspectRatio = `${v1.width} / ${v1.height}`;
    // Plus fin que l'écran, pour que le texte reste net quand on agrandit; plafonné pour la mémoire.
    const px = Math.min(cadre.clientWidth * Math.min(devicePixelRatio, 2.5) * 1.4, 2000);
    const c = document.createElement('canvas'), viewport = page.getViewport({ scale: px / v1.width });
    c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
    await page.render({ canvas: c, canvasContext: c.getContext('2d'), viewport }).promise;
    page.cleanup();
    if (cadre.dataset.voulu) cadre.replaceChildren(c);
  } finally { delete cadre.dataset.encours; }
}

try {
  const fichier = new URL(new URLSearchParams(location.search).get('file'), location.origin);
  if (fichier.origin !== location.origin) throw new Error('adresse refusée');
  const pdf = await getDocument({ url: fichier.href, wasmUrl: base + 'wasm/', standardFontDataUrl: base + 'standard_fonts/', cMapUrl: base + 'cmaps/', cMapPacked: true, disableRange: true }).promise;
  const v = (await pdf.getPage(1)).getViewport({ scale: 1 });
  const veille = new IntersectionObserver((l) => l.forEach((e) => {
    if (e.isIntersecting) void dessiner(pdf, e.target).catch(() => {});
    else { delete e.target.dataset.voulu; e.target.replaceChildren(); }
  }), { rootMargin: '150% 0px' });
  for (let n = 1; n <= pdf.numPages; n++) {
    const d = document.createElement('div');
    d.dataset.n = n; d.style.aspectRatio = `${v.width} / ${v.height}`;
    d.setAttribute('role', 'img'); d.setAttribute('aria-label', `Page ${n} sur ${pdf.numPages}`);
    pages.append(d); veille.observe(d);
  }
  etat.textContent = '';
} catch (e) { etat.textContent = `Ce document ne s’ouvre pas. ${e?.message ?? ''}`; }
