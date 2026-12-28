// Garde toute l'app sur l'appareil. FICHIERS et VERSION sont remplis à la fabrication (vite.config.ts).
const FICHIERS = [], VERSION = '';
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
