// Timing TT service worker: makes the site installable as an app and lets it start without a network.
// Pages and data always come from the network first (a new release shows at once); the cache is only the fallback.
// Hashed game scripts (/js/app.<hash>.js) and /vendor/* never change under the same name, so they come from the cache.
// Supabase and every other origin are never touched.
const CACHE = 'tt-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname === '/sw.js' || r.headers.has('range') || u.pathname.startsWith('/clips/')) return;
  const immutable = /^\/js\/app\.[0-9a-f]+\.js$/.test(u.pathname) || u.pathname.startsWith('/vendor/');
  if (immutable) {
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
    return;
  }
  e.respondWith(fetch(r).then(res => {
    if (res.ok && (r.mode === 'navigate' || res.type === 'basic')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(hit => hit || (r.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
