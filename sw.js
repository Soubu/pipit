// Keeps a copy of Pipit on the phone, so it still opens with no internet.
const NAME = 'pipit-1', FILES = ['./', 'index.html', 'style.css', 'words.js', 'detector.js', 'rules.js', 'app.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'model/yolox_nano.onnx', 'engine/ort.wasm.min.js', 'engine/ort-wasm-simd-threaded.mjs', 'engine/ort-wasm-simd-threaded.wasm'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== NAME).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Newest version first; the saved copy when offline. The big files never change, so they come from the copy.
  const big = /\/(model|engine)\//.test(e.request.url);
  e.respondWith(caches.open(NAME).then(async c => {
    const saved = await c.match(e.request, { ignoreSearch: true });
    if (big && saved) return saved;
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch (err) { if (saved) return saved; throw err; }
  }));
});
