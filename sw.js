// Garde toute l'app sur l'appareil. FICHIERS et VERSION sont remplis à la fabrication (vite.config.ts).
const FICHIERS = ["assets/barlow-condensed-latin-600-normal-_W4WZ2RR.woff2","assets/barlow-latin-400-normal-szvvFNgt.woff2","assets/barlow-latin-600-normal-DFH1XzM5.woff2","assets/carte-BXZBFiC8.js","assets/carte-Bp8PX4d-.css","assets/etiquette-CuLEI_UA.js","assets/index-B_0GPlkr.css","assets/index-rtI4qCDF.js","assets/location-button-B807cc2K.js","assets/maplibre-gl-worker-BPA7b1nu.js","assets/pdf-Vti5iGua.js","assets/pdf.worker.min-B5Yc7dP4.mjs","assets/src-4ry_nYuh.js","assets/web-CtfrlKl1.js","assets/web-CzTnW2O2.js","assets/web-DzuDb_ae.js","guides/bebe-dos.webp","guides/poussees-poitrine.webp","guides/poussees-ventre.webp","icone-180.png","icone-192.png","icone-512.png","./","manifest.webmanifest","ocr/fra.traineddata","ocr/tesseract-core-simd-lstm.wasm.js","ocr/worker.min.js","pdf-wasm/LICENSE_JBIG2","pdf-wasm/LICENSE_OPENJPEG","pdf-wasm/LICENSE_PDFJS_JBIG2","pdf-wasm/LICENSE_PDFJS_OPENJPEG","pdf-wasm/LICENSE_PDFJS_QCMS","pdf-wasm/LICENSE_PDFJS_QUICKJS","pdf-wasm/LICENSE_QCMS","pdf-wasm/LICENSE_QUICKJS","pdf-wasm/jbig2.wasm","pdf-wasm/jbig2_nowasm_fallback.js","pdf-wasm/openjpeg.wasm","pdf-wasm/openjpeg_nowasm_fallback.js","pdf-wasm/qcms_bg.wasm","pdf-wasm/quickjs-eval.js","pdf-wasm/quickjs-eval.wasm"], VERSION = '98b8f68a0601';
const NOM = 'survie-' + VERSION;
// Tout ou rien : si un fichier manque, l'ancienne version reste en place et on réessaiera.
self.addEventListener('install', (e) => e.waitUntil(caches.open(NOM).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('survie-') && n !== NOM) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => { if (e.data === 'activer') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  // Les cartes et la météo passent directement au réseau : l'app les garde elle-même.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NOM);
    return (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) ?? fetch(e.request);
  })());
});
