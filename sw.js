const CACHE = 'lfe-offline-v1';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&family=Fredoka:wght@500;600;700&display=swap';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(['./', './index.html']);
    try {
      const res = await fetch(FONT_CSS);
      const css = await res.clone().text();
      await c.put(FONT_CSS, res);
      await c.addAll([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]));
    } catch (_) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

/* يعرض النسخة المحفوظة فورًا ويحدّثها في الخلفية عند توفر النت */
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  const ours = req.url.startsWith(self.registration.scope);
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (req.method !== 'GET' || (!ours && !font)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: ours });
    const net = fetch(req, ours ? { cache: 'no-cache' } : undefined)
      .then(async res => { if (res.ok) await c.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
