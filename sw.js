// Garde toute l'app sur l'appareil. FICHIERS et VERSION sont remplis à la fabrication (vite.config.ts).
const FICHIERS = ["assets/barlow-condensed-latin-600-normal-_W4WZ2RR.woff2","assets/barlow-latin-400-normal-szvvFNgt.woff2","assets/barlow-latin-600-normal-DFH1XzM5.woff2","assets/carte-Bp8PX4d-.css","assets/carte-Bw2EHi_-.js","assets/etiquette-Aml8HGtF.js","assets/index-BGLio5tl.js","assets/index-D49N1x6J.css","assets/jsQR-cFo7dpdN.js","assets/location-button-ZNKpFU6R.js","assets/maplibre-gl-worker-BPA7b1nu.js","assets/pdf-Vti5iGua.js","assets/pdf.worker.min-B5Yc7dP4.mjs","assets/src-BzwJjKuz.js","assets/web-Bg1uvRAG.js","assets/web-BmuAnpbI.js","assets/web-CShJftI6.js","guides/abri-appentis.webp","guides/abri-bache.webp","guides/abri-debris.webp","guides/abri-neige.webp","guides/abri-sapin.webp","guides/abri-tronc.webp","guides/attelle-bras.webp","guides/attelle-jambe.webp","guides/bande-genou.webp","guides/bande-jambe.webp","guides/bande-main.webp","guides/bande-paume.webp","guides/bande-pied.webp","guides/bande-tete.webp","guides/bebe-dos.webp","guides/brelage.webp","guides/corde-fibres.webp","guides/echarpe.webp","guides/epissure-moitie.webp","guides/epissure-planches.webp","guides/feu-base.webp","guides/feu-montages.webp","guides/feu-trou.webp","guides/filtre-eau.webp","guides/garrot.webp","guides/jambe-saine.webp","guides/lunettes-neige.webp","guides/menton.webp","guides/miroir.webp","guides/mur-diagonales.webp","guides/mur-neige.webp","guides/noeud-cabestan.webp","guides/noeud-chaise.webp","guides/noeud-demi-cles.webp","guides/noeud-ecoute.webp","guides/noeud-plat.webp","guides/noeud-roulant.webp","guides/noeud-tour-mort.webp","guides/ombre.webp","guides/pansement-epais.webp","guides/polaire.webp","guides/position-help.webp","guides/poussees-poitrine.webp","guides/poussees-ventre.webp","guides/raquette-attache.webp","guides/raquette.webp","guides/sac-fer-a-cheval.webp","guides/tapes-dos.webp","icone-180.png","icone-192.png","icone-512.png","./","manifest.webmanifest","ocr/fra.traineddata","ocr/tesseract-core-simd-lstm.wasm.js","ocr/worker.min.js","pdf-wasm/LICENSE_JBIG2","pdf-wasm/LICENSE_OPENJPEG","pdf-wasm/LICENSE_PDFJS_JBIG2","pdf-wasm/LICENSE_PDFJS_OPENJPEG","pdf-wasm/LICENSE_PDFJS_QCMS","pdf-wasm/LICENSE_PDFJS_QUICKJS","pdf-wasm/LICENSE_QCMS","pdf-wasm/LICENSE_QUICKJS","pdf-wasm/jbig2.wasm","pdf-wasm/jbig2_nowasm_fallback.js","pdf-wasm/openjpeg.wasm","pdf-wasm/openjpeg_nowasm_fallback.js","pdf-wasm/qcms_bg.wasm","pdf-wasm/quickjs-eval.js","pdf-wasm/quickjs-eval.wasm"], VERSION = '0b1befe9a9c4';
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
