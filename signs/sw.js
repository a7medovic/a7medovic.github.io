/* Service worker: precaches the whole app so it works offline. Bump happens automatically when files change. */
const VERSION = 'e19aaa5e11';
const CACHE = 'us-signs-' + VERSION;
const ASSETS = [
 "./",
 "./app.js",
 "./data/cards.json",
 "./data/cases.json",
 "./fonts/bricolage-grotesque-latin-800-normal.woff2",
 "./fonts/cairo-arabic-400-normal.woff2",
 "./fonts/cairo-arabic-600-normal.woff2",
 "./fonts/cairo-arabic-700-normal.woff2",
 "./fonts/cairo-latin-400-normal.woff2",
 "./fonts/cairo-latin-600-normal.woff2",
 "./fonts/cairo-latin-700-normal.woff2",
 "./icons/apple-touch-icon.png",
 "./icons/favicon.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/icon-maskable-512.png",
 "./img/cards/ballooned-urethra-back.webp",
 "./img/cards/ballooned-urethra-front.webp",
 "./img/cards/ballooned-urethra-us.webp",
 "./img/cards/banana-back.webp",
 "./img/cards/banana-front.webp",
 "./img/cards/banana-us.webp",
 "./img/cards/beret-back.webp",
 "./img/cards/beret-front.webp",
 "./img/cards/beret-us.webp",
 "./img/cards/boot-heart-back.webp",
 "./img/cards/boot-heart-front.webp",
 "./img/cards/boot-heart-us.webp",
 "./img/cards/butterfly-back.webp",
 "./img/cards/butterfly-front.webp",
 "./img/cards/butterfly-us.webp",
 "./img/cards/cloverleaf-back.webp",
 "./img/cards/cloverleaf-front.webp",
 "./img/cards/cloverleaf-us.webp",
 "./img/cards/club-foot-back.webp",
 "./img/cards/club-foot-front.webp",
 "./img/cards/club-foot-us.webp",
 "./img/cards/cyclopia-back.webp",
 "./img/cards/cyclopia-front.webp",
 "./img/cards/cyclopia-us.webp",
 "./img/cards/donut-back.webp",
 "./img/cards/donut-front.webp",
 "./img/cards/donut-us.webp",
 "./img/cards/double-bubble-back.webp",
 "./img/cards/double-bubble-front.webp",
 "./img/cards/double-bubble-us.webp",
 "./img/cards/egg-string-back.webp",
 "./img/cards/egg-string-front.webp",
 "./img/cards/egg-string-us.webp",
 "./img/cards/frog-eye-back.webp",
 "./img/cards/frog-eye-front.webp",
 "./img/cards/frog-eye-us.webp",
 "./img/cards/gooseneck-back.webp",
 "./img/cards/gooseneck-front.webp",
 "./img/cards/gooseneck-us.webp",
 "./img/cards/hourglass-back.webp",
 "./img/cards/hourglass-front.webp",
 "./img/cards/hourglass-us.webp",
 "./img/cards/keyhole-back.webp",
 "./img/cards/keyhole-front.webp",
 "./img/cards/keyhole-us.webp",
 "./img/cards/lemon-back.webp",
 "./img/cards/lemon-front.webp",
 "./img/cards/lemon-us.webp",
 "./img/cards/mermaid-back.webp",
 "./img/cards/mermaid-front.webp",
 "./img/cards/mermaid-us.webp",
 "./img/cards/molar-tooth-back.webp",
 "./img/cards/molar-tooth-front.webp",
 "./img/cards/molar-tooth-us.webp",
 "./img/cards/proboscis-back.webp",
 "./img/cards/proboscis-front.webp",
 "./img/cards/proboscis-us.webp",
 "./img/cards/question-mark-back.webp",
 "./img/cards/question-mark-front.webp",
 "./img/cards/question-mark-us.webp",
 "./img/cards/rocker-bottom-back.webp",
 "./img/cards/rocker-bottom-front.webp",
 "./img/cards/rocker-bottom-us.webp",
 "./img/cards/snowman-back.webp",
 "./img/cards/snowman-front.webp",
 "./img/cards/snowman-us.webp",
 "./img/cards/snowstorm-back.webp",
 "./img/cards/snowstorm-front.webp",
 "./img/cards/snowstorm-us.webp",
 "./img/cards/strawberry-back.webp",
 "./img/cards/strawberry-front.webp",
 "./img/cards/strawberry-us.webp",
 "./img/cards/swimming-pool-back.webp",
 "./img/cards/swimming-pool-front.webp",
 "./img/cards/swimming-pool-us.webp",
 "./img/cards/telephone-femur-back.webp",
 "./img/cards/telephone-femur-front.webp",
 "./img/cards/telephone-femur-us.webp",
 "./img/cards/u-spine-back.webp",
 "./img/cards/u-spine-front.webp",
 "./img/cards/u-spine-us.webp",
 "./img/icons/ballooned-urethra.webp",
 "./img/icons/banana.webp",
 "./img/icons/beret.webp",
 "./img/icons/boot-heart.webp",
 "./img/icons/butterfly.webp",
 "./img/icons/cloverleaf.webp",
 "./img/icons/club-foot.webp",
 "./img/icons/cyclopia.webp",
 "./img/icons/donut.webp",
 "./img/icons/double-bubble.webp",
 "./img/icons/egg-string.webp",
 "./img/icons/frog-eye.webp",
 "./img/icons/gooseneck.webp",
 "./img/icons/hourglass.webp",
 "./img/icons/keyhole.webp",
 "./img/icons/lemon.webp",
 "./img/icons/mermaid.webp",
 "./img/icons/molar-tooth.webp",
 "./img/icons/proboscis.webp",
 "./img/icons/question-mark.webp",
 "./img/icons/rocker-bottom.webp",
 "./img/icons/snowman.webp",
 "./img/icons/snowstorm.webp",
 "./img/icons/strawberry.webp",
 "./img/icons/swimming-pool.webp",
 "./img/icons/telephone-femur.webp",
 "./img/icons/u-spine.webp",
 "./index.html",
 "./manifest.webmanifest",
 "./styles.css"
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('us-signs-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const all = await self.clients.matchAll({ includeUncontrolled: true });
    all.forEach(c => c.postMessage({ type: 'offline-ready' }));
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE); cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match('./index.html')) || (await caches.match('./'));
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) { const cache = await caches.open(CACHE); cache.put(req, res.clone()); }
      return res;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
