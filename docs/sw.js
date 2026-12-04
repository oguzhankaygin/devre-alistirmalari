const ONBELLEK = 'devre-alistirmalari-v3';
const ONEK = 'devre-alistirmalari-';
const DOSYALAR = [
  './', './.nojekyll', './index.html', './stil.css', './app.js', './sw.js',
  './lib/birim.js', './lib/devre.js', './lib/sema.js', './lib/claude.js', './lib/oturum.js',
  './lib/mantik.js', './lib/kapi-svg.js',
  './lib/json-adaylari.js',
  './manifest.webmanifest', './ikon.svg', './ikon-192.png', './ikon-512.png'
];
const PNG_DOSYALARI = ['./ikon-192.png', './ikon-512.png'];

self.addEventListener('install', olay => {
  olay.waitUntil((async () => {
    const onbellek = await caches.open(ONBELLEK);
    await onbellek.addAll(DOSYALAR.filter(dosya => !PNG_DOSYALARI.includes(dosya)));
    // PNG dosyaları SVG'den yayın öncesi üretilir.
    await Promise.all(PNG_DOSYALARI.map(async dosya => {
      const yanit = await fetch(dosya, {cache: 'reload'});
      if (yanit.status !== 404) {
        if (!yanit.ok) throw new Error(`İkon yüklenemedi: ${dosya}`);
        await onbellek.put(dosya, yanit);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', olay => {
  olay.waitUntil((async () => {
    const anahtarlar = await caches.keys();
    await Promise.all(anahtarlar.filter(ad => ad.startsWith(ONEK) && ad !== ONBELLEK).map(ad => caches.delete(ad)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', olay => {
  const istek = olay.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  olay.respondWith((async () => {
    const onbellek = await caches.open(ONBELLEK);
    try {
      const yanit = await fetch(istek);
      if (yanit.ok) {
        try { await onbellek.put(istek, yanit.clone()); } catch { /* Ağ yanıtı kullanılabilir. */ }
      }
      return yanit;
    } catch {
      return await onbellek.match(istek, {ignoreSearch: true}) || Response.error();
    }
  })());
});
