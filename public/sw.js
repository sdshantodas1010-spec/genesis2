/* GEB Hub service worker — offline-ready core + on-demand tool caching + Web Push */
const VERSION = 'genesis-v8-0';
const SHELL = [
  '/', '/index.html', '/manifest.webmanifest', '/data.json',
  '/style.css', '/planner.css', '/shell.css', '/brand.css',
  '/shell.js', '/store.js', '/pwa.js', '/social-core.js', '/app.js', '/campus.js', '/firebase-auth.js',
  '/404.html', '/offline.html',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/apple-touch-icon.png',
  '/img/genesis22-avatar.webp', '/img/hero-banner.webp', '/img/batch-photo.webp'
];
const SHELL_CACHE = VERSION + '-shell', DATA_CACHE = VERSION + '-data';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SHELL_CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
});

self.addEventListener('push', e => {
  let data = {
    title: 'GENESIS 22 · GEB, SUST',
    body: 'নতুন আপডেট যুক্ত হয়েছে।',
    url: '/#board',
    tag: 'geb-hub'
  };
  try {
    if (e.data) {
      const parsed = e.data.json();
      if (parsed && typeof parsed === 'object') data = Object.assign(data, parsed);
    }
  } catch (_) {
    try { if (e.data) data.body = e.data.text(); } catch (__) {}
  }
  e.waitUntil(
    self.registration.showNotification(String(data.title || 'GENESIS 22'), {
      body: String(data.body || ''),
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: String(data.tag || 'geb-hub'),
      data: { url: String(data.url || '/#board') }
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const rawUrl = (e.notification.data && e.notification.data.url) || '/#board';
  const safePath = String(rawUrl).startsWith('/') ? String(rawUrl) : '/#board';
  const fullUrl = new URL(safePath, self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then(c => {
            if (c && safePath.includes('#')) {
              try { c.postMessage({ type: 'geb:navigate', hash: safePath.slice(safePath.indexOf('#')) }); } catch (_) {}
            }
            return c;
          });
        }
      }
      return self.clients.openWindow(fullUrl);
    })
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) {
    if (req.method === 'GET' && /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
      e.respondWith(staleWhileRevalidate(req, DATA_CACHE));
    }
    return;
  }
  if (url.pathname === '/api/data' || url.pathname === '/data.json') return void e.respondWith(networkFirst(req, DATA_CACHE));
  if (url.pathname.startsWith('/api/') || url.pathname === '/admin' || url.pathname === '/admin.html') return;
  if (url.pathname.startsWith('/uploads/')) return void e.respondWith(networkFirst(req, DATA_CACHE));
  if (req.mode === 'navigate') return void e.respondWith(navigate(req));
  e.respondWith(networkFirst(req, SHELL_CACHE, true));
});

async function networkFirst(req, name, ignoreSearch) {
  const cache = await caches.open(name);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (_) {
    const hit = await cache.match(req, ignoreSearch ? { ignoreSearch: true } : undefined);
    if (hit) return hit;
    return new Response(JSON.stringify({ error: 'অফলাইন' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
}

async function staleWhileRevalidate(req, name) {
  const cache = await caches.open(name), hit = await cache.match(req);
  const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await net) || new Response('', { status: 504 });
}

async function navigate(req) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && new URL(req.url).pathname === '/') cache.put('/', res.clone());
    return res;
  } catch (_) {
    return (
      (await cache.match('/', { ignoreSearch: true })) ||
      (await cache.match('/index.html', { ignoreSearch: true })) ||
      (await cache.match('/offline.html'))
    );
  }
}
